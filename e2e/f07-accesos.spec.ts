import AxeBuilder from '@axe-core/playwright';
import type { Browser, Page } from '@playwright/test';
import { test, expect, login, CUENTAS, correoUnico, expectNoHorizontalOverflow } from './fixtures';
import { PERMISO_DE_CONCESIONES, concesionQueDecide, esAdministrativa, fechaLegible, finDeVigencia, mensajeDeError, situacionDe } from '../src/lib/accesos/contrato';

/**
 * Fase 07, F07-02: accesos institucionales, primer incremento (D-41, D-42):
 * concesiones individuales por persona y programa sobre
 * `course_access_grants`, con el permiso vigente de sus políticas. El
 * contrato provisional (estados y permiso) se ajusta con Q5 (informe 17).
 */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const PROGRAMA = 'Programa restringido de prueba';
const SLUG = 'programa-restringido';

async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

/** Áreas activas visibles de menos de 44 × 44 px dentro de `main`. */
async function objetivosPequenos(page: Page) {
  return page.locator('main a, main button, main input:not([type="radio"]), main select').evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
      })
      .map((el) => `${el.tagName} «${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}»`),
  );
}

/** Alta dinámica (cuenta exclusiva de la prueba) en un contexto propio. */
async function titularNuevo(browser: Browser, baseURL: string | undefined) {
  const contexto = await browser.newContext({ baseURL });
  const page = await contexto.newPage();
  const email = correoUnico('sesion-concesion');
  await page.goto('register');
  await page.getByLabel('Nombre').fill('Titular');
  await page.getByLabel('Apellido').fill('Concesión');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  const crear = page.getByRole('button', { name: 'Crear cuenta' });
  await expect(crear).toBeEnabled();
  await crear.click();
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
  await page.waitForLoadState('networkidle');
  return { contexto, page, email };
}

