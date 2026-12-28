import { listDirectory, slugify } from '@/lib/content/github';
import type { SesionDelPrograma } from './server';
import type { FormationCourse } from '@/types/formation';

// Nunca resolver una ruta proporcionada por el Markdown. Se parte de las
// sesiones ya autorizadas y se vuelve a comprobar el acceso en el destino.
export async function enlazarRemisiones(texto: string, curso: FormationCourse, sesiones: SesionDelPrograma[]) {
  if (!curso.institutional_review || !curso.source_repository) return texto;
  const patron = /sesión (\d+)(?:, «((?:[^«»\n]|«[^»\n]*»)+)»(?:, apartado «Respuesta (\d+)»)?| · (Hojas de trabajo|Hojas complementarias) · ([^\n|]+))/gi;
  const indices = new Set(Array.from(texto.matchAll(patron), m => Number(m[1])));
  const rutas = new Map<number, string[]>();
  await Promise.all(Array.from(indices, async numero => {
    const ruta = sesiones[numero - 1]?.source_path;
    if (!ruta || !ruta.startsWith(curso.source_root + '/')) return;
    try {
      const archivos = await listDirectory(curso.source_repository!, ruta);
      rutas.set(numero, archivos.filter(a => a.type === 'file' && a.name.endsWith('.md')).map(a => slugify(a.name)));
    } catch {
      // La referencia textual sigue siendo utilizable si falla el listado.
    }
  }));
  return texto.replace(patron, (original, n, titulo, pregunta, hojas, seccion) => {
    const archivos = rutas.get(Number(n));
    if (!archivos?.length) return original;
    const clave = hojas ? "herramientas-" + slugify(hojas) : slugify(titulo);
    const nombre = clave === 'respuestas-a-los-ejercicios-del-manual' ? 'respuestas-del-manual'
      : clave === 'apertura-del-manual' ? 'apertura' : clave;
    const archivo = archivos.length === 1 ? archivos[0] : archivos.find(a => a.replace(/^\d+-/, '') === nombre + '-md');
    if (!archivo) return original;
    const ancla = pregunta ? '#respuesta-' + pregunta : seccion ? '#hoja-' + slugify(seccion) : '';
    return '[' + original + '](/instituto-politecnico-meriadock/formacion/' + curso.slug + '/' + sesiones[Number(n)-1].slug + '/recurso/' + archivo + ancla + ')';
  });
}
