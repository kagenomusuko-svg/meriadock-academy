import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, enviarAcceso, login, paginaEstable, solicitarEnlace, CUENTAS } from './fixtures';

/**
 * Capturas de la ampliación correctiva 01 de la fase 03: sólo las pantallas
 * cuyo texto o estado cambió (avisos del acceso, estados del enlace de
 * recuperación, contacto de los avisos de cuenta y aviso de cierre
 * fallido). Las 48 capturas de la fase 03 no se repiten. Se generan con
 * CAPTURAS=03-ac01, con cuentas ficticias del simulador (D-03).
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-03-ac01');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];

/** Marca como vencida la sesión guardada en la cookie del navegador. */
async function vencerSesionGuardada(page: Page) {
  await page.evaluate(() => {
    const cookies = Object.fromEntries(
      document.cookie.split('; ').map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]),
    );
    const nombre = Object.keys(cookies).find((n) => /^sb-.+-auth-token$/.test(n))!;
    const sesion = JSON.parse(decodeURIComponent(cookies[nombre]));
    sesion.expires_at = Math.floor(Date.now() / 1000) - 120;
    document.cookie = `${nombre}=${encodeURIComponent(JSON.stringify(sesion))}; path=/; max-age=31536000; samesite=lax`;
  });
}

test.describe('Capturas — fase 03, ampliación correctiva 01', () => {
  test.skip(process.env.CAPTURAS !== '03-ac01', 'Sólo con CAPTURAS=03-ac01');

  test.beforeEach(({}, info) => {
    test.skip(!PROYECTOS.includes(info.project.name), 'Viewport no incluido en las capturas');
  });

  async function capturar(page: Page, nombre: string, proyecto: string) {
    await paginaEstable(page);
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(DESTINO, `${proyecto}-${nombre}.png`), fullPage: true });
  }

  test('avisos del acceso', async ({ page }, info) => {
    await page.goto('login?registro=confirmar');
    await expect(page.getByText('Solicitud de registro recibida')).toBeVisible();
    await capturar(page, '01-acceso-registro-por-confirmar', info.project.name);
    await page.goto('login?registro=1&perfil=pendiente');
    await expect(page.getByText(/No fue posible confirmar que tu nombre/)).toBeVisible();
    await capturar(page, '02-acceso-perfil-sin-confirmar', info.project.name);
    await page.goto('login?sesion=cierre-sin-confirmar');
    await expect(page.getByText('Sesión cerrada en este dispositivo')).toBeVisible();
    await capturar(page, '03-acceso-cierre-sin-confirmar', info.project.name);
  });

  test('estados del enlace de recuperación', async ({ page }, info) => {
    await page.goto('reset-password');
    await expect(page.getByRole('heading', { level: 1, name: 'Enlace no válido' })).toBeVisible();
    await capturar(page, '04-restablecer-enlace-no-valido', info.project.name);

    await page.route(/127\.0\.0\.1:54329\/auth\/v1\/token\?grant_type=pkce/, (route) => route.abort());
    await page.goto((await solicitarEnlace(page, CUENTAS.estudiante.email)).enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo validar el enlace' })).toBeVisible();
    await capturar(page, '05-restablecer-fallo-en-canje', info.project.name);
    await page.unroute(/127\.0\.0\.1:54329\/auth\/v1\/token\?grant_type=pkce/);

    await page.goto((await solicitarEnlace(page, CUENTAS.estudiante.email)).enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'Restablecer contraseña' })).toBeVisible();
    await page.route(/127\.0\.0\.1:54329\/auth\/v1\/user/, (route) => route.abort());
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo verificar el enlace' })).toBeVisible();
    await capturar(page, '06-restablecer-fallo-transitorio', info.project.name);
  });

  test('sesión ordinaria en el restablecimiento', async ({ page }, info) => {
    await login(page, CUENTAS.estudiante);
    await page.goto('reset-password');
    await expect(page.getByRole('heading', { level: 1, name: 'Esta página requiere un enlace de recuperación' })).toBeVisible();
    await capturar(page, '07-restablecer-sesion-ordinaria', info.project.name);
  });

  test('avisos de cuenta con el contacto institucional', async ({ page }, info) => {
    await page.goto('account-suspended');
    await capturar(page, '08-cuenta-suspendida', info.project.name);
    await page.goto('account-inactive');
    await capturar(page, '09-cuenta-inactiva', info.project.name);
  });

  test('cierre de sesión fallido con la sesión vigente', async ({ page }, info) => {
    test.setTimeout(150_000);
    await enviarAcceso(page, CUENTAS.suspendida);
    await page.waitForURL(/\/instituto-politecnico-meriadock\/account-suspended$/);
    await page.waitForLoadState('networkidle');
    await page.context().setOffline(true);
    await vencerSesionGuardada(page);
    await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible({ timeout: 60_000 });
    await capturar(page, '10-aviso-cuenta-cierre-fallido', info.project.name);

  });

  test('aviso de cierre fallido en el encabezado', async ({ page }, info) => {
    test.setTimeout(150_000);
    await login(page, CUENTAS.estudiante);
    await page.goto('verificar/0123456789abcdef0123456789abcdef');
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
    await page.waitForLoadState('networkidle');
    await page.context().setOffline(true);
    await vencerSesionGuardada(page);
    await page.getByRole('button', { name: /^Cuenta de / }).click();
    await page.locator('#menu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'No se pudo cerrar la sesión' })).toBeVisible({ timeout: 60_000 });
    await capturar(page, '11-encabezado-cierre-fallido', info.project.name);
  });
});
