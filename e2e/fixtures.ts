import { test as base, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

export const SELLO_URL = 'https://www.meriadock.org.mx/ac_seal.png';
export const INICIO_URL = 'https://www.meriadock.org.mx/home';

export const CUENTAS = {
  estudiante: { email: 'estudiante@prueba.test', password: 'clave-de-prueba', iniciales: 'CP' },
  admin: { email: 'admin@prueba.test', password: 'clave-de-prueba', iniciales: 'AP' },
  suspendida: { email: 'suspendida@prueba.test', password: 'clave-de-prueba', iniciales: 'SP' },
  inactiva: { email: 'inactiva@prueba.test', password: 'clave-de-prueba', iniciales: 'IP' },
} as const;

export const MOCK_URL = 'http://127.0.0.1:54329';

/** Solicitudes de escritura registradas por el Supabase simulado. */
export async function registroSimulado(page: Page): Promise<Array<Record<string, any>>> {
  const response = await page.request.get(`${MOCK_URL}/__registro`);
  return response.json();
}

/**
 * Ampliación correctiva 01: solicita un enlace de recuperación (flujo PKCE)
 * y devuelve la dirección que llevaría el correo. La solicitud se
 * identifica por el reto PKCE derivado del verificador que este navegador
 * guardó, no por el correo: los proyectos se ejecutan en paralelo.
 */
export async function solicitarEnlace(page: Page, email: string) {
  await page.goto('forgot-password');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByRole('button', { name: 'Enviar enlace de recuperación' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Revisa tu correo' })).toBeVisible();
  const cookie = (await page.context().cookies()).find((c) => /^sb-.+-auth-token-code-verifier$/.test(c.name));
  expect(cookie, 'verificador PKCE guardado').toBeTruthy();
  const verificador = String(JSON.parse(decodeURIComponent(cookie!.value))).split('/')[0];
  const reto = createHash('sha256').update(verificador).digest('base64url');
  const solicitud = (await registroSimulado(page)).find((r) => r.tipo === 'recuperacion' && r.reto === reto);
  expect(solicitud?.email).toBe(email);
  expect(solicitud?.codigo).toBeTruthy();
  const enlace = new URL(solicitud!.redirect_to);
  enlace.searchParams.set('code', solicitud!.codigo);
  return { enlace: enlace.toString(), codigo: solicitud!.codigo as string };
}

/** Correo único por prueba: los proyectos se ejecutan en paralelo. */
export function correoUnico(prefijo: string) {
  return `${prefijo}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@prueba.test`;
}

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

/** Llena y envía el formulario de la página de acceso (fase 03). */
export async function enviarAcceso(page: Page, cuenta: { email: string; password: string }) {
  await page.goto('login');
  await page.getByLabel('Correo electrónico').fill(cuenta.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(cuenta.password);
  await page.getByRole('button', { name: 'Entrar al portal' }).click();
}

export async function login(page: Page, cuenta: { email: string; password: string }) {
  await enviarAcceso(page, cuenta);
  await page.waitForURL(/\/academia\/dashboard$/);
  await expect(page.locator('header[data-marco="autenticado"]')).toBeVisible();
  // El avatar muestra las iniciales cuando la sesión del marco terminó de cargar.
  await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
  // El panel termina sus consultas antes de que la prueba navegue a otra
  // ruta: en WebKit, salir con la consulta en curso la cancela y el panel
  // redirige a /login (observación O-03-04 del informe de la fase 03).
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForLoadState('networkidle');
}

/**
 * Espera a que la página quede estable para medirla: botones de envío ya
 * habilitados tras la hidratación y sin transiciones en curso.
 */
export async function paginaEstable(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const envios = page.locator('main button[type="submit"]');
  for (let i = 0; i < (await envios.count()); i++) await expect(envios.nth(i)).toBeEnabled();
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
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