async function abrirAccesos(page: Page) {
  await irA(page, 'admin/accesos');
  await expect(page.getByRole('heading', { name: 'Conceder acceso' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Buscar' })).toBeEnabled();
}

async function seleccionarPersona(page: Page, email: string) {
  const parte = email.split('@')[0];
  await expect(async () => {
    await page.getByLabel('Correo de la persona').fill(parte);
    await page.getByRole('button', { name: 'Buscar' }).click();
    await page.getByRole('radio', { name: new RegExp(email.replace(/[.+]/g, '\\$&')) }).check({ timeout: 2000 });
  }).toPass({ timeout: 15_000 });
}

async function conceder(page: Page, fecha = '') {
  await page.getByLabel('Programa', { exact: true }).selectOption({ label: PROGRAMA });
  await page.getByLabel('Vigente hasta (opcional)').fill(fecha);
  await page.getByRole('button', { name: 'Conceder acceso' }).click();
}

function fechaFutura(dias: number) {
  const d = new Date(Date.now() + dias * 86_400_000);
  return d.toISOString().slice(0, 10);
}

test.describe('F07-02 · contrato', () => {
  test('situación, fin de vigencia y mensajes', () => {
    const ahora = new Date('2026-12-19T12:00:00Z');
    expect(situacionDe({ status: 'active', expires_at: null, revoked_at: null }, ahora)).toBe('vigente');
    expect(situacionDe({ status: 'active', expires_at: '2026-12-20T00:00:00Z', revoked_at: null }, ahora)).toBe('vigente');
    expect(situacionDe({ status: 'active', expires_at: '2026-12-19T11:00:00Z', revoked_at: null }, ahora)).toBe('vencida');
    expect(situacionDe({ status: 'active', expires_at: null, revoked_at: '2026-12-01T00:00:00Z' }, ahora)).toBe('revocada');
    expect(situacionDe({ status: 'revoked', expires_at: null, revoked_at: null }, ahora)).toBe('revocada');
    expect(situacionDe({ status: 'pending', expires_at: null, revoked_at: null }, ahora)).toBe('otra');
    // Estados confirmados por Q5 (documento 21, §5).
    expect(situacionDe({ status: 'suspended', expires_at: null, revoked_at: null }, ahora)).toBe('suspendida');
    expect(situacionDe({ status: 'expired', expires_at: null, revoked_at: null }, ahora)).toBe('vencida');

    expect(finDeVigencia('', ahora)).toBeNull();
    expect(finDeVigencia('2026-12-31', ahora)).toBe('2027-01-01T05:59:59.999Z');
    expect(() => finDeVigencia('2026-12-18', ahora)).toThrow('fecha-pasada');
    expect(() => finDeVigencia('31/12/2026', ahora)).toThrow('fecha-invalida');
    expect(fechaLegible('2027-01-01T05:59:59.999Z')).toBe('31 de diciembre de 2026');

    expect(mensajeDeError({ code: '42501' })).toContain('no tiene permiso');
    expect(mensajeDeError({ code: '23505' })).toContain('Ya existe');
    expect(mensajeDeError(null)).toContain('No se pudo confirmar');
  });
});

test.describe('F07-02 · acceso a la administración', () => {
  test('sin sesión, /admin/accesos redirige al acceso antes de transmitir contenido', async ({ request }) => {
    const r = await request.get('admin/accesos', { maxRedirects: 0 });
    expect(r.status()).toBe(307);
    expect(r.headers()['location']).toMatch(/\/instituto-politecnico-meriadock\/login$/);
    expect(await r.text()).not.toContain('Conceder acceso');
  });

  test('sin el permiso, se informa explícitamente y no se muestra la función', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await irA(page, 'admin/accesos');
    await expect(page.getByRole('heading', { name: 'Acceso no autorizado' })).toBeVisible();
    await expect(page.getByText('Tu cuenta no tiene autorización para los accesos a programas.', { exact: false })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Conceder acceso' })).toHaveCount(0);
  });
});

test.describe('F07-02 · concesiones', () => {
  test('conceder con vigencia, revocar y volver a conceder: lo ve el titular y lo aplica el inicio', async ({ browser, page, baseURL }) => {
    const titular = await titularNuevo(browser, baseURL);
    try {
      // Sin concesión: texto general, que no afirma ni niega el acceso.
      await irA(titular.page, `formacion/${SLUG}`);
      await expect(titular.page.getByText('El acceso a este programa requiere una autorización vigente para tu cuenta.')).toBeVisible();

      await login(page, CUENTAS.admin);
      await abrirAccesos(page);
      expect(await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
      await expectNoHorizontalOverflow(page);

      // Concesión con fecha de vencimiento.
      await seleccionarPersona(page, titular.email);
      expect(await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
      expect(await objetivosPequenos(page)).toEqual([]);
      const fecha = fechaFutura(30);
      await conceder(page, fecha);
      const vence = fechaLegible(finDeVigencia(fecha))!;
      await expect(page.getByRole('status').filter({ hasText: 'Acceso concedido a Titular Concesión' })).toContainText(`vigente hasta el ${vence}`);
      const fila = page.locator('[data-concesion]:visible', { hasText: titular.email });
      await expect(fila).toContainText('Vigente');
      await expect(fila).toContainText(`Hasta el ${vence}`);
      await expectNoHorizontalOverflow(page);

      // El titular ve su autorización (sin iniciar todavía).
      await irA(titular.page, `formacion/${SLUG}`);
      await expect(titular.page.getByText(`Tienes una autorización vigente para este programa hasta el ${vence}.`)).toBeVisible();

      // Revocación con confirmación.
      await fila.getByRole('button', { name: `Revocar el acceso de Titular Concesión a ${PROGRAMA}` }).click();
      await fila.getByRole('button', { name: 'Cancelar' }).click();
      await expect(fila).toContainText('Vigente');
      await fila.getByRole('button', { name: /^Revocar el acceso/ }).click();
      await fila.getByRole('button', { name: 'Confirmar' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Acceso revocado' })).toBeVisible();
      await expect(fila).toContainText('Revocada');
      await expect(fila.getByRole('button')).toHaveCount(0);

      // El titular ve la revocación y el inicio la aplica.
      await irA(titular.page, `formacion/${SLUG}`);
      await expect(titular.page.getByText('Tu autorización para este programa fue revocada.')).toBeVisible();
      const boton = titular.page.getByRole('button', { name: 'Iniciar programa' });
      const alerta = titular.page.locator('main [role="alert"]');
      await expect(async () => {
        if (await boton.isEnabled().catch(() => false)) await boton.click({ timeout: 1000 });
        await expect(alerta).toBeVisible({ timeout: 3000 });
      }).toPass({ timeout: 20_000 });
      await expect(alerta).toContainText('El servicio no permitió iniciar este programa');

      // Nueva concesión sobre la misma fila, sin vencimiento.
      await seleccionarPersona(page, titular.email);
      await page.getByLabel('Programa', { exact: true }).selectOption({ label: PROGRAMA });
      await expect(page.getByText('Ya existe una concesión (revocada) para esta persona y este programa: se actualizará.')).toBeVisible();
      await conceder(page);
      await expect(page.getByRole('status').filter({ hasText: 'Acceso concedido' })).toContainText('sin fecha de vencimiento');
      await expect(page.locator('[data-concesion]:visible', { hasText: titular.email })).toHaveCount(1);
      await expect(fila).toContainText('Sin vencimiento');

      await irA(titular.page, `formacion/${SLUG}`);
      await expect(titular.page.getByText('Tienes una autorización vigente para este programa. Al iniciarlo se registra tu inscripción.')).toBeVisible();
      await expect(async () => {
        if (await boton.isVisible().catch(() => false)) await boton.click({ timeout: 1000 });
        await expect(titular.page.getByText('Seguimiento académico del programa')).toBeVisible({ timeout: 3000 });
      }).toPass({ timeout: 20_000 });
      await expect(titular.page.locator('main header')).toContainText('En curso');
    } finally {
      await titular.contexto.close();
    }
  });

  test('la concesión vencida se presenta como vencida, sin acción de revocar', async ({ page }) => {
    await login(page, CUENTAS.admin);
    await abrirAccesos(page);
    const fila = page.locator('[data-concesion]:visible', { hasText: 'Avance Parcial' });
    // Sólo la concesión administrativa: la de origen free del mismo programa no se lista.
    await expect(fila).toHaveCount(1);
    await expect(fila).toContainText('Vencida');
    await expect(fila).toContainText('Hasta el 9 de febrero de 2026');
    await expect(fila.getByRole('button')).toHaveCount(0);
  });

  test('validaciones del formulario', async ({ page }) => {
    await login(page, CUENTAS.admin);
    await abrirAccesos(page);
    await page.getByLabel('Correo de la persona').fill('ad');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.locator('main').getByRole('alert')).toContainText('Escribe al menos tres caracteres del correo.');
    await page.getByLabel('Correo de la persona').fill('sin-coincidencias-xyz');
    await page.getByRole('button', { name: 'Buscar' }).click();
    await expect(page.getByText('Ninguna cuenta coincide con ese correo.')).toBeVisible();
    await page.getByRole('button', { name: 'Conceder acceso' }).click();
    await expect(page.locator('main').getByRole('alert')).toContainText('Busca y selecciona la persona, y elige el programa.');

    await seleccionarPersona(page, CUENTAS.estudiante.email);
    await page.getByLabel('Programa', { exact: true }).selectOption({ label: PROGRAMA });
    await page.getByLabel('Vigente hasta (opcional)').fill('2020-01-01');
    await page.getByRole('button', { name: 'Conceder acceso' }).click();
    await expect(page.getByText('La fecha debe ser posterior a hoy.')).toBeVisible();
    await expect(page.locator('[data-concesion]:visible', { hasText: CUENTAS.estudiante.email })).toHaveCount(0);
  });
});

test.describe('F07-02 · fallos (O-03-04)', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CUENTAS.admin);
  });

  test('un fallo de la consulta no se presenta como ausencia de concesiones', async ({ page }) => {
    let fallar = true;
    await page.route('**/rest/v1/course_access_grants**', (route) =>
      fallar && route.request().method() === 'GET'
        ? route.fulfill({ status: 500, contentType: 'application/json', body: '{"code":"XX000","message":"Error simulado"}' })
        : route.fallback(),
    );
    await irA(page, 'admin/accesos');
    await expect(page.getByText('No se pudieron consultar los accesos')).toBeVisible();
    await expect(page.getByText('no significa que no existan concesiones')).toBeVisible();
    await expect(page.getByText('No hay concesiones registradas')).toHaveCount(0);
    expect(await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
    fallar = false;
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.getByRole('heading', { name: 'Concesiones registradas' })).toBeVisible();
  });

  test('una escritura rechazada o sin fila devuelta no se da por hecha', async ({ page }) => {
    let respuesta: 'permiso' | 'sin-fila' = 'permiso';
    await page.route('**/rest/v1/course_access_grants**', (route) => {
      const metodo = route.request().method();
      if (metodo === 'POST' && respuesta === 'permiso')
        return route.fulfill({ status: 403, contentType: 'application/json', body: '{"code":"42501","message":"permission denied"}' });
      if (metodo === 'POST' || metodo === 'PATCH') return route.fulfill({ status: 201, contentType: 'application/json', body: '[]' });
      return route.fallback();
    });
    await abrirAccesos(page);
    await seleccionarPersona(page, CUENTAS.estudiante.email);
    await conceder(page);
    await expect(page.locator('main').getByRole('alert')).toContainText('Tu cuenta no tiene permiso para modificar los accesos a programas.');
    respuesta = 'sin-fila';
    await page.getByRole('button', { name: 'Conceder acceso' }).click();
    await expect(page.locator('main').getByRole('alert')).toContainText('No se pudo confirmar la operación.');
    await expect(page.locator('[data-concesion]:visible', { hasText: CUENTAS.estudiante.email })).toHaveCount(0);
  });
});

test.describe('F07-02 · contrato confirmado por Q5', () => {
  test('permiso, origen administrativo y concesión que decide', () => {
    expect(PERMISO_DE_CONCESIONES).toBe('formation.manage_access');
    expect(esAdministrativa({ source_type: 'admin', source_reference: null })).toBe(true);
    expect(esAdministrativa({ source_type: 'free', source_reference: null })).toBe(false);
    expect(esAdministrativa({ source_type: 'admin', source_reference: 'convenio-1' })).toBe(false);
    const ahora = new Date('2026-12-19T12:00:00Z');
    const libreRevocada = { status: 'revoked', expires_at: null, revoked_at: '2026-12-01T00:00:00Z', granted_at: '2026-12-10T00:00:00Z' };
    const adminVigente = { status: 'active', expires_at: null, revoked_at: null, granted_at: '2026-11-01T00:00:00Z' };
    const adminVencida = { status: 'active', expires_at: '2026-12-01T00:00:00Z', revoked_at: null, granted_at: '2026-10-01T00:00:00Z' };
    // Decide la vigente aunque haya otra más reciente, como has_course_access.
    expect(concesionQueDecide([libreRevocada, adminVigente], ahora)).toBe(adminVigente);
    // Sin vigentes, la más reciente.
    expect(concesionQueDecide([adminVencida, libreRevocada], ahora)).toBe(libreRevocada);
    expect(concesionQueDecide([], ahora)).toBeNull();
  });
});
