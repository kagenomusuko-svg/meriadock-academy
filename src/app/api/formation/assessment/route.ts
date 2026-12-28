import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { readMarkdown } from '@/lib/content/github';
import { parseAssessmentMarkdown } from '@/lib/content/assessment';
import { esFalloTransitorio } from '@/lib/fallos';
import { comprobarResultado, type RegistroDelIntento } from '@/lib/formation/calificacion';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Calificación de una autoevaluación (fase 05). La calificación es la del
 * servicio (`submit_assessment`, sin cambios); esta ruta:
 *
 * - comprueba que la autoevaluación, su sesión y su programa estén
 *   publicados (mismas restricciones que las páginas; nunca más débiles);
 * - distingue sesión ausente (401), fallo de comunicación o de consulta
 *   (503), recurso no disponible (404), fuente académica (502) y rechazo
 *   del servicio (400), sin reenviar mensajes técnicos;
 * - devuelve sólo los campos del contrato de presentación (lista blanca):
 *   ninguna clave de calificación, respuesta correcta ni explicación de una
 *   respuesta incorrecta llega al navegador;
 * - (AC05-04) comprueba los campos indispensables del resultado antes de
 *   presentarlo: una respuesta del servicio incompleta, nula o incoherente
 *   no se convierte en «no aprobada» (502 `respuesta-incompleta` o
 *   `resultado-no-comprobable`);
 * - (AC05-04) cada fallo indica si el intento no llegó a registrarse
 *   (`registro: 'no-registrado'`: el fallo ocurrió antes de invocar la
 *   calificación, o el servicio la rechazó con un código, lo que revierte la
 *   transacción) o si su registro no puede confirmarse (`'incierto'`: la
 *   calificación se invocó y no hay un resultado comprobable). Ante la
 *   incertidumbre no se reenvía nada: quien responde consulta su historial.
 */
type Codigo =
  | 'solicitud'
  | 'sesion'
  | 'red'
  | 'no-disponible'
  | 'fuente'
  | 'rechazo'
  | 'registro-incierto'
  | 'respuesta-incompleta'
  | 'resultado-no-comprobable';

function fallo(status: number, codigo: Codigo, error: string, registro: RegistroDelIntento = 'no-registrado') {
  return NextResponse.json({ error, codigo, registro }, { status, headers: { 'Cache-Control': 'no-store' } });
}

const MENSAJE_RED = 'No fue posible comunicarse con el servicio. Tu intento no se registró: inténtalo de nuevo.';
const MENSAJE_INCIERTO =
  'No fue posible confirmar si tu intento se registró. Revisa el historial de intentos de esta página antes de enviar otro.';
const MENSAJE_INCOMPLETO =
  'El servicio no devolvió un resultado completo, por lo que no se muestra ninguna calificación. Tu intento pudo haberse registrado: revisa el historial de intentos de esta página antes de enviar otro.';
const MENSAJE_NO_COMPROBABLE =
  'El resultado devuelto por el servicio no pudo comprobarse, por lo que no se muestra ninguna calificación. Tu intento pudo haberse registrado: revisa el historial de intentos de esta página antes de enviar otro.';

function esRespuestas(valor: unknown): valor is Record<string, string> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
  return Object.entries(valor).every(([clave, v]) => /^q\d{1,3}$/.test(clave) && typeof v === 'string' && v.length <= 4);
}

