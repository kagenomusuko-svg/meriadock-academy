import 'server-only';
import revision from './revision.json';
import { esArchivoDePractica, practicaActiva } from '@/lib/practica/contrato';

export type GitHubContentKind =
  | 'content'
  | 'reading'
  | 'activity'
  | 'private_tool'
  | 'practice'
  | 'assessment'
  | 'supplemental';

interface GitHubEntry {
  name: string;
  path: string;
  type: 'file' | 'dir';
  /** SHA del blob de git (archivos): identifica el contenido, no la ruta. */
  sha?: string;
}

export interface ContentResource {
  slug: string;
  title: string;
  kind: GitHubContentKind;
  path: string;
  group: string;
  order: number;
}

const DEFAULT_REF = process.env.DIPLOMADOS_CONTENT_REF || 'main';
const INSTITUTIONAL_AUTHOR = 'Miguel Hilario Olvera Aguilar';

function encodePath(path: string) {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

/**
 * Fase 06, ampliación correctiva 01 (RG-24). Mecanismo de lectura de la API
 * de contenidos de GitHub:
 *
 * 1. Listados de directorio con la caché de datos de Next.js y
 *    revalidación cada 300 s (sin cambio): detectan altas, bajas y cambios
 *    de contenido, porque cada entrada trae el SHA del blob.
 * 2. Contenido de los archivos leído por su SHA (`git/blobs/{sha}`), con
 *    caché permanente: un blob de git es inmutable (el SHA identifica el
 *    contenido), así que nunca hay que revalidarlo. Al revalidar sólo se
 *    vuelven a pedir los listados; un archivo modificado cambia de SHA y se
 *    lee de nuevo.
 * 3. Solicitudes idénticas simultáneas comparten una sola consulta
 *    (deduplicación en curso), y los recursos independientes de una sesión
 *    se leen en paralelo con un límite de concurrencia.
 *
 * Todo lo que se guarda o comparte es contenido académico del repositorio,
 * igual para todas las cuentas: no interviene ningún dato de la persona ni
 * su sesión. El token, los permisos y el repositorio no cambian.
 */
const REVALIDACION_DE_LISTADOS = 300;
const CONCURRENCIA_DE_LECTURA = 6;

type LecturaDeGitHub = { url: string; cache: 'revalidar' | 'permanente' };

const enCurso = new Map<string, Promise<unknown>>();

function errorDeLectura(status: number, token: string | undefined) {
  const hint = token ? '' : ' Configura GITHUB_CONTENT_TOKEN con acceso de lectura al repositorio privado.';
  return new Error(`No fue posible leer el contenido académico (${status}).${hint}`);
}

async function consultarGitHub<T>({ url, cache }: LecturaDeGitHub): Promise<T> {
  const pendiente = enCurso.get(url);
  if (pendiente) return pendiente as Promise<T>;

  const token = process.env.GITHUB_CONTENT_TOKEN;
  const headers: HeadersInit = {
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const consulta = (async () => {
    const response = await fetch(
      url,
      cache === 'permanente' ? { headers, cache: 'force-cache' } : { headers, next: { revalidate: REVALIDACION_DE_LISTADOS } },
    );
    if (!response.ok) throw errorDeLectura(response.status, token);
    return (await response.json()) as T;
  })();
  enCurso.set(url, consulta);
  try {
    return await consulta;
  } finally {
    enCurso.delete(url);
  }
}

async function githubRequest<T>(repository: string, path: string, ref = revision.includes(path.split('/')[0]) ? 'main' : DEFAULT_REF): Promise<T> {
  return consultarGitHub<T>({
    url: `https://api.github.com/repos/${repository}/contents/${encodePath(path)}?ref=${encodeURIComponent(ref)}`,
    cache: 'revalidar',
  });
}

/** Aplica `fn` a cada elemento con un máximo de `limite` en curso; conserva el orden. */
async function conLimite<E, R>(elementos: E[], limite: number, fn: (elemento: E) => Promise<R>): Promise<R[]> {
  const resultados = new Array<R>(elementos.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < elementos.length) {
      const i = siguiente++;
      resultados[i] = await fn(elementos[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, elementos.length) }, trabajador));
  return resultados;
}

export async function listDirectory(repository: string, path: string): Promise<GitHubEntry[]> {
  const result = await githubRequest<GitHubEntry[]>(repository, path);
  if (!Array.isArray(result)) throw new Error('La ruta académica no es un directorio.');
  // Copia: el listado puede compartirse entre solicitudes simultáneas.
  return [...result].sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

function decodificar(result: { content?: string; encoding?: string }) {
  if (!result.content || result.encoding !== 'base64') {
    throw new Error('El recurso académico no contiene Markdown legible.');
  }
  return Buffer.from(result.content.replace(/\n/g, ''), 'base64').toString('utf8');
}

async function leerBlob(repository: string, sha: string): Promise<string> {
  return decodificar(
    await consultarGitHub<{ content?: string; encoding?: string }>({
      url: `https://api.github.com/repos/${repository}/git/blobs/${encodeURIComponent(sha)}`,
      cache: 'permanente',
    }),
  );
}

/**
 * Markdown de un archivo. Se localiza su SHA en el listado de la carpeta
 * (el mismo listado, ya en caché, que usa el descubrimiento de la sesión) y
 * se lee el blob inmutable; si el listado no lo trae, se lee por ruta.
 */
export async function readMarkdown(repository: string, path: string): Promise<string> {
  const corte = path.lastIndexOf('/');
  if (corte > 0) {
    const entrada = (await listDirectory(repository, path.slice(0, corte))).find((e) => e.path === path);
    if (entrada?.type === 'file' && entrada.sha) return leerBlob(repository, entrada.sha);
  }
  return decodificar(await githubRequest<{ content?: string; encoding?: string }>(repository, path));
}

async function markdownDeEntrada(repository: string, entrada: GitHubEntry): Promise<string> {
  return entrada.sha ? leerBlob(repository, entrada.sha) : readMarkdown(repository, entrada.path);
}

function stripOrder(name: string) {
  return name.replace(/^\d+[_-]?/, '').replace(/\.md$/i, '');
}

function orderFromName(name: string) {
  const match = name.match(/^(\d+)/);
  return match ? Number(match[1]) : 999;
}

function humanize(name: string) {
  const base = stripOrder(name).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const replacements: Record<string, string> = {
    Proposito: 'Propósito',
    'Conceptos clave': 'Conceptos clave',
    Apertura: 'Apertura',
    Evaluacion: 'Evaluación',
    Epilogo: 'Epílogo',
    'Texto de cierre': 'Texto de cierre',
    'Relaciones clave': 'Relaciones clave',
    'Lecturas de relectura': 'Lecturas de relectura',
    'Que es este diplomado': 'Qué es este diplomado',
    'Que es y que no es': 'Qué es y qué no es',
    'Que no es': 'Qué no es',
    'Como esta organizado': 'Cómo está organizado',
    'Como se trabaja en cada sesion': 'Cómo se trabaja en cada sesión',
    'Como se trabaja y acredita': 'Cómo se trabaja y acredita',
    'Como se acredita': 'Cómo se acredita',
    'Antes de comenzar': 'Antes de comenzar',
  };
  return replacements[base] || base;
}

function cleanHeadingText(value: string) {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBlockTitle(markdown: string) {
  const match = markdown.match(/^#{1,6}\s+Bloque\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/im);
  return match?.[1] ? cleanHeadingText(match[1]) : null;
}

function extractActivityTitle(markdown: string) {
  const match = markdown.match(/^#{1,6}\s+Actividad\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/im);
  return match?.[1] ? cleanHeadingText(match[1]) : null;
}

function extractMarkedWork(value: string) {
  const italic = value.match(/\*([^*\r\n]+)\*/);
  if (italic?.[1]) return cleanHeadingText(italic[1]);

  const guillemets = value.match(/«([^»\r\n]+)»/);
  if (guillemets?.[1]) return cleanHeadingText(guillemets[1]);

  const curlyQuotes = value.match(/“([^”\r\n]+)”/);
  if (curlyQuotes?.[1]) return cleanHeadingText(curlyQuotes[1]);

  return null;
}

function stripAuthorPrefix(value: string, author: string | null) {
  if (!author) return value;

  const normalizedValue = value.toLocaleLowerCase('es-MX');
  const normalizedAuthor = author.toLocaleLowerCase('es-MX');
  if (!normalizedValue.startsWith(normalizedAuthor)) return value;

  const rest = value
    .slice(author.length)
    .replace(/^\s*[,·:—–-]\s*/, '')
    .trim();
  return rest || value;
}

function simplifyWorkLabel(value: string, author: string | null) {
  let work = stripAuthorPrefix(cleanHeadingText(value), author)
    .replace(/\s*\(\d{4}(?:\s*[–-]\s*\d{4})?\)\s*$/, '')
    .trim();

  work = work.split(/\s+(?:·|—|–|-)\s+/)[0]?.trim() || work;
  work = work
    .replace(/,\s*(?:Cap(?:ítulo|\.)?|Libro|Canto|§|Secci[oó]n|Estudios?)\b.*$/i, '')
    .trim();

  return work || null;
}

function isInstitutionalAuthor(author: string | null) {
  return Boolean(
    author &&
    author.toLocaleLowerCase('es-MX') === INSTITUTIONAL_AUTHOR.toLocaleLowerCase('es-MX')
  );
}

// ---------------------------------------------------------------------------
// Identidad de las lecturas (ampliación correctiva 01 de la fase 05, AC05-03).
//
// Criterio general, sin condiciones por archivo:
// 1. El «descriptor» de la lectura es su primer encabezado que no sea
//    organizativo («Lectura N · …», «Sesión N · …») ni una sección interna
//    genérica («Acceso al texto», «Instrucción de lectura», «Por qué se lee»…).
// 2. La «cabecera» es el texto anterior al primer encabezado posterior al
//    descriptor; sólo sus metadatos (**Autor:**, **Obra:**) describen la
//    lectura (una compilación puede citar otros autores más abajo).
// 3. La identidad de «# Lectura N · X» es la obra, no el autor, cuando
//    coincide con la obra de los metadatos, cuando el propio documento la
//    marca como título (*X* o «X»), o cuando el descriptor designa una parte
//    de una obra (Presentación, Prólogo, Capítulo…): «X · Capítulo I» lee
//    una parte de X.
// 4. El autor es el de los metadatos o, si no los hay, la identidad cuando no
//    es la obra. Sin autor comprobable, la presentación es neutral: sólo el
//    título conceptual, sin atribuir autoría.
// 5. Lectura externa: «Obra · Autor». Lectura propia (autor institucional) o
//    neutral: el título conceptual de la sección, pasaje o núcleo leído
//    (docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md, §5).
// ---------------------------------------------------------------------------

export type TipoDeLectura = 'externa' | 'propia' | 'neutral';

export interface IdentidadDeLectura {
  tipo: TipoDeLectura;
  autor: string | null;
  obra: string | null;
  /** Título de tarjetas y navegación. */
  titulo: string;
  /** Título de la página del recurso (Markdown en línea). */
  encabezado: string;
  /** Línea completa del descriptor en la fuente, si existe. */
  lineaDelDescriptor: string | null;
}

const SECCION_INTERNA = /^(?:Acceso al texto|Instrucci[oó]n de lectura|Por qu[eé] se lee|Pregunta de lectura|Unidad de lectura)$/i;
const PARTE_DE_OBRA = /^(?:Presentaci[oó]n|Pr[oó]logo|Ep[ií]logo|Introducci[oó]n|Cap[ií]tulo|Parte|Libro|Secci[oó]n|Apartado)\b/i;
const ETIQUETA_DE_AUTOR = /^\*\*Autor(?:a|as|es)?:\*\*[ \t]*([^\r\n]+)$/im;
const ETIQUETA_DE_OBRA = /^\*\*Obras?:\*\*[ \t]*([^\r\n]+)$/im;
const IDENTIDAD_DE_LECTURA = /^#\s+Lectura\s+\d+\s*(?:·|:|—|–|-)\s*(.+?)\s*$/im;

/** Carpeta de lecturas: «Lecturas», «06_Lecturas», «08_Lecturas»… */
const CARPETA_DE_LECTURAS = /^(?:\d+[_-]?)?lecturas?$/i;

/** El recurso está dentro de una carpeta de lecturas de la sesión. */
export function enCarpetaDeLecturas(path: string): boolean {
  const partes = path.split('/');
  return partes.length > 1 && CARPETA_DE_LECTURAS.test(partes[partes.length - 2] || '');
}

function normalizarComparable(value: string) {
  return cleanHeadingText(value)
    .replace(/[«»“”"]/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-MX')
    .trim();
}

function encabezadosDe(lineas: string[]) {
  return lineas.flatMap((linea, indice) => {
    const match = linea.match(/^(#{1,6})\s+(\S.*?)\s*$/);
    return match ? [{ indice, linea, texto: match[2] }] : [];
  });
}

function esDescriptor(texto: string) {
  const limpio = cleanHeadingText(texto);
  return Boolean(limpio) && !/^Lectura\s+\d+\b/i.test(limpio) && !/^Sesi[oó]n\s+\d+\b/i.test(limpio) && !SECCION_INTERNA.test(limpio);
}

function marcadaComoObra(markdown: string, valor: string) {
  const buscado = normalizarComparable(valor);
  if (!buscado) return false;
  // Cursiva (no negrita), comillas latinas o inglesas.
  const marcas = markdown.matchAll(/(?<!\*)\*(?!\*)([^*\r\n]+)(?<!\*)\*(?!\*)|«([^»\r\n]+)»|“([^”\r\n]+)”/g);
  for (const marca of marcas) {
    if (normalizarComparable(marca[1] || marca[2] || marca[3] || '') === buscado) return true;
  }
  return false;
}

/** Autor visible: sin fechas ni aclaraciones entre paréntesis; varios autores con «y». */
function limpiarAutor(valor: string) {
  const nombres = cleanHeadingText(valor.replace(/\s*\([^)]*\)/g, ''))
    .split(/\s+(?:·|\/)\s+|\s*;\s*/)
    .map((nombre) => nombre.trim())
    .filter(Boolean);
  if (nombres.length <= 1) return nombres[0] || null;
  return `${nombres.slice(0, -1).join(', ')} y ${nombres[nombres.length - 1]}`;
}

/** Título conceptual de una lectura propia o neutral (§5.2). */
function tituloConceptual(descriptor: string, obras: string[]) {
  let texto = descriptor.trim();
  const sinObraMarcada = texto.replace(/^(?:\*[^*\r\n]+\*|«[^»\r\n]+»|“[^”\r\n]+”)\s*(?:[·,:—–-]\s*)?/, '');
  if (sinObraMarcada.trim() && sinObraMarcada !== texto) texto = sinObraMarcada;
  for (const obra of obras) {
    const limpio = cleanHeadingText(texto);
    if (obra && normalizarComparable(limpio).startsWith(normalizarComparable(obra))) {
      const resto = limpio.slice(cleanHeadingText(obra).length).replace(/^\s*[·,:—–-]\s*/, '');
      if (resto) texto = resto;
    }
  }

  const citado = texto.match(/«([^»\r\n]+)»(.*)$/);
  if (citado) {
    const resto = cleanHeadingText(citado[2].replace(/^\s*[—–-]\s*/, ''));
    return `${cleanHeadingText(citado[1])}${resto ? ` — ${resto}` : ''}`;
  }

  const limpio = cleanHeadingText(texto);
  const parte = limpio.match(/^(?:Presentaci[oó]n|Pr[oó]logo|Ep[ií]logo|Introducci[oó]n|Cap[ií]tulo|Parte|Libro)\b[^—–]*?\s[—–]\s+(.+)$/i);
  if (parte?.[1] && !/^(?:Secci|Apartado|Complet)/i.test(parte[1])) return parte[1].trim();
  return limpio;
}

export function identificarLectura(markdown: string): IdentidadDeLectura | null {
  const lineas = markdown.split(/\r?\n/);
  const encabezados = encabezadosDe(lineas);
  const descriptor = encabezados.find((encabezado) => esDescriptor(encabezado.texto)) || null;
  const siguiente = descriptor ? encabezados.find((encabezado) => encabezado.indice > descriptor.indice) : null;
  const cabecera = lineas.slice(0, siguiente ? siguiente.indice : lineas.length).join('\n');

  const identidad = cabecera.match(IDENTIDAD_DE_LECTURA)?.[1];
  const identidadLimpia = identidad ? cleanHeadingText(identidad) : null;
  const autorDeMetadatos = cabecera.match(ETIQUETA_DE_AUTOR)?.[1] || null;
  const obraDeMetadatosBruta = cabecera.match(ETIQUETA_DE_OBRA)?.[1] || null;
  const obraDeMetadatos = obraDeMetadatosBruta
    ? extractMarkedWork(obraDeMetadatosBruta) || cleanHeadingText(obraDeMetadatosBruta)
    : null;
  const descriptorLimpio = descriptor ? cleanHeadingText(descriptor.texto) : null;

  const identidadEsObra = Boolean(
    identidadLimpia &&
      ((obraDeMetadatos && normalizarComparable(obraDeMetadatos) === normalizarComparable(identidadLimpia)) ||
        marcadaComoObra(markdown, identidadLimpia) ||
        (descriptorLimpio && PARTE_DE_OBRA.test(descriptorLimpio))),
  );

  const autor = limpiarAutor(autorDeMetadatos || (identidadLimpia && !identidadEsObra ? identidadLimpia : '')) || null;
  const tipo: TipoDeLectura = !autor ? 'neutral' : isInstitutionalAuthor(autor) ? 'propia' : 'externa';
  const obrasConocidas = [identidadEsObra ? identidadLimpia : null, obraDeMetadatos].filter(Boolean) as string[];

  if (!descriptor) {
    if (!identidadLimpia) return null;
    const titulo = tipo === 'externa' && autor ? autor : identidadLimpia;
    return { tipo, autor, obra: obraDeMetadatos, titulo, encabezado: titulo, lineaDelDescriptor: null };
  }

  if (tipo === 'externa' && autor) {
    const marcada = extractMarkedWork(descriptor.texto);
    const obra = marcada || simplifyWorkLabel(descriptor.texto, autor) || (obraDeMetadatosBruta ? simplifyWorkLabel(obraDeMetadatosBruta, autor) : null);
    return {
      tipo,
      autor,
      obra,
      titulo: obra ? `${obra} · ${autor}` : autor,
      encabezado: descriptor.texto,
      lineaDelDescriptor: descriptor.linea,
    };
  }

  const titulo = tituloConceptual(descriptor.texto, obrasConocidas) || cleanHeadingText(descriptor.texto);
  return {
    tipo,
    autor,
    obra: obrasConocidas[0] || null,
    titulo,
    encabezado: titulo,
    lineaDelDescriptor: descriptor.linea,
  };
}

/**
 * Título de un recurso que no es lectura, bloque ni actividad: su primer
 * encabezado propio, tras la identidad estructural («# Sesión N · …»,
 * «# Presentación del …»). Evita títulos derivados del nombre del archivo
 * (sin acentos ni artículos) en tarjetas y navegación (§2).
 */
function extractContentTitle(markdown: string) {
  const encabezados = encabezadosDe(markdown.split(/\r?\n/));
  const propio = encabezados.find((encabezado, indice) => {
    const limpio = cleanHeadingText(encabezado.texto);
    if (!limpio) return false;
    const estructural =
      /^#\s/.test(encabezado.linea) &&
      (/^Sesi[oó]n\s+\d+\s*[·:—–-]/i.test(limpio) || /^Presentaci[oó]n del?\b/i.test(limpio)) &&
      indice < encabezados.length - 1;
    return !estructural;
  });
  return propio ? cleanHeadingText(propio.texto) : null;
}

async function titleForResource(
  repository: string,
  entrada: GitHubEntry,
  kind: GitHubContentKind,
) {
  const { path, name } = entrada;
  const fallback = humanize(name);
  if (kind === 'assessment') return fallback;

  const markdown = await markdownDeEntrada(repository, entrada);
  if (kind === 'reading' || enCarpetaDeLecturas(path)) {
    return identificarLectura(markdown)?.titulo || fallback;
  }
  if (kind === 'activity') {
    return extractActivityTitle(markdown) || extractContentTitle(markdown) || fallback;
  }
  if (/^Bloque\s+\d+$/i.test(fallback)) {
    return extractBlockTitle(markdown) || extractContentTitle(markdown) || fallback;
  }
  return extractContentTitle(markdown) || fallback;
}

export function slugify(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function classify(name: string, parent = ''): GitHubContentKind {
  const value = `${parent}/${name}`.toLowerCase();
  if (value.includes('evaluacion')) return 'assessment';
  if (esArchivoDePractica(name)) return 'practice';
  if (value.includes('herramienta')) return 'private_tool';
  if (value.includes('actividad')) return 'activity';
  if (value.includes('lectura')) return 'reading';
  return 'content';
}

function groupFor(kind: GitHubContentKind) {
  switch (kind) {
    case 'reading': return 'Lecturas';
    case 'activity': return 'Actividades';
    case 'private_tool': return 'Trabajo privado';
    case 'practice': return 'Práctica con Prometeo';
    case 'assessment': return 'Evaluación';
    default: return 'Contenido';
  }
}

export async function discoverResources(repository: string, directory: string): Promise<ContentResource[]> {
  const entries = await listDirectory(repository, directory);

  // Archivos de primer nivel y de cada subcarpeta (las subcarpetas se listan
  // en paralelo); el orden y la clasificación no cambian.
  type Pendiente = { entrada: GitHubEntry; kind: GitHubContentKind; slug: string; order: number };
  const porCarpeta = await conLimite(entries, CONCURRENCIA_DE_LECTURA, async (entry): Promise<Pendiente[]> => {
    if (entry.type === 'file' && entry.name.toLowerCase().endsWith('.md')) {
      return [{ entrada: entry, kind: classify(entry.name), slug: slugify(entry.name), order: orderFromName(entry.name) }];
    }
    if (entry.type === 'dir') {
      const children = await listDirectory(repository, entry.path);
      return children
        .filter((child) => child.type === 'file' && child.name.toLowerCase().endsWith('.md'))
        .map((child) => ({
          entrada: child,
          kind: classify(child.name, entry.name),
          slug: slugify(`${entry.name}-${child.name}`),
          order: orderFromName(entry.name) * 100 + orderFromName(child.name),
        }));
    }
    return [];
  });
  // EF-03 (D-57, modelo M-1): sin el interruptor, las prácticas con
  // Prometeo no se descubren y nada cambia respecto de la versión anterior.
  const activa = practicaActiva();
  const pendientes = porCarpeta.flat().filter((p) => activa || p.kind !== 'practice');

  const titulos = await conLimite(pendientes, CONCURRENCIA_DE_LECTURA, (p) => titleForResource(repository, p.entrada, p.kind));
  const resources: ContentResource[] = pendientes.map((p, i) => ({
    slug: p.slug,
    title: titulos[i],
    kind: p.kind,
    path: p.entrada.path,
    group: groupFor(p.kind),
    order: p.order,
  }));

  return resources.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'es'));
}
