import fs from 'node:fs';
import path from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { test, expect, correoUnico, esperarHidratacion } from './fixtures';

/**
 * Fase 06, apartado VI (RG-24): consumo de la API de contenidos de GitHub.
 *
 * MEDICIÓN SIMULADA. El servidor de Next.js de las pruebas corre con
 * e2e/github-simulado.cjs, que anota cada solicitud que la caché de datos de
 * Next.js no resolvió (GITHUB_SIMULADO_REGISTRO) y que, en producción,
 * habría llegado a api.github.com. La latencia de GitHub se simula
 * (GITHUB_SIMULADO_LATENCIA); los tiempos medidos son del servidor local,
 * no de Vercel ni de GitHub. El contenido es la copia local del
 * repositorio de diplomados y el registro académico es el de prueba
 * (MOCK_DIPLOMADOS_COTEJO).
 *
 * Requiere el servidor recién iniciado con la caché de datos vacía. Cada
 * escenario usa sesiones distintas para partir de caché fría donde se
 * indica. Se activa con CONSUMO=1; resultados en CONSUMO_DIR.
 */
const ACTIVO = process.env.CONSUMO === '1';
const REGISTRO = process.env.GITHUB_SIMULADO_REGISTRO || '';
const DIRECTORIO = process.env.CONSUMO_DIR || path.join(__dirname, '..', 'test-results', 'consumo-f06');
const COTEJO = process.env.MOCK_DIPLOMADOS_COTEJO;
const CURSOS: { curso: string; sesiones: { sesion: string }[] }[] = ACTIVO && COTEJO ? JSON.parse(fs.readFileSync(COTEJO, 'utf8')).cursos : [];

const lineas = () => (fs.existsSync(REGISTRO) ? fs.readFileSync(REGISTRO, 'utf8').split('\n').filter(Boolean).length : 0);

interface Visita { escenario: string; usuario: number; ruta: string; tipo: string; solicitudes: number; ms: number; estado: number }

async function alta(page: Page, prefijo: string) {
  await page.goto('register');
  await esperarHidratacion(page, 'main form');
  await page.getByLabel('Nombre').fill('Persona');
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

async function inscribir(page: Page, programa: string) {
  await page.goto(programa);
  await page.waitForLoadState('networkidle');
  await esperarHidratacion(page, 'main button');
  await page.getByRole('button', { name: 'Iniciar programa' }).click();
  await expect(page.getByText('Seguimiento académico del programa')).toBeVisible();
}

/** Ruta de cada visita de un recorrido ordinario por una sesión. */
async function rutasDeSesion(page: Page, programa: string, n: number) {
  const ruta = `${programa}/sesion-${n}`;
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
  const hrefs = [...new Set(await page.locator('main a[href*="/recurso/"]').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!)))];
  return [{ ruta, tipo: 'sesión' }, ...hrefs.map((h) => ({ ruta: h, tipo: 'recurso' })), { ruta: `${ruta}/evaluacion`, tipo: 'autoevaluación' }];
}

/** Visita con recuento: sólo es exacto si no hay otras visitas simultáneas. */
async function visitar(page: Page, escenario: string, usuario: number, ruta: string, tipo: string, visitas: Visita[]) {
  const antes = lineas();
  const inicio = Date.now();
  const r = await page.goto(ruta);
  await page.waitForLoadState('networkidle');
  visitas.push({ escenario, usuario, ruta, tipo, solicitudes: lineas() - antes, ms: Date.now() - inicio, estado: r?.status() ?? 0 });
}

async function usuarios(browser: Browser, baseURL: string | undefined, n: number, programa: string, prefijo: string) {
  const paginas: Page[] = [];
  for (let i = 0; i < n; i++) {
    const contexto = await browser.newContext({ baseURL });
    const p = await contexto.newPage();
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    await alta(p, `${prefijo}-${i}`);
    await inscribir(p, programa);
    paginas.push(p);
  }
  return paginas;
}

