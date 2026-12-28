import fs from 'node:fs';
import path from 'node:path';
import type { Page, TestInfo } from '@playwright/test';
import { correoUnico, expect, test } from './fixtures';

/**
 * Fase 06 · Investigación de RG-26 (instrumentación autorizada, apartado III).
 *
 * Reproduce, con los mismos pasos y las mismas exigencias, las dos pruebas
 * que fallaron de forma intermitente en WebKit bajo carga:
 *
 * - A · `fase04-portal.spec.ts` «edición sin filas afectadas: no se afirma
 *   el guardado» (WebKit iPhone 390);
 * - B · `fase05-formacion.spec.ts` «sin sesión: todas las rutas de Formación
 *   llevan al acceso» (WebKit iPad 1024).
 *
 * No añade reintentos, esperas, omisiones ni tiempos mayores: sólo registra.
 * En cada ejecución escribe una línea de tiempo en JSON (RG26_DIR):
 * eventos de interacción recibidos por la página (fase de captura),
 * hidratación de los controles (propiedades de React en el nodo), foco y
 * desplazamiento, solicitudes y respuestas de red con sus tiempos, cookies de
 * sesión (sólo nombres), navegaciones, cambios del historial y la
 * redirección por `<meta http-equiv="refresh">`.
 *
 * RG26_MOVIMIENTO_REDUCIDO=1 emula prefers-reduced-motion: reduce (experimento
 * de causalidad del escenario A).
 *
 * Sólo se ejecuta con RG26=1. RG26_REPETICIONES define cuántas copias de cada
 * escenario se generan (para observarlas bajo la carga de la batería).
 */
const ACTIVA = process.env.RG26 === '1';
const REPETICIONES = Number(process.env.RG26_REPETICIONES || 1);
const DIRECTORIO = process.env.RG26_DIR || path.join(__dirname, '.resultados', 'rg26');

const PERFIL = /127\.0\.0\.1:54329\/rest\/v1\/user_profiles/;
const CORS = {
  'Access-Control-Allow-Origin': 'http://127.0.0.1:3100',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Expose-Headers': 'Content-Range',
};
const A = 'formacion/programa-de-prueba-a';
const S1 = `${A}/sesion-1`;
const LECTURA_EXTERNA = `${S1}/recurso/03-lecturas-01-externa-md`;

