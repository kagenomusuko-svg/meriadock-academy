import type { Page } from '@playwright/test';
import { comprobarResultado } from '../src/lib/formation/calificacion';
import { CUENTAS, MOCK_URL, correoUnico, expect, login, test } from './fixtures';

/**
 * Fase 05 · Ampliación correctiva 02.
 *
 * - I. Retroalimentación parcial: los aciertos informados no superan
 *   `correct_count` y los errores informados no superan las respuestas no
 *   acertadas (validador compartido y recorrido completo por la ruta).
 * - II. Historial frente a envío actual: el estado del encabezado y el
 *   historial se presentan como derivados de los intentos registrados; el
 *   resultado o aviso del formulario, como el del envío actual.
 * - III. Control editorial y rutas internas del corpus ocultos en la
 *   presentación, con el contenido, las notas, los enlaces y las consignas
 *   conservados (Markdown ficticio).
 */

// ---------------------------------------------------------------------------
const base = { attempt_number: 1, score: 50, correct_count: 2, total_questions: 4, passed: false };
const item = (id: string, correct: boolean) => ({ id, correct, selected: 'a', explanation: null });

test.describe('I · Retroalimentación parcial (validador compartido)', () => {
  test('parcial válida, en el límite y vacía: resultado comprobado', () => {
    expect(comprobarResultado({ ...base, feedback: [item('q1', true), item('q3', false)] }).estado).toBe('valido');
    expect(comprobarResultado({ ...base, feedback: [item('q1', true), item('q2', true), item('q3', false)] }).estado).toBe('valido');
    expect(comprobarResultado({ ...base, feedback: [] }).estado).toBe('valido');
    expect(comprobarResultado({ ...base, feedback: [item('q1', true), item('q2', true), item('q3', false), item('q4', false)] }).estado).toBe('valido');
  });

  test('exceso de aciertos informados: no comprobable', () => {
    const r = comprobarResultado({ ...base, correct_count: 1, feedback: [item('q1', true), item('q2', true)] });
    expect(r).toEqual({ estado: 'inconsistente', motivo: 'feedback' });
  });

  test('exceso de errores informados: no comprobable', () => {
    const r = comprobarResultado({ ...base, correct_count: 3, score: 75, feedback: [item('q1', false), item('q2', false)] });
    expect(r).toEqual({ estado: 'inconsistente', motivo: 'feedback' });
  });

  test('retroalimentación completa contradictoria: no comprobable', () => {
    // Los mismos aciertos y errores que permitiría una parcial, pero con
    // todas las preguntas: el recuento debe coincidir.
    expect(comprobarResultado({ ...base, total_questions: 2, correct_count: 1, feedback: [item('q1', true), item('q2', true)] }).estado).toBe(
      'inconsistente',
    );
    expect(comprobarResultado({ ...base, total_questions: 2, correct_count: 1, feedback: [item('q1', false), item('q2', false)] }).estado).toBe(
      'inconsistente',
    );
  });

  test('se conservan las comprobaciones anteriores', () => {
    expect(comprobarResultado(null).estado).toBe('incompleto');
    expect(comprobarResultado({ ...base, passed: 'false' }).estado).toBe('inconsistente');
    expect(comprobarResultado({ ...base, correct_count: 5 }).estado).toBe('inconsistente');
    expect(comprobarResultado({ ...base, feedback: [item('q1', true), item('q1', true)] }).estado).toBe('inconsistente');
    expect(comprobarResultado({ ...base, feedback: [] }, 3).estado).toBe('inconsistente');
  });
});

// ---------------------------------------------------------------------------
async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

async function altaConSesion(page: Page, prefijo: string) {
  const email = correoUnico(`sesion-${prefijo}`);
  await page.goto('register');
  await page.getByLabel('Nombre').fill('Persona');
  await page.getByLabel('Apellido').fill('De Prueba');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  const crear = page.getByRole('button', { name: 'Crear cuenta' });
  await expect(crear).toBeEnabled();
  await crear.click();
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
  await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
  await page.waitForLoadState('networkidle');
  return email;
}

