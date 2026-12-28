import AxeBuilder from '@axe-core/playwright';
import type { Browser, Locator, Page } from '@playwright/test';
import { test, expect, login, CUENTAS, correoUnico, expectNoHorizontalOverflow } from './fixtures';
import { UNIDAD_DEL_IMPORTE, costoLegible, costoRegistrado, etiquetaDeModalidad, modalidadDeAcceso } from '../src/lib/costos';

/**
 * Fase 07, F07-04: cursos gratuitos y de pago, sin cobro en línea (D-45).
 * Academia distingue «Gratuito», «Con costo» y «Acceso sujeto a
 * autorización»; muestra el costo registrado (`price_amount`, `currency`)
 * si existe; la inscripción en un programa con costo se solicita por correo
 * y el acceso se abre con una concesión (F07-02). La unidad del importe es
 * provisional hasta Q6 (informe 19).
 */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const CON_COSTO = 'Programa con costo de prueba';
const SIN_IMPORTE = 'Programa con costo sin importe';
const SLUG = 'programa-con-costo';
const SLUG_SIN_IMPORTE = 'programa-con-costo-sin-importe';

async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

async function objetivosPequenos(page: Page) {
  return page.locator('main a, main button, main select').evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
      })
      .map((el) => `${el.tagName} «${(el.textContent || '').trim().slice(0, 40)}»`),
  );
}

