import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { readMarkdown } from '@/lib/content/github';
import { parseAssessmentMarkdown } from '@/lib/content/assessment';
import { esFalloTransitorio } from '@/lib/fallos';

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
 *   respuesta incorrecta llega al navegador.
 */
type Codigo = 'solicitud' | 'sesion' | 'red' | 'no-disponible' | 'fuente' | 'rechazo';

function fallo(status: number, codigo: Codigo, error: string) {
  return NextResponse.json({ error, codigo }, { status, headers: { 'Cache-Control': 'no-store' } });
}

const MENSAJE_RED = 'No fue posible comunicarse con el servicio. Tu intento no se registró: inténtalo de nuevo.';

function esRespuestas(valor: unknown): valor is Record<string, string> {
  if (!valor || typeof valor !== 'object' || Array.isArray(valor)) return false;
  return Object.entries(valor).every(([clave, v]) => /^q\d{1,3}$/.test(clave) && typeof v === 'string' && v.length <= 4);
}

function numero(valor: unknown): number | null {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : null;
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

    const { data, error } = await supabase.rpc('submit_assessment', {
      p_assessment_id: assessmentId,
      p_responses: responses,
    });
    if (error) {
      const codigo = String(error.code ?? '');
      if (!codigo) return fallo(503, 'red', MENSAJE_RED);
      if (codigo === 'PGRST301' || codigo === 'PGRST302') {
        return fallo(401, 'sesion', 'Tu sesión ya no es válida. Vuelve a iniciar sesión para continuar.');
      }
      return fallo(400, 'rechazo', 'El servicio no registró el intento. Si el problema continúa, comunícate con la Academia.');
    }

    const resultado = (data ?? {}) as Record<string, unknown>;
    const feedback = Array.isArray(resultado.feedback) ? resultado.feedback : [];
    return NextResponse.json(
      {
        attempt_number: numero(resultado.attempt_number),
        score: numero(resultado.score),
        correct_count: numero(resultado.correct_count),
        total_questions: numero(resultado.total_questions),
        passed: resultado.passed === true,
        feedback: feedback
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
          .map((item) => {
            const id = typeof item.id === 'string' ? item.id : '';
            const correct = item.correct === true;
            return {
              id,
              correct,
              selected: typeof item.selected === 'string' ? item.selected : null,
              // Explicación sólo de las respuestas correctas (contrato vigente).
              explanation: correct ? explicaciones[id] ?? null : null,
            };
          }),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return fallo(503, 'red', MENSAJE_RED);
  }
}
