import path from 'node:path';
import type { Page } from '@playwright/test';
import { test, expect, login, correoUnico, CUENTAS, MOCK_URL } from './fixtures';

/**
 * Capturas complementarias de la fase 05, ampliación correctiva 01:
 * tarjetas y encabezados de lecturas (AC05-03) y avisos de resultado no
 * comprobable o de registro sin confirmar (AC05-04). Se generan con
 * CAPTURAS=05-AC01 en móvil (412), tableta (768) y escritorio (1440), sólo
 * con cuentas, datos y Markdown ficticios del simulador (D-03). Las
 * capturas anteriores no se tocan.
 */
const DESTINO = path.join(__dirname, '..', 'docs', 'transformacion-visual', 'capturas-fase-05-ac01');
const PROYECTOS = ['movil-412', 'tableta-768', 'escritorio-1440'];
const B1 = 'formacion/programa-de-prueba-b/sesion-1';

test.describe('Capturas — fase 05, ampliación correctiva 01', () => {
  test.skip(process.env.CAPTURAS !== '05-AC01', 'Sólo con CAPTURAS=05-AC01');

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

  test('lecturas: tarjetas, encabezados y navegación', async ({ page }, info) => {
    const p = info.project.name;
    await login(page, CUENTAS.acreditado);
    await ir(page, B1);
    await capturar(page, '01-sesion-tarjetas', p);
    await ir(page, `${B1}/recurso/lecturas-01-obra-presentacion-md`);
    await capturar(page, '02-lectura-neutral', p);
    await ir(page, `${B1}/recurso/lecturas-02-autorexterno-practicacomoactividad-guia-md`);
    await capturar(page, '03-lectura-externa-recategorizada', p);
    await ir(page, `${B1}/recurso/lecturas-03-propia-accesoprevio-md`);
    await capturar(page, '04-lectura-propia', p);
    await ir(page, `${B1}/recurso/03-herramienta-1-mapa-ficticio-md`);
    await capturar(page, '05-herramienta-antes-de-la-autoevaluacion', p);
  });

  test('autoevaluación: respuesta incompleta y registro sin confirmar', async ({ page }, info) => {
    const p = info.project.name;
    const email = correoUnico('sesion-capturas-ac05');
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
    for (const [modo, codigo, nombre] of [
      ['incompleta', 'respuesta-incompleta', '06-autoevaluacion-respuesta-incompleta'],
      ['sin-codigo', 'registro-incierto', '07-autoevaluacion-registro-sin-confirmar'],
    ] as const) {
      await page.request.get(`${MOCK_URL}/__modo-de-calificacion?email=${encodeURIComponent(email)}&modo=${modo}`);
      await page.getByRole('button', { name: /^Enviar/ }).click();
      const aviso = page.locator('main [role="alert"]');
      await expect(aviso).toHaveAttribute('data-codigo', codigo);
      await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText('Intento');
      await capturar(page, nombre, p);
    }
  });
});