async function revisar(page: Page) {
  expect(await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  await expectNoHorizontalOverflow(page);
  expect(await objetivosPequenos(page)).toEqual([]);
}

async function titularNuevo(browser: Browser, baseURL: string | undefined, prefijo: string) {
  const contexto = await browser.newContext({ baseURL });
  const page = await contexto.newPage();
  const email = correoUnico(prefijo);
  await page.goto('register');
  await page.getByLabel('Nombre').fill('Titular');
  await page.getByLabel('Apellido').fill('Costo');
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

const tarjeta = (page: Page, titulo: string): Locator =>
  page.locator('section#catalogo article', { has: page.getByRole('heading', { level: 3, name: titulo }) });

const modalidad = (page: Page) => page.locator('[aria-labelledby="resumen-titulo"]');

test.describe('F07-04 · contrato', () => {
  test('modalidades, costo registrado y su presentación', () => {
    expect(modalidadDeAcceso('free')).toEqual({ tipo: 'gratuito', texto: 'Gratuito', abierto: true });
    expect(modalidadDeAcceso('paid')).toEqual({ tipo: 'con-costo', texto: 'Con costo', abierto: false });
    expect(modalidadDeAcceso('restricted')).toEqual({ tipo: 'autorizacion', texto: 'Acceso sujeto a autorización', abierto: false });
    // Un valor ausente o desconocido nunca se presenta como abierto ni gratuito.
    expect(modalidadDeAcceso(null).abierto).toBe(false);
    expect(modalidadDeAcceso('otro').tipo).toBe('autorizacion');

    expect(UNIDAD_DEL_IMPORTE).toBe('unidades');
    expect(costoRegistrado(1500, 'MXN')).toEqual({ monto: 1500, moneda: 'MXN' });
    expect(costoRegistrado('1250.5', ' mxn ')).toEqual({ monto: 1250.5, moneda: 'MXN' });
    for (const [importe, moneda] of [
      [0, 'MXN'],
      [-10, 'MXN'],
      ['', 'MXN'],
      ['abc', 'MXN'],
      [null, 'MXN'],
      [1500, null],
      [1500, 'pesos'],
      [1500, 'MX'],
    ] as const) {
      expect(costoRegistrado(importe, moneda)).toBeNull();
    }
    expect(costoLegible({ monto: 1500, moneda: 'MXN' })).toBe('$1,500 MXN');
    expect(costoLegible({ monto: 1250.5, moneda: 'MXN' })).toBe('$1,250.50 MXN');
    expect(costoLegible({ monto: 80, moneda: 'USD' })).toBe('$80 USD');
    expect(etiquetaDeModalidad(modalidadDeAcceso('paid'), { monto: 1500, moneda: 'MXN' })).toBe('Con costo · $1,500 MXN');
    expect(etiquetaDeModalidad(modalidadDeAcceso('paid'), null)).toBe('Con costo');
    expect(etiquetaDeModalidad(modalidadDeAcceso('free'), { monto: 1500, moneda: 'MXN' })).toBe('Gratuito');
  });
});

test.describe('F07-04 · catálogo', () => {
  test('gratuito, con costo (con y sin importe) y sujeto a autorización', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await irA(page, 'formacion');
    await expect(tarjeta(page, CON_COSTO)).toContainText('Con costo · $1,500 MXN');
    await expect(tarjeta(page, SIN_IMPORTE)).toContainText('Con costo');
    await expect(tarjeta(page, SIN_IMPORTE)).not.toContainText('$');
    await expect(tarjeta(page, 'Programa restringido de prueba')).toContainText('Acceso sujeto a autorización');
    await expect(page.locator('section#catalogo article').filter({ hasText: 'Gratuito' }).first()).toBeVisible();
    await expect(page.locator('section#catalogo')).not.toContainText('Acceso abierto');
    await revisar(page);
  });
});

test.describe('F07-04 · programa con costo', () => {
  test('sin autorización: costo, procedimiento por correo y rechazo del inicio', async ({ browser, baseURL }) => {
    const titular = await titularNuevo(browser, baseURL, 'sesion-costo');
    const page = titular.page;
    try {
      await irA(page, `formacion/${SLUG}`);
      await expect(page.locator('main header')).toContainText('Con costo · $1,500 MXN');
      const tarjetaDeModalidad = modalidad(page);
      await expect(tarjetaDeModalidad).toContainText('Con costo · $1,500 MXN');
      await expect(tarjetaDeModalidad).toContainText('Este programa tiene un costo de $1,500 MXN.');
      await expect(tarjetaDeModalidad).toContainText('El Instituto no recibe pagos en línea: para inscribirte, escribe a contacto@meriadock.org.mx.');
      const correo = page.getByRole('link', { name: 'Inscribirme por correo' });
      await expect(correo).toHaveAttribute('href', 'mailto:contacto@meriadock.org.mx');
      await revisar(page);

      // El servicio decide: sin concesión, el inicio se rechaza y se explica.
      const boton = page.getByRole('button', { name: 'Iniciar programa' });
      const alerta = page.locator('main [role="alert"]');
      await expect(async () => {
        if (await boton.isEnabled().catch(() => false)) await boton.click({ timeout: 1000 });
        await expect(alerta).toBeVisible({ timeout: 3000 });
      }).toPass({ timeout: 20_000 });
      await expect(alerta).toContainText('Para iniciarlo, el Instituto debe confirmar antes tu inscripción.');
      await expect(page.getByText('Seguimiento académico del programa')).toHaveCount(0);

      // Sin importe registrado: «Con costo» sin cifra.
      await irA(page, `formacion/${SLUG_SIN_IMPORTE}`);
      await expect(page.locator('main header')).toContainText('Con costo');
      await expect(page.locator('main header')).not.toContainText('$');
      await expect(modalidad(page)).toContainText('Este programa tiene costo. El Instituto no recibe pagos en línea');
    } finally {
      await titular.contexto.close();
    }
  });

  test('con la concesión vigente: se sustituye el procedimiento y se inicia', async ({ browser, page, baseURL }) => {
    const titular = await titularNuevo(browser, baseURL, 'sesion-costo-concedido');
    try {
      await login(page, CUENTAS.admin);
      await irA(page, 'admin/accesos');
      await expect(page.getByRole('button', { name: 'Buscar' })).toBeEnabled();
      const parte = titular.email.split('@')[0];
      await expect(async () => {
        await page.getByLabel('Correo de la persona').fill(parte);
        await page.getByRole('button', { name: 'Buscar' }).click();
        await page.getByRole('radio', { name: new RegExp(titular.email.replace(/[.+]/g, '\\$&')) }).check({ timeout: 2000 });
      }).toPass({ timeout: 15_000 });
      await page.getByLabel('Programa', { exact: true }).selectOption({ label: CON_COSTO });
      await page.getByRole('button', { name: 'Conceder acceso' }).click();
      await expect(page.getByRole('status').filter({ hasText: 'Acceso concedido' })).toBeVisible();

      await irA(titular.page, `formacion/${SLUG}`);
      await expect(titular.page.getByText('Tienes una autorización vigente para este programa. Al iniciarlo se registra tu inscripción.')).toBeVisible();
      await expect(titular.page.getByRole('link', { name: 'Inscribirme por correo' })).toHaveCount(0);
      const boton = titular.page.getByRole('button', { name: 'Iniciar programa' });
      await expect(async () => {
        if (await boton.isVisible().catch(() => false)) await boton.click({ timeout: 1000 });
        await expect(titular.page.getByText('Seguimiento académico del programa')).toBeVisible({ timeout: 3000 });
      }).toPass({ timeout: 20_000 });
      await expect(titular.page.locator('main header')).toContainText('En curso');
    } finally {
      await titular.contexto.close();
    }
  });
});

test.describe('F07-04 · fallos (O-03-04)', () => {
  test('si falla la consulta del costo: «Con costo» sin cifra, nunca «Gratuito»', async ({ browser, baseURL }) => {
    const titular = await titularNuevo(browser, baseURL, 'sesion-fallo-costos');
    const page = titular.page;
    try {
      await irA(page, 'formacion');
      await expect(tarjeta(page, CON_COSTO)).toContainText('Con costo');
      await expect(tarjeta(page, CON_COSTO)).not.toContainText('$');
      await expect(tarjeta(page, CON_COSTO)).not.toContainText('Gratuito');

      await irA(page, `formacion/${SLUG}`);
      await expect(page.locator('main header')).toContainText('Con costo');
      await expect(page.locator('main header')).not.toContainText('$');
      await expect(modalidad(page)).toContainText('Este programa tiene costo.');
      await expect(page.getByRole('link', { name: 'Inscribirme por correo' })).toBeVisible();
    } finally {
      await titular.contexto.close();
    }
  });
});
