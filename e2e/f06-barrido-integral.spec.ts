import fs from 'node:fs';
import path from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import {
  test,
  expect,
  login,
  enviarAcceso,
  correoUnico,
  esperarHidratacion,
  CUENTAS,
  SELLO_URL,
  INICIO_URL,
} from './fixtures';

/**
 * Fase 06, apartado IV: barrido visual y funcional integral.
 *
 * Recorre todas las pantallas de Academia (públicas, acceso, portal,
 * administración, Formación, lecturas, actividades, herramientas,
 * autoevaluaciones, acreditación y certificados) y sus estados vacíos,
 * restringidos, de carga y de error, en los 11 proyectos. En cada pantalla
 * mide los criterios del inventario de la fase 06 (§1.1) y guarda una
 * captura. Las mediciones se escriben en JSON para la matriz de
 * cumplimiento; las aserciones son «soft» para que una pantalla con una
 * incidencia no oculte las demás.
 *
 * Sólo cuentas, datos y Markdown ficticios del simulador (D-03). Se activa
 * con BARRIDO=1; BARRIDO_DIR fija el directorio de resultados.
 */
const ACTIVO = process.env.BARRIDO === '1';
const DIRECTORIO = process.env.BARRIDO_DIR || path.join(__dirname, '..', 'test-results', 'barrido-f06');
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const A = 'formacion/programa-de-prueba-a';
const S1 = `${A}/sesion-1`;

type Cuenta = keyof typeof CUENTAS | 'anonimo' | 'alta';

interface Pantalla {
  id: string;
  grupo: string;
  cuenta: Cuenta;
  ruta: string;
  /** Preparación previa a la navegación (respuestas simuladas de error). */
  antes?: (page: Page) => Promise<void>;
  /** Pasos posteriores a la navegación (pestañas, envíos, menús). */
  preparar?: (page: Page) => Promise<void>;
  /** Estado transitorio: se mide sin esperar a la red ni ejecutar axe. */
  transitorio?: boolean;
  /** Texto que debe verse para dar la pantalla por cargada. */
  espera?: string | RegExp;
  /** Selector que debe verse para dar la pantalla por cargada (documentos sin h1). */
  selector?: string;
}

async function pestana(page: Page, nombre: string) {
  await esperarHidratacion(page, '[role="tab"]');
  await page.getByRole('tab', { name: nombre }).click();
  await expect(page.getByRole('tab', { name: nombre })).toHaveAttribute('aria-selected', 'true');
}

async function iniciarPrograma(page: Page, slug: string) {
  await page.goto(`formacion/${slug}`);
  await page.waitForLoadState('networkidle');
  const boton = page.getByRole('button', { name: 'Iniciar programa' });
  await esperarHidratacion(page, 'main button');
  await expect(boton).toBeEnabled();
  await boton.click();
  await expect(page.getByText('Seguimiento académico del programa')).toBeVisible();
}

async function alta(page: Page) {
  await page.goto('register');
  await esperarHidratacion(page, 'main form');
  await page.getByLabel('Nombre').fill('Ana');
  await page.getByLabel('Apellido').fill('Ficticia');
  await page.getByLabel('Correo electrónico').fill(correoUnico('sesion-barrido'));
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  const crear = page.getByRole('button', { name: 'Crear cuenta' });
  await expect(crear).toBeEnabled();
  await crear.click();
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
  await page.waitForLoadState('networkidle');
}

