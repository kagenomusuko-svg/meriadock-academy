import { ArrowLeft, ClipboardCheck, History, ListOrdered, Target } from 'lucide-react';
import { readMarkdown } from '@/lib/content/github';
import { parseAssessmentMarkdown } from '@/lib/content/assessment';
import { ErrorDeFuente, cargarSesion, leerRecursosDeSesion } from '@/lib/formation/contexto';
import { recursosEnOrdenDeLectura, tituloVisible } from '@/lib/formation/presentacion';
import { AssessmentForm } from '@/components/formation/AssessmentForm';
import { HistorialDeIntentos, SeguimientoDelIntento } from '@/components/formation/SeguimientoDelIntento';
import { EstadoDeFormacion, FalloDeConsulta, NavegacionSecuencial, fecha } from '@/components/formation/Formacion';
import { ButtonLink } from '@/components/ui/Button';
import { DataTile, IdentityCard, SectionCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Autoevaluación de la sesión (fase 05). Mismas restricciones que la sesión
 * (cargarSesion) y, además, autoevaluación publicada. Al navegador sólo
 * llegan enunciados y opciones (`questions`): la clave de calificación y
 * las explicaciones permanecen en el servidor. Número de preguntas y
 * criterio con datos registrados; sin criterio registrado no se infiere.
 *
 * Ampliación correctiva 02: el estado del encabezado y el historial se
 * presentan como derivados de los intentos registrados; el resultado del
 * formulario, como el del envío actual (SeguimientoDelIntento).
 */
export const dynamic = 'force-dynamic';

const INTENTOS_VISIBLES = 10;

type Intento = { attempt_number: number | null; score: number | null; passed: boolean; submitted_at: string | null };

export default async function EvaluacionPage({ params }: { params: { courseSlug: string; moduleSlug: string } }) {
  const carga = await cargarSesion(params.courseSlug, params.moduleSlug);
  if (carga.estado === 'pagina') return carga.pagina;
  const { supabase, user, curso, sesion } = carga.contexto;
  const base = `/formacion/${curso.slug}/${sesion.slug}`;
  const volverALaSesion = { href: base, texto: 'Volver a la sesión' };

  if (!sesion.evaluacion)
    return (
      <EstadoDeFormacion
        variante="inexistente"
        titulo="Esta sesión no tiene autoevaluación"
        mensaje="No hay una autoevaluación registrada para esta sesión."
        volver={volverALaSesion}
      />
    );
  if (!sesion.evaluacion.publicada)
    return (
      <EstadoDeFormacion
        variante="no-publicado"
        titulo="La autoevaluación no está disponible"
        mensaje="La autoevaluación de esta sesión no está publicada en este momento."
        volver={volverALaSesion}
      />
    );

  const [evaluacionLeida, intentosLeidos, recursos] = await Promise.all([
    supabase.from('assessments').select('id,title,source_path,passing_score,status').eq('id', sesion.evaluacion.id).limit(1),
    supabase
      .from('assessment_attempts')
      .select('attempt_number,score,passed,submitted_at', { count: 'exact' })
      .eq('user_id', user.id)
      .eq('assessment_id', sesion.evaluacion.id)
      .order('attempt_number', { ascending: false })
      .limit(INTENTOS_VISIBLES),
    leerRecursosDeSesion(curso, sesion),
  ]);
  if (evaluacionLeida.error || !Array.isArray(evaluacionLeida.data))
    return <FalloDeConsulta que="la autoevaluación" volver={volverALaSesion} />;
  const evaluacion = evaluacionLeida.data[0] as
    | { id: string; title: string | null; source_path: string | null; passing_score: number | null; status: string }
    | undefined;
  if (!evaluacion || evaluacion.status !== 'published')
    return (
      <EstadoDeFormacion
        variante="no-publicado"
        titulo="La autoevaluación no está disponible"
        mensaje="La autoevaluación de esta sesión no está publicada en este momento."
        volver={volverALaSesion}
      />
    );
  if (!curso.source_repository || !evaluacion.source_path) return <ErrorDeFuente volver={volverALaSesion} />;

  let preguntas;
  try {
    preguntas = parseAssessmentMarkdown(await readMarkdown(curso.source_repository, evaluacion.source_path)).questions;
  } catch {
    return <ErrorDeFuente volver={volverALaSesion} />;
  }

  const intentos = intentosLeidos.error ? null : ((intentosLeidos.data ?? []) as Intento[]);
  const totalDeIntentos = intentosLeidos.error ? null : intentosLeidos.count ?? intentos?.length ?? 0;
  const aprobacion = typeof evaluacion.passing_score === 'number' ? evaluacion.passing_score : null;
  const navegables = recursos.estado === 'ok' ? recursosEnOrdenDeLectura(recursos.valor) : [];
  const anterior = navegables.length ? navegables[navegables.length - 1] : null;

  return (
    <main className="marco space-y-6 py-8 sm:py-10 lg:space-y-8 lg:py-12">
      <IdentityCard as="header" labelledBy="evaluacion-titulo">
        <div className="mb-6 max-w-sm">
          <ButtonLink href={base} variant="light" fullWidth icon={<ArrowLeft size={18} />}>
            Volver a la sesión
          </ButtonLink>
        </div>
        <Eyebrow tone="dark" icon={<ClipboardCheck size={16} />}>
          Sesión {sesion.numero} · Autoevaluación
        </Eyebrow>
        <AccentTitle tone="dark" size="course" id="evaluacion-titulo" className="mt-2">
          {evaluacion.title || 'Autoevaluación de la sesión'}
        </AccentTitle>
        <p className="mt-4 max-w-3xl text-cuerpo text-white/85">{sesion.title}</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: <ListOrdered size={20} />, label: 'Preguntas', value: String(preguntas.length) },
            ...(aprobacion !== null
              ? [{ icon: <Target size={20} />, label: 'Aprobación', value: `${aprobacion} % de respuestas correctas` }]
              : []),
            {
              icon: <ClipboardCheck size={20} />,
              label: 'Estado en el historial',
              value: sesion.evaluacion.aprobada ? 'Aprobada' : 'Pendiente',
            },
            {
              icon: <History size={20} />,
              label: 'Intentos registrados',
              value: totalDeIntentos === null ? 'No disponible' : String(totalDeIntentos),
            },
          ].map((dato) => (
            <li key={dato.label}>
              <DataTile icon={dato.icon} label={dato.label} value={dato.value} />
            </li>
          ))}
        </ul>
      </IdentityCard>

      <SeguimientoDelIntento>
        {preguntas.length === 0 ? (
          <SectionCard>
            <EmptyState dashed icon={<ClipboardCheck />} title="La autoevaluación todavía no tiene preguntas disponibles" />
          </SectionCard>
        ) : (
          <AssessmentForm assessmentId={evaluacion.id} questions={preguntas} />
        )}

        <HistorialDeIntentos
          intentos={
            intentos === null
              ? null
              : intentos.map((intento) => ({
                  numero: intento.attempt_number,
                  puntaje: intento.score,
                  aprobado: intento.passed,
                  fecha: fecha(intento.submitted_at),
                }))
          }
          total={totalDeIntentos}
        />
      </SeguimientoDelIntento>

      <NavegacionSecuencial
        etiqueta="Navegación de la autoevaluación"
        anterior={anterior ? { href: `${base}/recurso/${anterior.slug}`, titulo: tituloVisible(anterior.title) } : { href: base, titulo: `Sesión ${sesion.numero} · ${sesion.title}` }}
        siguiente={null}
      />
    </main>
  );
}
