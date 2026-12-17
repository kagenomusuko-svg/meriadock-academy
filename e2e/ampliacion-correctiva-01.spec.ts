import type { Page, Route } from '@playwright/test';
import {
  CUENTAS,
  MOCK_URL,
  correoUnico,
  enviarAcceso,
  expect,
  login,
  registroSimulado,
  solicitarEnlace,
  test,
} from './fixtures';

/**
 * Fase 03 — Ampliación correctiva 01. Pruebas contra el Supabase simulado
 * (e2e/mock-supabase.mjs): resultado comprobado del cierre de sesión, del
 * alta y del perfil, validación del enlace de recuperación y envío de
 * contraseñas sin parámetros de URL. Lo que sólo el servicio real puede
 * demostrar está en e2e/servicio-real.spec.ts (omitido por defecto).
 */

const LOGOUT = /127\.0\.0\.1:54329\/auth\/v1\/logout/;
const CANJE = /127\.0\.0\.1:54329\/auth\/v1\/token\?grant_type=pkce/;

async function abrirMenuYCerrar(page: Page, timeout?: number) {
  const menu = page.locator('#menu-cuenta');
  if (!(await menu.isVisible())) await page.getByRole('button', { name: /^Cuenta de / }).click({ timeout });
  await menu.getByRole('button', { name: 'Cerrar sesión' }).click({ timeout });
}

/** Marca como vencida la sesión guardada en la cookie del navegador. */
async function vencerSesionGuardada(page: Page) {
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
async function sesionGuardada(page: Page): Promise<string> {
  const cookie = (await page.context().cookies()).find((c) => /^sb-.+-auth-token$/.test(c.name));
  if (!cookie) throw new Error('No se encontró la cookie de sesión sin fragmentar.');
  const token = JSON.parse(decodeURIComponent(cookie.value)).access_token as string;
  return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).session_id;
}

/** Cierres que el servidor simulado recibió para esa sesión (las pruebas corren en paralelo). */
async function cierresRegistrados(page: Page, sesion: string) {
  return (await registroSimulado(page)).filter((r) => r.tipo === 'cierre' && r.sesion === sesion);
}

