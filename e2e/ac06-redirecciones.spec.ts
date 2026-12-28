import type { APIResponse, Browser, Page } from '@playwright/test';
import { test, expect, login, enviarAcceso, correoUnico, vencerSesionGuardada, CUENTAS, MOCK_URL } from './fixtures';

/**
 * Fase 06, ampliación correctiva 01, apartado II (RG-26 B / B-1):
 * las redirecciones de acceso se resuelven como respuestas HTTP antes de
 * transmitir la página (layouts de servidor por encima de los límites de
 * carga), sin cambiar los criterios de autenticación, RLS ni RPC y
 * conservando O-03-04.
 *
 * Se verifica con solicitudes HTTP sin seguir redirecciones (estado,
 * destino y cuerpo), con el navegador sin JavaScript y con JavaScript.
 */
const A = 'formacion/programa-de-prueba-a';
const S1 = `${A}/sesion-1`;
const PROTEGIDAS = [
  'formacion',
  A,
  `${A}/presentacion/recurso/01-proposito-md`,
  S1,
  `${S1}/evaluacion`,
  `${S1}/recurso/03-lecturas-01-externa-md`,
  'dashboard',
  'profile',
  'admin',
  'admin/users',
  'admin/roles',
  'admin/scopes',
  'admin/audit',
];
/** Contenido que una respuesta no autorizada nunca debe llevar. */
const PROTEGIDO = [/Programa de prueba/, /Seguimiento académico/, /Sesión 1/, /Mis programas/, /acreditado@prueba\.test/];

async function sinSeguir(page: Page, ruta: string): Promise<APIResponse> {
  return page.request.get(ruta, { maxRedirects: 0 });
}

function destinoDe(r: APIResponse) {
  return r.headers()['location'] ?? '';
}

async function esRedireccionA(r: APIResponse, destino: string) {
  expect(r.status(), `${r.url()} → ${destinoDe(r)}`).toBe(307);
  // El prefijo /instituto-politecnico-meriadock se conserva (basePath).
  expect(destinoDe(r)).toMatch(new RegExp(`^(https?://[^/]+)?/instituto-politecnico-meriadock/${destino.replace(/[?]/g, '\\?')}$`));
  const cuerpo = await r.text();
  for (const m of PROTEGIDO) expect(cuerpo, `${r.url()}: contenido protegido en la redirección`).not.toMatch(m);
}

async function altaConSesion(page: Page, prefijo: string) {
  const email = correoUnico(`sesion-${prefijo}`);
  await page.goto('register');
  await page.getByLabel('Nombre').fill('Persona');
  await page.getByLabel('Apellido').fill('De Prueba');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  const crear = page.getByRole('button', { name: 'Crear cuenta' });
  await expect(crear).toBeEnabled();
  await crear.click();
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
  return email;
}

/** Contexto sin JavaScript con la sesión del contexto dado. */
async function sinJavaScript(browser: Browser, page: Page, baseURL: string | undefined) {
  const estado = await page.context().storageState();
  return browser.newContext({ baseURL, javaScriptEnabled: false, storageState: estado });
}

