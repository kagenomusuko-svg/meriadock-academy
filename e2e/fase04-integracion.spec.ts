import type { Page } from '@playwright/test';
import {
  CUENTAS,
  abrirMenuYCerrar,
  cierresRegistrados,
  enviarAcceso,
  expect,
  login,
  sesionGuardada,
  solicitarEnlace,
  test,
} from './fixtures';

/**
 * Fase 04 — Ajuste de integración de redirecciones (registro y
 * restablecimiento de contraseña), contra el Supabase simulado.
 *
 * - Alta con sesión: se entra al resumen académico sin volver a pedir
 *   credenciales (las pruebas del alta están en
 *   ampliacion-correctiva-01.spec.ts, §2).
 * - Restablecimiento satisfactorio: se confirma, se concluye la
 *   recuperación y se cierra la sesión de recuperación con el tratamiento
 *   comprobado de la ampliación correctiva 01 antes de volver al acceso.
 * - La prueba de recuperación no se reutiliza al concluir el proceso y los
 *   cambios de sesión invalidan el estado obsoleto de la página.
 */

const LOGOUT = /127\.0\.0\.1:54329\/auth\/v1\/logout/;
const RENOVACION = /127\.0\.0\.1:54329\/auth\/v1\/token\?grant_type=refresh_token/;
const CAMBIO = /127\.0\.0\.1:54329\/auth\/v1\/user/;
const FORMULARIO = { level: 1, name: 'Restablecer contraseña' } as const;
const INVALIDO = { level: 1, name: 'Enlace no válido' } as const;
const ACTUALIZADA = { level: 1, name: 'Contraseña actualizada' } as const;
const ORDINARIA = { level: 1, name: 'Esta página requiere un enlace de recuperación' } as const;

async function abrirFormulario(page: Page) {
  const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
  await page.goto(enlace);
  await expect(page.getByRole('heading', FORMULARIO)).toBeVisible();
  return { enlace, sesion: await sesionGuardada(page) };
}

async function cambiarContrasena(page: Page) {
  await page.getByLabel('Nueva contraseña').fill('nueva-clave');
  await page.getByLabel('Confirmar contraseña').fill('nueva-clave');
  await page.getByRole('button', { name: 'Restablecer contraseña' }).click();
}

async function marcasDeRecuperacion(page: Page) {
  return page.evaluate(() => ({
    recuperacion: sessionStorage.getItem('meriadock:sesion-de-recuperacion'),
    concluida: sessionStorage.getItem('meriadock:recuperacion-concluida'),
  }));
}

async function sinSesionGuardada(page: Page) {
  const cookies = await page.context().cookies();
  return !cookies.some((c) => /^sb-.+-auth-token$/.test(c.name) && c.value);
}

/**
 * auth-js reintenta la renovación fallida con esperas crecientes (~25 s);
 * con el reloj simulado se adelanta el tiempo hasta que aparece el aviso.
 */
async function esperarConReloj(page: Page, locator: ReturnType<Page['locator']>) {
  await expect(async () => {
    await page.clock.fastForward(4000);
    await expect(locator).toBeVisible({ timeout: 300 });
  }).toPass({ timeout: 30_000 });
}

/** Segunda pestaña del mismo navegador, sin salida a hosts externos. */
async function otraPestana(page: Page) {
  const otra = await page.context().newPage();
  await otra.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => route.abort());
  return otra;
}