async function iniciarPrograma(page: Page, slug: string) {
  await irA(page, `formacion/${slug}`);
  const boton = page.getByRole('button', { name: 'Iniciar programa' });
  await expect(async () => {
    if (await boton.isVisible().catch(() => false)) await boton.click({ timeout: 1000 });
    await expect(page.getByText('Seguimiento académico del programa')).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 20_000 });
}

async function modo(page: Page, email: string, valor: string | null) {
  const r = await page.request.get(`${MOCK_URL}/__modo-de-calificacion?email=${encodeURIComponent(email)}&modo=${valor ?? ''}`);
  expect((await r.json()).ok).toBe(true);
}

const EVALUACION = 'formacion/programa-breve/sesion-1/evaluacion';
const HISTORIAL = (page: Page) => page.locator('section[aria-labelledby="intentos-titulo"]');
const RESUMEN = (page: Page) => page.locator('main [role="status"]');
const AVISO = (page: Page) => page.locator('main [role="alert"]');

async function preparar(page: Page, prefijo: string) {
  const email = await altaConSesion(page, prefijo);
  await iniciarPrograma(page, 'programa-breve');
  await irA(page, EVALUACION);
  const grupos = page.getByRole('radiogroup');
  await grupos.nth(0).locator('input[value="c"]').check();
  await grupos.nth(1).locator('input[value="d"]').check();
  return email;
}

async function enviar(page: Page) {
  const boton = page.getByRole('button', { name: /^Enviar/ });
  await expect(boton).toBeEnabled();
  const [respuesta] = await Promise.all([page.waitForResponse(/api\/formation\/assessment/), boton.click()]);
  return respuesta;
}

test.describe('I · Retroalimentación parcial por la ruta', () => {
  test('parcial válida se presenta; exceso de aciertos o de errores, no comprobable', async ({ page }) => {
    const email = await preparar(page, 'parcial');

    await modo(page, email, 'retro-parcial');
    const valida = await enviar(page);
    expect(valida.status()).toBe(200);
    const json = await valida.json();
    expect(json.feedback).toHaveLength(1);
    expect(json).toMatchObject({ correct_count: 2, total_questions: 2, passed: true });
    await expect(RESUMEN(page)).toContainText('2 de 2 respuestas correctas · 100 %');
    await expect(HISTORIAL(page)).toContainText('Intento 1');

    let intento = 1;
    for (const valor of ['retro-exceso-aciertos', 'retro-exceso-errores']) {
      await modo(page, email, valor);
      const r = await enviar(page);
      intento += 1;
      expect(r.status(), valor).toBe(502);
      expect(await r.json()).toMatchObject({ codigo: 'resultado-no-comprobable', registro: 'incierto' });
      await expect(AVISO(page)).toHaveAttribute('data-codigo', 'resultado-no-comprobable');
      await expect(RESUMEN(page)).toBeEmpty();
      await expect(page.locator('main')).not.toContainText('Todavía no se alcanza el criterio de aprobación');
      await expect(HISTORIAL(page)).toContainText(`Intento ${intento}`);
    }
  });
});

