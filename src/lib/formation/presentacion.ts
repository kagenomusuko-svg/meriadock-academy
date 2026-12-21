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
const PREFIJO_ORGANIZATIVO = /^(?:Bloque|Actividad|Pr[aá]ctica(?:\s+(?:con\s+)?Prometeo)?|Herramienta(?:\s+de\s+aplicaci[oó]n)?)\s+\d+\s*(?:[·:—–-]\s*)?/i;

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
  practice: 'Práctica con Prometeo',
  assessment: 'Evaluación',
  supplemental: 'Presentación',
};

/** Categorías vigentes de la sesión, en su orden académico. */
export const GRUPOS_DE_SESION = ['Contenido', 'Lecturas', 'Actividades', 'Práctica con Prometeo', 'Trabajo privado'] as const;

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

// ---------------------------------------------------------------------------
// Control editorial y referencias técnicas internas (ampliación correctiva
// 02, resolución de E-1). Regla general, sin excepciones por archivo, por
// bloques de Markdown (los bloques de código cercados no se tocan):
//
// 1. Una sección cuyo título declara «control editorial» se oculta con su
//    contenido (hasta el siguiente título de nivel igual o superior).
// 2. Un párrafo cuya etiqueta en negrita declara «control editorial» se
//    oculta.
// 3. Un párrafo que sólo contiene una ruta interna del repositorio se oculta.
// 4. Dentro del texto, una ruta interna se retira con su conector («, ruta»,
//    «de ruta», «en ruta»); el resto del párrafo se conserva.
// 5. Un párrafo introductorio («…:») que sólo introducía lo retirado se
//    oculta, y también el título de una sección que queda vacía por esta
//    regla (nunca una sección vacía en la fuente).
//
// Ruta interna: rutas de archivo del corpus (`corpus/…`, `Paradigma/…`,
// `…/corpus/…`) o rutas relativas de archivos Markdown. Los enlaces (URL),
// las referencias bibliográficas, las notas y las consignas no se tocan.