export const PANTALLAS: Pantalla[] = [
  // Públicas y de acceso.
  { id: 'P01-portada', grupo: 'Pública', cuenta: 'anonimo', ruta: '' },
  {
    id: 'P02-portada-cajon-abierto', grupo: 'Pública', cuenta: 'anonimo', ruta: '',
    preparar: async (page) => {
      await esperarHidratacion(page, 'header.site-header button');
      await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
      await expect(page.getByRole('dialog', { name: 'Menú de navegación' })).toBeVisible();
    },
  },
  { id: 'P03-acceso', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'login' },
  {
    id: 'P04-acceso-error', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'login',
    preparar: async (page) => {
      await esperarHidratacion(page, 'main form');
      await page.getByLabel('Correo electrónico').fill(CUENTAS.estudiante.email);
      await page.getByLabel('Contraseña', { exact: true }).fill('clave-incorrecta');
      await page.getByRole('button', { name: 'Entrar al portal' }).click();
      await expect(page.locator('main [role="alert"]')).toBeVisible();
    },
  },
  { id: 'P05-acceso-cuenta-creada', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'login?registro=1' },
  { id: 'P06-registro', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'register' },
  {
    id: 'P07-registro-validacion', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'register',
    preparar: async (page) => {
      await esperarHidratacion(page, 'main form');
      await page.getByLabel('Correo electrónico').fill('no-es-un-correo');
      await page.getByLabel('Contraseña', { exact: true }).fill('corta');
      await page.getByLabel('Confirmar contraseña').fill('distinta');
      await page.getByLabel('Confirmar contraseña').blur();
    },
  },
  { id: 'P08-recuperacion', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'forgot-password' },
  { id: 'P09-restablecer-enlace-no-valido', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'reset-password' },
  { id: 'P10-cuenta-suspendida', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'account-suspended' },
  { id: 'P11-cuenta-inactiva', grupo: 'Acceso', cuenta: 'anonimo', ruta: 'account-inactive' },
  { id: 'P12-verificar-vigente', grupo: 'Certificados', cuenta: 'anonimo', ruta: 'verificar/0123456789abcdef0123456789abcdef' },
  { id: 'P13-verificar-revocado', grupo: 'Certificados', cuenta: 'anonimo', ruta: 'verificar/fedcba9876543210fedcba9876543210' },
  { id: 'P14-verificar-no-valido', grupo: 'Certificados', cuenta: 'anonimo', ruta: 'verificar/no-es-un-codigo' },
  { id: 'P15-verificar-certificado', grupo: 'Certificados', cuenta: 'anonimo', ruta: 'verificar-certificado/token-de-prueba' },
  { id: 'P16-ruta-inexistente', grupo: 'Pública', cuenta: 'anonimo', ruta: 'ruta-que-no-existe' },

  // Portal sin inscripciones.
  { id: 'Q01-resumen-sin-inscripciones', grupo: 'Portal', cuenta: 'estudiante', ruta: 'dashboard' },
  {
    id: 'Q02-resumen-menu-de-cuenta', grupo: 'Portal', cuenta: 'estudiante', ruta: 'dashboard',
    preparar: async (page) => {
      await page.getByRole('button', { name: /^Cuenta de / }).click();
      await expect(page.locator('#menu-cuenta')).toBeVisible();
    },
  },
  { id: 'Q03-perfil', grupo: 'Portal', cuenta: 'estudiante', ruta: 'profile', espera: 'Editar datos' },
  { id: 'Q04-formacion-sin-inscripciones', grupo: 'Formación', cuenta: 'estudiante', ruta: 'formacion' },
  { id: 'Q05-programa-sin-inscripcion', grupo: 'Formación', cuenta: 'estudiante', ruta: A },
  { id: 'Q06-programa-restringido', grupo: 'Formación', cuenta: 'estudiante', ruta: 'formacion/programa-restringido' },
  { id: 'Q07-programa-sin-sesiones', grupo: 'Formación', cuenta: 'estudiante', ruta: 'formacion/programa-sin-sesiones' },
  { id: 'Q08-administracion-no-autorizada', grupo: 'Administración', cuenta: 'estudiante', ruta: 'admin/users' },

  // Avance parcial: Formación completa.
  { id: 'F01-resumen-avance-parcial', grupo: 'Portal', cuenta: 'avance', ruta: 'dashboard' },
  { id: 'F02-formacion-catalogo-y-mis-programas', grupo: 'Formación', cuenta: 'avance', ruta: 'formacion' },
  { id: 'F03-programa-resumen', grupo: 'Formación', cuenta: 'avance', ruta: A },
  { id: 'F04-programa-presentacion', grupo: 'Formación', cuenta: 'avance', ruta: A, preparar: (p) => pestana(p, 'Presentación') },
  { id: 'F05-programa-sesiones', grupo: 'Formación', cuenta: 'avance', ruta: A, preparar: (p) => pestana(p, 'Sesiones') },
  { id: 'F06-programa-certificado-vacio', grupo: 'Formación', cuenta: 'avance', ruta: A, preparar: (p) => pestana(p, 'Certificado') },
  { id: 'F07-sesion', grupo: 'Formación', cuenta: 'avance', ruta: S1 },
  { id: 'F08-contenido', grupo: 'Lecturas', cuenta: 'avance', ruta: `${S1}/recurso/01-proposito-md` },
  { id: 'F09-lectura-externa', grupo: 'Lecturas', cuenta: 'avance', ruta: `${S1}/recurso/03-lecturas-01-externa-md` },
  { id: 'F10-lectura-propia', grupo: 'Lecturas', cuenta: 'avance', ruta: `${S1}/recurso/03-lecturas-02-propia-md` },
  { id: 'F11-actividad', grupo: 'Actividades', cuenta: 'avance', ruta: `${S1}/recurso/04-actividad-1-md` },
  { id: 'F12-herramienta-trabajo-privado', grupo: 'Herramientas', cuenta: 'avance', ruta: `${S1}/recurso/05-herramienta-1-registro-de-prueba-md` },
  { id: 'F13-presentacion-recurso', grupo: 'Lecturas', cuenta: 'avance', ruta: `${A}/presentacion/recurso/01-proposito-md` },
  { id: 'F14-autoevaluacion', grupo: 'Autoevaluaciones', cuenta: 'avance', ruta: `${A}/sesion-2/evaluacion` },
  { id: 'F15-sesion-no-publicada', grupo: 'Formación', cuenta: 'avance', ruta: `${A}/sesion-4` },
  { id: 'F16-programa-inexistente', grupo: 'Formación', cuenta: 'avance', ruta: 'formacion/programa-inexistente' },

  // Acreditación y certificados.
  { id: 'C01-resumen-programa-acreditado', grupo: 'Acreditación', cuenta: 'acreditado', ruta: 'dashboard' },
  { id: 'C02-programa-acreditado', grupo: 'Acreditación', cuenta: 'acreditado', ruta: A },
  { id: 'C03-programa-acreditado-certificados', grupo: 'Acreditación', cuenta: 'acreditado', ruta: A, preparar: (p) => pestana(p, 'Certificado') },
  {
    id: 'C04-certificado', grupo: 'Certificados', cuenta: 'acreditado', ruta: 'certificado/token-prueba-emitido', selector: '.certificate-shell',
    preparar: async (page) => {
      await expect(page.locator('.certificate-shell')).toBeVisible();
      await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r))))));
    },
  },

  // Administración.
  { id: 'D01-resumen-administracion-aviso-de-alta', grupo: 'Administración', cuenta: 'admin', ruta: 'dashboard?registro=1&perfil=pendiente' },
  { id: 'D02-administracion-panel', grupo: 'Administración', cuenta: 'admin', ruta: 'admin' },
  { id: 'D03-administracion-usuarios', grupo: 'Administración', cuenta: 'admin', ruta: 'admin/users' },
  { id: 'D04-administracion-roles', grupo: 'Administración', cuenta: 'admin', ruta: 'admin/roles' },
  { id: 'D05-administracion-alcances', grupo: 'Administración', cuenta: 'admin', ruta: 'admin/scopes' },
  { id: 'D06-administracion-auditoria', grupo: 'Administración', cuenta: 'admin', ruta: 'admin/audit' },

  // Estados de error y de carga.
  { id: 'E01-resumen-error-de-consulta', grupo: 'Estados', cuenta: 'errorIndicadores', ruta: 'dashboard' },
  { id: 'E02-formacion-error-de-consulta', grupo: 'Estados', cuenta: 'errorIndicadores', ruta: 'formacion' },
  { id: 'E03-sesion-error-de-inscripcion', grupo: 'Estados', cuenta: 'errorIndicadores', ruta: S1 },
  { id: 'E04-programa-acceso-no-comprobado', grupo: 'Estados', cuenta: 'errorEstado', ruta: A },
  {
    // Como la captura 10 de la fase 04: la consulta del perfil responde 500.
    id: 'E05-perfil-error-de-consulta', grupo: 'Estados', cuenta: 'estudiante', ruta: 'profile', espera: 'No se pudieron consultar tus datos registrados.',
    antes: async (page) => {
      await page.route(/127\.0\.0\.1:54329\/rest\/v1\/user_profiles/, (route) =>
        route.request().method() === 'GET'
          ? route.fulfill({
              status: 500,
              headers: { 'Access-Control-Allow-Origin': 'http://127.0.0.1:3100', 'Access-Control-Allow-Credentials': 'true' },
              json: { message: 'Error simulado' },
            })
          : route.fallback(),
      );
    },
  },
  { id: 'E06-resumen-en-carga', grupo: 'Estados', cuenta: 'lento', ruta: 'dashboard', transitorio: true, espera: 'Cargando el resumen académico…' },
  { id: 'E07-formacion-en-carga', grupo: 'Estados', cuenta: 'lento', ruta: 'formacion', transitorio: true, espera: /Cargando/ },

  // Recorrido con alta dinámica: retroalimentación y fuente no disponible.
  {
    id: 'G01-autoevaluacion-retroalimentacion', grupo: 'Autoevaluaciones', cuenta: 'alta', ruta: 'formacion/programa-breve/sesion-1/evaluacion',
    preparar: async (page) => {
      await esperarHidratacion(page, 'main form');
      const grupos = page.getByRole('radiogroup');
      await grupos.nth(0).locator('input[value="c"]').check();
      await grupos.nth(1).locator('input[value="a"]').check();
      await page.getByRole('button', { name: /^Enviar/ }).click();
      await expect(page.locator('main [role="status"]')).toContainText('respuestas correctas');
      await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText('Intento 1');
    },
  },
  {
    id: 'G02-sesion-fuente-no-disponible', grupo: 'Estados', cuenta: 'alta', ruta: 'formacion/programa-con-fallo/sesion-1',
    preparar: async (page) => {
      await expect(page.locator('main [role="alert"]')).toBeVisible();
    },
  },
];