test.describe('AC-01 §1 · Cierre de sesión con resultado comprobado', () => {
  test('cierre exitoso: el servidor lo registra y no queda sesión', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    const sesion = await sesionGuardada(page);
    await abrirMenuYCerrar(page);
    await page.waitForURL(/\/academia\/?$/);
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
    expect(await cierresRegistrados(page, sesion)).toHaveLength(1);
    await page.reload();
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
  });

  test('cierre fallido con la sesión vigente: no se presenta como cerrado (encabezado)', async ({ page }) => {
    test.setTimeout(180_000);
    await login(page, CUENTAS.estudiante);
    // La sesión guardada vence y no hay conexión para renovarla: auth-js
    // conserva la sesión y signOut devuelve el error sin retirarla. Se
    // emula la pérdida de conexión completa: con sólo bloquear la renovación
    // en el navegador, las precargas de Next llegan al middleware, que
    // renueva la sesión en el servidor y reescribe la cookie.
    const sesion = await sesionGuardada(page);
    await page.context().setOffline(true);
    await vencerSesionGuardada(page);
    await abrirMenuYCerrar(page);

    const aviso = page.getByRole('alert').filter({ hasText: 'No se pudo cerrar la sesión' });
    await expect(aviso).toBeVisible({ timeout: 60_000 });
    await expect(aviso).toContainText('Tu sesión sigue abierta en este dispositivo.');
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeEnabled();
    await expect(page).toHaveURL(/\/academia\/dashboard$/);
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
    // page.request no depende de la emulación sin conexión del navegador.
    expect(await cierresRegistrados(page, sesion)).toHaveLength(0);

    // Restablecida la conexión, el mismo control cierra la sesión. auth-js
    // conserva el fallo de renovación durante 60 s (REFRESH_FAILURE_COOLDOWN_MS):
    // en ese lapso el reintento vuelve a informar que la sesión sigue abierta.
    await page.context().setOffline(false);
    await expect(async () => {
      await abrirMenuYCerrar(page, 5_000);
      await page.waitForURL(/\/academia\/?$/, { timeout: 8_000 });
    }).toPass({ timeout: 110_000, intervals: [2_000] });
    expect(await cierresRegistrados(page, sesion)).toHaveLength(1);
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
  });

  for (const [nombre, falla] of [
    ['error del servidor', (route: Route) => route.fulfill({ status: 500, contentType: 'application/json', body: '{"code":500,"msg":"fallo simulado"}' })],
    ['sin conexión', (route: Route) => route.abort()],
  ] as const) {
    test(`cierre sin confirmar (${nombre}): sesión local retirada y aviso`, async ({ page }) => {
      await login(page, CUENTAS.estudiante);
      await page.route(LOGOUT, falla);
      await abrirMenuYCerrar(page);
      await page.waitForURL(/\/academia\/login\?sesion=cierre-sin-confirmar$/);
      await expect(page.getByRole('status').filter({ hasText: 'El servidor no confirmó el cierre de la sesión.' })).toBeVisible();
      await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
      // auth-js retiró la sesión de este navegador: no hay acceso residual.
      await page.unroute(LOGOUT);
      await page.goto('dashboard');
      await page.waitForURL(/\/academia\/login$/);
    });
  }

  test('aviso de cuenta: cierre fallido con la sesión vigente', async ({ page }) => {
    test.setTimeout(180_000);
    await enviarAcceso(page, CUENTAS.suspendida);
    await page.waitForURL(/\/academia\/account-suspended$/);
    await page.waitForLoadState('networkidle');
    await page.context().setOffline(true);
    await vencerSesionGuardada(page);
    const boton = page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' });
    await boton.click();
    const aviso = page.getByRole('main').getByRole('alert').filter({ hasText: 'No se pudo cerrar la sesión' });
    await expect(aviso).toBeVisible({ timeout: 60_000 });
    await expect(page).toHaveURL(/\/academia\/account-suspended$/);
    await expect(boton).toBeEnabled();

    // Véase la prueba anterior: el reintento prospera al vencer el lapso de 60 s.
    await page.context().setOffline(false);
    await expect(async () => {
      await boton.click({ timeout: 5_000 });
      await page.waitForURL(/\/academia\/login$/, { timeout: 8_000 });
    }).toPass({ timeout: 110_000, intervals: [2_000] });
  });

  test('aviso de cuenta: cierre sin confirmar por el servidor', async ({ page }) => {
    await enviarAcceso(page, CUENTAS.inactiva);
    await page.waitForURL(/\/academia\/account-inactive$/);
    await page.route(LOGOUT, (route) => route.fulfill({ status: 503, body: '' }));
    await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click();
    await page.waitForURL(/\/academia\/login\?sesion=cierre-sin-confirmar$/);
    await expect(page.getByRole('status').filter({ hasText: 'El servidor no confirmó el cierre de la sesión.' })).toBeVisible();
  });
});

async function llenarAlta(page: Page, email: string) {
  await page.goto('register');
  await page.getByLabel('Nombre', { exact: true }).fill('Persona');
  await page.getByLabel('Apellido').fill('De Prueba');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
}

async function escrituraDePerfil(page: Page, email: string) {
  const registro = await registroSimulado(page);
  const alta = registro.find((r) => r.tipo === 'alta' && r.email === email);
  expect(alta?.data).toEqual({ first_name: 'Persona', last_name: 'De Prueba' });
  return registro.find(
    (r) => r.tipo === 'escritura' && r.tabla === 'user_profiles' && r.metodo === 'PATCH' && r.en >= alta!.en,
  );
}

