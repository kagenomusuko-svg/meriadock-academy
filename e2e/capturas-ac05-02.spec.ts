import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, login, correoUnico, CUENTAS, MOCK_URL } from './fixtures';

/**
 * Capturas complementarias de la fase 05, ampliación correctiva 02: estado
 * del historial frente al envío actual (intento anterior aprobado y envío sin
 * resultado comprobable; envío válido identificado en el historial),
 * retroalimentación parcial contradictoria y lectura con el control editorial
 * oculto. Se generan con CAPTURAS=05-AC02 en móvil (412), tableta (768) y
 * escritorio (1440), sólo con cuentas, datos y Markdown ficticios del
 * simulador (D-03). Las capturas anteriores no se tocan.
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-05-ac02');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];

test.describe('Capturas — fase 05, ampliación correctiva 02', () => {
  test.skip(process.env.CAPTURAS !== '05-AC02', 'Sólo con CAPTURAS=05-AC02');

  test.beforeEach(({}, info) => {
    test.skip(!PROYECTOS.includes(info.project.name), 'Viewport no incluido en las capturas');
  });

  async function capturar(page: Page, nombre: string, proyecto: string) {
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
    });
    await page.waitForFunction(() => window.scrollY === 0);
    await page.screenshot({ path: path.join(DESTINO, `${proyecto}-${nombre}.png`), fullPage: true });
  }

  async function ir(page: Page, ruta: string) {
    await page.goto(ruta);
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }

  test('autoevaluación: historial frente a envío actual', async ({ page }, info) => {
    test.setTimeout(90_000);
    const p = info.project.name;
    const email = correoUnico('sesion-capturas-ac05-02');
    await page.goto('register');
    await page.getByLabel('Nombre').fill('Ana');
    await page.getByLabel('Apellido').fill('Ficticia');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('clave-segura');
    const crear = page.getByRole('button', { name: 'Crear cuenta' });
    await expect(crear).toBeEnabled();
    await crear.click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
    await page.waitForLoadState('networkidle');

    await ir(page, 'formacion/programa-breve');
    const iniciar = page.getByRole('button', { name: 'Iniciar programa' });
    await expect(async () => {
      if (await iniciar.isVisible().catch(() => false)) await iniciar.click({ timeout: 1000 });
      await expect(page.getByText('Seguimiento académico del programa')).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });

    await ir(page, 'formacion/programa-breve/sesion-1/evaluacion');
    const grupos = page.getByRole('radiogroup');
    await grupos.nth(0).locator('input[value="c"]').check();
    await grupos.nth(1).locator('input[value="d"]').check();
    const historial = page.locator('section[aria-labelledby="intentos-titulo"]');
    const aviso = page.locator('main [role="alert"]');
    const modo = (valor: string) => page.request.get(`${MOCK_URL}/__modo-de-calificacion?email=${encodeURIComponent(email)}&modo=${valor}`);

    // Intento 1, aprobado y comprobado.
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(historial.locator('li[data-intento="1"][aria-current="true"]')).toBeVisible();

    for (const [valor, codigo, nombre] of [
      ['incompleta', 'respuesta-incompleta', '01-historial-aprobado-envio-incompleto'],
      ['sin-codigo', 'registro-incierto', '02-historial-aprobado-envio-sin-confirmar'],
      ['retro-exceso-aciertos', 'resultado-no-comprobable', '03-retroalimentacion-parcial-contradictoria'],
    ] as const) {
      await modo(valor);
      await page.getByRole('button', { name: /^Enviar/ }).click();
      await expect(aviso).toHaveAttribute('data-codigo', codigo);
      await expect(historial.locator('[data-historial="envio-sin-confirmar"]')).toBeVisible();
      await capturar(page, nombre, p);
    }

    // Envío válido: se identifica en el historial.
    await modo('');
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(historial.locator('li[data-intento="5"][aria-current="true"]')).toBeVisible();
    await capturar(page, '04-envio-valido-en-el-historial', p);
  });

  test('lectura con el control editorial oculto', async ({ page }, info) => {
    await login(page, CUENTAS.acreditado);
    await ir(page, 'formacion/programa-de-prueba-b/sesion-1/recurso/lecturas-03-propia-accesoprevio-md');
    await expect(page.locator('article.lectura')).not.toContainText('CONTROL-EDITORIAL-OCULTO');
    await capturar(page, '05-lectura-sin-control-editorial', info.project.name);
  });
});
