import { CUENTAS, expect, login, test } from './fixtures';

/**
 * Corrección O-03-04 (fase 04, apartado VIII): el resumen, el perfil y la
 * administración distinguen
 *   1. ausencia de sesión,
 *   2. fallo transitorio,
 *   3. cancelación al abandonar la página,
 *   4. cuenta suspendida,
 *   5. cuenta inactiva,
 *   6. persona autenticada sin autorización,
 * y una respuesta tardía de una pantalla abandonada no secuestra la
 * navegación posterior. Se ejecuta en Chromium, WebKit y Firefox.
 *
 * Las pruebas del resumen renderizado en el servidor (fase 04) están en
 * e2e/fase04-portal.spec.ts.
 */

const USUARIO = /127\.0\.0\.1:54329\/auth\/v1\/user/;
const ESTADO = /127\.0\.0\.1:54329\/rest\/v1\/rpc\/get_my_account_status/;

// Respuestas simuladas entre orígenes: cabeceras CORS del servicio.
const CORS = {
  'Access-Control-Allow-Origin': 'http://127.0.0.1:3100',
  'Access-Control-Allow-Credentials': 'true',
};

const FALLO = { level: 1, name: 'No se pudo comprobar el acceso' } as const;

test.describe('O-03-04 · Acceso a resumen, perfil y administración', () => {
  for (const ruta of ['dashboard', 'profile', 'admin', 'admin/users']) {
    test(`1. ${ruta}: sin sesión, al acceso`, async ({ page }) => {
      await page.goto(ruta);
      await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
    });
  }

  test('2. perfil: fallo de comunicación con Auth, sin redirigir; reintento', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.route(USUARIO, (route) => route.abort());
    await page.goto('profile');
    await expect(page.getByRole('heading', FALLO)).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'No fue posible comunicarse' })).toContainText(
      'Tu sesión no se cerró',
    );
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/profile$/);
    await page.unroute(USUARIO);
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.getByRole('heading', { level: 1, name: /perfil/i })).toBeVisible();
    await expect(page.getByRole('heading', FALLO)).toHaveCount(0);
  });

  test('2. administración: error al consultar el estado de la cuenta, sin redirigir', async ({ page }) => {
    await login(page, CUENTAS.admin);
    await page.route(ESTADO, (route) => route.fulfill({ status: 500, headers: CORS, json: { message: 'Error simulado' } }));
    await page.goto('admin');
    await expect(page.getByRole('heading', FALLO)).toBeVisible();
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/admin$/);
    await page.unroute(ESTADO);
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.getByRole('heading', FALLO)).toHaveCount(0);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/admin$/);
  });

  test('3. perfil: salir mientras se comprueba la sesión no redirige al acceso', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    // La comprobación queda pendiente y se cancela al salir de la página.
    await page.route(USUARIO, async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.abort().catch(() => undefined);
    });
    await page.goto('profile', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Comprobando el acceso…')).toBeVisible();
    await page.unroute(USUARIO);
    await page.goto('formacion');
    await page.waitForTimeout(2500);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/formacion$/);
  });

  test('3. una respuesta tardía de una página abandonada no secuestra la navegación', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    // El estado de la cuenta llega tarde y, de atenderse, redirigiría al
    // aviso de cuenta suspendida.
    await page.route(ESTADO, async (route) => {
      await new Promise((r) => setTimeout(r, 2000));
      await route.fulfill({ headers: CORS, json: [{ id: 'x', status: 'suspended' }] }).catch(() => undefined);
    });
    await page.goto('admin/audit');
    await expect(page.getByText('Comprobando el acceso…')).toBeVisible();
    // Navegación de cliente a otra página del portal mientras espera.
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('link', { name: 'Formación' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/formacion$/);
    await page.unroute(ESTADO);
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/formacion$/);
  });

  for (const [cuenta, destino] of [
    [CUENTAS.suspendida, 'account-suspended'],
    [CUENTAS.inactiva, 'account-inactive'],
  ] as const) {
    const numero = destino === 'account-suspended' ? 4 : 5;
    test(`${numero}. cuenta ${destino.replace('account-', '')}: resumen, perfil y administración la redirigen`, async ({ page }) => {
      await page.goto('login');
      await page.getByLabel('Correo electrónico').fill(cuenta.email);
      await page.getByLabel('Contraseña', { exact: true }).fill(cuenta.password);
      await page.getByRole('button', { name: 'Entrar al portal' }).click();
      await page.waitForURL(new RegExp(`/instituto-politecnico-meriadock/${destino}$`));
      for (const ruta of ['dashboard', 'profile', 'admin']) {
        await page.goto(ruta);
        await page.waitForURL(new RegExp(`/instituto-politecnico-meriadock/${destino}$`));
        // La redirección de cliente termina de cargar antes de la siguiente
        // navegación (WebKit interrumpió una vez el `goto` con «internal error»).
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await page.waitForLoadState('networkidle');
      }
    });
  }

  for (const ruta of ['admin', 'admin/users', 'admin/roles', 'admin/scopes']) {
    test(`6. ${ruta}: sin autorización, aviso explícito sin redirigir`, async ({ page }) => {
      await login(page, CUENTAS.estudiante);
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1, name: 'Acceso no autorizado' })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Ir al resumen académico' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/dashboard');
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(new RegExp(`/instituto-politecnico-meriadock/${ruta}$`));
      await expect(page.locator('table')).toHaveCount(0);
    });
  }
});
