/**
 * Secciones que se consultan después del propio intento y se presentan
 * plegadas: «Material que se abre después» y «Respuesta(s) comentada(s)».
 * Convención de autoría: son las últimas secciones del recurso, con
 * encabezado de segundo nivel y exactamente ese nombre
 * (docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md §4). Un «---» justo antes de
 * cada una pertenece a ella. Sin esas secciones, el recurso no cambia.
 */
const SECCION_PLEGADA = /^##[ \t]+(Material que se abre después|Respuestas? comentadas?)[ \t]*$/gim;

export function separarSeccionesPlegadas(markdown: string): { cuerpo: string; plegadas: { titulo: string; markdown: string }[] } {
  const marcas = Array.from(markdown.matchAll(SECCION_PLEGADA));
  if (marcas.length === 0) return { cuerpo: markdown, plegadas: [] };
  const sinSeparador = (texto: string) => texto.trimEnd().replace(/\n-{3,}$/, '').trim();
  return {
    cuerpo: sinSeparador(markdown.slice(0, marcas[0].index)),
    plegadas: marcas
      .map((marca, i) => ({
        titulo: marca[1],
        markdown: sinSeparador(markdown.slice(marca.index! + marca[0].length, marcas[i + 1]?.index)),
      }))
      .filter((seccion) => seccion.markdown),
  };
}
