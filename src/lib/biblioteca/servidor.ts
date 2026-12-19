import 'server-only';
import { cache } from 'react';
import { interpretarCatalogo, type Obra } from './catalogo';

/**
 * Biblioteca (fase 07, F07-01). Lectura de servidor de `catalogo.json` del
 * repositorio de publicaciones, en sólo lectura, con la API de contenidos de
 * GitHub y el token de contenidos existente (`GITHUB_CONTENT_TOKEN`). El
 * token, sus permisos y el repositorio no se modifican.
 *
 * - Caché de datos de Next.js con revalidación cada 300 s: una consulta a
 *   GitHub cada cinco minutos como máximo, sea cual sea el número de
 *   lectores. Es contenido público igual para todas las cuentas; no
 *   interviene ningún dato de la persona.
 * - Un error de lectura o un catálogo no válido se informan como tales,
 *   nunca como biblioteca vacía (O-03-04).
 *
 * Configuración (sólo servidor):
 * - PUBLICACIONES_REPOSITORIO: por omisión `kagenomusuko-svg/publicaciones`.
 * - PUBLICACIONES_ORIGEN: origen de los archivos servidos. Vacío por
 *   omisión: el mismo dominio (`www.meriadock.org.mx/publicaciones`), así
 *   que la CSP no necesita orígenes nuevos.
 */
export type LecturaDeBiblioteca = { estado: 'ok'; obras: Obra[] } | { estado: 'error' };

const REPOSITORIO = process.env.PUBLICACIONES_REPOSITORIO || 'kagenomusuko-svg/publicaciones';
const ORIGEN = process.env.PUBLICACIONES_ORIGEN || '';
const REVALIDACION = 300;

export const leerBiblioteca = cache(async (): Promise<LecturaDeBiblioteca> => {
  const token = process.env.GITHUB_CONTENT_TOKEN;
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const respuesta = await fetch(`https://api.github.com/repos/${REPOSITORIO}/contents/catalogo.json?ref=main`, {
      headers,
      next: { revalidate: REVALIDACION },
    });
    if (!respuesta.ok) {
      console.error(`[biblioteca] No se pudo leer el catálogo de publicaciones (${respuesta.status}).`);
      return { estado: 'error' };
    }
    const archivo = (await respuesta.json()) as { content?: string; encoding?: string };
    if (!archivo.content || archivo.encoding !== 'base64') return { estado: 'error' };
    const datos: unknown = JSON.parse(Buffer.from(archivo.content.replace(/\n/g, ''), 'base64').toString('utf8'));
    const obras = interpretarCatalogo(datos, ORIGEN);
    return obras ? { estado: 'ok', obras } : { estado: 'error' };
  } catch {
    console.error('[biblioteca] El catálogo de publicaciones no se pudo leer o no es válido.');
    return { estado: 'error' };
  }
});

export type LecturaDeObra = { estado: 'ok'; obra: Obra } | { estado: 'inexistente' } | { estado: 'error' };

export async function leerObra(id: string): Promise<LecturaDeObra> {
  const biblioteca = await leerBiblioteca();
  if (biblioteca.estado === 'error') return { estado: 'error' };
  const obra = biblioteca.obras.find((o) => o.id === id);
  return obra ? { estado: 'ok', obra } : { estado: 'inexistente' };
}
