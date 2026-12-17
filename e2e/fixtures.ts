import { test as base, expect, type Page } from '@playwright/test';
import fs from 'node:fs';

export const SELLO_URL = 'https://www.meriadock.org.mx/ac_seal.png';
export const INICIO_URL = 'https://www.meriadock.org.mx/home';

export const CUENTAS = {
  estudiante: { email: 'estudiante@prueba.test', password: 'clave-de-prueba', iniciales: 'CP' },
  admin: { email: 'admin@prueba.test', password: 'clave-de-prueba', iniciales: 'AP' },
} as const;

const sealPath = process.env.MERIADOCK_SEAL_PATH;
const sealBody = sealPath && fs.existsSync(sealPath) ? fs.readFileSync(sealPath) : null;

/**
 * Página con el sello oficial servido desde un archivo local cuando la red
 * del entorno no alcanza el dominio institucional (MERIADOCK_SEAL_PATH).
 * Las demás peticiones externas se bloquean para que las pruebas no
 * dependan de la red.
 */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => {
      if (route.request().url() === SELLO_URL && sealBody) {
        await route.fulfill({ status: 200, contentType: 'image/png', body: sealBody });
        return;
      }
      await route.abort();
    });
    await use(page);
  },
});

export { expect };

export async function login(page: Page, cuenta: { email: string; password: string }) {
  await page.goto('login');
  const dialog = page.getByRole('dialog');
  await dialog.locator('input[type="email"]').fill(cuenta.email);
  await dialog.locator('input[type="password"]').fill(cuenta.password);
  await dialog.locator('button[type="submit"]').click();
  await page.waitForURL(/\/academia\/dashboard$/);
  await expect(page.locator('header[data-marco="autenticado"]')).toBeVisible();
  // El avatar muestra las iniciales cuando la sesión del marco terminó de cargar.
  await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
}

/** F-VIS: sin desbordamiento horizontal del documento. */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'desbordamiento horizontal (px)').toBeLessThanOrEqual(0);
}

export async function box(page: Page, selector: string) {
  const b = await page.locator(selector).first().boundingBox();
  if (!b) throw new Error(`Sin caja para ${selector}`);
  return b;
}
