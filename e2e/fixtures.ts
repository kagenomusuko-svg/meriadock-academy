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
  // Fase 04: escenarios con datos académicos ficticios (e2e/mock-datos.mjs).
  avance: { email: 'avance@prueba.test', password: 'clave-de-prueba', iniciales: 'AP' },
  acreditado: { email: 'acreditado@prueba.test', password: 'clave-de-prueba', iniciales: 'AC' },
  errorIndicadores: { email: 'error-indicadores@prueba.test', password: 'clave-de-prueba', iniciales: 'EI' },
  errorCertificados: { email: 'error-certificados@prueba.test', password: 'clave-de-prueba', iniciales: 'EC' },
  lento: { email: 'lento@prueba.test', password: 'clave-de-prueba', iniciales: 'RL' },
  volumen: { email: 'volumen@prueba.test', password: 'clave-de-prueba', iniciales: 'VP' },
  errorEstado: { email: 'error-estado@prueba.test', password: 'clave-de-prueba', iniciales: 'EE' },
} as const;

export const MOCK_URL = 'http://127.0.0.1:54329';

/** Solicitudes de escritura registradas por el Supabase simulado. */
export async function registroSimulado(page: Page): Promise<Array<Record<string, any>>> {
  const response = await page.request.get(`${MOCK_URL}/__registro`);
  return response.json();
}

/**
 * Espera a que React haya hidratado el elemento (tiene ya sus propiedades
 * de React). `networkidle` no lo garantiza: en Firefox, con carga, un envío
 * hecho antes de la hidratación se perdía.
 */
export async function esperarHidratacion(page: Page, selector: string) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return Boolean(el && Object.keys(el).some((k) => k.startsWith('__reactProps')));
  }, selector);
}

/**
 * Ampliación correctiva 01: solicita un enlace de recuperación (flujo PKCE)
 * y devuelve la dirección que llevaría el correo. La solicitud se
 * identifica por el reto PKCE derivado del verificador que este navegador
 * guardó, no por el correo: los proyectos se ejecutan en paralelo.
 */
export async function solicitarEnlace(page: Page, email: string) {
  await page.goto('forgot-password');
  // El formulario se envía con JavaScript: se espera a la hidratación.
  await esperarHidratacion(page, 'main form');
  await page.getByLabel('Correo electrónico').fill(email);
  // En Firefox, con carga, un clic sobre el botón recién habilitado no
  // llegó a enviar el formulario (ni «Enviando…» ni error). Se repite sólo
  // si el botón sigue habilitado: con la solicitud en curso está
  // deshabilitado y no se duplica.
  const enviar = page.getByRole('button', { name: 'Enviar enlace de recuperación' });
  const enviado = page.getByRole('heading', { level: 1, name: 'Revisa tu correo' });
  await expect(async () => {
    if (await enviar.isEnabled().catch(() => false)) await enviar.click({ timeout: 1000 });
    await expect(enviado).toBeVisible({ timeout: 2500 });
  }).toPass({ timeout: 15_000 });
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
  await esperarHidratacion(page, 'main form');
  await page.getByLabel('Correo electrónico').fill(cuenta.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(cuenta.password);
  await page.getByRole('button', { name: 'Entrar al portal' }).click();
}

export async function login(page: Page, cuenta: { email: string; password: string }) {
  await enviarAcceso(page, cuenta);
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard$/);
  await expect(page.locator('header[data-marco="autenticado"]')).toBeVisible();
  // El avatar muestra las iniciales cuando la sesión del marco terminó de cargar.
  await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
  // El panel termina sus consultas antes de que la prueba navegue a otra
  // ruta: en WebKit, salir con la consulta en curso la cancela y el panel
  // redirige a /login (observación O-03-04 del informe de la fase 03).
  // AC05-01: tiempo de preparación del resumen medido con la cuenta de
  // respuestas lentas (1500 ms por consulta, cuatro rondas): 6,2–6,8 s hasta
  // el título en Chromium, WebKit y Firefox, aislado y con cuatro sesiones
  // simultáneas. El límite general de 5 s, contado desde el avatar (≈1,9 s),
  // dejaba un margen de 0,4–0,7 s que la carga de la batería completa
  // agotaba. Se espera el mismo título con un límite de 15 s (más del doble
  // del tiempo medido); la aserción no cambia.
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible({ timeout: PREPARACION_DEL_RESUMEN });
  await page.waitForLoadState('networkidle');
}

/** Límite de preparación del resumen académico (AC05-01; ver login()). */
export const PREPARACION_DEL_RESUMEN = 15_000;

/** Consultas retrasadas del Supabase simulado para una sesión (AC05-01). */
export async function consultasLentas(page: Page, sesion: string) {
  const r = await page.request.get(`${MOCK_URL}/__consultas-lentas?sesion=${encodeURIComponent(sesion)}`);
  return (await r.json()) as Record<'servidor' | 'navegador', { enCurso: number; iniciadas: number; terminadas: number }>;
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

// Ayudas de sesión compartidas (ampliación correctiva 01 y fase 04).

export async function abrirMenuYCerrar(page: Page, timeout?: number) {
  const menu = page.locator('#menu-cuenta');
  if (!(await menu.isVisible())) await page.getByRole('button', { name: /^Cuenta de / }).click({ timeout });
  await menu.getByRole('button', { name: 'Cerrar sesión' }).click({ timeout });
}

/** Marca como vencida la sesión guardada en la cookie del navegador. */
export async function vencerSesionGuardada(page: Page) {
  await page.evaluate(() => {
    const cookies = Object.fromEntries(
      document.cookie.split('; ').map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]),
    );
    const nombre = Object.keys(cookies).find((n) => /^sb-.+-auth-token$/.test(n));
    if (!nombre) throw new Error('No se encontró la cookie de sesión sin fragmentar.');
    const sesion = JSON.parse(decodeURIComponent(cookies[nombre]));
    sesion.expires_at = Math.floor(Date.now() / 1000) - 120;
    document.cookie = `${nombre}=${encodeURIComponent(JSON.stringify(sesion))}; path=/; max-age=31536000; samesite=lax`;
  });
}

/** Identificador de la sesión guardada en este navegador (reclamación session_id). */
export async function sesionGuardada(page: Page): Promise<string> {
  const cookie = (await page.context().cookies()).find((c) => /^sb-.+-auth-token$/.test(c.name));
  if (!cookie) throw new Error('No se encontró la cookie de sesión sin fragmentar.');
  const token = JSON.parse(decodeURIComponent(cookie.value)).access_token as string;
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).session_id;
}

/** Cierres que el servidor simulado recibió para esa sesión (las pruebas corren en paralelo). */
export async function cierresRegistrados(page: Page, sesion: string) {
  return (await registroSimulado(page)).filter((r) => r.tipo === 'cierre' && r.sesion === sesion);
}
