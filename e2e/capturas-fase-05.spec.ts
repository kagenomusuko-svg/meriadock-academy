import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, login, enviarAcceso, correoUnico, CUENTAS } from './fixtures';

/**
 * Capturas de la fase 05 (Formación: catálogo y programas, seguimiento del
 * programa, sesiones, lecturas, actividades, trabajo privado,
 * autoevaluaciones, certificados y estados vacíos, restringidos y de
 * error). Se generan con CAPTURAS=05 en móvil (412), tableta (768) y
 * escritorio (1440), sólo con cuentas, datos y Markdown ficticios del
 * simulador (D-03). Las capturas de fases anteriores no se tocan.
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-05');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];
const A = 'formacion/programa-de-prueba-a';
const S1 = `${A}/sesion-1`;

test.describe('Capturas — fase 05', () => {
  test.skip(process.env.CAPTURAS !== '05', 'Sólo con CAPTURAS=05');

  test.beforeEach(({}, info) => {
    test.skip(!PROYECTOS.includes(info.project.name), 'Viewport no incluido en las capturas');
  });

  async function capturar(page: Page, nombre: string, proyecto: string) {
    await page.waitForLoadState('networkidle');
    // Como paginaEstable, sin exigir envíos habilitados: el de la
    // autoevaluación se habilita al responder todas las preguntas.
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
    });
    await page.waitForFunction(() => window.scrollY === 0);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(DESTINO, `${proyecto}-${nombre}.png`), fullPage: true });
  }

  async function ir(page: Page, ruta: string) {
    await page.goto(ruta);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }

  async function alta(page: Page, prefijo: string) {
    await page.goto('register');
    await page.getByLabel('Nombre').fill('Ana');
    await page.getByLabel('Apellido').fill('Ficticia');
    await page.getByLabel('Correo electrónico').fill(correoUnico(`sesion-${prefijo}`));
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('clave-segura');
    const crear = page.getByRole('button', { name: 'Crear cuenta' });
    await expect(crear).toBeEnabled();
    await crear.click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
    await page.waitForLoadState('networkidle');
  }

  async function iniciar(page: Page, slug: string) {
    await ir(page, `formacion/${slug}`);
    const boton = page.getByRole('button', { name: 'Iniciar programa' });
    await expect(async () => {
      if (await boton.isVisible().catch(() => false)) await boton.click({ timeout: 1000 });
      await expect(page.getByText('Seguimiento académico del programa')).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });
  }

  test('catálogo y programas', async ({ page, context }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.avance);
    await ir(page, 'formacion');
    await capturar(page, '01-formacion-catalogo-y-mis-programas', p);

    await context.clearCookies();
    await login(page, CUENTAS.estudiante);
    await ir(page, 'formacion');
    await capturar(page, '02-formacion-sin-inscripciones', p);

    await context.clearCookies();
    await login(page, CUENTAS.errorIndicadores);
    await ir(page, 'formacion');
    await expect(page.getByText('No se pudo consultar tus programas.')).toBeVisible();
    await capturar(page, '03-formacion-error-de-consulta', p);
  });

  test('presentación y seguimiento del programa', async ({ page, context }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.avance);
    await ir(page, A);
    await capturar(page, '04-programa-resumen', p);
    await page.getByRole('tab', { name: 'Presentación' }).click();
    await capturar(page, '05-programa-presentacion', p);
    await page.getByRole('tab', { name: 'Sesiones' }).click();
    await capturar(page, '06-programa-sesiones', p);
    await page.getByRole('tab', { name: 'Certificado' }).click();
    await capturar(page, '07-programa-certificado-vacio', p);

    await context.clearCookies();
    await login(page, CUENTAS.acreditado);
    await ir(page, A);
    await capturar(page, '08-programa-acreditado', p);
    await page.getByRole('tab', { name: 'Certificado' }).click();
    await capturar(page, '09-programa-acreditado-certificados', p);

    await context.clearCookies();
    await login(page, CUENTAS.estudiante);
    await ir(page, 'formacion/programa-de-prueba-b?aviso=inscripcion');
    await capturar(page, '10-programa-sin-inscripcion', p);
  });

  test('acceso restringido rechazado', async ({ page }, info) => {
    await alta(page, 'captura-restringido');
    await ir(page, 'formacion/programa-restringido');
    const boton = page.getByRole('button', { name: 'Iniciar programa' });
    const alerta = page.locator('main [role="alert"]');
    await expect(async () => {
      if (await boton.isEnabled().catch(() => false)) await boton.click({ timeout: 1000 });
      await expect(alerta).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });
    await capturar(page, '11-programa-restringido-rechazo', info.project.name);
  });

  test('sesión y recursos', async ({ page }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.avance);
    await ir(page, S1);
    await capturar(page, '12-sesion', p);
    await ir(page, `${S1}/recurso/01-proposito-md`);
    await capturar(page, '13-contenido', p);
    await ir(page, `${S1}/recurso/03-lecturas-01-externa-md`);
    await capturar(page, '14-lectura-externa', p);
    await ir(page, `${S1}/recurso/03-lecturas-02-propia-md`);
    await capturar(page, '15-lectura-propia', p);
    await ir(page, `${S1}/recurso/04-actividad-1-md`);
    await capturar(page, '16-actividad', p);
    await ir(page, `${S1}/recurso/05-herramienta-1-registro-de-prueba-md`);
    await capturar(page, '17-trabajo-privado', p);
    await ir(page, `${A}/presentacion/recurso/01-proposito-md`);
    await capturar(page, '18-presentacion-recurso', p);
    await ir(page, `${A}/sesion-2/evaluacion`);
    await capturar(page, '19-autoevaluacion', p);
  });

  test('autoevaluación con retroalimentación y fuente no disponible', async ({ page }, info) => {
    const p = info.project.name;
    await alta(page, 'captura-evaluacion');
    await iniciar(page, 'programa-breve');
    await ir(page, 'formacion/programa-breve/sesion-1/evaluacion');
    const grupos = page.getByRole('radiogroup');
    await grupos.nth(0).locator('input[value="c"]').check();
    await grupos.nth(1).locator('input[value="a"]').check();
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(page.locator('main [role="status"]')).toContainText('respuestas correctas');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText('Intento 1');
    await capturar(page, '20-autoevaluacion-retroalimentacion', p);

    await iniciar(page, 'programa-con-fallo');
    await ir(page, 'formacion/programa-con-fallo/sesion-1');
    await expect(page.locator('main [role="alert"]')).toBeVisible();
    await capturar(page, '21-sesion-fuente-no-disponible', p);
  });

  test('certificado y estados', async ({ page, context }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.acreditado);
    await page.goto('certificado/token-prueba-emitido');
    await expect(page.locator('.certificate-shell')).toBeVisible();
    await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r))))));
    await capturar(page, '22-certificado', p);

    await context.clearCookies();
    await login(page, CUENTAS.avance);
    await ir(page, `${A}/sesion-4`);
    await capturar(page, '23-estado-sesion-no-publicada', p);
    await ir(page, 'formacion/programa-inexistente');
    await capturar(page, '24-estado-programa-inexistente', p);

    await context.clearCookies();
    await enviarAcceso(page, CUENTAS.errorEstado);
    await page.waitForURL(/dashboard/);
    await ir(page, A);
    await capturar(page, '25-estado-acceso-no-comprobado', p);

    await context.clearCookies();
    await login(page, CUENTAS.errorIndicadores);
    await ir(page, S1);
    await capturar(page, '26-estado-error-de-inscripcion', p);
  });
});
