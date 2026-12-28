import type { Page } from '@playwright/test';
import { CUENTAS, MOCK_URL, correoUnico, expect, expectNoHorizontalOverflow, login, test } from './fixtures';

/**
 * Fase 05 · Ampliación correctiva 01.
 *
 * - AC05-03: identidad de las lecturas (propias, externas y de identidad
 *   ambigua), categoría de las lecturas mal clasificadas, metadatos
 *   editoriales ocultos, un solo título de primer nivel y correspondencia
 *   entre tarjeta, encabezado y navegación. Markdown ficticio de
 *   e2e/contenido-simulado/programa-b/Sesion_01_Primera.
 * - AC05-04: integridad de la calificación con respuestas del servicio
 *   nulas, incompletas, incoherentes y válidas (modos del Supabase simulado,
 *   por cuenta dinámica). El intento se registra en el servicio y después
 *   se altera su respuesta.
 */

const B1 = 'formacion/programa-de-prueba-b/sesion-1';
const RECURSO = (slug: string) => `${B1}/recurso/${slug}`;

async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

// ---------------------------------------------------------------------------
test.describe('AC05-03 · Identidad de las lecturas y navegación', () => {
  test('tarjetas, categorías y orden de la sesión', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, B1);
    const main = page.locator('main');
    await expect(main.getByRole('heading', { level: 2 })).toHaveText(['Contenido', 'Lecturas', 'Trabajo privado', 'Evaluación', 'Cierre de la sesión']);
    const lecturas = main.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: 'Lecturas' }) });
    // La lectura que el clasificador tomaba por actividad aparece en «Lecturas».
    await expect(lecturas.getByRole('link')).toHaveText([
      /Concepto inaugural ficticio/,
      /Libro ficticio externo · Autor Externo Ficticio/,
      /Capítulo II, apartados I–III/,
    ]);
    const texto = await main.innerText();
    // Sin atribución incorrecta (la obra no se presenta como autor), sin
    // fechas del autor ni nombres técnicos.
    expect(texto).not.toMatch(/· Obra ficticia de la casa|1901|Practica Como Actividad|PracticaComoActividad|\.md\b|Acceso al texto/);
    // Herramienta numerada después de la autoevaluación: título de su
    // encabezado (con acentos), no del nombre del archivo.
    await expect(main.getByRole('link', { name: /Mapa ficticio de vínculos/ })).toBeVisible();
    expect(texto).not.toMatch(/Mapa ficticio\b(?! de vínculos)/);
    await expectNoHorizontalOverflow(page);
  });

  test('lectura de identidad ambigua: presentación neutral, sin atribución', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, RECURSO('lecturas-01-obra-presentacion-md'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Concepto inaugural ficticio');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    const articulo = page.locator('article.lectura');
    await expect(articulo).not.toContainText('Lectura 1 ·');
    // El título de primer nivel del cuerpo («Presentación») pasa a segundo nivel.
    await expect(articulo.getByRole('heading', { level: 2, name: 'Presentación' })).toBeVisible();
    await expect(page.locator('main')).not.toContainText('Obra ficticia de la casa ·');
  });

  test('lectura externa mal clasificada: obra · autor, metadatos ocultos y un solo h1', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, RECURSO('lecturas-02-autorexterno-practicacomoactividad-guia-md'));
    const h1 = page.getByRole('heading', { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText('Libro ficticio externo · La práctica como actividad — Guía de lectura');
    const articulo = page.locator('article.lectura');
    await expect(articulo).toBeVisible();
    for (const oculto of ['METADATO-ISBN-OCULTO', 'METADATO-EDICION-OCULTA', '1901', 'Lectura 2 ·']) {
      await expect(articulo).not.toContainText(oculto);
    }
    // Las indicaciones pedagógicas se conservan.
    await expect(articulo).toContainText('PREGUNTA-DE-LECTURA-VISIBLE');
    // El título de primer nivel del cuerpo pasa a segundo nivel.
    await expect(articulo.getByRole('heading', { level: 2, name: 'Lectura editorial del diplomado' })).toBeVisible();
  });

  test('lectura propia: título conceptual arriba, no una sección interna', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, RECURSO('lecturas-03-propia-accesoprevio-md'));
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Capítulo II, apartados I–III');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.locator('main')).not.toContainText('Miguel Hilario Olvera Aguilar');
    await expect(page.locator('main')).not.toContainText('Lectura 3 ·');
  });

  test('navegación: tarjeta, encabezado y enlaces coinciden; termina en la autoevaluación', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, B1);
    // Título de cada tarjeta de la sesión (nombre accesible del enlace).
    const tarjetas = page.locator('main a[href*="/recurso/"]');
    await expect(tarjetas).toHaveCount(5);
    const titulos = new Map<string, string>();
    for (const a of await tarjetas.all()) {
      titulos.set((await a.getAttribute('href'))!, (await a.locator('span.font-semibold').innerText()).trim());
    }

    await irA(page, RECURSO('01-proposito-md'));
    const nav = () => page.getByRole('navigation', { name: 'Navegación entre recursos de la sesión' });
    const visitados: string[] = [];
    let anterior: string | null = null;
    for (let i = 0; i < 8; i++) {
      const h1 = await page.getByRole('heading', { level: 1 }).innerText();
      const tarjeta = titulos.get(new URL(page.url()).pathname)!;
      // Encabezado = tarjeta; en las lecturas externas la tarjeta es
      // «obra · autor» y el encabezado «obra · título del fragmento».
      if (tarjeta !== h1) expect(h1.startsWith(`${tarjeta.split(' · ')[0]} · `), `${tarjeta} / ${h1}`).toBe(true);
      visitados.push(tarjeta);
      // Navegación = tarjeta.
      if (anterior) await expect(nav().getByRole('link', { name: /Anterior/ })).toContainText(anterior);
      anterior = tarjeta;
      const siguiente = nav().getByRole('link', { name: /Siguiente/ });
      if ((await siguiente.count()) === 0) break;
      if ((await siguiente.innerText()).includes('Autoevaluación de la sesión')) {
        visitados.push('→ Autoevaluación');
        break;
      }
      const destino = (await siguiente.getAttribute('href'))!;
      await expect(siguiente).toContainText(titulos.get(destino)!);
      await siguiente.click();
      await page.waitForURL((u) => u.pathname === destino);
      await page.waitForLoadState('networkidle');
    }
    expect(visitados).toEqual([
      'Propósito',
      'Concepto inaugural ficticio',
      'Libro ficticio externo · Autor Externo Ficticio',
      'Capítulo II, apartados I–III',
      'Mapa ficticio de vínculos',
      '→ Autoevaluación',
    ]);
  });
});

