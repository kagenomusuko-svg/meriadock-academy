import { enCarpetaDeLecturas, identificarLectura, type GitHubContentKind } from '@/lib/content/github';

/**
 * Presentación de los recursos académicos (fase 05). Transformaciones de la
 * capa de Academia, sin modificar las fuentes ni su descubrimiento
 * (docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md, §1): el Markdown original
 * permanece intacto en su repositorio.
 */

/**
 * Metadatos editoriales de la cabecera de una lectura (§5.3), con sus
 * variantes de género, número y precisión («Autora», «Obras», «Edición de
 * lectura», «Fuente doctrinal»…) y los identificadores bibliográficos.
 */
const ETIQUETA_EDITORIAL = /^(?:Sesi[oó]n|Estatuto|Estatus|Tipo|Autor(?:a|as|es)?|Obras?|Edici[oó]n(?:\s[^:]*)?|Selecci[oó]n(?:\s[^:]*)?|Versi[oó]n(?:\s[^:]*)?|Tramo sugerido|Lectura requerida|Tema de lectura|Fuente(?:\s[^:]*)?|Funci[oó]n|ISBN(?:\s[^:]*)?|DOI(?:\s[^:]*)?)$/i;
/** Rótulos pedagógicos que nunca forman parte de la ficha editorial. */
const ETIQUETA_PEDAGOGICA = /^(?:Pregunta|Instrucci[oó]n|Tarea|Consigna|Objetivo|Prop[oó]sito)/i;
const LINEA_CON_ETIQUETA = /^\*\*([^*\r\n]{1,60}?):\*\*/;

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

/**
 * Retira la ficha editorial que sigue al título de una lectura: líneas
 * «**Etiqueta:** …» contiguas cuya primera etiqueta es editorial (§5.3).
 * Dentro de la ficha también se retiran las etiquetas complementarias
 * (p. ej. la situación de derechos de cada obra), pero nunca un rótulo
 * pedagógico como «Pregunta de lectura». Un separador «---» tras la ficha
 * también se retira.
 */
function stripLeadingReadingMetadata(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => /^#\s+\S/.test(line.trim()));
  if (headingIndex < 0) return markdown;

  let index = headingIndex + 1;
  while (index < lines.length && !lines[index].trim()) index += 1;

  let removedMetadata = false;
  while (index < lines.length) {
    const etiqueta = lines[index].trim().match(LINEA_CON_ETIQUETA)?.[1]?.trim();
    if (!etiqueta || ETIQUETA_PEDAGOGICA.test(etiqueta)) break;
    if (!removedMetadata && !ETIQUETA_EDITORIAL.test(etiqueta)) break;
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
 * Un solo título por página: los encabezados de primer nivel del cuerpo
 * (p. ej. «# Lectura editorial del diplomado», «# Libro II») bajan un
 * nivel, y con ellos los encabezados que les siguen, para conservar la
 * jerarquía relativa. La fuente no se modifica.
 */
function unSoloTitulo(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const titulo = lines.findIndex((line) => /^#\s+\S/.test(line));
  if (titulo < 0) return markdown;
  let desplazar = false;
  for (let i = titulo + 1; i < lines.length; i += 1) {
    const match = lines[i].match(/^(#{1,6})(\s+\S.*)$/);
    if (!match) continue;
    if (match[1].length === 1) desplazar = true;
    if (desplazar) lines[i] = `${'#'.repeat(Math.min(match[1].length + 1, 6))}${match[2]}`;
  }
  return lines.join('\n');
}

/**
 * Lectura: el título de la página es el de su identidad (§5): la obra y
 * su sección en las externas; el título conceptual en las propias y en las
 * de autoría no comprobable (presentación neutral). Se retiran el
 * encabezado organizativo «Lectura N · …» y el descriptor de la fuente,
 * que el título sustituye.
 */
function prepararLectura(original: string, prepared: string) {
  const identidad = identificarLectura(original);
  let texto = prepared.replace(/^\s*#\s+Lectura\s+\d+\b[^\r\n]*(?:\r?\n)+/im, '');
  if (!identidad) return texto.replace(/^##\s+(.+?)\s*$/m, '# $1');

  if (identidad.lineaDelDescriptor) {
    const lineas = texto.split(/\r?\n/);
    const indice = lineas.findIndex((linea) => linea.trimEnd() === identidad.lineaDelDescriptor?.trimEnd());
    if (indice >= 0) lineas.splice(indice, 1);
    texto = lineas.join('\n');
  }
  return `# ${identidad.encabezado}\n\n${texto.replace(/^\s+/, '')}`;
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
    prepared = stripLeadingReadingMetadata(prepararLectura(markdown, prepared));
  }

  if (kind === 'activity') {
    prepared = prepared.replace(
      /^(#{1,6})\s+Actividad\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim,
      '$1 $2',
    );
  }

  return unSoloTitulo(limpiarPrimerTitulo(promoverTitulo(prepared)));
}

/**
 * Recurso de la presentación del programa: el encabezado estructural común
 * («# Presentación del …») no se repite en cada recurso (§3, por analogía
 * con la identidad de la sesión); el nombre del recurso pasa a ser el título.
 */
export function prepararRecursoDePresentacion(markdown: string) {
  const sinIdentidad = markdown.replace(/^\uFEFF?\s*#\s+Presentaci[oó]n\b[^\r\n]*(?:\r?\n)+/i, '');
  return unSoloTitulo(limpiarPrimerTitulo(promoverTitulo(sinIdentidad)));
}

/**
 * Categoría visible (AC05-02). El descubrimiento clasifica por subcadenas
 * del nombre: una lectura cuyo archivo contiene «actividad» (p. ej.
 * «…_AmorComoActividad_Guia.md») dentro de una carpeta de lecturas queda
 * como actividad. Sin modificar el descubrimiento, la capa de Academia
 * presenta como lectura todo recurso de una carpeta de lecturas, salvo la
 * autoevaluación. La ruta, el slug y el orden no cambian.
 */
export function presentarRecursos<T extends { kind: GitHubContentKind; group: string; path: string }>(recursos: T[]): T[] {
  return recursos.map((recurso) =>
    recurso.kind !== 'assessment' && recurso.kind !== 'reading' && enCarpetaDeLecturas(recurso.path)
      ? { ...recurso, kind: 'reading' as GitHubContentKind, group: 'Lecturas' }
      : recurso,
  );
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
