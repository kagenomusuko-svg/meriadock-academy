import type { AssessmentFeedbackItem } from '@/types/formation';

/**
 * Comprobación del resultado de una autoevaluación (fase 05, ampliación
 * correctiva 01, AC05-04). Módulo puro, compartido por la ruta de la API y
 * el formulario: ninguno muestra un resultado académico sin comprobar antes
 * los campos indispensables.
 *
 * No califica ni redefine el criterio de aprobación: `passed` es siempre el
 * del servicio (`submit_assessment`, sin cambios). Sólo se comprueba que la
 * respuesta esté completa (todos los campos indispensables presentes) y que
 * sea coherente consigo misma (tipos, intervalos y recuento de la
 * retroalimentación). Una respuesta que no supera la comprobación no se
 * presenta nunca como «no aprobada».
 */
export interface ResultadoComprobado {
  attempt_number: number;
  score: number;
  correct_count: number;
  total_questions: number;
  passed: boolean;
  feedback: AssessmentFeedbackItem[];
}

export const CAMPOS_INDISPENSABLES = ['attempt_number', 'score', 'correct_count', 'total_questions', 'passed'] as const;

export type Comprobacion =
  | { estado: 'valido'; resultado: ResultadoComprobado }
  /** Falta la respuesta o alguno de los campos indispensables. */
  | { estado: 'incompleto'; faltantes: string[] }
  /** Los campos están, pero no permiten comprobar el resultado. */
  | { estado: 'inconsistente'; motivo: string };

const entero = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const finito = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Elementos de retroalimentación con la forma del contrato. Las
 * explicaciones las decide quien llama (la ruta las toma de la fuente y
 * sólo para las respuestas correctas).
 */
function retroalimentacion(valor: unknown): AssessmentFeedbackItem[] | null {
  if (valor === undefined || valor === null) return [];
  if (!Array.isArray(valor)) return null;
  const elementos: AssessmentFeedbackItem[] = [];
  for (const item of valor) {
    if (!item || typeof item !== 'object') return null;
    const { id, correct, selected, explanation } = item as Record<string, unknown>;
    if (typeof id !== 'string' || !id || typeof correct !== 'boolean') return null;
    elementos.push({
      id,
      correct,
      selected: typeof selected === 'string' ? selected : null,
      explanation: typeof explanation === 'string' ? explanation : null,
    });
  }
  return elementos;
}

/**
 * `preguntas`: número de preguntas que muestra el formulario, cuando se
 * conoce; el resultado debe referirse a ese mismo número de preguntas.
 */
export function comprobarResultado(datos: unknown, preguntas?: number): Comprobacion {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return { estado: 'incompleto', faltantes: [...CAMPOS_INDISPENSABLES] };
  }
  const r = datos as Record<string, unknown>;
  const faltantes = CAMPOS_INDISPENSABLES.filter((campo) => r[campo] === undefined || r[campo] === null);
  if (faltantes.length) return { estado: 'incompleto', faltantes };

  const { attempt_number, score, correct_count, total_questions, passed } = r;
  if (typeof passed !== 'boolean') return { estado: 'inconsistente', motivo: 'passed' };
  if (!entero(attempt_number) || attempt_number < 1) return { estado: 'inconsistente', motivo: 'attempt_number' };
  if (!entero(total_questions) || total_questions < 1) return { estado: 'inconsistente', motivo: 'total_questions' };
  if (!entero(correct_count) || correct_count < 0 || correct_count > total_questions) {
    return { estado: 'inconsistente', motivo: 'correct_count' };
  }
  if (!finito(score) || score < 0 || score > 100) return { estado: 'inconsistente', motivo: 'score' };
  if (preguntas !== undefined && preguntas > 0 && total_questions !== preguntas) {
    return { estado: 'inconsistente', motivo: 'total_questions' };
  }

  const feedback = retroalimentacion(r.feedback);
  if (!feedback) return { estado: 'inconsistente', motivo: 'feedback' };
  if (new Set(feedback.map((f) => f.id)).size !== feedback.length || feedback.length > total_questions) {
    return { estado: 'inconsistente', motivo: 'feedback' };
  }
  // Retroalimentación parcial o completa (ampliación correctiva 02): los
  // aciertos informados no pueden superar `correct_count` ni los errores
  // informados el número de respuestas no acertadas. Con retroalimentación
  // de todas las preguntas, el recuento de aciertos debe coincidir.
  const aciertos = feedback.filter((f) => f.correct).length;
  const errores = feedback.length - aciertos;
  if (aciertos > correct_count || errores > total_questions - correct_count) {
    return { estado: 'inconsistente', motivo: 'feedback' };
  }
  if (feedback.length === total_questions && aciertos !== correct_count) {
    return { estado: 'inconsistente', motivo: 'feedback' };
  }

  return {
    estado: 'valido',
    resultado: { attempt_number, score, correct_count, total_questions, passed, feedback },
  };
}

/** Estado del registro del intento cuando no hay resultado que mostrar. */
export type RegistroDelIntento = 'no-registrado' | 'incierto';