test.describe('AC-01 §2 · Alta y actualización del perfil', () => {
  test('alta con sesión: perfil actualizado y comprobado', async ({ page }) => {
    const email = correoUnico('sesion-alta');
    await llenarAlta(page, email);
    await page.waitForURL(/\/academia\/login\?registro=1$/);
    await expect(page.getByText('Cuenta creada')).toBeVisible();
    await expect(page.getByText(/No fue posible confirmar que tu nombre/)).toHaveCount(0);
    const perfil = await escrituraDePerfil(page, email);
    expect(perfil?.autenticado).toBe(true);
    expect(perfil?.cuerpo).toEqual({ first_name: 'Persona', last_name: 'De Prueba' });
  });

  test('alta con sesión y perfil inexistente (0 filas): no se afirma el guardado', async ({ page }) => {
    const email = correoUnico('sesion-sin-fila');
    await llenarAlta(page, email);
    await page.waitForURL(/\/academia\/login\?registro=1&perfil=pendiente$/);
    await expect(page.getByText('Cuenta creada')).toBeVisible();
    await expect(page.getByText(/No fue posible confirmar que tu nombre se guardara en el perfil/)).toBeVisible();
    expect((await escrituraDePerfil(page, email))?.autenticado).toBe(true);
  });

  test('alta con sesión y error al actualizar el perfil: no se afirma el guardado', async ({ page }) => {
    const email = correoUnico('sesion-perfil-error');
    await llenarAlta(page, email);
    await page.waitForURL(/\/academia\/login\?registro=1&perfil=pendiente$/);
    await expect(page.getByText(/No fue posible confirmar que tu nombre se guardara en el perfil/)).toBeVisible();
  });

  test('alta con confirmación por correo (usuario sin sesión): sin «Cuenta creada»', async ({ page }) => {
    const email = correoUnico('confirmar');
    await llenarAlta(page, email);
    await page.waitForURL(/\/academia\/login\?registro=confirmar$/);
    await expect(page.getByRole('status').filter({ hasText: 'Solicitud de registro recibida' })).toBeVisible();
    await expect(page.getByText('Cuenta creada')).toHaveCount(0);
    // El contrato de actualización se conserva; sin sesión no se comprueba.
    expect((await escrituraDePerfil(page, email))?.autenticado).toBe(false);
  });
});

const FORMULARIO = { level: 1, name: 'Restablecer contraseña' } as const;
const INVALIDO = { level: 1, name: 'Enlace no válido' } as const;

test.describe('AC-01 §3 · Validación del enlace de recuperación', () => {
  test('el aviso PASSWORD_RECOVERY basta y se conserva al recargar', async ({ page }) => {
    // Sin el método «recovery» en el token: sólo queda el aviso de auth-js.
    await page.route(CANJE, async (route) => {
      const respuesta = await route.fetch();
      const cuerpo = await respuesta.json();
      const [cabecera, carga, firma] = cuerpo.access_token.split('.');
      const reclamaciones = JSON.parse(Buffer.from(carga, 'base64url').toString());
      delete reclamaciones.amr;
      cuerpo.access_token = [cabecera, Buffer.from(JSON.stringify(reclamaciones)).toString('base64url'), firma].join('.');
      await route.fulfill({ response: respuesta, json: cuerpo });
    });
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await page.goto(enlace);
    await expect(page.getByRole('heading', FORMULARIO)).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', FORMULARIO)).toBeVisible();
  });

  test('sesión ordinaria: no se confunde con un enlace de recuperación', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.goto('reset-password');
    await expect(page.getByRole('heading', { level: 1, name: 'Esta página requiere un enlace de recuperación' })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Solicitar un enlace', exact: true })).toHaveAttribute('href', '/academia/forgot-password');
    await expect(page.getByRole('link', { name: 'Ir al resumen académico' })).toHaveAttribute('href', '/academia/dashboard');
  });

  for (const [nombre, sufijo] of [
    ['en la consulta', '?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'],
    ['en el fragmento', '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'],
  ] as const) {
    test(`enlace vencido informado por Supabase (${nombre})`, async ({ page }) => {
      await page.goto(`reset-password${sufijo}`);
      await expect(page.getByRole('heading', INVALIDO)).toBeVisible();
      await expect(page.locator('input[type="password"]')).toHaveCount(0);
    });
  }

  test('enlace vencido con una sesión ordinaria abierta: sigue siendo inválido', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.goto('reset-password?error=access_denied&error_code=otp_expired');
    await expect(page.getByRole('heading', INVALIDO)).toBeVisible();
  });

  test('código vencido al canjearlo', async ({ page }) => {
    const { enlace, codigo } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await page.request.get(`${MOCK_URL}/__vencer-codigo?codigo=${encodeURIComponent(codigo)}`);
    await page.goto(enlace);
    await expect(page.getByRole('heading', INVALIDO)).toBeVisible();
  });

  test('enlace abierto en otro navegador (sin verificador PKCE)', async ({ page, context }) => {
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await context.clearCookies();
    await page.goto(enlace);
    await expect(page.getByRole('heading', INVALIDO)).toBeVisible();
  });

  test('fallo de comunicación al canjear el código: no se declara vencido', async ({ page }) => {
    await page.route(CANJE, (route) => route.abort());
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await page.goto(enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo validar el enlace' })).toBeVisible();
    await expect(page.getByRole('heading', INVALIDO)).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Solicitar un nuevo enlace' })).toBeVisible();
  });

  test('fallo transitorio al verificar la sesión: reintento', async ({ page }) => {
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await page.goto(enlace);
    await expect(page.getByRole('heading', FORMULARIO)).toBeVisible();

    const USUARIO = /127\.0\.0\.1:54329\/auth\/v1\/user/;
    await page.route(USUARIO, (route) => route.abort());
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo verificar el enlace' })).toBeVisible();
    await page.unroute(USUARIO);
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.getByRole('heading', FORMULARIO)).toBeVisible();
  });
});