/** Programas que la cuenta de alta debe iniciar antes de la pantalla. */
const INICIOS: Record<string, string> = {
  'G01-autoevaluacion-retroalimentacion': 'programa-breve',
  'G02-sesion-fuente-no-disponible': 'programa-con-fallo',
};

// ---------------------------------------------------------------------------
// Medición en la página.

interface Medicion {
  url: string;
  titulo: string;
  h1: string[];
  saltosDeEncabezado: string[];
  lang: string;
  regiones: { header: number; main: number; footer: number };
  desbordamientoDocumento: number;
  fueraDeVista: { el: string; derecha: number }[];
  recortes: { el: string; texto: string }[];
  superposiciones: { a: string; b: string; area: number }[];
  tipografiaAjena: { el: string; texto: string; familia: string }[];
  sellos: { region: string; src: string; enlace: string | null; cargado: boolean; ancho: number; alto: number }[];
  enlaces: { internos: number; institucionales: string[]; externosDelPie: string[]; externosDelContenido: string[]; ajenos: string[]; internosFueraDeBase: string[] };
  objetivosPequenos: { el: string; texto: string; ancho: number; alto: number }[];
  valoresCrudos: string[];
  colores: Record<string, { usos: number; clase: string }>;
  imagenesSinAlt: string[];
}