/** Instrumentación en la página (antes de cualquier script de la aplicación). */
function instrumentar() {
  // El registro se conserva en sessionStorage para seguir la línea de tiempo
  // a través de las navegaciones de documento (redirecciones).
  let registro: Array<Record<string, unknown>> = [];
  try {
    registro = JSON.parse(sessionStorage.getItem('__rg26') || '[]');
  } catch {
    registro = [];
  }
  (window as unknown as { __rg26: typeof registro }).__rg26 = registro;
  const ahora = () => Math.round((performance.timeOrigin + performance.now()) * 10) / 10;
  const describir = (n: EventTarget | null) => {
    const e = n as HTMLElement | null;
    if (!e || !(e as HTMLElement).tagName) return String(n);
    const texto = (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    return `${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.getAttribute?.('type') ? '[type=' + e.getAttribute('type') + ']' : ''}${texto ? ' «' + texto + '»' : ''}`;
  };
  const anotar = (tipo: string, datos: Record<string, unknown> = {}) => {
    registro.push({ t: ahora(), tipo, url: location.pathname + location.search, scrollY: Math.round(window.scrollY), ...datos });
    try {
      sessionStorage.setItem('__rg26', JSON.stringify(registro));
    } catch {
      /* sin almacenamiento: queda sólo en memoria */
    }
  };
  anotar('documento-nuevo', { readyState: document.readyState });

  for (const tipo of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'submit', 'focusin']) {
    window.addEventListener(
      tipo,
      (ev) => {
        const m = ev as MouseEvent;
        anotar(tipo, {
          objetivo: describir(ev.target),
          x: 'clientX' in m ? Math.round(m.clientX) : undefined,
          y: 'clientY' in m ? Math.round(m.clientY) : undefined,
          confiable: ev.isTrusted,
          activo: describir(document.activeElement),
        });
      },
      true,
    );
  }
  let ultimoScroll = -1;
  window.addEventListener(
    'scroll',
    () => {
      const y = Math.round(window.scrollY);
      if (Math.abs(y - ultimoScroll) >= 20) {
        ultimoScroll = y;
        anotar('scroll');
      }
    },
    true,
  );
  document.addEventListener('DOMContentLoaded', () => anotar('DOMContentLoaded'));
  window.addEventListener('load', () => anotar('load'));
  window.addEventListener('pagehide', () => anotar('pagehide'));
  for (const metodo of ['pushState', 'replaceState'] as const) {
    const original = history[metodo].bind(history);
    history[metodo] = (estado: unknown, titulo: string, url?: string | URL | null) => {
      anotar(metodo, { destino: String(url ?? '') });
      return original(estado, titulo, url);
    };
  }

  // Hidratación: primer instante en que cada control observado tiene
  // propiedades de React (manejadores conectados).
  const observados: Record<string, string> = {
    hamburguesa: 'header button',
    editar: '#perfil-editar',
    guardar: 'form button[type="submit"]',
    nombre: '#perfil-nombre',
  };
  const hidratado: Record<string, boolean> = {};
  const presente: Record<string, boolean> = {};
  const revisar = () => {
    for (const [clave, selector] of Object.entries(observados)) {
      const el = document.querySelector(selector) as (HTMLElement & Record<string, unknown>) | null;
      if (el && !presente[clave]) {
        presente[clave] = true;
        anotar('control-presente', { control: clave });
      }
      if (!el && presente[clave]) {
        presente[clave] = false;
        hidratado[clave] = false;
        anotar('control-retirado', { control: clave });
      }
      if (el && !hidratado[clave] && Object.keys(el).some((k) => k.startsWith('__reactProps$'))) {
        hidratado[clave] = true;
        const r = el.getBoundingClientRect();
        anotar('control-hidratado', { control: clave, top: Math.round(r.top), disabled: (el as unknown as HTMLButtonElement).disabled });
      }
    }
    const meta = document.getElementById('__next-page-redirect');
    if (meta && !presente.meta) {
      presente.meta = true;
      anotar('meta-refresh-presente', { contenido: meta.getAttribute('content') });
    }
    if (!meta && presente.meta) {
      presente.meta = false;
      anotar('meta-refresh-retirado');
    }
  };
  new MutationObserver(revisar).observe(document, { childList: true, subtree: true });
  setInterval(revisar, 50);
}

type Red = Array<Record<string, unknown>>;

async function preparar(page: Page) {
  const red: Red = [];
  const inicio = Date.now();
  const rel = () => Date.now() - inicio;
  const corto = (u: string) => u.replace('http://127.0.0.1:3100', '').replace('http://127.0.0.1:54329', 'supabase:');
  page.on('request', (r) => red.push({ t: rel(), ev: 'solicitud', metodo: r.method(), url: corto(r.url()), tipo: r.resourceType(), nav: r.isNavigationRequest() }));
  page.on('response', (r) => red.push({ t: rel(), ev: 'respuesta', estado: r.status(), url: corto(r.url()) }));
  page.on('requestfailed', (r) => red.push({ t: rel(), ev: 'fallida', url: corto(r.url()), error: r.failure()?.errorText }));
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) red.push({ t: rel(), ev: 'navegacion', url: corto(f.url()) });
  });
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') red.push({ t: rel(), ev: `consola-${m.type()}`, texto: m.text().slice(0, 200) });
  });
  page.on('pageerror', (e) => red.push({ t: rel(), ev: 'error-de-pagina', texto: String(e).slice(0, 200) }));
  await page.addInitScript(instrumentar);
  // Experimento de causalidad (no es una corrección): con RG26_MOVIMIENTO_REDUCIDO=1
  // la página recibe prefers-reduced-motion: reduce, que en globals.css
  // sustituye el desplazamiento suave global por el inmediato.
  if (process.env.RG26_MOVIMIENTO_REDUCIDO === '1') await page.emulateMedia({ reducedMotion: 'reduce' });
  return { red, inicio, rel };
}