// ---------------------------------------------------------------------------
test.describe('II · Historial frente a envío actual', () => {
  test('intento anterior aprobado y envío sin resultado comprobable: cada estado, de su intento', async ({ page }) => {
    test.setTimeout(90_000);
    const email = await preparar(page, 'historial');
    let envios = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/formation/assessment')) envios += 1;
    });

    // Intento 1, aprobado y comprobado: es «este envío» en el historial.
    await enviar(page);
    await expect(RESUMEN(page).locator('[data-envio="actual"]')).toHaveText(/Resultado de este envío · Intento 1/i);
    await expect(HISTORIAL(page).locator('li[data-intento="1"]')).toHaveAttribute('aria-current', 'true');
    await expect(HISTORIAL(page).locator('li[data-intento="1"]')).toContainText('Este envío');
    const estado = page.locator('main header li').filter({ hasText: 'Estado en el historial' });
    await expect(estado).toContainText('Aprobada');

    let intento = 1;
    for (const [valor, desenlace] of [
      ['incompleta', 'respuesta incompleta'],
      ['inconsistente', 'resultado no comprobable'],
      ['sin-codigo', 'registro sin confirmar'],
    ] as const) {
      await modo(page, email, valor);
      await enviar(page);
      intento += 1;
      // El aviso es del envío actual y dice de dónde procede el estado.
      await expect(AVISO(page).locator('[data-envio="actual"]')).toHaveText(`Este envío: ${desenlace}.`);
      await expect(AVISO(page)).toContainText('no son el resultado de este envío');
      await expect(RESUMEN(page)).toBeEmpty();
      // El encabezado conserva el estado del historial, rotulado como tal.
      await expect(estado).toContainText('Aprobada');
      // El historial se actualiza (el intento quedó registrado), advierte que
      // ningún intento se identifica con el envío y no señala ninguno.
      await expect(HISTORIAL(page)).toContainText(`Intento ${intento}`);
      await expect(HISTORIAL(page).locator('[data-historial="envio-sin-confirmar"]')).toBeVisible();
      await expect(HISTORIAL(page).locator('li[aria-current]')).toHaveCount(0);
      await expect(HISTORIAL(page).getByText('Este envío', { exact: true })).toHaveCount(0);
      await page.waitForLoadState('networkidle');
      expect(envios, valor).toBe(intento);
    }

    // Un nuevo envío válido se identifica en el historial; la advertencia desaparece.
    await modo(page, email, null);
    await enviar(page);
    intento += 1;
    await expect(RESUMEN(page).locator('[data-envio="actual"]')).toHaveText(new RegExp(`Intento ${intento}$`));
    await expect(HISTORIAL(page).locator(`li[data-intento="${intento}"]`)).toHaveAttribute('aria-current', 'true');
    await expect(HISTORIAL(page).locator('li[aria-current]')).toHaveCount(1);
    await expect(HISTORIAL(page).locator('[data-historial="envio-sin-confirmar"]')).toHaveCount(0);
    expect(envios).toBe(intento);
  });

  test('fallo previo a la calificación: sin advertencia de registro', async ({ page }) => {
    await preparar(page, 'no-registrado');
    await page.route('**/api/formation/assessment', (r) =>
      r.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: 'Esta autoevaluación no está disponible.', codigo: 'no-disponible', registro: 'no-registrado' }) }),
    );
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(AVISO(page).locator('[data-envio="actual"]')).toHaveText('Este envío: intento no registrado.');
    await expect(AVISO(page)).not.toContainText('no son el resultado de este envío');
    await expect(HISTORIAL(page).locator('[data-historial="envio-sin-confirmar"]')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
test.describe('III · Control editorial y rutas internas', () => {
  test('se ocultan; contenido, notas, enlaces y consignas se conservan', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, 'formacion/programa-de-prueba-b/sesion-1/recurso/lecturas-03-propia-accesoprevio-md');
    const articulo = page.locator('article.lectura');
    await expect(articulo).toBeVisible();
    const texto = await articulo.innerText();
    for (const oculto of ['CONTROL-EDITORIAL-OCULTO', 'Control editorial', 'control editorial', 'corpus/', 'Paradigma/', '.md', 'Corpus doctrinal ficticio']) {
      expect(texto, oculto).not.toContain(oculto);
    }
    await expect(articulo.getByRole('heading', { name: 'Fuente', exact: true })).toHaveCount(0);
    for (const visible of ['NOTA-EDITORIAL-VISIBLE', 'prevalece la fuente canónica.', 'PASAJES-DE-LECTURA-VISIBLES', 'REFERENCIA-BIBLIOGRAFICA-VISIBLE', 'Fuente del texto: corpus del proyecto ficticio.']) {
      expect(texto, visible).toContain(visible);
    }
    await expect(articulo.getByRole('link', { name: 'https://ejemplo.test/corpus-ficticio' })).toHaveAttribute('href', 'https://ejemplo.test/corpus-ficticio');
    await expect(articulo.getByRole('heading', { name: 'Pasajes de control' })).toBeVisible();
    await expect(articulo.getByRole('heading', { name: 'Notas del capítulo' })).toBeVisible();
  });
});
