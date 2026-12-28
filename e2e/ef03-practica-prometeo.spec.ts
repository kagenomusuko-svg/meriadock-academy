import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, login, CUENTAS, expectNoHorizontalOverflow } from './fixtures';
import { esArchivoDePractica, separarSolucion } from '../src/lib/practica/contrato';

/**
 * Etapa funcional 01, EF-03 (D-57): práctica guiada con Prometeo, opción A del
 * estudio EF-02. Modelo M-1 (D-56): se prueba en las dos posiciones del
 * interruptor `ACADEMIA_PROMETEO_DIDACTICO`.
 * - Desactivado (servidor general, puerto 3100, como producción): la sesión
 *   es idéntica a la anterior y la práctica no existe.
 * - Activado (puerto 3101, misma compilación): la práctica aparece en su
 *   grupo, con el acceso a Prometeo de la cuenta y la solución plegada.
 * Las cookies de sesión no distinguen puertos: se entra por 3100.
 */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const CON_INTERRUPTOR = 'http://127.0.0.1:3101/instituto-politecnico-meriadock/';
const S1 = 'formacion/programa-de-prueba-a/sesion-1';
const PRACTICA = `${S1}/recurso/07-practica-prometeo-1-caso-ficticio-md`;

async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

async function revisar(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
  expect(await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze().then((r) => r.violations.map((v) => v.id))).toEqual([]);
  await expectNoHorizontalOverflow(page);
}

test.describe('EF-03 · contrato de la práctica', () => {
  test('identifica los archivos de práctica sólo por su marca', () => {
    expect(esArchivoDePractica('07_Practica_Prometeo_1_Caso.md')).toBe(true);
    expect(esArchivoDePractica('07_Práctica_Prometeo_2.md')).toBe(true);
    expect(esArchivoDePractica('07_practica-prometeo.md')).toBe(true);
    for (const nombre of ['04_Actividad_1.md', '05_Herramienta_1_Practica.md', '02_Prometeo.md', '11_Evaluacion.md'])
      expect(esArchivoDePractica(nombre)).toBe(false);
  });

  test('separa la solución comentada, que es la última sección', () => {
    const { practica, solucion } = separarSolucion('# Caso\n\nTexto.\n\n---\n\n## Solución comentada\n\nRazonamiento.\n');
    expect(practica).toBe('# Caso\n\nTexto.');
    expect(solucion).toBe('Razonamiento.');
    expect(separarSolucion('# Caso\n\nSin solución.')).toEqual({ practica: '# Caso\n\nSin solución.', solucion: null });
    expect(separarSolucion('# Caso\n\n### Solucion comentada\n').solucion).toBeNull();
  });
});

test.describe('EF-03 · interruptor desactivado (producción)', () => {
  test('la sesión no muestra la práctica y su dirección no existe', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, S1);
    await expect(page.getByRole('heading', { name: 'Actividades' })).toBeVisible();
    await expect(page.getByText('Práctica con Prometeo')).toHaveCount(0);
    await expect(page.getByText('Caso ficticio de prueba')).toHaveCount(0);
    await irA(page, PRACTICA);
    await expect(page.getByRole('heading', { name: 'No encontramos este recurso' })).toBeVisible();
  });
});

test.describe('EF-03 · interruptor activado', () => {
  test('con acceso: grupo propio, enlace a Prometeo y solución plegada', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, CON_INTERRUPTOR + S1);
    await expect(page.getByRole('heading', { name: 'Práctica con Prometeo' })).toBeVisible();
    await page.getByRole('link', { name: /Caso ficticio de prueba/ }).click();
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(new RegExp(`${PRACTICA}$`));

    await expect(page.getByRole('heading', { level: 1, name: 'Caso ficticio de prueba' })).toBeVisible();
    const abrir = page.getByRole('link', { name: 'Abrir Prometeo' });
    await expect(abrir).toHaveAttribute('href', /\/tecnologia\/Prometeo$/);
    await expect(page.getByText('no se envía al Instituto ni se califica')).toBeVisible();

    const solucion = page.getByText('La solución de prueba describe el grafo esperado');
    await expect(solucion).toBeHidden();
    await revisar(page);
    await page.getByText('Mostrar la solución comentada').click();
    await expect(solucion).toBeVisible();
    await revisar(page);
  });

  test('sin acceso: se estudia igual y se indica cómo pedirlo', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, CON_INTERRUPTOR + PRACTICA);
    await expect(page.getByRole('heading', { level: 1, name: 'Caso ficticio de prueba' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Abrir Prometeo' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Solicitar acceso por correo' })).toHaveAttribute('href', /^mailto:/);
    await expect(page.getByText('Mostrar la solución comentada')).toBeVisible();
    await revisar(page);
  });

  test('el recorrido secuencial pasa por la práctica después de las actividades', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, CON_INTERRUPTOR + `${S1}/recurso/04-actividad-1-md`);
    await expect(page.getByRole('navigation', { name: 'Navegación entre recursos de la sesión' }).getByRole('link', { name: /Caso ficticio de prueba/ })).toBeVisible();
  });
});
