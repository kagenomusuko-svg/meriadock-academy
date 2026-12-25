import { readMarkdown } from '@/lib/content/github';
import { ErrorDeFuente, cargarSesion, leerRecursosDeSesion } from '@/lib/formation/contexto';
import { ETIQUETA_DE_TIPO, prepararRecursoDeSesion, recursosEnOrdenDeLectura, tituloVisible } from '@/lib/formation/presentacion';
import { separarSeccionesPlegadas } from '@/lib/formation/secciones';
import { EnlaceDeRegreso, EstadoDeFormacion, NavegacionSecuencial } from '@/components/formation/Formacion';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';
import { AccesoParaLaPractica, SolucionPlegada } from '@/components/formation/PracticaConPrometeo';
import { Callout } from '@/components/ui/Controls';
import { separarSolucion } from '@/lib/practica/contrato';
import { leerMiAccesoAPrometeo } from '@/lib/prometeo/servidor';
import { LockKeyhole } from 'lucide-react';

/**
 * Recurso de una sesión: lectura editorial (fase 05, R-26). Fondo claro de
 * página y superficie blanca de lectura; el Markdown se presenta con el
 * renderizador seguro de la Academia, sin modificar la fuente. Mismas
 * restricciones que la sesión (cargarSesion): programa y sesión publicados
 * e inscripción propia, también en el acceso directo por URL.
 */
export const dynamic = 'force-dynamic';

export default async function RecursoPage({
  params,
}: {
  params: { courseSlug: string; moduleSlug: string; resourceSlug: string };
}) {
  const carga = await cargarSesion(params.courseSlug, params.moduleSlug);
  if (carga.estado === 'pagina') return carga.pagina;
  const { curso, sesion, supabase, user } = carga.contexto;
  const base = `/formacion/${curso.slug}/${sesion.slug}`;
  const volverALaSesion = { href: base, texto: 'Volver a la sesión' };

  const recursos = await leerRecursosDeSesion(curso, sesion);
  if (recursos.estado === 'error') return <ErrorDeFuente volver={volverALaSesion} />;
  const navegables = recursos.estado === 'ok' ? recursosEnOrdenDeLectura(recursos.valor) : [];
  const indice = navegables.findIndex((r) => r.slug === params.resourceSlug);
  if (indice < 0)
    return (
      <EstadoDeFormacion
        variante="inexistente"
        titulo="No encontramos este recurso"
        mensaje="La dirección no corresponde a ningún recurso publicado de esta sesión. Vuelve a la sesión para consultar sus recursos."
        volver={volverALaSesion}
      />
    );
  const recurso = navegables[indice];

  let markdown: string;
  try {
    markdown = await readMarkdown(curso.source_repository!, recurso.path);
  } catch {
    return <ErrorDeFuente volver={volverALaSesion} />;
  }
  let preparado = prepararRecursoDeSesion(markdown, recurso.kind);
  // Una sola h1 por página: si la fuente no tiene encabezado, el nombre
  // visible del recurso hace de título (presentación, no contenido).
  if (!/^#\s+\S/m.test(preparado)) preparado = `# ${tituloVisible(recurso.title)}\n\n${preparado}`;

  // EF-03 (D-57): sólo se descubren prácticas con el interruptor activo.
  const esPractica = recurso.kind === 'practice';
  const practica = esPractica ? separarSolucion(preparado) : null;
  if (practica) preparado = practica.practica;
  // Material y respuestas que se abren después del propio intento.
  const { cuerpo, plegadas } =
    recurso.kind === 'content' || recurso.kind === 'activity'
      ? separarSeccionesPlegadas(preparado)
      : { cuerpo: preparado, plegadas: [] };
  const accesoAPrometeo = esPractica ? await leerMiAccesoAPrometeo(supabase, user.id) : null;

  const anterior = indice > 0 ? navegables[indice - 1] : null;
  const siguiente = indice < navegables.length - 1 ? navegables[indice + 1] : null;
  const evaluacion = sesion.evaluacion?.publicada;

  return (
    <main className="marco space-y-6 py-6 sm:py-8 lg:space-y-8 lg:py-10">
      <div className="mx-auto max-w-[44rem] space-y-4">
        <EnlaceDeRegreso href={base}>
          Sesión {sesion.numero} · {sesion.title}
        </EnlaceDeRegreso>
        <p className="text-antetitulo font-bold uppercase text-verde-700">{ETIQUETA_DE_TIPO[recurso.kind]}</p>
        {recurso.kind === 'private_tool' ? (
          <Callout eyebrow="Trabajo privado" icon={<LockKeyhole size={16} />}>
            Este recurso no se entrega ni forma parte de la calificación.
          </Callout>
        ) : null}
        {accesoAPrometeo ? <AccesoParaLaPractica lectura={accesoAPrometeo} /> : null}
      </div>

      <div className="mx-auto max-w-[44rem] rounded-tarjeta border border-slate-200/80 bg-white px-5 py-8 shadow-tarjeta sm:px-10 sm:py-12 lg:px-16 lg:py-14">
        <MarkdownArticle markdown={cuerpo} />
      </div>

      {practica?.solucion ? (
        <div className="mx-auto max-w-[44rem]">
          <SolucionPlegada markdown={practica.solucion} />
        </div>
      ) : null}

      {plegadas.map((seccion, i) => (
        <div key={i} className="mx-auto max-w-[44rem]">
          <SolucionPlegada
            markdown={seccion.markdown}
            rotulo={`Mostrar ${/^Material/i.test(seccion.titulo) ? 'el' : /^Respuestas/i.test(seccion.titulo) ? 'las' : 'la'} ${seccion.titulo.charAt(0).toLocaleLowerCase('es-MX')}${seccion.titulo.slice(1)}`}
          />
        </div>
      ))}

      <div className="mx-auto max-w-[44rem]">
        <NavegacionSecuencial
          etiqueta="Navegación entre recursos de la sesión"
          anterior={anterior ? { href: `${base}/recurso/${anterior.slug}`, titulo: tituloVisible(anterior.title) } : null}
          siguiente={
            siguiente
              ? { href: `${base}/recurso/${siguiente.slug}`, titulo: tituloVisible(siguiente.title) }
              : evaluacion
                ? { href: `${base}/evaluacion`, titulo: 'Autoevaluación de la sesión' }
                : null
          }
        />
      </div>
    </main>
  );
}
