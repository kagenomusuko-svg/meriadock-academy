import path from 'node:path';
import { test, expect, login, CUENTAS } from './fixtures';

/**
 * Capturas de validación de la implementación real (fase 02). Sólo se
 * generan con CAPTURAS=02 y en los viewports de referencia. Usan cuentas
 * ficticias del servidor simulado: sin datos personales ni académicos
 * reales (D-03).
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-02');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];

test.describe('Capturas de validación', () => {
  // Evidencia histórica de la fase 02: sólo se regenera con CAPTURAS=02.
  test.skip(process.env.CAPTURAS !== '02', 'Sólo con CAPTURAS=02');

  test.beforeEach(({}, info) => {
    test.skip(!PROYECTOS.includes(info.project.name), 'Viewport no incluido en las capturas');
  });

  const archivo = (nombre: string, proyecto: string) => path.join(DESTINO, `${proyecto}-${nombre}.png`);

  async function listo(page: import('@playwright/test').Page) {
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(350);
  }

  test('marco público', async ({ page }, info) => {
    await page.goto('');
    await listo(page);
    await page.screenshot({ path: archivo('01-publico-encabezado', info.project.name) });
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await expect(page.getByRole('dialog', { name: 'Menú de navegación' })).toBeVisible();
    await listo(page);
    await page.screenshot({ path: archivo('02-publico-cajon', info.project.name) });
    await page.keyboard.press('Escape');
    // Como CAP-13: pie al final de la página con el encabezado flotante encima.
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
    await listo(page);
    await page.screenshot({ path: archivo('03-pie', info.project.name) });
  });

  test('marco autenticado', async ({ page }, info) => {
    await login(page, CUENTAS.admin);
    await listo(page);
    await page.screenshot({ path: archivo('04-autenticado-encabezado', info.project.name) });
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await expect(page.getByRole('dialog', { name: 'Menú de navegación' })).toBeVisible();
    await listo(page);
    await page.screenshot({ path: archivo('05-autenticado-cajon', info.project.name) });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Cuenta de / }).click();
    await listo(page);
    await page.screenshot({ path: archivo('06-menu-cuenta', info.project.name) });
  });

  test('catálogo de componentes', async ({ page }, info) => {
    await page.goto('sistema-visual');
    await listo(page);
    await page.screenshot({ path: archivo('07-componentes', info.project.name), fullPage: true });
  });
});