test.describe('AC-01 §3 · Contraseñas fuera de la URL', () => {
  for (const ruta of ['login', 'register', 'forgot-password']) {
    test(`${ruta}: el formulario declara method="post"`, async ({ page }) => {
      await page.goto(ruta);
      await expect(page.locator('main form')).toHaveAttribute('method', 'post');
    });
  }

  test('reset-password: el formulario declara method="post"', async ({ page }) => {
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await page.goto(enlace);
    await expect(page.locator('main form')).toHaveAttribute('method', 'post');
  });

  test('login sin hidratación: no hay formulario que pueda enviar la contraseña', async ({ page }) => {
    // /login usa useSearchParams: Next lo renderiza sólo en el navegador,
    // así que sin hidratación no existe el campo de contraseña.
    await page.route(/\/academia\/_next\/static\/chunks\//, (route) => route.abort());
    await page.goto('login');
    await expect(page.getByRole('main')).toBeAttached();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test('register sin hidratación: el envío nativo no expone la contraseña en la URL', async ({ page }) => {
    // Los fragmentos de JavaScript de la aplicación no llegan: no hay hidratación.
    await page.route(/\/academia\/_next\/static\/chunks\//, (route) => route.abort());
    await page.goto('register');
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill('nadie@prueba.test');
    await page.getByLabel('Contraseña', { exact: true }).fill('secreto-en-la-url');
    await page.getByLabel('Confirmar contraseña').fill('secreto-en-la-url');
    const enviar = page.locator('main button[type="submit"]');
    // Sin hidratación el botón permanece deshabilitado e Intro no envía.
    await expect(enviar).toBeDisabled();
    await page.getByLabel('Contraseña', { exact: true }).press('Enter');
    await page.waitForTimeout(500);
    expect(page.url()).not.toContain('secreto');

    // Aun forzando el envío nativo, la contraseña viaja en el cuerpo POST.
    const solicitud = page.waitForRequest((r) => r.method() === 'POST' && r.url().includes('/academia/register'));
    await enviar.evaluate((boton) => boton.removeAttribute('disabled'));
    await enviar.click();
    const enviada = await solicitud;
    expect(enviada.url()).not.toContain('secreto');
    expect(enviada.postData() ?? '').toContain('secreto-en-la-url');
    expect(page.url()).not.toContain('secreto');
  });
});

test.describe('AC-01 §3 · Sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('login: sin JavaScript no hay campo de contraseña', async ({ page }) => {
    await page.goto('login');
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test('register: Intro no envía y la contraseña no llega a la URL', async ({ page }) => {
    await page.goto('register');
    await expect(page.locator('main form')).toHaveAttribute('method', 'post');
    await page.getByLabel('Contraseña', { exact: true }).fill('secreto-en-la-url');
    await page.getByLabel('Contraseña', { exact: true }).press('Enter');
    await page.waitForTimeout(500);
    expect(page.url()).not.toContain('secreto');
  });

  test('reset-password: sin JavaScript no se muestra el formulario', async ({ page }) => {
    await page.goto('reset-password');
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });
});

test.describe('AC-01 §4 · Contacto institucional', () => {
  for (const [cuenta, ruta] of [
    [CUENTAS.suspendida, 'account-suspended'],
    [CUENTAS.inactiva, 'account-inactive'],
  ] as const) {
    test(`${ruta}: contacto@meriadock.org.mx`, async ({ page }) => {
      await enviarAcceso(page, cuenta);
      await page.waitForURL(new RegExp(`/academia/${ruta}$`));
      const enlace = page.getByRole('main').getByRole('link', { name: 'contacto@meriadock.org.mx' });
      await expect(enlace).toHaveAttribute('href', 'mailto:contacto@meriadock.org.mx');
      await expect(page.getByText('admin@meriadock.org.mx')).toHaveCount(0);
    });
  }
});