async function volcar(page: Page, info: TestInfo, escenario: string, datos: Record<string, unknown>, estado: 'aprobada' | 'fallida', error?: unknown) {
  let pagina: unknown = null;
  try {
    pagina = await page.evaluate(() => (window as unknown as { __rg26?: unknown }).__rg26 ?? null);
  } catch (e) {
    pagina = `no disponible: ${String(e).slice(0, 120)}`;
  }
  const cookies = (await page.context().cookies()).map((c) => c.name).filter((n) => n.startsWith('sb-'));
  const registro = {
    escenario,
    proyecto: info.project.name,
    repeticion: info.repeatEachIndex,
    trabajador: info.workerIndex,
    paralelo: info.parallelIndex,
    estado,
    error: error ? String(error).split('\n').slice(0, 3).join(' | ') : null,
    duracionMs: Date.now() - (datos.inicio as number),
    cookiesDeSesion: cookies,
    ...datos,
    pagina,
  };
  fs.mkdirSync(DIRECTORIO, { recursive: true });
  const archivo = path.join(DIRECTORIO, `${escenario}-${info.project.name}-${info.testId}-${info.repeatEachIndex}-${info.retry}.json`);
  fs.writeFileSync(archivo, JSON.stringify(registro, null, 1));
  await info.attach(`rg26-${escenario}.json`, { path: archivo, contentType: 'application/json' });
}

test.describe('RG-26 · investigación (instrumentada)', () => {
  test.skip(!ACTIVA, 'Sólo con RG26=1');

  for (let n = 1; n <= REPETICIONES; n++) {
    test(`A · perfil: edición sin filas afectadas (${n})`, async ({ page }, info) => {
      test.skip(!['webkit-iphone-390', ...(process.env.RG26_PROYECTOS_A || '').split(',')].includes(info.project.name), 'Escenario A: WebKit iPhone 390');
      const { red, inicio, rel } = await preparar(page);
      const marcas: Record<string, number> = {};
      const marcar = (m: string) => (marcas[m] = rel());
      let estado: 'aprobada' | 'fallida' = 'aprobada';
      let fallo: unknown;
      try {
        // Pasos idénticos a fase04-portal.spec.ts (altaConSesion + prueba).
        const email = correoUnico('sesion-perfil-cero');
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
        marcar('alta-concluida');
        await page.goto('profile');
        marcar('perfil-solicitado');
        await page.getByRole('button', { name: 'Editar datos' }).click();
        marcar('editar-pulsado');
        await page.route(PERFIL, (route) =>
          route.request().method() === 'PATCH'
            ? route.fulfill({ status: 204, headers: { ...CORS, 'Content-Range': '*/0' } })
            : route.fallback(),
        );
        marcas.guardarAntes = rel();
        await page.getByRole('button', { name: 'Guardar cambios' }).click();
        marcar('guardar-pulsado');
        await expect(page.getByRole('alert').filter({ hasText: 'No se encontró un perfil' })).toBeVisible();
        marcar('aviso-visible');
        await expect(page.getByText('Perfil actualizado')).toHaveCount(0);
      } catch (e) {
        estado = 'fallida';
        fallo = e;
      }
      await volcar(page, info, 'A', { inicio, marcas, red }, estado, fallo);
      if (fallo) throw fallo;
    });

    test(`B · Formación sin sesión: redirección al acceso (${n})`, async ({ page }, info) => {
      test.skip(!['webkit-ipad-1024', ...(process.env.RG26_PROYECTOS_B || '').split(',')].includes(info.project.name), 'Escenario B: WebKit iPad 1024');
      const { red, inicio, rel } = await preparar(page);
      const marcas: Record<string, number> = {};
      let estado: 'aprobada' | 'fallida' = 'aprobada';
      let fallo: unknown;
      try {
        // Pasos idénticos a fase05-formacion.spec.ts.
        for (const ruta of ['formacion', A, S1, `${S1}/evaluacion`, LECTURA_EXTERNA]) {
          marcas[`goto:${ruta}`] = rel();
          await page.goto(ruta);
          marcas[`cargada:${ruta}`] = rel();
          await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/login/);
          marcas[`acceso:${ruta}`] = rel();
        }
      } catch (e) {
        estado = 'fallida';
        fallo = e;
      }
      await volcar(page, info, 'B', { inicio, marcas, red }, estado, fallo);
      if (fallo) throw fallo;
    });
  }
});