// ---------------------------------------------------------------------------
/** Alta dinámica con sesión (cuenta sólo de esta prueba). */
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

test.describe('AC05-04 · Integridad de la calificación', () => {
  test('respuestas nulas, incompletas e incoherentes no se presentan como calificación', async ({ page }) => {
    test.setTimeout(120_000);
    const email = await altaConSesion(page, 'calificacion');
    await iniciarPrograma(page, 'programa-breve');
    await irA(page, EVALUACION);

    // Cada envío sale una sola vez: ningún reenvío automático.
    let envios = 0;
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url().includes('/api/formation/assessment')) envios += 1;
    });

    const grupos = page.getByRole('radiogroup');
    await grupos.nth(0).locator('input[value="c"]').check();
    await grupos.nth(1).locator('input[value="d"]').check();

    const casos: Array<[string, string]> = [
      ['nula', 'respuesta-incompleta'],
      ['vacia', 'respuesta-incompleta'],
      ['incompleta', 'respuesta-incompleta'],
      ['aprobacion-nula', 'respuesta-incompleta'],
      ['inconsistente', 'resultado-no-comprobable'],
      ['tipos', 'resultado-no-comprobable'],
      ['retroalimentacion', 'resultado-no-comprobable'],
      ['sin-codigo', 'registro-incierto'],
    ];
    let intento = 0;
    for (const [valor, codigo] of casos) {
      await modo(page, email, valor);
      const enviar = page.getByRole('button', { name: /^Enviar/ });
      await expect(enviar).toBeEnabled();
      const [respuesta] = await Promise.all([page.waitForResponse(/api\/formation\/assessment/), enviar.click()]);
      intento += 1;
      const cuerpo = await respuesta.json();
      expect(respuesta.status(), valor).toBeGreaterThanOrEqual(500);
      expect(Object.keys(cuerpo).sort(), valor).toEqual(['codigo', 'error', 'registro']);
      expect(cuerpo).toMatchObject({ codigo, registro: 'incierto' });
      // Nada de la respuesta del servicio se reenvía.
      expect(JSON.stringify(cuerpo)).not.toMatch(/respuesta_correcta|EXPLICACION-RESERVADA|Gateway/);

      await expect(AVISO(page)).toHaveAttribute('data-codigo', codigo);
      await expect(AVISO(page)).toHaveAttribute('data-registro', 'incierto');
      await expect(AVISO(page)).toContainText('historial de intentos');
      // Ningún resultado académico: ni «no aprobada» ni «aprobada».
      await expect(RESUMEN(page)).toBeEmpty();
      await expect(page.locator('main')).not.toContainText('Todavía no se alcanza el criterio de aprobación');
      await expect(page.getByText('Respuesta correcta', { exact: true })).toHaveCount(0);
      // El intento sí se registró en el servicio: el historial se actualiza
      // sin reenviar nada.
      await expect(HISTORIAL(page)).toContainText(`Intento ${intento}`);
      await expect(page.getByRole('button', { name: 'Enviar un nuevo intento' })).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(envios, valor).toBe(intento);
    }

    // Respuesta válida: resultado académico completo.
    await modo(page, email, null);
    const [valida] = await Promise.all([
      page.waitForResponse(/api\/formation\/assessment/),
      page.getByRole('button', { name: 'Enviar un nuevo intento' }).click(),
    ]);
    intento += 1;
    expect(valida.status()).toBe(200);
    const json = await valida.json();
    expect(Object.keys(json).sort()).toEqual(['attempt_number', 'correct_count', 'feedback', 'passed', 'score', 'total_questions']);
    expect(json).toMatchObject({ attempt_number: intento, correct_count: 2, total_questions: 2, score: 100, passed: true });
    await expect(AVISO(page)).toHaveCount(0);
    await expect(RESUMEN(page)).toContainText(`Intento ${intento}`);
    await expect(RESUMEN(page)).toContainText('2 de 2 respuestas correctas · 100 %');
    await expect(RESUMEN(page)).toContainText('Autoevaluación aprobada.');
    expect(envios).toBe(intento);
  });

  test('resultado válido no aprobado: se presenta como no aprobado', async ({ page }) => {
    await altaConSesion(page, 'no-aprobada');
    await iniciarPrograma(page, 'programa-breve');
    await irA(page, EVALUACION);
    const grupos = page.getByRole('radiogroup');
    await grupos.nth(0).locator('input[value="a"]').check();
    await grupos.nth(1).locator('input[value="a"]').check();
    const [r] = await Promise.all([page.waitForResponse(/api\/formation\/assessment/), page.getByRole('button', { name: /^Enviar/ }).click()]);
    expect((await r.json()).passed).toBe(false);
    await expect(RESUMEN(page)).toContainText('0 de 2 respuestas correctas · 0 %');
    await expect(RESUMEN(page)).toContainText('Todavía no se alcanza el criterio de aprobación');
    await expect(AVISO(page)).toHaveCount(0);
  });

  test('el navegador también comprueba el resultado antes de mostrarlo', async ({ page }) => {
    await altaConSesion(page, 'comprobacion');
    await iniciarPrograma(page, 'programa-breve');
    await irA(page, EVALUACION);
    const grupos = page.getByRole('radiogroup');
    await grupos.nth(0).locator('input[value="c"]').check();
    await grupos.nth(1).locator('input[value="d"]').check();
    const enviar = () => page.getByRole('button', { name: /^Enviar/ }).click();
    const respuestas: Array<[unknown, string]> = [
      [null, 'respuesta-incompleta'],
      [{ passed: false }, 'respuesta-incompleta'],
      [{ attempt_number: 1, score: 50, correct_count: 1, total_questions: 2, passed: 'false', feedback: [] }, 'resultado-no-comprobable'],
      // Número de preguntas distinto del que muestra el formulario.
      [{ attempt_number: 1, score: 50, correct_count: 1, total_questions: 5, passed: false, feedback: [] }, 'resultado-no-comprobable'],
    ];
    for (const [cuerpo, codigo] of respuestas) {
      await page.route('**/api/formation/assessment', (r) =>
        r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(cuerpo) }),
      );
      await enviar();
      await expect(AVISO(page)).toHaveAttribute('data-codigo', codigo);
      await expect(RESUMEN(page)).toBeEmpty();
      await expect(page.locator('main')).not.toContainText('Todavía no se alcanza el criterio de aprobación');
      await page.unroute('**/api/formation/assessment');
    }
    // Fallo de comunicación: no se afirma que el intento no se registró.
    await page.route('**/api/formation/assessment', (r) => r.abort());
    await enviar();
    await expect(AVISO(page)).toHaveAttribute('data-codigo', 'red');
    await expect(AVISO(page)).toHaveAttribute('data-registro', 'desconocido');
    await expect(AVISO(page)).not.toContainText('no se registró');
    await page.unroute('**/api/formation/assessment');
  });

  test('AC05-05: la definición de la autoevaluación no llega al navegador', async ({ page }) => {
    await login(page, CUENTAS.avance);
    // La definición se consulta sólo en el servidor para contar preguntas:
    // ni el campo ni su contenido viajan en el HTML ni en la carga RSC.
    for (const ruta of ['formacion/programa-de-prueba-a', 'formacion/programa-de-prueba-a/sesion-1', 'formacion/programa-de-prueba-a/sesion-1/evaluacion']) {
      await irA(page, ruta);
      const html = await page.content();
      const rsc = await (await page.request.get(page.url(), { headers: { RSC: '1' } })).text();
      for (const carga of [html, rsc]) {
        expect(carga, ruta).not.toMatch(/"definition"|multiple_choice|passing_score|answer_keys|respuesta_correcta|EXPLICACION-RESERVADA/);
      }
    }
  });

  test('fallo anterior a la calificación: el intento no se registró', async ({ page }) => {
    await login(page, CUENTAS.avance);
    // Autoevaluación inexistente: se rechaza antes de invocar la calificación.
    const r = await page.request.post('api/formation/assessment', { data: { assessmentId: 'no-existe', responses: { q1: 'a' } } });
    expect(r.status()).toBe(404);
    expect(await r.json()).toMatchObject({ codigo: 'no-disponible', registro: 'no-registrado' });
  });
});
