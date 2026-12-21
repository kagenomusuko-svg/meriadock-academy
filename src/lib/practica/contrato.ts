/**
 * Etapa funcional 01, EF-03 (D-57): práctica guiada con Prometeo, opción A
 * del estudio EF-02. Academia publica el caso, la consigna y la solución
 * comentada; el cálculo se hace en la isla de Prometeo, que no se toca ni se
 * duplica. Sin migraciones ni datos nuevos.
 *
 * Modelo M-1 (D-56): todo queda latente tras el interruptor de servidor
 * `ACADEMIA_PROMETEO_DIDACTICO`. Desactivado, los archivos de práctica no se
 * descubren (ni como recurso ni como contenido) y Academia se comporta
 * exactamente igual que antes.
 *
 * Convención de autoría (docs/etapa-funcional-01/plantillas/): un archivo
 * Markdown de la sesión cuyo nombre contiene «Practica_Prometeo», p. ej.
 * `09_Practica_Prometeo_1_Titulo.md`. La solución comentada es la última
 * sección, con el encabezado `## Solución comentada`.
 */
export const INTERRUPTOR_DE_PRACTICA = 'ACADEMIA_PROMETEO_DIDACTICO';

/** Lectura en tiempo de ejecución (variable de servidor, no se incrusta). */
export function practicaActiva(): boolean {
  return process.env[INTERRUPTOR_DE_PRACTICA] === '1';
}

const MARCA_DE_PRACTICA = /practica[\s_-]*prometeo/;

/** El nombre del archivo identifica una práctica con Prometeo. */
export function esArchivoDePractica(nombre: string): boolean {
  const normalizado = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return MARCA_DE_PRACTICA.test(normalizado);
}

const ENCABEZADO_DE_SOLUCION = /^#{2,3}\s+Soluci[oó]n comentada\s*$/im;

/**
 * Separa la solución comentada (desde su encabezado hasta el final) del resto
 * de la práctica, para mostrarla plegada. Sin encabezado, no hay solución.
 */
export function separarSolucion(markdown: string): { practica: string; solucion: string | null } {
  const coincidencia = ENCABEZADO_DE_SOLUCION.exec(markdown);
  if (!coincidencia) return { practica: markdown, solucion: null };
  // Un separador «---» justo antes de la solución pertenece a ella.
  const practica = markdown.slice(0, coincidencia.index).trimEnd().replace(/\n-{3,}$/, '').trimEnd();
  const solucion = markdown.slice(coincidencia.index + coincidencia[0].length).trim();
  return { practica, solucion: solucion || null };
}
