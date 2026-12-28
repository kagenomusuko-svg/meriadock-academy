import fs from 'node:fs';
import path from 'node:path';
import type { Page, Response } from '@playwright/test';
import { test, expect, login, correoUnico, esperarHidratacion, CUENTAS } from './fixtures';

/**
 * Fase 06, apartado V: recorridos académicos completos por los tres
 * diplomados y sus 48 sesiones.
 *
 * Requiere el registro de prueba de los diplomados en el Supabase simulado
 * (MOCK_DIPLOMADOS_COTEJO, e2e/mock-datos.mjs) y la copia local del
 * repositorio de contenidos servida por el simulador de GitHub
 * (GITHUB_SIMULADO_DIPLOMADOS). El registro es ficticio: claves de
 * calificación «a» en todos los reactivos y criterio de aprobación del
 * 80 %, sin relación con las claves reales (private.assessment_answer_keys)
 * ni con el registro de producción. Por eso este recorrido comprueba la
 * mecánica académica de la interfaz sobre el contenido real, no la
 * calificación real.
 *
 * Se activa con RECORRIDOS=1. Las evidencias (sólo estructura, recuentos y
 * estados; sin texto académico ni reactivos) se escriben en RECORRIDOS_DIR.
 */
const ACTIVO = process.env.RECORRIDOS === '1';
const DIRECTORIO = process.env.RECORRIDOS_DIR || path.join(__dirname, '..', 'test-results', 'recorridos-f06');
const COTEJO = process.env.MOCK_DIPLOMADOS_COTEJO;

interface SesionCotejo { sesion: string; visibles: number; preguntas: number; evaluaciones: string[] }
interface CursoCotejo { curso: string; sesiones: SesionCotejo[] }

const CURSOS: CursoCotejo[] = ACTIVO && COTEJO ? JSON.parse(fs.readFileSync(COTEJO, 'utf8')).cursos : [];

/** Marcas de las claves y explicaciones del Markdown de origen que nunca deben llegar al navegador. */
const MARCAS_RESERVADAS = [/Respuesta correcta:/i, /\*\*Respuesta correcta/i, /Justificaci[oó]n:/];

async function alta(page: Page, prefijo: string) {
  const correo = correoUnico(`sesion-${prefijo}`);
  await page.goto('register');
  await esperarHidratacion(page, 'main form');
  await page.getByLabel('Nombre').fill('Persona');
  await page.getByLabel('Apellido').fill('Ficticia');
  await page.getByLabel('Correo electrónico').fill(correo);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  const crear = page.getByRole('button', { name: 'Crear cuenta' });
  await expect(crear).toBeEnabled();
  await crear.click();
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
  await page.waitForLoadState('networkidle');
  return correo;
}

async function ir(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
}

/** Vigila que ninguna respuesta del servidor lleve las claves del Markdown. */
function vigilarClaves(page: Page, fugas: string[]) {
  page.on('response', async (r: Response) => {
    const tipo = r.headers()['content-type'] || '';
    if (!/html|text\/x-component|json|javascript/.test(tipo)) return;
    if (!r.url().startsWith('http://127.0.0.1:3100')) return;
    const cuerpo = await r.text().catch(() => '');
    for (const m of MARCAS_RESERVADAS) if (m.test(cuerpo)) fugas.push(`${r.url()} ${m}`);
  });
}

async function responderTodas(page: Page, letra: string, preguntas: number) {
  const grupos = page.getByRole('radiogroup');
  await expect(grupos).toHaveCount(preguntas);
  await esperarHidratacion(page, 'main form');
  for (let i = 0; i < preguntas; i++) await grupos.nth(i).locator(`input[value="${letra}"]`).check();
  const enviar = page.getByRole('button', { name: /^Enviar/ });
  await expect(enviar).toBeEnabled();
  const [respuesta] = await Promise.all([page.waitForResponse(/api\/formation\/assessment/), enviar.click()]);
  const json = await respuesta.json();
  await expect(page.locator('main [role="status"]').filter({ hasText: /respuestas correctas/ })).toBeVisible();
  if (json.attempt_number) {
    await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText(`Intento ${json.attempt_number}`);
  }
  await page.waitForLoadState('networkidle');
  return json as { passed: boolean; score: number; attempt_number: number };
}

