import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, login, paginaEstable, correoUnico, CUENTAS } from './fixtures';

/**
 * Capturas de la fase 04 (resumen académico, perfil y edición, estados
 * vacíos y de error, administración y avisos de acceso). Se generan con
 * CAPTURAS=04 en los viewports móvil (412), tableta (768) y escritorio
 * (1440), sólo con cuentas y datos ficticios del simulador (D-03,
 * e2e/mock-datos.mjs). Las capturas de fases anteriores no se tocan.
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-04');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];
const PERFIL = /127\.0\.0\.1:54329\/rest\/v1\/user_profiles/;
const USUARIO = /127\.0\.0\.1:54329\/auth\/v1\/user/;
const CORS = {
  'Access-Control-Allow-Origin': 'http://127.0.0.1:3100',
  'Access-Control-Allow-Credentials': 'true',
};

test.describe('Capturas — fase 04', () => {
  test.skip(process.env.CAPTURAS !== '04', 'Sólo con CAPTURAS=04');

  test.beforeEach(({}, info) => {
    test.skip(!PROYECTOS.includes(info.project.name), 'Viewport no incluido en las capturas');
  });

  async function capturar(page: Page, nombre: string, proyecto: string) {
    await page.waitForLoadState('networkidle');
    await paginaEstable(page);
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(DESTINO, `${proyecto}-${nombre}.png`), fullPage: true });
  }

  const RESUMEN = { level: 1, name: 'Resumen académico' } as const;

  test('resumen académico', async ({ page, context }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.estudiante);
    await expect(page.getByRole('heading', RESUMEN)).toBeVisible();
    await capturar(page, '01-resumen-sin-inscripciones', p);

    await context.clearCookies();
    await login(page, CUENTAS.avance);
    await expect(page.getByRole('heading', RESUMEN)).toBeVisible();
    await capturar(page, '02-resumen-avance-parcial', p);

    await context.clearCookies();
    await login(page, CUENTAS.acreditado);
    await expect(page.getByRole('heading', RESUMEN)).toBeVisible();
    await capturar(page, '03-resumen-programa-acreditado', p);

    await context.clearCookies();
    await login(page, CUENTAS.errorIndicadores);
    await expect(page.getByText('Parte de tu información no pudo consultarse.')).toBeVisible();
    await capturar(page, '04-resumen-error-de-consulta', p);

    await context.clearCookies();
    await login(page, CUENTAS.admin);
    await page.goto('dashboard?registro=1&perfil=pendiente');
    await expect(page.getByText('Cuenta creada')).toBeVisible();
    await capturar(page, '05-resumen-administracion-y-aviso-de-alta', p);
  });

  test('perfil y edición', async ({ page }, info) => {
    const p = info.project.name;
    // Alta ficticia en el simulador: su perfil admite edición persistente.
    await page.goto('register');
    await page.getByLabel('Nombre').fill('Ana');
    await page.getByLabel('Apellido').fill('Ficticia');
    await page.getByLabel('Correo electrónico').fill(correoUnico('sesion-captura-perfil'));
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('clave-segura');
    // El simulador inicia sesión en el alta de los correos «sesion-…».
    const crear = page.getByRole('button', { name: 'Crear cuenta' });
    await expect(crear).toBeEnabled();
    await crear.click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);

    await page.goto('profile');
    await expect(page.getByRole('heading', { level: 1, name: 'Mi perfil' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar datos' })).toBeVisible();
    await capturar(page, '06-perfil', p);

    await page.getByRole('button', { name: 'Editar datos' }).click();
    await page.getByLabel('Nombre mostrado').fill('Ana F.');
    await page.getByLabel('Puesto o cargo').fill('Persona participante');
    await capturar(page, '07-perfil-edicion', p);

    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('Perfil actualizado')).toBeVisible();
    await capturar(page, '08-perfil-guardado-y-comprobado', p);

    await page.getByRole('button', { name: 'Editar datos' }).click();
    await page.route(PERFIL, (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({ status: 403, headers: CORS, json: { code: '42501', message: 'permission denied' } })
        : route.fallback(),
    );
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByText('No se guardaron los cambios')).toBeVisible();
    await capturar(page, '09-perfil-edicion-rechazada', p);
    await page.unroute(PERFIL);

    await page.route(PERFIL, (route) =>
      route.request().method() === 'GET'
        ? route.fulfill({ status: 500, headers: CORS, json: { message: 'Error simulado' } })
        : route.fallback(),
    );
    await page.goto('profile');
    await expect(page.getByText('No se pudieron consultar tus datos registrados.')).toBeVisible();
    await capturar(page, '10-perfil-error-de-consulta', p);
  });

  test('administración y avisos de acceso', async ({ page, context }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.admin);
    await page.goto('admin');
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de administración' })).toBeVisible();
    await capturar(page, '11-administracion-panel', p);
    await page.goto('admin/users');
    await expect(page.getByRole('heading', { level: 1, name: 'Gestión de usuarios' })).toBeVisible();
    await capturar(page, '12-administracion-usuarios', p);

    await context.clearCookies();
    await login(page, CUENTAS.estudiante);
    await page.goto('admin/users');
    await expect(page.getByRole('heading', { level: 1, name: 'Acceso no autorizado' })).toBeVisible();
    await capturar(page, '13-acceso-no-autorizado', p);

    await page.route(USUARIO, (route) => route.abort());
    await page.goto('profile');
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo comprobar el acceso' })).toBeVisible();
    await capturar(page, '14-acceso-fallo-transitorio', p);
  });
});