test.describe('Fase 06 · consumo de GitHub (RG-24, simulado)', () => {
  test.skip(!ACTIVO, 'Sólo con CONSUMO=1');
  test.skip(ACTIVO && (!REGISTRO || CURSOS.length < 3), 'Requiere GITHUB_SIMULADO_REGISTRO y MOCK_DIPLOMADOS_COTEJO');

  test('caché fría, caliente, navegación repetida y usuarios simultáneos', async ({ page, browser }, info) => {
    // Medición de varios escenarios en serie; el límite no interviene en
    // ninguna espera ni aserción.
    test.setTimeout(30 * 60_000);
    const baseURL = info.project.use.baseURL;
    const visitas: Visita[] = [];
    const etapas: Record<string, { solicitudes: number; ms: number }> = {};
    const etapa = async (nombre: string, fn: () => Promise<void>) => {
      const antes = lineas();
      const inicio = Date.now();
      await fn();
      etapas[nombre] = { solicitudes: lineas() - antes, ms: Date.now() - inicio };
    };
    const [d1, d2, d3] = CURSOS.map((c) => `formacion/diplomado-de-prueba-${c.curso}`);

    // Preparación: un usuario inscrito en el diplomado 1 (cuenta, catálogo y
    // página del programa en caché fría).
    await etapa('preparación (alta, catálogo, programa 1 e inscripción)', async () => {
      await alta(page, 'consumo-a');
      await visitar(page, 'preparación', 0, 'formacion', 'catálogo', visitas);
      await visitar(page, 'preparación', 0, d1, 'programa', visitas);
      await inscribir(page, d1);
    });

    // 1. Caché fría, navegación ordinaria: sesiones 1 a 3 del diplomado 1.
    const recorrido: { ruta: string; tipo: string }[] = [];
    await etapa('fría: sesiones 1–3 del diplomado 1', async () => {
      for (const n of [1, 2, 3]) {
        const antes = lineas();
        const inicio = Date.now();
        const rutas = await rutasDeSesion(page, d1, n);
        visitas.push({ escenario: 'fría', usuario: 0, ruta: rutas[0].ruta, tipo: 'sesión', solicitudes: lineas() - antes, ms: Date.now() - inicio, estado: 200 });
        recorrido.push(...rutas);
        for (const v of rutas.slice(1)) await visitar(page, 'fría', 0, v.ruta, v.tipo, visitas);
      }
    });

    // 2. Navegación repetida por el mismo usuario (caché caliente).
    await etapa('repetida: mismo usuario, mismas rutas', async () => {
      for (const v of recorrido) await visitar(page, 'repetida', 0, v.ruta, v.tipo, visitas);
    });

    // 3. Caché caliente, otro usuario.
    const [otro] = await usuarios(browser, baseURL, 1, d1, 'consumo-b');
    await etapa('caliente: otro usuario, mismas rutas', async () => {
      for (const v of recorrido) await visitar(otro, 'caliente', 1, v.ruta, v.tipo, visitas);
    });

    // 4. Usuarios simultáneos en caché fría: 4 en el diplomado 2 y 8 en el 3.
    for (const [programa, n] of [[d2, 4], [d3, 8]] as const) {
      const paginas = await usuarios(browser, baseURL, n, programa, `consumo-${n}`);
      const nombre = `simultánea: ${n} usuarios, sesión 1 del diplomado ${n === 4 ? 2 : 3}`;
      // Cada usuario abre la sesión y recorre sus recursos y la
      // autoevaluación, todos a la vez y sin visitas previas (caché fría).
      // El recuento por visita no es separable: sólo se registra el de la etapa.
      await etapa(nombre, async () => {
        await Promise.all(
          paginas.map(async (p, i) => {
            const inicio = Date.now();
            const rutas = await rutasDeSesion(p, programa, 1);
            visitas.push({ escenario: nombre, usuario: i, ruta: rutas[0].ruta, tipo: 'sesión', solicitudes: -1, ms: Date.now() - inicio, estado: 200 });
            for (const v of rutas.slice(1)) {
              const t = Date.now();
              const r = await p.goto(v.ruta);
              await p.waitForLoadState('networkidle');
              visitas.push({ escenario: nombre, usuario: i, ruta: v.ruta, tipo: v.tipo, solicitudes: -1, ms: Date.now() - t, estado: r?.status() ?? 0 });
            }
          }),
        );
      });
      for (const p of paginas) await p.context().close();
    }

    // 5. Revalidación: pasado el plazo de revalidate (300 s, github.ts), la
    // primera visita a cada ruta sirve la copia vencida y provoca una
    // revalidación en segundo plano; la segunda pasada ya no consulta.
    // La pausa reproduce el plazo de la caché; no es una espera de aserción.
    await page.waitForTimeout(305_000);
    for (const pasada of ['revalidación: 1.ª pasada tras 300 s', 'revalidación: 2.ª pasada']) {
      await etapa(pasada, async () => {
        for (const v of recorrido) await visitar(page, pasada, 0, v.ruta, v.tipo, visitas);
        // Las revalidaciones en segundo plano terminan después de la respuesta.
        await page.waitForTimeout(2_000);
      });
    }

    fs.mkdirSync(DIRECTORIO, { recursive: true });
    const registro = fs.readFileSync(REGISTRO, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    fs.writeFileSync(path.join(DIRECTORIO, `consumo--${info.project.name}.json`), JSON.stringify({ etapas, visitas, solicitudesTotales: registro.length }, null, 1));
    for (const v of visitas) expect.soft(v.estado, v.ruta).toBe(200);
  });
});