test.describe('AC06-II · B-1: redirecciones de acceso antes de transmitir', () => {
  test('visitante anónimo: 307 a /instituto-politecnico-meriadock/login en todas las rutas protegidas, sin contenido', async ({ page }) => {
    for (const ruta of PROTEGIDAS) await esRedireccionA(await sinSeguir(page, ruta), 'login');
  });

  test('visitante anónimo sin bucles: la cadena termina en el acceso (200) en un solo salto', async ({ page }) => {
    for (const ruta of ['formacion', S1, 'dashboard', 'profile', 'admin']) {
      const r = await page.request.get(ruta);
      expect(r.status()).toBe(200);
      expect(new URL(r.url()).pathname).toBe('/instituto-politecnico-meriadock/login');
    }
    // La página de acceso no redirige a nadie anónimo.
    expect((await sinSeguir(page, 'login')).status()).toBe(200);
  });

  test('visitante anónimo sin JavaScript: llega al acceso', async ({ browser }, info) => {
    const contexto = await browser.newContext({ baseURL: info.project.use.baseURL, javaScriptEnabled: false });
    const p = await contexto.newPage();
    for (const ruta of ['formacion', S1, 'dashboard', 'profile', 'admin/users']) {
      const r = await p.goto(ruta);
      // La página de acceso es estática: en visitas repetidas Firefox la
      // revalida desde su caché (304).
      expect([200, 304]).toContain(r?.status());
      await expect(p).toHaveURL(/\/instituto-politecnico-meriadock\/login$/);
    }
    await contexto.close();
  });

  test('sesión válida e inscrita: 200 sin redirección, con y sin JavaScript', async ({ page, browser }, info) => {
    await login(page, CUENTAS.acreditado);
    for (const ruta of ['formacion', A, S1, `${S1}/evaluacion`, 'dashboard', 'profile']) {
      const r = await sinSeguir(page, ruta);
      expect(r.status(), ruta).toBe(200);
    }
    const contexto = await sinJavaScript(browser, page, info.project.use.baseURL);
    const p = await contexto.newPage();
    const r = await p.goto(S1);
    expect(r?.status()).toBe(200);
    await expect(p).toHaveURL(/sesion-1$/);
    await expect(p.getByRole('heading', { level: 1 })).toBeVisible();
    await contexto.close();
  });

  test('sesión vencida renovable: se renueva y no se redirige', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await vencerSesionGuardada(page);
    const r = await sinSeguir(page, S1);
    expect(r.status()).toBe(200);
  });

  test('sesión vencida no renovable e inválida: 307 al acceso (una cookie no acredita una sesión)', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    // Vencida y con un token de renovación que el servicio rechaza.
    await page.evaluate(() => {
      const par = document.cookie.split('; ').find((c) => /^sb-.+-auth-token=/.test(c))!;
      const nombre = par.slice(0, par.indexOf('='));
      const sesion = JSON.parse(decodeURIComponent(par.slice(par.indexOf('=') + 1)));
      sesion.expires_at = Math.floor(Date.now() / 1000) - 120;
      sesion.refresh_token = 'refresh-inexistente.x.password';
      document.cookie = `${nombre}=${encodeURIComponent(JSON.stringify(sesion))}; path=/; max-age=31536000; samesite=lax`;
    });
    await esRedireccionA(await sinSeguir(page, S1), 'login');
    await esRedireccionA(await sinSeguir(page, 'dashboard'), 'login');

    // Cookie con el nombre correcto pero contenido inválido.
    const cookie = (await page.context().cookies()).find((c) => /^sb-.+-auth-token$/.test(c.name))!;
    await page.context().addCookies([{ ...cookie, value: 'base64-no-es-una-sesion' }]);
    for (const ruta of ['formacion', S1, 'dashboard', 'profile']) await esRedireccionA(await sinSeguir(page, ruta), 'login');
  });

  test('cuentas suspendida e inactiva: 307 a sus avisos, sin bucles', async ({ page, browser }, info) => {
    for (const [cuenta, aviso] of [
      [CUENTAS.suspendida, 'account-suspended'],
      [CUENTAS.inactiva, 'account-inactive'],
    ] as const) {
      const contexto = await browser.newContext({ baseURL: info.project.use.baseURL });
      const p = await contexto.newPage();
      await enviarAcceso(p, cuenta);
      await p.waitForURL(new RegExp(aviso));
      for (const ruta of ['formacion', A, S1, 'dashboard', 'profile', 'admin']) await esRedireccionA(await sinSeguir(p, ruta), aviso);
      const final = await p.request.get('formacion');
      expect(new URL(final.url()).pathname).toBe(`/instituto-politecnico-meriadock/${aviso}`);
      expect(final.status()).toBe(200);
      await contexto.close();
    }
  });

  test('sin inscripción: la sesión redirige (307) al programa con el aviso, también sin JavaScript', async ({ page, browser }, info) => {
    await altaConSesion(page, 'sin-inscripcion');
    for (const ruta of [S1, `${S1}/evaluacion`, `${S1}/recurso/03-lecturas-01-externa-md`]) {
      await esRedireccionA(await sinSeguir(page, ruta), `${A}?aviso=inscripcion`);
    }
    // El programa y el catálogo siguen accesibles.
    expect((await sinSeguir(page, A)).status()).toBe(200);
    expect((await sinSeguir(page, 'formacion')).status()).toBe(200);

    const contexto = await sinJavaScript(browser, page, info.project.use.baseURL);
    const p = await contexto.newPage();
    await p.goto(S1);
    await expect(p).toHaveURL(/programa-de-prueba-a\?aviso=inscripcion$/);
    await contexto.close();

    // Con JavaScript, por navegación de documento (el caso de la regresión de la fase 06).
    await page.goto(S1);
    await expect(page).toHaveURL(/programa-de-prueba-a\?aviso=inscripcion$/);
  });

  test('fallo de comunicación con Auth en el servidor: no se redirige (O-03-04)', async ({ page }) => {
    const email = await altaConSesion(page, 'fallo-auth-b1');
    await page.request.get(`${MOCK_URL}/__fallo-servidor?email=${encodeURIComponent(email)}&activo=1`);
    try {
      for (const ruta of ['formacion', A, S1, 'dashboard', 'profile']) {
        const r = await sinSeguir(page, ruta);
        expect(r.status(), ruta).toBe(200);
      }
      await page.goto(A);
      await expect(page).toHaveURL(/programa-de-prueba-a$/);
      await expect(page.locator('main')).toContainText('Tu sesión no se cerró');
      await page.goto('dashboard');
      await expect(page).toHaveURL(/dashboard$/);
      await expect(page.locator('main')).toContainText('Tu sesión no se cerró');
    } finally {
      await page.request.get(`${MOCK_URL}/__fallo-servidor?email=${encodeURIComponent(email)}&activo=0`);
    }
  });

  test('error al consultar el estado de la cuenta: no se redirige (O-03-04)', async ({ page }) => {
    await enviarAcceso(page, CUENTAS.errorEstado);
    await page.waitForURL(/dashboard/);
    for (const ruta of ['formacion', A, 'dashboard']) expect((await sinSeguir(page, ruta)).status(), ruta).toBe(200);
    await page.goto(A);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo comprobar el acceso.');
  });

  test('navegación cancelada: la solicitud abandonada no secuestra la navegación posterior', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    // La respuesta de la primera navegación se retiene 1,5 s: así está, con
    // certeza, en curso cuando empieza la segunda. (La versión anterior
    // iniciaba ambas casi a la vez y su orden no estaba determinado:
    // Chromium abortó una vez la segunda en la regresión de la AC01.)
    const RETENCION_MS = 1500;
    await page.route(`**/instituto-politecnico-meriadock/${S1}`, async (route) => {
      await new Promise((r) => setTimeout(r, RETENCION_MS));
      await route.continue().catch(() => undefined);
    });
    const primera = page.waitForRequest((r) => r.isNavigationRequest() && r.url().endsWith(`/instituto-politecnico-meriadock/${S1}`));
    await page.evaluate((ruta) => {
      window.location.href = ruta;
    }, `/instituto-politecnico-meriadock/${S1}`);
    await primera;
    await page.goto('formacion');
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/formacion$/);
    // Pasado el plazo de la respuesta retenida, la página sigue en Formación.
    await page.waitForTimeout(RETENCION_MS + 500);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/formacion$/);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  });
});