async function medir(page: Page, paleta: Record<string, string>): Promise<Medicion> {
  return page.evaluate(
    ({ sello, paleta }) => {
      const vw = document.documentElement.clientWidth;
      const describir = (el: Element) => {
        const id = el.id ? `#${el.id}` : '';
        const clase = typeof (el as HTMLElement).className === 'string' && (el as HTMLElement).className
          ? '.' + (el as HTMLElement).className.trim().split(/\s+/).slice(0, 3).join('.')
          : '';
        return `${el.tagName.toLowerCase()}${id}${clase}`.slice(0, 90);
      };
      const visible = (el: Element) => {
        const cs = getComputedStyle(el);
        if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && !el.closest('[aria-hidden="true"], [inert]');
      };
      const textoPropio = (el: Element) =>
        Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent || '').join('').trim();
      const todos = Array.from(document.body.querySelectorAll('*')).filter((el) => !el.closest('svg') && el.tagName !== 'SCRIPT' && el.tagName !== 'STYLE');
      const visibles = todos.filter(visible);

      // Recorte por un ancestro con desbordamiento distinto de visible.
      const recortadoPorAncestro = (el: Element) => {
        for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
          const ox = getComputedStyle(a).overflowX;
          if (ox !== 'visible') return true;
        }
        return false;
      };

      const fueraDeVista = visibles
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ el, r }) => (r.right > vw + 1 || r.left < -1) && !recortadoPorAncestro(el) && getComputedStyle(el).position !== 'fixed')
        .slice(0, 15)
        .map(({ el, r }) => ({ el: describir(el), derecha: Math.round(r.right) }));

      const recortes = visibles
        .filter((el) => {
          const cs = getComputedStyle(el);
          // Se excluyen los textos sólo para lectores de pantalla (sr-only: 1 px).
          return cs.overflowX !== 'visible' && el.clientWidth > 1 && el.scrollWidth > el.clientWidth + 1 && textoPropio(el).length > 0;
        })
        .slice(0, 15)
        .map((el) => ({ el: describir(el), texto: textoPropio(el).slice(0, 60) }));

      const tipografiaAjena = visibles
        .filter((el) => textoPropio(el).length > 0)
        .filter((el) => !/^"?EB Garamond"?(,|$)/.test(getComputedStyle(el).fontFamily))
        .slice(0, 20)
        .map((el) => ({ el: describir(el), texto: textoPropio(el).slice(0, 50), familia: getComputedStyle(el).fontFamily }));

      const sellos = Array.from(document.querySelectorAll('img'))
        .filter((i) => i.src === sello)
        .map((i) => ({
          region: i.closest('header.site-header') ? 'encabezado' : i.closest('footer.site-footer') ? 'pie' : i.closest('main') ? 'contenido' : 'otra',
          src: i.src,
          enlace: i.closest('a')?.href ?? null,
          cargado: i.complete && i.naturalWidth > 0,
          ancho: Math.round(i.getBoundingClientRect().width),
          alto: Math.round(i.getBoundingClientRect().height),
        }));

      const base = `${location.origin}/instituto-politecnico-meriadock`;
      const anclas = Array.from(document.querySelectorAll('a[href]')) as HTMLAnchorElement[];
      const enlaces = { internos: 0, institucionales: [] as string[], externosDelPie: [] as string[], externosDelContenido: [] as string[], ajenos: [] as string[], internosFueraDeBase: [] as string[] };
      for (const a of anclas) {
        const h = a.href;
        if (h.startsWith('mailto:') || h.startsWith('tel:')) continue;
        if (h.startsWith(location.origin)) {
          if (h === base || h.startsWith(`${base}/`) || h.startsWith(`${base}?`) || h.startsWith(`${base}#`)) enlaces.internos++;
          else enlaces.internosFueraDeBase.push(h);
        } else if (/^https:\/\/(www\.)?meriadock\.org\.mx(\/|$)/.test(h)) {
          if (!enlaces.institucionales.includes(h)) enlaces.institucionales.push(h);
        } else if (a.closest('main') && a.target === '_blank' && a.rel.includes('noopener')) {
          // Enlaces externos del contenido académico (lecturas y referencias), en pestaña nueva.
          if (!enlaces.externosDelContenido.includes(h)) enlaces.externosDelContenido.push(h);
        } else if (a.closest('footer.site-footer')) {
          // Recursos externos de la institución enlazados desde el pie (canal y documentos).
          if (!enlaces.externosDelPie.includes(h)) enlaces.externosDelPie.push(h);
        } else if (!enlaces.ajenos.includes(h)) enlaces.ajenos.push(h);
      }

      // Objetivos táctiles (F-A11Y-03). Se exceptúan los enlaces en línea
      // dentro de un párrafo o elemento de lista con más texto (WCAG 2.5.8).
      const interactivos = visibles.filter((el) =>
        el.matches('a[href], button, input:not([type="hidden"]), select, textarea, summary, [role="tab"], [role="button"], [role="menuitem"]'),
      );
      const enLinea = (el: Element) => {
        if (el.tagName !== 'A' || !getComputedStyle(el).display.startsWith('inline')) return false;
        // Bloque contenedor más próximo: el enlace forma parte de una frase.
        let bloque = el.parentElement;
        while (bloque && getComputedStyle(bloque).display.startsWith('inline')) bloque = bloque.parentElement;
        return Boolean(bloque && (bloque.textContent || '').trim().length > (el.textContent || '').trim().length + 3);
      };
      const cajaObjetivo = (el: Element) => {
        if (el.matches('input[type="radio"], input[type="checkbox"]')) {
          const etiqueta = el.closest('label') || (el.id ? document.querySelector(`label[for="${el.id}"]`) : null);
          if (etiqueta) return etiqueta.getBoundingClientRect();
        }
        return el.getBoundingClientRect();
      };
      const objetivosPequenos = interactivos
        .filter((el) => !enLinea(el) && !el.closest('.certificate-shell'))
        .map((el) => ({ el, r: cajaObjetivo(el) }))
        .filter(({ r }) => Math.round(r.height) < 44 || Math.round(r.width) < 44)
        .slice(0, 25)
        .map(({ el, r }) => ({ el: describir(el), texto: (el.textContent || (el as HTMLInputElement).value || el.getAttribute('aria-label') || '').trim().slice(0, 40), ancho: Math.round(r.width), alto: Math.round(r.height) }));

      // Superposición entre controles: intersección sin contención.
      const superposiciones: { a: string; b: string; area: number }[] = [];
      // Sólo controles en la capa superior (no los que cubre un cajón o un menú abiertos).
      const superior = (el: Element) => {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (y < 0 || y > innerHeight || x < 0 || x > innerWidth) return true;
        const arriba = document.elementFromPoint(x, y);
        return Boolean(arriba && (el.contains(arriba) || arriba.contains(el)));
      };
      const cajas = interactivos.filter(superior).map((el) => ({ el, r: el.getBoundingClientRect() }));
      for (let i = 0; i < cajas.length && superposiciones.length < 10; i++) {
        for (let j = i + 1; j < cajas.length; j++) {
          const x = cajas[i], y = cajas[j];
          if (x.el.contains(y.el) || y.el.contains(x.el)) continue;
          const w = Math.min(x.r.right, y.r.right) - Math.max(x.r.left, y.r.left);
          const h = Math.min(x.r.bottom, y.r.bottom) - Math.max(x.r.top, y.r.top);
          if (w > 2 && h > 2) superposiciones.push({ a: describir(x.el), b: describir(y.el), area: Math.round(w * h) });
        }
      }

      const texto = document.body.innerText;
      const valoresCrudos = Array.from(
        new Set((texto.match(/\b(undefined|null|NaN|Invalid Date|true|false)\b|\[object \w+\]|lorem ipsum|\{\{|\}\}|\$\{/gi) || []).map((s) => s.toLowerCase())),
      );

      // Censo de colores computados (F-ID-03).
      const hex = (c: string) => {
        const m = c.match(/rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/);
        if (!m) return null;
        if (m[4] !== undefined && Number(m[4]) === 0) return null;
        const h = '#' + [m[1], m[2], m[3]].map((v) => Number(v).toString(16).padStart(2, '0')).join('').toUpperCase();
        return m[4] !== undefined && Number(m[4]) < 1 ? `${h}@${Number(m[4]).toFixed(2)}` : h;
      };
      const colores: Record<string, { usos: number; clase: string }> = {};
      const anotar = (c: string | null) => {
        if (!c) return;
        const baseHex = c.split('@')[0];
        colores[c] ??= { usos: 0, clase: paleta[baseHex] ?? 'fuera-de-paleta' };
        colores[c].usos++;
      };
      for (const el of visibles) {
        const cs = getComputedStyle(el);
        if (textoPropio(el)) anotar(hex(cs.color));
        anotar(hex(cs.backgroundColor));
        for (const lado of ['Top', 'Right', 'Bottom', 'Left'] as const) {
          if (parseFloat(cs[`border${lado}Width`]) > 0 && cs[`border${lado}Style`] !== 'none') anotar(hex(cs[`border${lado}Color`]));
        }
      }

      const niveles = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(visible).map((h) => Number(h.tagName[1]));
      const saltosDeEncabezado: string[] = [];
      for (let i = 1; i < niveles.length; i++) if (niveles[i] > niveles[i - 1] + 1) saltosDeEncabezado.push(`h${niveles[i - 1]}→h${niveles[i]}`);

      return {
        url: location.pathname + location.search,
        titulo: document.title,
        h1: Array.from(document.querySelectorAll('h1')).filter(visible).map((h) => (h as HTMLElement).innerText.trim().slice(0, 80)),
        saltosDeEncabezado,
        lang: document.documentElement.lang,
        regiones: {
          header: document.querySelectorAll('header.site-header').length,
          main: document.querySelectorAll('main').length,
          footer: document.querySelectorAll('footer.site-footer').length,
        },
        desbordamientoDocumento: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        fueraDeVista,
        recortes,
        superposiciones,
        tipografiaAjena,
        sellos,
        enlaces,
        objetivosPequenos,
        valoresCrudos,
        colores,
        imagenesSinAlt: Array.from(document.querySelectorAll('img')).filter((i) => !i.hasAttribute('alt')).map((i) => i.src),
      } as Medicion;
    },
    { sello: SELLO_URL, paleta },
  );
}

