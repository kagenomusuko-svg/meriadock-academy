import AxeBuilder from '@axe-core/playwright';
import type { Browser, Page } from '@playwright/test';
import { test, expect, login, CUENTAS, correoUnico, expectNoHorizontalOverflow } from './fixtures';
import { PERMISO_DE_PROMETEO, TABLA_DE_PROMETEO, URL_DE_PROMETEO, estaHabilitado } from '../src/lib/prometeo/contrato';

/**
 * Fase 07, F07-05: acceso a Prometeo desde Academia (D-47). El portal
 * muestra el acceso propio y enlaza con la isla `/tecnologia/Prometeo`;
 * quien tiene el permiso de las políticas vigentes lo habilita o lo retira.
 * Academia no ejecuta el motor. Contrato provisional hasta Q7 (informe 20).
 */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

// En el resumen, sólo la tarjeta de este incremento: el resto del resumen ya lo
// cubre el barrido integral, que exime los enlaces en línea.
async function objetivosPequenos(page: Page, ambito: string) {
  return page.locator(['a', 'button', 'input:not([type="radio"])', 'select'].map((e) => `${ambito} ${e}`).join(', ')).evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
      })
      .map((el) => `${el.tagName} «${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}»`),
  );
}

async function revisar(page: Page, ambito = 'main') {
  // Tras guardar, el botón vuelve de `disabled:opacity-60` con una transición:
  // axe mediría el color intermedio (WebKit, 3,71:1). Se mide en reposo.
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  expect(await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  await expectNoHorizontalOverflow(page);
  expect(await objetivosPequenos(page, ambito)).toEqual([]);
}

async function titularNuevo(browser: Browser, baseURL: string | undefined, prefijo: string) {
  const contexto = await browser.newContext({ baseURL });
  const page = await contexto.newPage();
  const email = correoUnico(prefijo);
  await page.goto('register');
  await page.getByLabel('Nombre').fill('Titular');
  await page.getByLabel('Apellido').fill('Prometeo');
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

const tarjeta = (page: Page) => page.getByRole('region', { name: 'Prometeo' });

test.describe('F07-05 · contrato', () => {
  test('tabla, permiso, destino y habilitación', () => {
    expect(TABLA_DE_PROMETEO).toBe('prometeo_access');
    expect(PERMISO_DE_PROMETEO).toBe('prometeo.access.manage');
    expect(URL_DE_PROMETEO).toBe('https://www.meriadock.org.mx/tecnologia/Prometeo');
    expect(estaHabilitado({ enabled: true })).toBe(true);
    for (const valor of [false, null, undefined]) expect(estaHabilitado({ enabled: valor as boolean | null })).toBe(false);
    expect(estaHabilitado(null)).toBe(false);
  });
});

test.describe('F07-05 · resumen académico', () => {
  test('con acceso habilitado: estado, fecha y enlace a la isla', async ({ page }) => {
    await login(page, CUENTAS.avance);
    const t = tarjeta(page);
    await expect(t).toContainText('Acceso habilitado');
    await expect(t).toContainText('Desde el 1 de marzo de 2026');
    await expect(t.getByRole('link', { name: 'Abrir Prometeo' })).toHaveAttribute('href', URL_DE_PROMETEO);
    await expect(t).not.toContainText('no tiene habilitado');
    await revisar(page, '[aria-labelledby="prometeo-titulo"]');
  });

  test('con el acceso retirado o sin registro: se indica y cómo solicitarlo', async ({ page }) => {
    for (const cuenta of [CUENTAS.acreditado, CUENTAS.estudiante]) {
      await page.context().clearCookies();
      await login(page, cuenta);
      const t = tarjeta(page);
      await expect(t).toContainText('Tu cuenta no tiene habilitado Prometeo');
      await expect(t.getByRole('link', { name: 'Solicitar acceso por correo' })).toHaveAttribute('href', 'mailto:contacto@meriadock.org.mx');
      await expect(t.getByRole('link', { name: 'Abrir Prometeo' })).toHaveCount(0);
    }
    await revisar(page, '[aria-labelledby="prometeo-titulo"]');
  });

  test('O-03-04: si falla la consulta, se informa y no se presenta como «sin acceso»', async ({ browser, baseURL }) => {
    const titular = await titularNuevo(browser, baseURL, 'sesion-fallo-prometeo');
    try {
      await irA(titular.page, 'dashboard');
      const t = tarjeta(titular.page);
      await expect(t.getByRole('alert')).toContainText('No se pudo consultar tu acceso a Prometeo.');
      await expect(t).not.toContainText('no tiene habilitado');
      await expect(t.getByRole('link')).toHaveCount(0);
    } finally {
      await titular.contexto.close();
    }
  });
});

test.describe('F07-05 · administración', () => {
  test('sin sesión, /admin/prometeo redirige al acceso antes de transmitir contenido', async ({ request }) => {
    const r = await request.get('admin/prometeo', { maxRedirects: 0 });
    expect(r.status()).toBe(307);
    expect(r.headers()['location']).toMatch(/\/instituto-politecnico-meriadock\/login$/);
    expect(await r.text()).not.toContain('Habilitar Prometeo');
  });

  test('sin el permiso, se informa explícitamente y no se muestra la función', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await irA(page, 'admin/prometeo');
    await expect(page.getByRole('heading', { name: 'Acceso no autorizado' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Habilitar Prometeo' })).toHaveCount(0);
  });

  test('habilitar, retirar y volver a habilitar: lo ve el titular', async ({ browser, page, baseURL }) => {
    const titular = await titularNuevo(browser, baseURL, 'sesion-prometeo');
    try {
      await expect(tarjeta(titular.page)).toContainText('Tu cuenta no tiene habilitado Prometeo');

      await login(page, CUENTAS.admin);
      await irA(page, 'admin/prometeo');
      await expect(page.getByRole('heading', { name: 'Habilitar Prometeo' })).toBeVisible();
      // Registros sembrados: uno habilitado y uno retirado.
      await expect(page.locator('[data-prometeo]:visible', { hasText: 'Avance Parcial' })).toContainText('Habilitado');
      await expect(page.locator('[data-prometeo]:visible', { hasText: 'Acreditación Completa' })).toContainText('Retirado');
      await revisar(page);

      const buscar = async () => {
        const parte = titular.email.split('@')[0];
        await expect(async () => {
          await page.getByLabel('Correo de la persona').fill(parte);
          await page.getByRole('button', { name: 'Buscar' }).click();
          await page.getByRole('radio', { name: new RegExp(titular.email.replace(/[.+]/g, '\\$&')) }).check({ timeout: 2000 });
        }).toPass({ timeout: 15_000 });
      };

      // Sin persona elegida no se escribe nada.
      await page.getByRole('button', { name: 'Habilitar Prometeo' }).click();
      await expect(page.getByRole('alert').filter({ hasText: 'Busca y selecciona la persona.' })).toBeVisible();

      await buscar();
      await page.getByRole('button', { name: 'Habilitar Prometeo' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Prometeo habilitado para Titular Prometeo.' })).toBeVisible();
      const fila = page.locator('[data-prometeo]:visible', { hasText: titular.email });
      await expect(fila).toContainText('Habilitado');
      await expect(fila).toContainText('por Administración Prueba');
      await revisar(page);

      await irA(titular.page, 'dashboard');
      await expect(tarjeta(titular.page)).toContainText('Acceso habilitado');

      // Retirar: primero se cancela, después se confirma.
      await fila.getByRole('button', { name: /^Retirar el acceso de/ }).click();
      await fila.getByRole('button', { name: 'Cancelar' }).click();
      await expect(fila).toContainText('Habilitado');
      await fila.getByRole('button', { name: /^Retirar el acceso de/ }).click();
      await fila.getByRole('button', { name: 'Confirmar' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Acceso a Prometeo retirado: Titular Prometeo.' })).toBeVisible();
      await expect(fila).toContainText('Retirado');
      await expect(fila.getByRole('button')).toHaveCount(0);

      await irA(titular.page, 'dashboard');
      await expect(tarjeta(titular.page)).toContainText('Tu cuenta no tiene habilitado Prometeo');

      // Volver a habilitar actualiza la misma fila.
      await buscar();
      await expect(page.getByText('Esta persona tuvo acceso a Prometeo y le fue retirado: se volverá a habilitar.')).toBeVisible();
      await page.getByRole('button', { name: 'Habilitar Prometeo' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Prometeo habilitado para Titular Prometeo.' })).toBeVisible();
      await expect(page.locator('[data-prometeo]:visible', { hasText: titular.email })).toHaveCount(1);
      await expect(page.locator('[data-prometeo]:visible', { hasText: titular.email })).toContainText('Habilitado');
    } finally {
      await titular.contexto.close();
    }
  });
});