export async function POST(request: Request) {
  let cuerpo: { assessmentId?: unknown; responses?: unknown };
  try {
    cuerpo = await request.json();
  } catch {
    return fallo(400, 'solicitud', 'Solicitud incompleta.');
  }
  const { assessmentId, responses } = cuerpo ?? {};
  if (typeof assessmentId !== 'string' || !assessmentId || !esRespuestas(responses)) {
    return fallo(400, 'solicitud', 'Solicitud incompleta.');
  }

  // La calificación ya se invocó: a partir de aquí un fallo sin resultado
  // comprobable deja el registro del intento sin confirmar.
  let calificacionInvocada = false;
  try {
    const supabase = createClient();
    const {
      data: { user },
      error: errorDeSesion,
    } = await supabase.auth.getUser();
    if (!user) {
      return esFalloTransitorio(errorDeSesion)
        ? fallo(503, 'red', MENSAJE_RED)
        : fallo(401, 'sesion', 'Tu sesión ya no es válida. Vuelve a iniciar sesión para continuar.');
    }

    const { data: filas, error: errorDeEvaluacion } = await supabase
      .from('assessments')
      .select('id,course_id,module_id,source_path,status')
      .eq('id', assessmentId)
      .limit(1);
    if (errorDeEvaluacion || !Array.isArray(filas)) return fallo(503, 'red', MENSAJE_RED);
    const evaluacion = filas[0] as
      | { id: string; course_id: string; module_id: string | null; source_path: string | null; status: string | null }
      | undefined;
    const noDisponible = () => fallo(404, 'no-disponible', 'Esta autoevaluación no está disponible.');
    if (!evaluacion || evaluacion.status !== 'published' || !evaluacion.module_id) return noDisponible();

    const [curso, modulo] = await Promise.all([
      supabase.from('courses').select('source_repository,status').eq('id', evaluacion.course_id).limit(1),
      supabase.from('course_modules').select('status').eq('id', evaluacion.module_id).limit(1),
    ]);
    if (curso.error || modulo.error || !Array.isArray(curso.data) || !Array.isArray(modulo.data)) return fallo(503, 'red', MENSAJE_RED);
    const datosDelCurso = curso.data[0] as { source_repository: string | null; status: string } | undefined;
    const datosDelModulo = modulo.data[0] as { status: string } | undefined;
    if (datosDelCurso?.status !== 'published' || datosDelModulo?.status !== 'published') return noDisponible();
    if (!datosDelCurso.source_repository || !evaluacion.source_path) {
      return fallo(502, 'fuente', 'No fue posible cargar la autoevaluación desde la fuente académica.');
    }

    // Explicaciones desde la fuente, antes de registrar el intento: si la
    // fuente falla, el intento no se registra sin su retroalimentación.
    let explicaciones: Record<string, string>;
    try {
      explicaciones = parseAssessmentMarkdown(await readMarkdown(datosDelCurso.source_repository, evaluacion.source_path)).explanations;
    } catch {
      return fallo(502, 'fuente', 'No fue posible cargar la autoevaluación desde la fuente académica. Tu intento no se registró.');
    }

    calificacionInvocada = true;
    const { data, error } = await supabase.rpc('submit_assessment', {
      p_assessment_id: assessmentId,
      p_responses: responses,
    });
    if (error) {
      const codigo = String(error.code ?? '');
      // Sin código de PostgREST ni de PostgreSQL: la solicitud pudo llegar al
      // servicio (tiempo de espera, intermediario, conexión interrumpida).
      if (!codigo) return fallo(503, 'registro-incierto', MENSAJE_INCIERTO, 'incierto');
      if (codigo === 'PGRST301' || codigo === 'PGRST302') {
        return fallo(401, 'sesion', 'Tu sesión ya no es válida. Vuelve a iniciar sesión para continuar.');
      }
      return fallo(400, 'rechazo', 'El servicio no registró el intento. Si el problema continúa, comunícate con el Instituto.');
    }

    const comprobacion = comprobarResultado(data);
    if (comprobacion.estado === 'incompleto') return fallo(502, 'respuesta-incompleta', MENSAJE_INCOMPLETO, 'incierto');
    if (comprobacion.estado === 'inconsistente') return fallo(502, 'resultado-no-comprobable', MENSAJE_NO_COMPROBABLE, 'incierto');
    const resultado = comprobacion.resultado;
    return NextResponse.json(
      {
        attempt_number: resultado.attempt_number,
        score: resultado.score,
        correct_count: resultado.correct_count,
        total_questions: resultado.total_questions,
        passed: resultado.passed,
        // Lista blanca: id, acierto y opción elegida; la explicación, sólo
        // de las respuestas correctas (contrato vigente).
        feedback: resultado.feedback.map(({ id, correct, selected }) => ({
          id,
          correct,
          selected,
          explanation: correct ? explicaciones[id] ?? null : null,
        })),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return calificacionInvocada ? fallo(503, 'registro-incierto', MENSAJE_INCIERTO, 'incierto') : fallo(503, 'red', MENSAJE_RED);
  }
}