/** Paleta admitida: identidad (tailwind.config.js) y familias neutras y semánticas. */
function construirPaleta(): Record<string, string> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const colores = require('tailwindcss/colors') as Record<string, Record<string, string> | string>;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const config = require('../tailwind.config.js') as { theme: { extend: { colors: Record<string, unknown> } } };
  const paleta: Record<string, string> = { '#FFFFFF': 'neutro', '#000000': 'neutro' };
  const recorrer = (v: unknown, clase: string) => {
    if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) paleta[v.toUpperCase()] = clase;
    else if (v && typeof v === 'object') for (const x of Object.values(v)) recorrer(x, clase);
  };
  recorrer(config.theme.extend.colors, 'identidad');
  for (const f of ['slate', 'gray']) recorrer(colores[f], 'neutro');
  for (const f of ['red', 'emerald', 'amber']) recorrer(colores[f], 'semantico');
  // Valores literales de los estilos globales (globals.css) y del certificado.
  for (const [h, c] of Object.entries({ '#1F2937': 'neutro', '#ECECEC': 'neutro' })) paleta[h] ??= c;
  return paleta;
}

// ---------------------------------------------------------------------------

test.describe('Fase 06 · barrido integral (apartado IV)', () => {
  test.skip(!ACTIVO, 'Sólo con BARRIDO=1');
  const paleta = ACTIVO ? construirPaleta() : {};

  for (const p of PANTALLAS) {
    test(`${p.id} (${p.grupo})`, async ({ page }, info) => {
      const proyecto = info.project.name;
      const externas: string[] = [];
      const consola: string[] = [];
      page.on('request', (r) => {
        const u = r.url();
        if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && u !== SELLO_URL) externas.push(u);
      });
      page.on('console', (m) => { if (m.type() === 'error') consola.push(m.text().slice(0, 200)); });
      page.on('pageerror', (e) => consola.push(`pageerror: ${e.message.slice(0, 200)}`));

      if (p.cuenta === 'alta') {
        await alta(page);
        await iniciarPrograma(page, INICIOS[p.id]);
      } else if (p.cuenta === 'lento') {
        await enviarAcceso(page, CUENTAS.lento);
        await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard$/);
      } else if (p.cuenta !== 'anonimo') {
        await login(page, CUENTAS[p.cuenta]);
      }

      if (p.antes) await p.antes(page);
      await page.goto(p.ruta, p.transitorio ? { waitUntil: 'commit' } : undefined);
      if (p.transitorio) {
        await expect(page.getByText(p.espera!).first()).toBeVisible();
      } else {
        await page.waitForLoadState('networkidle');
        if (p.espera) await expect(page.getByText(p.espera).first()).toBeVisible();
        else if (p.selector) await expect(page.locator(p.selector).first()).toBeVisible();
        else await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      }
      if (p.preparar) await p.preparar(page);
      if (!p.transitorio) await page.waitForLoadState('networkidle');
      await page.evaluate(() => document.fonts.ready);
      // Transiciones y animaciones concluidas: los colores computados a mitad
      // de una transición no son valores de la paleta.
      if (!p.transitorio) await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));

      const medicion = await medir(page, paleta);
      let axe: { id: string; impacto: string | null | undefined; nodos: number; ejemplo: string }[] = [];
      if (!p.transitorio) {
        const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
        axe = r.violations.map((v) => ({ id: v.id, impacto: v.impact, nodos: v.nodes.length, ejemplo: v.nodes[0]?.target.join(' ') ?? '' }));
      }

      const carpeta = path.join(DIRECTORIO, 'capturas', p.id);
      fs.mkdirSync(carpeta, { recursive: true });
      await page.evaluate(() => {
        if (!document.querySelector('[role="dialog"], #menu-cuenta:not([hidden])')) (document.activeElement as HTMLElement | null)?.blur();
      });
      await page.screenshot({ path: path.join(carpeta, `${proyecto}.jpg`), type: 'jpeg', quality: 72, fullPage: !p.transitorio });

      const resultado = { pantalla: p.id, grupo: p.grupo, cuenta: p.cuenta, proyecto, ...medicion, axe, externas, consola };
      fs.mkdirSync(path.join(DIRECTORIO, 'mediciones'), { recursive: true });
      fs.writeFileSync(path.join(DIRECTORIO, 'mediciones', `${p.id}--${proyecto}.json`), JSON.stringify(resultado, null, 1));

      // Criterios exigibles (soft: se registran todos).
      expect.soft(medicion.desbordamientoDocumento, 'desbordamiento horizontal del documento').toBeLessThanOrEqual(0);
      expect.soft(medicion.fueraDeVista, 'elementos fuera de la vista sin recorte').toEqual([]);
      expect.soft(medicion.tipografiaAjena, 'F-ID-01 tipografía').toEqual([]);
      expect.soft(medicion.enlaces.ajenos, 'F-NAV-02 enlaces ajenos').toEqual([]);
      expect.soft(medicion.enlaces.internosFueraDeBase, 'F-NAV-02 enlaces fuera de /instituto-politecnico-meriadock').toEqual([]);
      expect.soft(medicion.valoresCrudos, 'F-DATA-03 valores crudos').toEqual([]);
      expect.soft(externas, 'F-ID-04 recursos externos').toEqual([]);
      expect.soft(medicion.lang).toBe('es');
      if (!p.transitorio) expect.soft(axe, 'F-A11Y axe').toEqual([]);
      if (p.id !== 'C04-certificado') {
        // El certificado es un documento sin marco del portal (R-CERT-03).
        const enc = medicion.sellos.filter((s) => s.region === 'encabezado');
        const pie = medicion.sellos.filter((s) => s.region === 'pie');
        // Con el cajón abierto (dentro del encabezado) se ve también su sello.
        expect.soft(enc.length, 'F-ID-02 sello del encabezado').toBe(p.id === 'P02-portada-cajon-abierto' ? 2 : 1);
        expect.soft(pie.length, 'F-ID-02 sello del pie').toBe(1);
        for (const s of [...enc, ...pie]) {
          expect.soft(s.enlace, 'F-ID-02 enlace del sello').toBe(INICIO_URL);
          expect.soft(s.cargado, 'F-ID-02 sello cargado').toBe(true);
        }
        if (!p.transitorio) expect.soft(medicion.h1.length, 'un único h1 visible').toBe(1);
      }
    });
  }
});

