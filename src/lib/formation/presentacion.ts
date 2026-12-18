import type { GitHubContentKind } from '@/lib/content/github';

/**
 * Presentación de los recursos académicos (fase 05). Transformaciones de la
 * capa de Academia, sin modificar las fuentes ni su descubrimiento
 * (docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md, §1): el Markdown original
 * permanece intacto en su repositorio.
 */

const INSTITUTIONAL_AUTHOR = 'Miguel Hilario Olvera Aguilar';
const READING_METADATA_LINE = /^\*\*(?:Sesión|Estatuto|Estatus|Tipo|Autor|Obra|Edición de referencia|Selección(?: del diplomado)?|Versión(?: de lectura)?|Tramo sugerido|Lectura requerida|Tema de lectura|Fuente(?: doctrinal)?|Función):\*\*/i;

/** Prefijos organizativos que no forman parte del nombre del recurso (§2, §4). */
const PREFIJO_ORGANIZATIVO = /^(?:Bloque|Actividad|Herramienta(?:\s+de\s+aplicaci[oó]n)?)\s+\d+\s*(?:[·:—–-]\s*)?/i;

/** Nombre visible del recurso: sin prefijos organizativos (§2, §4). */
export function tituloVisible(titulo: string): string {
  const limpio = titulo.replace(PREFIJO_ORGANIZATIVO, '').trim();
  return limpio || titulo;
}

export const ETIQUETA_DE_TIPO: Record<GitHubContentKind, string> = {
  content: 'Contenido',
  reading: 'Lectura',
  activity: 'Actividad',
  private_tool: 'Trabajo privado',
  assessment: 'Evaluación',
  supplemental: 'Presentación',
};

/** Categorías vigentes de la sesión, en su orden académico. */
export const GRUPOS_DE_SESION = ['Contenido', 'Lecturas', 'Actividades', 'Trabajo privado'] as const;

function isInstitutionalReading(markdown: string) {
  const metadataAuthor = markdown.match(/^\*\*Autor:\*\*[ \t]*([^\r\n]+)$/im)?.[1]?.trim();
  if (metadataAuthor === INSTITUTIONAL_AUTHOR) return true;

  const headingAuthor = markdown.match(/^#\s+Lectura\s+\d+\s*·\s*(.+?)\s*$/im)?.[1]?.trim();
  return headingAuthor === INSTITUTIONAL_AUTHOR;
}

function stripLeadingReadingMetadata(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => /^#\s+\S/.test(line.trim()));
  if (headingIndex < 0) return markdown;

  let index = headingIndex + 1;
  while (index < lines.length && !lines[index].trim()) index += 1;

  let removedMetadata = false;
  while (index < lines.length && READING_METADATA_LINE.test(lines[index].trim())) {
    lines.splice(index, 1);
    removedMetadata = true;
    while (index < lines.length && !lines[index].trim()) lines.splice(index, 1);
  }

  if (removedMetadata && lines[index]?.trim() === '---') {
    lines.splice(index, 1);
    while (index < lines.length && !lines[index].trim()) lines.splice(index, 1);
  }

  if (removedMetadata) lines.splice(index, 0, '');
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

/**
 * Si el recurso no tiene encabezado de primer nivel tras la limpieza, su
 * primer encabezado de segundo nivel pasa a serlo: es el nombre del
 * recurso y el título de la página (una sola h1).
 */
function promoverTitulo(markdown: string) {
  if (/^#\s+\S/m.test(markdown)) return markdown;
  return markdown.replace(/^##\s+(\S.*)$/m, '# $1');
}

/** Limpia el título del primer encabezado (prefijos organizativos). */
function limpiarPrimerTitulo(markdown: string) {
  return markdown.replace(/^#\s+(\S.*)$/m, (_, titulo: string) => `# ${tituloVisible(titulo)}`);
}

/**
 * Recurso de sesión. Conserva la preparación vigente de la página de
 * recurso (identidad de la sesión, bloques, lecturas y actividades) y
 * añade la promoción del título y la limpieza de prefijos organizativos.
 */
export function prepararRecursoDeSesion(markdown: string, kind: string) {
  let prepared = markdown
    .replace(/^\uFEFF?\s*#\s+Sesión\s+\d+\s*·[^\r\n]*(?:\r?\n)+/, '')
    .replace(/^(#{1,6})\s+Bloque\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim, '$1 $2');

  if (kind === 'reading') {
    const institutional = isInstitutionalReading(markdown);
    prepared = prepared.replace(
      /^\s*#\s+Lectura\s+\d+\s*(?:·|:|-)?[^\r\n]*(?:\r?\n)+/i,
      '',
    );

    prepared = institutional
      ? prepared.replace(/^##\s+.*?\s+[—–-]\s+(.+?)\s*$/m, '# $1')
      : prepared.replace(/^##\s+(.+?)\s*$/m, '# $1');

    prepared = stripLeadingReadingMetadata(prepared);
  }

  if (kind === 'activity') {
    prepared = prepared.replace(
      /^(#{1,6})\s+Actividad\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim,
      '$1 $2',
    );
  }

  return limpiarPrimerTitulo(promoverTitulo(prepared));
}

/**
 * Recurso de la presentación del programa: el encabezado estructural común
 * («# Presentación del …») no se repite en cada recurso (§3, por analogía
 * con la identidad de la sesión); el nombre del recurso pasa a ser el título.
 */
export function prepararRecursoDePresentacion(markdown: string) {
  const sinIdentidad = markdown.replace(/^\uFEFF?\s*#\s+Presentaci[oó]n\b[^\r\n]*(?:\r?\n)+/i, '');
  return limpiarPrimerTitulo(promoverTitulo(sinIdentidad));
}

/**
 * Recorrido secuencial de la sesión (fase 05): el orden visible de la
 * página de la sesión —categorías en su orden académico y, dentro de cada
 * una, el orden del descubrimiento—. El descubrimiento protegido ordena una
 * carpeta numerada como «03_Lecturas» por 301, 302…, después de los
 * archivos 04 y 05, y una carpeta sin número por 999xx; aquí no se altera
 * ese cálculo, sólo la secuencia que se ofrece a la lectura. Excluye la
 * autoevaluación (tiene su propia ruta).
 */
export function recursosEnOrdenDeLectura<T extends { kind: GitHubContentKind; group: string }>(recursos: T[]): T[] {
  const posicion = (grupo: string) => {
    const i = (GRUPOS_DE_SESION as readonly string[]).indexOf(grupo);
    return i < 0 ? GRUPOS_DE_SESION.length : i;
  };
  return recursos
    .filter((r) => r.kind !== 'assessment')
    .map((r, i) => ({ r, i }))
    .sort((a, b) => posicion(a.r.group) - posicion(b.r.group) || a.i - b.i)
    .map(({ r }) => r);
}
