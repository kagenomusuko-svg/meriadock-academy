import type { ReactNode } from 'react';

/**
 * Lectura editorial de los recursos académicos (fase 05, R-28, F-READ).
 *
 * Renderizador mínimo y seguro de las construcciones Markdown que usan los
 * programas publicados: encabezados, párrafos con saltos de línea forzados,
 * negritas, cursivas, código en línea, enlaces (con formato anidado),
 * direcciones web sueltas, listas, citas de varias líneas, separadores y
 * tablas. Sólo genera elementos de React: el HTML del Markdown se muestra
 * como texto y nunca se interpreta. Los enlaces sólo admiten http, https y
 * mailto; cualquier otro esquema (javascript:, data:, …) se muestra como
 * texto sin enlace. La ampliación es sólo de presentación: no altera el
 * descubrimiento ni el procesamiento académico de las fuentes.
 */

const ESQUEMA_PERMITIDO = /^(?:https?:\/\/|mailto:)/i;

export function enlaceSeguro(href: string): string | null {
  const limpio = href.trim();
  if (/^\/(?:instituto-politecnico-meriadock|academia)\/formacion\/[a-z0-9-]+\/[a-z0-9-]+\/recurso\/[a-z0-9-]+(?:#(?:respuesta-\d+|hoja-[a-z0-9-]+))?$/.test(limpio)) return limpio;
  return ESQUEMA_PERMITIDO.test(limpio) ? limpio : null;
}

// ---- En línea -----------------------------------------------------------------

type Token = { tipo: 'texto'; valor: string } | { tipo: 'nodo'; nodo: ReactNode };

/** Busca el cierre de `[texto](destino)` respetando corchetes anidados. */
function leerEnlace(texto: string, desde: number): { etiqueta: string; destino: string; fin: number } | null {
  let profundidad = 0;
  let i = desde;
  for (; i < texto.length; i += 1) {
    if (texto[i] === '[') profundidad += 1;
    else if (texto[i] === ']') {
      profundidad -= 1;
      if (profundidad === 0) break;
    }
  }
  if (profundidad !== 0 || texto[i + 1] !== '(') return null;
  const cierre = texto.indexOf(')', i + 2);
  if (cierre < 0) return null;
  const destino = texto.slice(i + 2, cierre).trim().split(/\s+/)[0] ?? '';
  return { etiqueta: texto.slice(desde + 1, i), destino, fin: cierre + 1 };
}

function Enlace({ href, children, clave }: { href: string; children: ReactNode; clave: string }) {
  const externo = /^https?:/i.test(href);
  return (
    <a
      key={clave}
      href={href}
      {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="font-medium text-verde-700 underline decoration-verde-200 decoration-2 underline-offset-[3px] [overflow-wrap:anywhere] hover:decoration-verde-700"
    >
      {children}
      {externo ? <span className="sr-only"> (se abre en una pestaña nueva)</span> : null}
    </a>
  );
}

/** Convierte el texto en línea en nodos de React (sin HTML). */
export function enLinea(texto: string, clave = 'i', conEnlaces = true): ReactNode[] {
  const nodos: ReactNode[] = [];
  let buffer = '';
  let i = 0;
  const vaciar = () => {
    if (buffer) nodos.push(buffer);
    buffer = '';
  };
  while (i < texto.length) {
    const resto = texto.slice(i);
    const k = `${clave}-${nodos.length}`;

    if (resto[0] === '\\' && /[\\`*_[\]()#>|!-]/.test(resto[1] ?? '')) {
      buffer += resto[1];
      i += 2;
      continue;
    }
    if (resto[0] === '`') {
      const fin = resto.indexOf('`', 1);
      if (fin > 0) {
        vaciar();
        nodos.push(
          <code key={k} className="rounded bg-tinte-gris px-1.5 py-0.5 text-[0.9em] text-verde-950">
            {resto.slice(1, fin)}
          </code>,
        );
        i += fin + 1;
        continue;
      }
    }
    if (resto[0] === '[') {
      const enlace = leerEnlace(texto, i);
      if (enlace) {
        vaciar();
        const contenido = enLinea(enlace.etiqueta, k, false);
        const href = conEnlaces ? enlaceSeguro(enlace.destino) : null;
        nodos.push(
          href ? (
            <Enlace key={k} clave={k} href={href}>
              {contenido}
            </Enlace>
          ) : (
            <span key={k}>{contenido}</span>
          ),
        );
        i = enlace.fin;
        continue;
      }
    }
    if (resto.startsWith('**')) {
      let fin = resto.indexOf('**', 2);
      // «***» de cierre (cursiva anidada al final de la negrita): la
      // negrita cierra con los dos últimos asteriscos.
      while (fin > 2 && resto[fin + 2] === '*') fin += 1;
      if (fin > 2) {
        vaciar();
        nodos.push(
          <strong key={k} className="font-semibold text-slate-900">
            {enLinea(resto.slice(2, fin), k, conEnlaces)}
          </strong>,
        );
        i += fin + 2;
        continue;
      }
    }
    if (resto[0] === '*' && resto[1] !== '*' && resto[1] !== ' ') {
      const fin = resto.indexOf('*', 1);
      if (fin > 1) {
        vaciar();
        nodos.push(<em key={k}>{enLinea(resto.slice(1, fin), k, conEnlaces)}</em>);
        i += fin + 1;
        continue;
      }
    }
    const url = resto.match(/^https?:\/\/[^\s<>()]+[^\s<>().,;:!?»”'"]/);
    if (conEnlaces && url && !/[\w/]$/.test(buffer.slice(-1))) {
      vaciar();
      nodos.push(
        <Enlace key={k} clave={k} href={url[0]}>
          {url[0]}
        </Enlace>,
      );
      i += url[0].length;
      continue;
    }
    buffer += resto[0];
    i += 1;
  }
  vaciar();
  return nodos;
}

/** Texto en línea con saltos de línea forzados (dos espacios o «\»). */
function conSaltos(lineas: string[], clave: string): ReactNode[] {
  const nodos: ReactNode[] = [];
  lineas.forEach((linea, n) => {
    const salto = n < lineas.length - 1 && /(?: {2,}|\\)$/.test(linea);
    const texto = linea.replace(/(?: {2,}|\\)$/, '').trim();
    nodos.push(...enLinea(texto, `${clave}-${n}`));
    if (n < lineas.length - 1) nodos.push(salto ? <br key={`${clave}-br-${n}`} /> : ' ');
  });
  return nodos;
}

// ---- Bloques ------------------------------------------------------------------

const H = {
  1: 'mb-6 text-titulo-curso font-bold text-verde-950 lg:text-titulo-curso-lg',
  2: 'mt-12 mb-4 text-seccion font-bold text-verde-950 lg:text-seccion-lg',
  3: 'mt-9 mb-3 text-[1.3125rem] font-bold leading-snug text-verde-950 lg:text-[1.375rem]',
  4: 'mt-8 mb-2 text-[1.1875rem] font-semibold italic leading-snug text-verde-900 lg:text-[1.25rem]',
} as const;

const esSeparador = (l: string) => /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(l);
const esEncabezado = (l: string) => /^#{1,6}\s+\S/.test(l);
const esCita = (l: string) => /^\s*>/.test(l);
const esLista = (l: string) => /^\s*(?:[-*+]|\d+[.)])\s+\S/.test(l);
const esFilaDeTabla = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const esDivisionDeTabla = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(?:\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);

function celdas(fila: string) {
  const interior = fila.trim().replace(/^\|/, '').replace(/\|$/, '');
  const resultado: string[] = [];
  let actual = '';
  for (let i = 0; i < interior.length; i += 1) {
    if (interior[i] === '\\' && interior[i + 1] === '|') {
      actual += '|';
      i += 1;
    } else if (interior[i] === '|') {
      resultado.push(actual.trim());
      actual = '';
    } else actual += interior[i];
  }
  resultado.push(actual.trim());
  return resultado;
}

function bloques(lineas: string[], clave: string, hojas = false): ReactNode[] {
  const nodos: ReactNode[] = [];
  let i = 0;
  while (i < lineas.length) {
    const linea = lineas[i];
    const k = `${clave}-${nodos.length}`;
    if (!linea.trim()) {
      i += 1;
      continue;
    }
    if (esSeparador(linea)) {
      nodos.push(<hr key={k} className="my-10 h-px border-0 bg-slate-200" />);
      i += 1;
      continue;
    }
    if (esEncabezado(linea)) {
      const [, marcas, texto] = linea.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/)!;
      const nivel = Math.min(marcas.length, 4) as 1 | 2 | 3 | 4;
      const Tag = (`h${Math.min(marcas.length, 6)}`) as 'h1';
      nodos.push(
        <Tag key={k} id={/^Respuesta \d+$/i.test(texto) ? texto.toLowerCase().replace(' ', '-') :
            hojas && marcas.length > 1 ? 'hoja-' + texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : undefined} className={H[nivel]}>
          {enLinea(texto, k)}
        </Tag>,
      );
      i += 1;
      continue;
    }
    if (esCita(linea)) {
      const interior: string[] = [];
      while (i < lineas.length && esCita(lineas[i])) {
        interior.push(lineas[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      nodos.push(
        <blockquote
          key={k}
          className="my-7 space-y-3 rounded-r-xl border-l-4 border-verde-200 bg-verde-50/70 py-4 pl-5 pr-4 text-slate-700 sm:pl-6"
        >
          {bloques(interior, k)}
        </blockquote>,
      );
      continue;
    }
    if (esFilaDeTabla(linea) && i + 1 < lineas.length && esDivisionDeTabla(lineas[i + 1])) {
      const cabecera = celdas(linea);
      i += 2;
      const filas: string[][] = [];
      while (i < lineas.length && esFilaDeTabla(lineas[i])) {
        filas.push(celdas(lineas[i]));
        i += 1;
      }
      nodos.push(
        <div
          key={k}
          role="region"
          aria-label="Tabla (desplazable)"
          tabIndex={0}
          className="my-8 overflow-x-auto rounded-xl border border-slate-200 bg-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-verde-700"
        >
          <table className="w-full min-w-[28rem] border-collapse text-left text-[0.9em] leading-snug">
            <thead className="bg-verde-50">
              <tr>
                {cabecera.map((c, n) => (
                  <th key={n} scope="col" className="border-b border-slate-200 px-4 py-3 align-bottom font-semibold text-verde-950">
                    {enLinea(c.replace(/^\*\*(.*)\*\*$/, '$1'), `${k}-h${n}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((fila, f) => (
                <tr key={f} className="border-b border-slate-100 last:border-b-0">
                  {cabecera.map((_, n) => (
                    <td key={n} className="px-4 py-3 align-top text-slate-700">
                      {enLinea(fila[n] ?? '', `${k}-${f}-${n}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (esLista(linea)) {
      const ordenada = /^\s*\d+[.)]/.test(linea);
      const inicio = ordenada ? Number(linea.match(/^\s*(\d+)/)![1]) : undefined;
      const elementos: string[][] = [];
      while (i < lineas.length && lineas[i].trim()) {
        if (esLista(lineas[i]) && /^\s*\d+[.)]/.test(lineas[i]) === ordenada) {
          elementos.push([lineas[i].replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')]);
        } else if (esLista(lineas[i]) || esEncabezado(lineas[i]) || esCita(lineas[i]) || esSeparador(lineas[i])) {
          break;
        } else {
          elementos[elementos.length - 1].push(lineas[i]);
        }
        i += 1;
      }
      const Tag = ordenada ? 'ol' : 'ul';
      nodos.push(
        <Tag
          key={k}
          start={ordenada && inicio !== 1 ? inicio : undefined}
          className={`my-6 space-y-2.5 pl-7 marker:text-verde-700 ${ordenada ? 'list-decimal' : 'list-disc'}`}
        >
          {elementos.map((e, n) => (
            <li key={n} className="pl-1">
              {conSaltos(e, `${k}-${n}`)}
            </li>
          ))}
        </Tag>,
      );
      continue;
    }
    const parrafo: string[] = [];
    while (
      i < lineas.length &&
      lineas[i].trim() &&
      !esEncabezado(lineas[i]) &&
      !esCita(lineas[i]) &&
      !esSeparador(lineas[i]) &&
      !(esLista(lineas[i]) && parrafo.length === 0) &&
      !(esFilaDeTabla(lineas[i]) && esDivisionDeTabla(lineas[i + 1] ?? ''))
    ) {
      parrafo.push(lineas[i]);
      i += 1;
    }
    if (parrafo.length === 0) {
      // Línea que ninguna regla consumió: se muestra como texto.
      parrafo.push(lineas[i]);
      i += 1;
    }
    nodos.push(
      <p key={k} className="my-5">
        {conSaltos(parrafo, k)}
      </p>,
    );
  }
  return nodos;
}

/**
 * Artículo de lectura: superficie blanca la aporta la página; aquí, la
 * medida (≈ 62–72 caracteres), EB Garamond a 19/20 px e interlineado
 * 1,63/1,7 (F-READ-01).
 *
 * Fase 06, ampliación correctiva 01 (V-10): las cadenas sin punto de corte
 * (direcciones web, términos unidos por barras) se parten sólo cuando no
 * caben en el renglón (`overflow-wrap: break-word`), de modo que ni el
 * artículo ni la página desbordan; el resto del texto no cambia. Las tablas
 * conservan su desplazamiento horizontal interno. Los Markdown de origen no
 * se modifican.
 */
export function MarkdownArticle({ markdown, className = '' }: { markdown: string; className?: string }) {
  const lineas = markdown.replace(/\r/g, '').split('\n');
  return (
    <article
      lang="es"
      className={`lectura mx-auto max-w-[27em] text-lectura text-slate-800 [hyphens:manual] [overflow-wrap:break-word] lg:text-lectura-lg [&>*:first-child]:mt-0 ${className}`}
    >
      {bloques(lineas, 'b', /^# Hojas (de trabajo|complementarias)/m.test(markdown))}
    </article>
  );
}