// ---------------------------------------------------------------------------
// Recorrido con teclado (F-A11Y-02): orden de tabulación, foco visible y
// foco dentro de la vista en las pantallas con controles.

const TECLADO: { id: string; cuenta: Cuenta; ruta: string }[] = [
  { id: 'K01-portada', cuenta: 'anonimo', ruta: '' },
  { id: 'K02-acceso', cuenta: 'anonimo', ruta: 'login' },
  { id: 'K03-registro', cuenta: 'anonimo', ruta: 'register' },
  { id: 'K04-resumen', cuenta: 'avance', ruta: 'dashboard' },
  { id: 'K05-perfil', cuenta: 'estudiante', ruta: 'profile' },
  { id: 'K06-programa', cuenta: 'avance', ruta: A },
  { id: 'K07-sesion', cuenta: 'avance', ruta: S1 },
  { id: 'K08-autoevaluacion', cuenta: 'avance', ruta: `${A}/sesion-2/evaluacion` },
  { id: 'K09-administracion-usuarios', cuenta: 'admin', ruta: 'admin/users' },
  { id: 'K10-certificado', cuenta: 'acreditado', ruta: 'certificado/token-prueba-emitido' },
];

test.describe('Fase 06 · recorrido con teclado (F-A11Y-02)', () => {
  test.skip(!ACTIVO, 'Sólo con BARRIDO=1');

  for (const k of TECLADO) {
    test(k.id, async ({ page }, info) => {
      if (k.cuenta !== 'anonimo' && k.cuenta !== 'alta') await login(page, CUENTAS[k.cuenta]);
      await page.goto(k.ruta);
      await page.waitForLoadState('networkidle');
      if (k.id === 'K10-certificado') await expect(page.locator('.certificate-shell')).toBeVisible();
      else await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
      await esperarHidratacion(page, 'body a, body button');
      await page.evaluate(() => document.fonts.ready);

      const paradas: { el: string; texto: string; indicador: boolean; enVista: boolean; region: string }[] = [];
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press('Tab');
        // Se espera a que termine el desplazamiento que provoca el foco.
        await page.evaluate(
          () =>
            new Promise<void>((resolver) => {
              let previo = -1, estables = 0;
              const paso = () => {
                if (window.scrollY === previo) estables++;
                else estables = 0;
                previo = window.scrollY;
                if (estables >= 3) resolver();
                else requestAnimationFrame(paso);
              };
              requestAnimationFrame(paso);
            }),
        );
        const p = await page.evaluate(() => {
          const el = document.activeElement as HTMLElement | null;
          if (!el || el === document.body) return null;
          if (el.dataset.f06Visto) return 'repetido' as const;
          el.dataset.f06Visto = '1';
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return {
            el: `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}`,
            texto: (el.innerText || el.getAttribute('aria-label') || (el as HTMLInputElement).value || '').trim().slice(0, 40),
            indicador: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) || cs.boxShadow !== 'none',
            enVista: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth,
            region: el.closest('header.site-header') ? 'encabezado' : el.closest('footer.site-footer') ? 'pie' : el.closest('main') ? 'contenido' : 'otra',
          };
        });
        if (!p || p === 'repetido') break;
        paradas.push(p);
      }
      const destino = path.join(DIRECTORIO, 'teclado');
      fs.mkdirSync(destino, { recursive: true });
      fs.writeFileSync(path.join(destino, `${k.id}--${info.project.name}.json`), JSON.stringify(paradas, null, 1));

      expect.soft(paradas.length, 'paradas de tabulación').toBeGreaterThan(0);
      expect.soft(paradas.filter((p) => !p.indicador), 'foco sin indicador visible').toEqual([]);
      expect.soft(paradas.filter((p) => !p.enVista), 'foco fuera de la vista').toEqual([]);
      if (k.id !== 'K10-certificado') expect.soft(paradas.some((p) => p.region === 'contenido'), 'el contenido es alcanzable').toBe(true);
    });
  }
});

