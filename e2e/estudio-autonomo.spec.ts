import type { Page } from '@playwright/test';
import { test, expect, login, correoUnico, esperarHidratacion, expectNoHorizontalOverflow, CUENTAS } from './fixtures';
import { denominacionDelPrograma } from '../src/lib/certificates/denominacion';
import { separarSeccionesPlegadas } from '../src/lib/formation/secciones';

/**
 * Programas de estudio autónomo (docs/ALTA_DE_NUEVOS_CURSOS.md §8 bis): sin
 * autoevaluaciones y con `is_required = false`. La sesión se completa con el
 * recorrido; el programa avisa antes de inscribirse que no acredita ni emite
 * constancia, y completar todas las sesiones no acredita ni certifica.
 */
const PROGRAMA = 'formacion/curso-autonomo';
const AVISO = 'Estudio autónomo. No acredita competencias ni emite constancia.';
const panel = (page: Page, id: string) => page.locator(`#panel-${id}`);

async function ir(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

async function alta(page: Page) {
  await page.goto('register');
  await esperarHidratacion(page, 'main form');
  await page.getByLabel('Nombre').fill('Persona');
  await page.getByLabel('Apellido').fill('Ficticia');
  await page.getByLabel('Correo electrónico').fill(correoUnico('sesion-autonomo'));
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.waitForURL(/\/academia\/dashboard\?registro=1/);
  await page.waitForLoadState('networkidle');
}

test.describe('Estudio autónomo', () => {
  test('avisa antes de iniciar, completa por recorrido y no acredita', async ({ page }) => {
    await alta(page);
    await ir(page, PROGRAMA);
    await expect(panel(page, 'resumen')).toContainText(AVISO);
    await expect(panel(page, 'resumen')).not.toContainText('autoevaluaciones');
    await esperarHidratacion(page, 'main button');
    await page.getByRole('button', { name: 'Iniciar programa' }).click();
    await expect(page.getByText('Seguimiento académico del programa')).toBeVisible();
    await expect(panel(page, 'resumen')).toContainText(AVISO);
    await expect(panel(page, 'resumen')).not.toContainText('Acreditación del programa');

    for (const n of [1, 2]) {
      await ir(page, `${PROGRAMA}/sesion-${n}`);
      await expect(page.locator('main')).toContainText('La sesión se completa al registrar el recorrido.');
      await esperarHidratacion(page, 'main button');
      await page.getByRole('button', { name: 'Registrar el recorrido de la sesión' }).click();
      await expect(page.getByText('Recorrido de la sesión registrado')).toBeVisible();
      await ir(page, PROGRAMA);
      await expect(page.locator('main header')).toContainText(`${n} de 2 sesiones completadas`);
    }
    await expect(page.locator('main header')).toContainText('En curso');
    await expect(page.locator('main header')).not.toContainText('Acreditado');
    await esperarHidratacion(page, '[role="tab"]');
    await page.getByRole('tab', { name: 'Certificado' }).click();
    await expect(panel(page, 'certificado')).toContainText('Este programa no emite certificado');
    await expect(panel(page, 'certificado').getByRole('link')).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
  });

  test('pliega el material diferido y la respuesta comentada', async ({ page }) => {
    await alta(page);
    await ir(page, PROGRAMA);
    await esperarHidratacion(page, 'main button');
    await page.getByRole('button', { name: 'Iniciar programa' }).click();
    await expect(page.getByText('Seguimiento académico del programa')).toBeVisible();
    await ir(page, `${PROGRAMA}/sesion-1/recurso/02-ejercicio-md`);
    await expect(page.getByText('CONSIGNA-VISIBLE')).toBeVisible();
    for (const [rotulo, texto] of [
      ['Mostrar el material que se abre después', 'MATERIAL-DIFERIDO'],
      ['Mostrar la respuesta comentada', 'RESPUESTA-DIFERIDA'],
    ]) {
      await expect(page.getByText(texto)).toBeHidden();
      await page.getByText(rotulo, { exact: true }).click();
      await expect(page.getByText(texto)).toBeVisible();
    }
  });

  test('un programa con requisitos no muestra el aviso', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await ir(page, 'formacion/programa-restringido');
    await expect(panel(page, 'resumen')).toBeVisible();
    await expect(page.locator('main')).not.toContainText('No acredita competencias');
  });
});

test.describe('Denominación del programa y secciones plegadas', () => {
  test('el certificado nombra el tipo registrado y conserva la redacción vigente', () => {
    expect(denominacionDelPrograma('Curso en Prueba')).toEqual({ formula: 'el Curso en', nombre: 'Prueba' });
    expect(denominacionDelPrograma('Taller de Prueba')).toEqual({ formula: 'el Taller de', nombre: 'Prueba' });
    expect(denominacionDelPrograma('Certificación en Prueba')).toEqual({ formula: 'la Certificación en', nombre: 'Prueba' });
    for (const titulo of ['Diplomado en Prueba', 'Autodeterminación Causal', 'Curso'])
      expect(denominacionDelPrograma(titulo)).toEqual({ formula: 'el Diplomado en', nombre: titulo });
  });

  test('sin secciones diferidas el recurso no cambia', () => {
    const texto = '## Uno\n\nTexto.\n\n---\n\n### Respuesta comentada\n\nOtro.\n';
    expect(separarSeccionesPlegadas(texto)).toEqual({ cuerpo: texto, plegadas: [] });
  });
});