const CARACTER_DE_RUTA = '[^\\s`)»"\'<>]';
const RUTA_INTERNA = `(?:Paradigma\\/${CARACTER_DE_RUTA}*|(?:[\\w.-]+\\/)*corpus\\/${CARACTER_DE_RUTA}*|(?:[\\w.-]+\\/)+[\\w.-]+\\.md)`;
const ES_RUTA_INTERNA = new RegExp(`^${RUTA_INTERNA}$`, 'i');
const RUTA_EN_CODIGO = /`([^`\r\n]+)`/g;
const RUTA_SUELTA = new RegExp(String.raw`(?<![\w/:.@-])${RUTA_INTERNA}`, 'gi');
const CONECTOR_FINAL = /\s*(?:,|\b(?:de|del|en)\b)?\s*$/i;
const TITULO = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const DECLARA_CONTROL_EDITORIAL = /control\s+editorial/i;

type Bloque = {
  lineas: string[];
  tipo: 'titulo' | 'parrafo' | 'codigo' | 'separador' | 'vacio';
  nivel?: number;
  oculto?: boolean;
  retirado?: boolean;
};
const SEPARADOR = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;

function bloquesDe(markdown: string): Bloque[] {
  const bloques: Bloque[] = [];
  const lineas = markdown.split(/\r?\n/);
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    if (/^\s*(```|~~~)/.test(linea)) {
      const valla = linea.trim().slice(0, 3);
      const codigo = [linea];
      while (++i < lineas.length) {
        codigo.push(lineas[i]);
        if (lineas[i].trim().startsWith(valla)) break;
      }
      bloques.push({ lineas: codigo, tipo: 'codigo' });
    } else if (!linea.trim()) {
      bloques.push({ lineas: [linea], tipo: 'vacio' });
    } else if (SEPARADOR.test(linea)) {
      bloques.push({ lineas: [linea], tipo: 'separador' });
    } else if (TITULO.test(linea)) {
      bloques.push({ lineas: [linea], tipo: 'titulo', nivel: TITULO.exec(linea)![1].length });
    } else {
      const parrafo = [linea];
      while (i + 1 < lineas.length && lineas[i + 1].trim() && !TITULO.test(lineas[i + 1]) && !/^\s*(```|~~~)/.test(lineas[i + 1])) {
        parrafo.push(lineas[++i]);
      }
      bloques.push({ lineas: parrafo, tipo: 'parrafo' });
    }
  }
  return bloques;
}

function sinRutasInternas(linea: string) {
  const sinCodigo = linea.replace(RUTA_EN_CODIGO, (codigo, contenido: string, desde: number) =>
    ES_RUTA_INTERNA.test(contenido.trim()) ? `\u0000${desde}\u0000` : codigo,
  );
  const marcada = sinCodigo.replace(RUTA_SUELTA, '\u0000r\u0000');
  if (!marcada.includes('\u0000')) return linea;
  // Cada ruta se retira con el conector que la precede.
  const partes = marcada.split(/\u0000[^\u0000]*\u0000/);
  let resultado = '';
  for (let i = 0; i < partes.length; i++) {
    resultado += i < partes.length - 1 ? partes[i].replace(CONECTOR_FINAL, '') : partes[i];
  }
  return resultado.replace(/\s+([.,;:])/g, '$1').replace(/([,;])\s*([.:])/g, '$2').replace(/\s{2,}/g, ' ').trimEnd();
}

const textoDeParrafo = (lineas: string[]) => lineas.map((l) => l.replace(/^\s*>\s?/, '')).join(' ').trim();
const SOLO_ETIQUETA = /^(?:\*\*[^*]+\*\*|[^\s:]+:)?\s*[.:,;]?\s*$/;

export function ocultarControlEditorial(markdown: string) {
  const bloques = bloquesDe(markdown);
  // 1. Secciones que declaran control editorial.
  for (let i = 0; i < bloques.length; i++) {
    const b = bloques[i];
    if (b.tipo !== 'titulo' || !DECLARA_CONTROL_EDITORIAL.test(b.lineas[0])) continue;
    b.oculto = b.retirado = true;
    for (let j = i + 1; j < bloques.length; j++) {
      if (bloques[j].tipo === 'titulo' && bloques[j].nivel! <= b.nivel!) break;
      bloques[j].oculto = bloques[j].retirado = true;
    }
  }
  // 2–4. Párrafos.
  for (const b of bloques) {
    if (b.oculto || b.tipo !== 'parrafo') continue;
    const texto = textoDeParrafo(b.lineas);
    const etiqueta = /^\*\*([^*]+)\*\*/.exec(texto)?.[1] ?? '';
    if (DECLARA_CONTROL_EDITORIAL.test(etiqueta)) {
      b.oculto = b.retirado = true;
      continue;
    }
    const lineas = b.lineas.map(sinRutasInternas);
    if (lineas.every((l, k) => l === b.lineas[k])) continue;
    const restante = textoDeParrafo(lineas);
    if (!restante || SOLO_ETIQUETA.test(restante)) b.oculto = b.retirado = true;
    else b.lineas = lineas;
  }
  // 5. Introducciones y títulos que sólo introducían lo retirado.
  const siguiente = (i: number) => {
    for (let j = i + 1; j < bloques.length; j++) if (bloques[j].tipo !== 'vacio') return j;
    return -1;
  };
  for (let i = 0; i < bloques.length; i++) {
    const b = bloques[i];
    if (b.oculto || b.tipo !== 'parrafo' || !textoDeParrafo(b.lineas).endsWith(':')) continue;
    const j = siguiente(i);
    if (j < 0 || !bloques[j].retirado) continue;
    // Lo siguiente visible, sin contar separadores: si es un título o el
    // final, la introducción ya no introduce nada.
    let k = j;
    while (k >= 0 && (bloques[k].oculto || bloques[k].tipo === 'separador')) k = siguiente(k);
    if (k < 0 || bloques[k].tipo === 'titulo') b.oculto = b.retirado = true;
  }
  // Títulos cuya sección tenía contenido y quedó vacía por esta regla.
  for (let i = bloques.length - 1; i >= 0; i--) {
    const b = bloques[i];
    if (b.oculto || b.tipo !== 'titulo') continue;
    let contenido = 0;
    let visibles = 0;
    for (let j = i + 1; j < bloques.length; j++) {
      const c = bloques[j];
      if (c.tipo === 'titulo' && c.nivel! <= b.nivel!) break;
      if (c.tipo === 'vacio' || c.tipo === 'separador') continue;
      contenido += 1;
      if (!c.oculto) visibles += 1;
    }
    if (contenido > 0 && visibles === 0) b.oculto = b.retirado = true;
  }
  const lineas = bloques.filter((b) => !b.oculto).flatMap((b) => b.lineas);
  // Sin separadores ni líneas vacías huérfanos al final del documento.
  while (lineas.length && (!lineas[lineas.length - 1].trim() || SEPARADOR.test(lineas[lineas.length - 1]))) lineas.pop();
  return lineas.join('\n').replace(/\n{3,}/g, '\n\n') + '\n';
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

  if (kind === 'practice') {
    prepared = prepared.replace(/^(#{1,6})\s+Pr[aá]ctica\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim, '$1 $2');
  }

  if (kind === 'activity') {
    prepared = prepared.replace(
      /^(#{1,6})\s+Actividad\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim,
      '$1 $2',
    );
  }

  return ocultarControlEditorial(unSoloTitulo(limpiarPrimerTitulo(promoverTitulo(prepared))));
}

/**
 * Recurso de la presentación del programa: el encabezado estructural común
 * («# Presentación del …») no se repite en cada recurso (§3, por analogía
 * con la identidad de la sesión); el nombre del recurso pasa a ser el título.
 */
export function prepararRecursoDePresentacion(markdown: string) {
  const sinIdentidad = markdown.replace(/^\uFEFF?\s*#\s+Presentaci[oó]n\b[^\r\n]*(?:\r?\n)+/i, '');
  return ocultarControlEditorial(unSoloTitulo(limpiarPrimerTitulo(promoverTitulo(sinIdentidad))));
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
