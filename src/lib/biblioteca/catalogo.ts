/**
 * Biblioteca (fase 07, F07-01). Interpretación del catálogo de
 * publicaciones y rutas de sus archivos. Funciones puras: sin red ni
 * sesión, para poder comprobarlas por separado (e2e/f07-biblioteca.spec.ts).
 * La lectura de servidor está en `./servidor.ts`.
 */
import { UBICACIONES, type UbicacionDeObra } from './ubicaciones';

/** Ruta base con la que la aplicación de publicaciones sirve sus archivos. */
export const RUTA_DE_PUBLICACIONES = '/publicaciones';

/** Anchos de portada que admite el optimizador de imágenes de publicaciones. */
export const ANCHOS_DE_PORTADA = [256, 384, 640] as const;

export interface PortadaDeObra {
  src: string;
  srcSet: string;
}

export interface Obra {
  id: string;
  titulo: string;
  subtitulo: string | null;
  volumen: string | null;
  autor: string | null;
  anio: number | null;
  doi: string | null;
  descripcion: string | null;
  formato: string | null;
  orden: number;
  portada: PortadaDeObra | null;
  /** URL del PDF definitivo, o null si no hay ubicación servida. */
  pdf: string | null;
}

const ID_VALIDO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DOI_VALIDO = /^10\.\d{4,9}\/\S+$/;

function texto(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const limpio = valor.trim();
  return limpio ? limpio : null;
}

function entero(valor: unknown): number | null {
  const n = typeof valor === 'number' ? valor : typeof valor === 'string' ? Number(valor) : NaN;
  return Number.isInteger(n) ? n : null;
}

function codificarRuta(relativa: string) {
  return relativa
    .split('/')
    .filter(Boolean)
    .map((segmento) => encodeURIComponent(segmento))
    .join('/');
}

/** URL servida de un archivo de publicaciones (`origen` vacío: mismo dominio). */
export function urlDePublicaciones(origen: string, relativa: string) {
  return `${origen.replace(/\/+$/, '')}${RUTA_DE_PUBLICACIONES}/${codificarRuta(relativa)}`;
}

/**
 * Portada reducida por el optimizador de imágenes de la propia aplicación de
 * publicaciones: el original pesa entre 2,6 y 2,9 MB (1023 × 1537 px).
 */
export function portadaDe(origen: string, ubicacion: UbicacionDeObra): PortadaDeObra {
  const ruta = `${RUTA_DE_PUBLICACIONES}/${codificarRuta(ubicacion.portada)}`;
  const optimizada = (ancho: number) =>
    `${origen.replace(/\/+$/, '')}${RUTA_DE_PUBLICACIONES}/_next/image?url=${encodeURIComponent(ruta)}&w=${ancho}&q=75`;
  return {
    src: optimizada(384),
    srcSet: ANCHOS_DE_PORTADA.map((ancho) => `${optimizada(ancho)} ${ancho}w`).join(', '),
  };
}

/**
 * Interpreta `catalogo.json`. Devuelve null si no es una lista (fuente no
 * válida). Descarta las entradas sin `id` válido o sin título, y las
 * repetidas. Orden del catálogo: `sortOrder` y año descendentes, luego
 * título.
 */
export function interpretarCatalogo(
  datos: unknown,
  origen: string,
  ubicaciones: Readonly<Record<string, UbicacionDeObra>> = UBICACIONES,
): Obra[] | null {
  if (!Array.isArray(datos)) return null;
  const vistas = new Set<string>();
  const obras: Obra[] = [];
  for (const entrada of datos) {
    if (!entrada || typeof entrada !== 'object') continue;
    const e = entrada as Record<string, unknown>;
    const id = texto(e.id);
    const titulo = texto(e.title);
    if (!id || !ID_VALIDO.test(id) || !titulo || vistas.has(id)) continue;
    vistas.add(id);
    const ubicacion = Object.prototype.hasOwnProperty.call(ubicaciones, id) ? ubicaciones[id] : undefined;
    const doi = texto(e.doi);
    obras.push({
      id,
      titulo,
      subtitulo: texto(e.subtitle),
      volumen: texto(e.volume),
      autor: texto(e.author),
      anio: entero(e.year),
      doi: doi && DOI_VALIDO.test(doi) ? doi : null,
      descripcion: texto(e.description),
      formato: texto(e.format),
      orden: entero(e.sortOrder) ?? 0,
      portada: ubicacion ? portadaDe(origen, ubicacion) : null,
      pdf: ubicacion ? urlDePublicaciones(origen, ubicacion.pdf) : null,
    });
  }
  return obras.sort(
    (a, b) => b.orden - a.orden || (b.anio ?? 0) - (a.anio ?? 0) || a.titulo.localeCompare(b.titulo, 'es'),
  );
}

/** Título completo para encabezados y nombres accesibles. */
export function tituloCompleto(obra: Pick<Obra, 'titulo' | 'subtitulo'>) {
  return obra.subtitulo ? `${obra.titulo}: ${obra.subtitulo}` : obra.titulo;
}