// ---------------------------------------------------------------------------
// Impresión del certificado (R-CERT-03): una página carta sin el marco.

test.describe('Fase 06 · impresión del certificado', () => {
  test.skip(!ACTIVO, 'Sólo con BARRIDO=1');

  test('certificado emitido: impresión en una página carta', async ({ page, browserName }, info) => {
    await login(page, CUENTAS.acreditado);
    await page.goto('certificado/token-prueba-emitido');
    await expect(page.locator('.certificate-shell')).toBeVisible();
    await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r))))));
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('header.site-header')).toBeHidden();
    await expect(page.locator('footer.site-footer')).toBeHidden();
    await expect(page.locator('.certificate-actions')).toBeHidden();
    const caja = (await page.locator('.certificate-shell').boundingBox())!;
    expect(Math.round(caja.width)).toBe(816);
    expect(Math.round(caja.height)).toBeLessThanOrEqual(1056);
    // Nada del documento sale de la hoja.
    const fuera = await page.evaluate(() => {
      const hoja = document.querySelector('.certificate-shell')!.getBoundingClientRect();
      return Array.from(document.querySelectorAll('.certificate-shell *'))
        .map((el) => el.getBoundingClientRect())
        .filter((r) => r.width > 0 && (r.right > hoja.right + 1 || r.bottom > hoja.bottom + 1 || r.left < hoja.left - 1)).length;
    });
    expect(fuera).toBe(0);
    const destino = path.join(DIRECTORIO, 'impresion');
    fs.mkdirSync(destino, { recursive: true });
    await page.screenshot({ path: path.join(destino, `${info.project.name}.jpg`), type: 'jpeg', quality: 72, fullPage: true });
    if (browserName === 'chromium') {
      const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
      fs.writeFileSync(path.join(destino, `${info.project.name}.pdf`), pdf);
      const texto = pdf.toString('latin1');
      const paginas = (texto.match(/\/Type\s*\/Page(?!s)/g) || []).length;
      expect(paginas, 'páginas del PDF').toBe(1);
      expect(texto).toMatch(/\/MediaBox\s*\[\s*0\s+0\s+612\s+792\s*\]/);
    }
  });
});