test.describe('Fase 04 · Restablecimiento: conclusión de la recuperación', () => {
  test('cierre confirmado: se cierra la sesión de recuperación antes de volver al acceso', async ({ page }) => {
    const { sesion } = await abrirFormulario(page);
    await cambiarContrasena(page);
    await expect(page.getByRole('heading', ACTUALIZADA)).toBeVisible();
    await expect(page.getByText('La sesión de recuperación se cerró.', { exact: false })).toBeVisible();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/, { timeout: 10_000 });

    // El servidor recibió el cierre de esa sesión y no queda sesión guardada.
    expect(await cierresRegistrados(page, sesion)).toHaveLength(1);
    expect(await sinSesionGuardada(page)).toBe(true);
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
    expect((await marcasDeRecuperacion(page)).recuperacion).toBeNull();
  });

  test('cierre sin confirmar por el servidor: no se afirma un cierre remoto', async ({ page }) => {
    await abrirFormulario(page);
    await page.route(LOGOUT, (route) => route.fulfill({ status: 500, json: { code: 500, msg: 'Error simulado' } }));
    await cambiarContrasena(page);
    await expect(page.getByRole('heading', ACTUALIZADA)).toBeVisible();
    await expect(page.getByText(/se cerró en este dispositivo, pero el servicio no confirmó el cierre/)).toBeVisible();
    await expect(page.getByText('La sesión de recuperación se cerró.', { exact: false })).toHaveCount(0);
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login\?sesion=cierre-sin-confirmar$/, { timeout: 10_000 });
    await expect(page.getByText('Sesión cerrada en este dispositivo')).toBeVisible();
    expect(await sinSesionGuardada(page)).toBe(true);
  });

  test('sesión de recuperación aún vigente: se avisa, no se redirige y se puede reintentar', async ({ page }) => {
    // El reloj de la página avanza mientras se guarda la contraseña: el
    // token caduca y su renovación falla, así que auth-js conserva la
    // sesión (resultado «vigente» de src/lib/cerrar-sesion.ts).
    await page.clock.install();
    const { sesion } = await abrirFormulario(page);
    await page.route(RENOVACION, (route) => route.abort());
    await page.route(CAMBIO, async (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      const respuesta = await route.fetch();
      await page.clock.fastForward('02:00:00');
      await route.fulfill({ response: respuesta });
    });
    await cambiarContrasena(page);
    await expect(page.getByRole('heading', ACTUALIZADA)).toBeVisible();
    const aviso = page.getByRole('alert').filter({ hasText: 'La sesión de recuperación sigue abierta' });
    await esperarConReloj(page, aviso);
    await expect(page.getByText('La sesión de recuperación se cerró.', { exact: false })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Ir al acceso' })).toHaveCount(0);
    await page.clock.fastForward(5000);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/reset-password$/);
    expect(await cierresRegistrados(page, sesion)).toHaveLength(0);

    // La prueba de recuperación ya no habilita el formulario.
    expect(await marcasDeRecuperacion(page)).toEqual({ recuperacion: null, concluida: sesion });

    // Reintento con la conexión restablecida (tras la espera de auth-js
    // entre renovaciones fallidas).
    await page.unroute(RENOVACION);
    await page.clock.fastForward('01:05');
    await page.getByRole('button', { name: 'Cerrar la sesión de recuperación' }).click();
    await expect(page.getByText('La sesión de recuperación se cerró.', { exact: false })).toBeVisible();
    await page.clock.fastForward(3000);
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/, { timeout: 10_000 });
    expect(await cierresRegistrados(page, sesion)).toHaveLength(1);
  });

  test('una recuperación concluida no vuelve a habilitar el formulario aunque la sesión siga guardada', async ({ page }) => {
    await page.clock.install();
    const { sesion } = await abrirFormulario(page);
    await page.route(RENOVACION, (route) => route.abort());
    await page.route(CAMBIO, async (route) => {
      if (route.request().method() !== 'PUT') return route.fallback();
      const respuesta = await route.fetch();
      await page.clock.fastForward('02:00:00');
      await route.fulfill({ response: respuesta });
    });
    await cambiarContrasena(page);
    await esperarConReloj(page, page.getByRole('alert').filter({ hasText: 'La sesión de recuperación sigue abierta' }));
    expect((await marcasDeRecuperacion(page)).concluida).toBe(sesion);

    // Al recargar con la conexión restablecida, la sesión (con método
    // «recovery» en el token) ya no se trata como recuperación vigente.
    await page.unroute(RENOVACION);
    await page.reload();
    await expect(page.getByRole('heading', ORDINARIA)).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });

  test('la evidencia de recuperación no se reutiliza: enlace usado y acceso ordinario posterior', async ({ page }) => {
    const { enlace } = await abrirFormulario(page);
    await cambiarContrasena(page);
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/, { timeout: 10_000 });

    // El mismo enlace ya no sirve.
    await page.goto(enlace);
    await expect(page.getByRole('heading', INVALIDO)).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    // La página del enlace usado termina su actividad antes de la siguiente
    // navegación (WebKit interrumpió una vez el `goto` con «internal error»).
    await page.waitForLoadState('networkidle');

    // Un acceso ordinario posterior no hereda la recuperación.
    await login(page, CUENTAS.estudiante);
    await page.goto('reset-password');
    await expect(page.getByRole('heading', ORDINARIA)).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
  });
});

test.describe('Fase 04 · Restablecimiento: cambios de sesión en otra pestaña', () => {
  test('un cierre de sesión en otra pestaña invalida el formulario', async ({ page }) => {
    await abrirFormulario(page);
    await page.getByLabel('Nueva contraseña').fill('escrita-antes');

    const otra = await otraPestana(page);
    await otra.goto('dashboard');
    await expect(otra.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
    await abrirMenuYCerrar(otra);
    await otra.waitForURL(/\/instituto-politecnico-meriadock\/?$/);

    await expect(page.getByRole('heading', INVALIDO)).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await otra.close();
  });

  test('un acceso con otra sesión en otra pestaña sustituye el estado de recuperación', async ({ page }) => {
    await abrirFormulario(page);

    const otra = await otraPestana(page);
    await otra.goto('dashboard');
    await expect(otra.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
    await abrirMenuYCerrar(otra);
    await otra.waitForURL(/\/instituto-politecnico-meriadock\/?$/);
    await otra.goto('login');
    await enviarAcceso(otra, CUENTAS.estudiante);
    await otra.waitForURL(/\/instituto-politecnico-meriadock\/dashboard$/);

    await expect(page.getByRole('heading', ORDINARIA)).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveCount(0);
    await otra.close();
  });
});
