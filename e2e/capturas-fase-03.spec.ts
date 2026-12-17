import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, paginaEstable, solicitarEnlace, CUENTAS } from './fixtures';

/**
 * Capturas de validación de la fase 03 (portada, acceso, registro,
 * recuperación, restablecimiento, avisos de cuenta y verificación). Sólo se
 * generan con CAPTURAS=03 y en los viewports de referencia. Usan cuentas y
 * certificados ficticios del servidor simulado: sin datos personales ni
 * académicos reales (D-03).
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-03');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];

test.describe('Capturas de validación — fase 03', () => {
  test.skip(process.env.CAPTURAS !== '03', 'Sólo con CAPTURAS=03');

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

  test('portada', async ({ page }, info) => {
    await page.goto('');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await capturar(page, '01-portada', info.project.name);
  });

  test('acceso', async ({ page }, info) => {
    await page.goto('login');
    await capturar(page, '02-acceso', info.project.name);
    await page.getByLabel('Correo electrónico').fill(CUENTAS.estudiante.email);
    await page.getByLabel('Contraseña', { exact: true }).fill('otra-clave');
    await page.getByRole('button', { name: 'Entrar al portal' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
    await capturar(page, '03-acceso-error', info.project.name);
    await page.goto('login?registro=1');
    await expect(page.getByText('Cuenta creada')).toBeVisible();
    await capturar(page, '04-acceso-cuenta-creada', info.project.name);
  });

  test('registro', async ({ page }, info) => {
    await page.goto('register');
    await capturar(page, '05-registro', info.project.name);
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill('persona@prueba.test');
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('distinta');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();
    await capturar(page, '06-registro-validacion', info.project.name);
  });

  test('recuperación y restablecimiento', async ({ page }, info) => {
    await page.goto('forgot-password');
    await capturar(page, '07-recuperacion', info.project.name);
    await page.getByLabel('Correo electrónico').fill('persona@prueba.test');
    await page.getByRole('button', { name: 'Enviar enlace de recuperación' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Revisa tu correo' })).toBeVisible();
    await capturar(page, '08-recuperacion-enviada', info.project.name);
    await page.goto('reset-password');
    await expect(page.getByRole('heading', { level: 1, name: 'Enlace no válido' })).toBeVisible();
    await capturar(page, '09-restablecer-enlace-no-valido', info.project.name);
    // Ampliación correctiva 01: el formulario requiere el enlace de recuperación.
    await page.goto((await solicitarEnlace(page, CUENTAS.estudiante.email)).enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'Restablecer contraseña' })).toBeVisible();
    await capturar(page, '10-restablecer', info.project.name);
  });

  test('avisos de cuenta', async ({ page }, info) => {
    await page.goto('account-suspended');
    await capturar(page, '11-cuenta-suspendida', info.project.name);
    await page.goto('account-inactive');
    await capturar(page, '12-cuenta-inactiva', info.project.name);
  });

  test('verificación pública', async ({ page }, info) => {
    await page.goto('verificar/0123456789abcdef0123456789abcdef');
    await capturar(page, '13-verificar-vigente', info.project.name);
    await page.goto('verificar/fedcba9876543210fedcba9876543210');
    await capturar(page, '14-verificar-revocado', info.project.name);
    await page.goto('verificar/no-es-un-codigo');
    await capturar(page, '15-verificar-no-valido', info.project.name);
    await page.goto('verificar-certificado/token-de-prueba');
    await capturar(page, '16-verificar-certificado', info.project.name);
  });
});