test.describe('Fase 06 · recorridos de los tres diplomados (apartado V)', () => {
  test.skip(!ACTIVO, 'Sólo con RECORRIDOS=1');
  test.skip(ACTIVO && !COTEJO, 'Requiere MOCK_DIPLOMADOS_COTEJO');

  for (const [indice, curso] of CURSOS.entries()) {
    test(`diplomado ${indice + 1}: ${curso.curso} (${curso.sesiones.length} sesiones)`, async ({ page, browser }, info) => {
      // Recorrido completo de 16 sesiones (≈ 170 recursos): el límite general
      // de 45 s por prueba corresponde a pruebas de una pantalla. Este límite
      // no interviene en ninguna espera ni aserción.
      test.setTimeout(Number(process.env.RECORRIDOS_LIMITE_MS || 30 * 60_000));
      const slug = `diplomado-de-prueba-${curso.curso}`;
      const programa = `formacion/${slug}`;
      const evidencia: Record<string, unknown> = { curso: curso.curso, proyecto: info.project.name, sesiones: [] as unknown[] };
      const fugas: string[] = [];
      vigilarClaves(page, fugas);

      // 1–2. Catálogo y programa.
      await alta(page, `recorrido-${indice + 1}`);
      await ir(page, 'formacion');
      await expect(page.locator('main')).toContainText(`Diplomado de prueba ${indice + 1}`);
      await ir(page, programa);
      await esperarHidratacion(page, '[role="tab"]');
      await page.getByRole('tab', { name: 'Presentación' }).click();
      evidencia.recursosDePresentacion = await page.locator('#panel-presentacion a[href*="/presentacion/recurso/"]').count();
      await page.getByRole('tab', { name: 'Sesiones' }).click();
      // Sin inscripción, las sesiones se listan sin enlace (diseño de la fase 05).
      await expect(page.locator('#panel-sesiones ol > li')).toHaveCount(curso.sesiones.length);
      await expect(page.locator('#panel-sesiones a[href*="/sesion-"]')).toHaveCount(0);

      // 3. Inscripción (el botón está en la pestaña «Resumen», la inicial).
      await ir(page, programa);
      const iniciar = page.getByRole('button', { name: 'Iniciar programa' });
      await esperarHidratacion(page, 'main button');
      await iniciar.click();
      await expect(page.getByText('Seguimiento académico del programa')).toBeVisible();
      await ir(page, `${programa}#sesiones`);
      await expect(page.locator('#panel-sesiones a[href*="/sesion-"]')).toHaveCount(curso.sesiones.length);

      for (const [j, s] of curso.sesiones.entries()) {
        const ruta = `${programa}/sesion-${j + 1}`;
        // 4. Sesión.
        await ir(page, ruta);
        const enlaces = page.locator('main a[href*="/recurso/"]');
        const hrefs = [...new Set(await enlaces.evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!)))];
        expect.soft(hrefs.length, `${s.sesion}: recursos visibles`).toBe(s.visibles);

        // 5. Lecturas y recursos (todos).
        const incidencias: string[] = [];
        for (const href of hrefs) {
          const r = await page.goto(href);
          await page.waitForLoadState('networkidle');
          if (!r || r.status() !== 200) incidencias.push(`${href}: estado ${r?.status()}`);
          if (!(await page.getByRole('heading', { level: 1 }).first().isVisible())) incidencias.push(`${href}: sin título`);
          if (await page.locator('main [role="alert"]').count()) incidencias.push(`${href}: alerta`);
          const texto = await page.locator('main').innerText();
          if (/\b(undefined|NaN|\[object \w+\])\b/.test(texto)) incidencias.push(`${href}: valor crudo`);
          const desborde = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (desborde > 0) incidencias.push(`${href}: desbordamiento ${desborde}px`);
        }
        expect.soft(incidencias, `${s.sesion}: recursos`).toEqual([]);

        // 6. Registro del recorrido.
        await ir(page, ruta);
        const registrar = page.getByRole('button', { name: 'Registrar el recorrido de la sesión' });
        await esperarHidratacion(page, 'main button');
        await registrar.click();
        await expect(page.getByText('Recorrido de la sesión registrado')).toBeVisible();

        // 7–8. Autoevaluación e historial de intentos.
        const intentos: unknown[] = [];
        if (s.evaluaciones.length) {
          await ir(page, `${ruta}/evaluacion`);
          if (j === 0) {
            const fallido = await responderTodas(page, 'b', s.preguntas);
            expect(fallido.passed).toBe(false);
            intentos.push({ intento: fallido.attempt_number, aprobado: fallido.passed, puntaje: fallido.score });
            await expect(page.locator('main [role="status"]')).toContainText('Todavía no se alcanza el criterio de aprobación');
          }
          const aprobado = await responderTodas(page, 'a', s.preguntas);
          expect(aprobado.passed).toBe(true);
          intentos.push({ intento: aprobado.attempt_number, aprobado: aprobado.passed, puntaje: aprobado.score });
          await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText(`Intento ${aprobado.attempt_number}`);
        }
        (evidencia.sesiones as unknown[]).push({ sesion: s.sesion, recursos: hrefs.length, esperados: s.visibles, preguntas: s.preguntas, intentos, incidencias });

        // 9. Persistencia del avance (tras recargar el programa).
        if (j === 0 || j === Math.floor(curso.sesiones.length / 2) - 1) {
          await ir(page, programa);
          await expect(page.locator('main')).toContainText(`${j + 1} de ${curso.sesiones.length} sesiones completadas`);
        }
      }

      // 10–11. Acreditación y certificado.
      await ir(page, programa);
      await expect(page.locator('main header')).toContainText('Acreditado');
      await expect(page.locator('main')).toContainText(`${curso.sesiones.length} de ${curso.sesiones.length} sesiones completadas`);
      await esperarHidratacion(page, '[role="tab"]');
      await page.getByRole('tab', { name: 'Certificado' }).click();
      const enlace = page.locator('#panel-certificado').getByRole('link', { name: 'Ver y descargar certificado' });
      await expect(enlace).toBeVisible();
      await enlace.click();
      await page.waitForURL(/\/certificado\/[0-9a-f]{32}$/);
      await expect(page.locator('.certificate-shell')).toBeVisible();
      await expect(page.locator('.certificate-shell')).toContainText(`Diplomado de prueba ${indice + 1}`);
      const token = page.url().split('/').pop()!;
      await ir(page, `verificar/${token}`);
      await expect(page.locator('main')).toContainText('Certificado válido');
      // AC01 de la fase 06: tres estados (antes sólo se distinguía la fila sin
      // cifra; la ausencia de la fila se clasificaba como «con cifra»).
      const textoDeVerificacion = await page.locator('main').innerText();
      evidencia.verificacion = /Carga académica\s*\n\s*horas/.test(textoDeVerificacion)
        ? 'carga académica sin cifra'
        : /Carga académica\s*\n\s*[\d.,]+ horas/.test(textoDeVerificacion)
          ? 'con cifra'
          : 'sin mención de horas';

      // Resumen académico: acreditación reflejada.
      await ir(page, 'dashboard');
      await expect(page.locator('main')).toContainText(`Diplomado de prueba ${indice + 1}`);

      // 12. Separación entre usuarios ficticios: otra cuenta no ve el avance,
      // los intentos ni el certificado de la primera.
      const otro = await browser.newContext({ baseURL: info.project.use.baseURL });
      const pagina2 = await otro.newPage();
      await login(pagina2, CUENTAS.estudiante);
      await ir(pagina2, programa);
      await expect(pagina2.getByRole('button', { name: 'Iniciar programa' })).toBeVisible();
      await expect(pagina2.locator('main')).not.toContainText('Acreditado');
      await ir(pagina2, 'dashboard');
      await expect(pagina2.locator('main')).not.toContainText(`Diplomado de prueba ${indice + 1}`);
      await ir(pagina2, `${programa}/sesion-1/evaluacion`);
      await expect(pagina2.locator('section[aria-labelledby="intentos-titulo"]')).toHaveCount(0);
      await otro.close();

      evidencia.fugasDeClaves = fugas;
      expect(fugas, 'claves o explicaciones del Markdown en respuestas al navegador').toEqual([]);
      fs.mkdirSync(DIRECTORIO, { recursive: true });
      fs.writeFileSync(path.join(DIRECTORIO, `${curso.curso}--${info.project.name}.json`), JSON.stringify(evidencia, null, 1));
    });
  }
});
