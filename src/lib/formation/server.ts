import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { CourseProgress, FormationCourse, FormationModule } from '@/types/formation';

export async function getAuthenticatedContext() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function getCourseBySlug(slug: string): Promise<FormationCourse | null> {
  const supabase = createClient();
  const { data } = await supabase
    .from('courses')
    .select('id,title,description,status,access_mode,slug,source_repository,source_root')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  return (data as FormationCourse | null) || null;
}

export async function getCourseModules(courseId: string): Promise<FormationModule[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('course_modules')
    .select('id,course_id,title,description,position,status,slug,source_path')
    .eq('course_id', courseId)
    .eq('status', 'published')
    .order('position');
  return (data as FormationModule[]) || [];
}

export async function getOwnEnrollment(courseId: string) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('enrollments')
    .select('id,status,started_at,completed_at,accredited_at')
    .eq('course_id', courseId)
    .eq('user_id', user.id)
    .maybeSingle();
  return data;
}

export async function getCourseProgress(courseId: string): Promise<CourseProgress> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const modules = await getCourseModules(courseId);

  if (!user || modules.length === 0) {
    return { completedModules: 0, totalModules: modules.length, percent: 0, accredited: false };
  }

  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id,status')
    .eq('course_id', courseId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!enrollment) {
    return { completedModules: 0, totalModules: modules.length, percent: 0, accredited: false };
  }

  const moduleIds = modules.map((module) => module.id);
  const [{ data: lessons }, { data: assessments }] = await Promise.all([
    supabase.from('lessons').select('id,module_id').in('module_id', moduleIds).eq('slug', 'recorrido-completo'),
    supabase.from('assessments').select('id,module_id').in('module_id', moduleIds).eq('slug', 'evaluacion'),
  ]);

  const lessonIds = (lessons || []).map((lesson: any) => lesson.id);
  const assessmentIds = (assessments || []).map((assessment: any) => assessment.id);

  const [{ data: completions }, { data: attempts }] = await Promise.all([
    lessonIds.length
      ? supabase.from('lesson_completions').select('lesson_id').eq('user_id', user.id).in('lesson_id', lessonIds)
      : Promise.resolve({ data: [] as any[] }),
    assessmentIds.length
      ? supabase.from('assessment_attempts').select('assessment_id').eq('user_id', user.id).in('assessment_id', assessmentIds).eq('passed', true)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const completedLessonIds = new Set((completions || []).map((row: any) => row.lesson_id));
  const passedAssessmentIds = new Set((attempts || []).map((row: any) => row.assessment_id));
  const lessonByModule = new Map((lessons || []).map((row: any) => [row.module_id, row.id]));
  const assessmentByModule = new Map((assessments || []).map((row: any) => [row.module_id, row.id]));

  const completedModules = modules.filter((module) => {
    const lessonId = lessonByModule.get(module.id);
    const assessmentId = assessmentByModule.get(module.id);
    return Boolean(lessonId && assessmentId && completedLessonIds.has(lessonId) && passedAssessmentIds.has(assessmentId));
  }).length;

  return {
    completedModules,
    totalModules: modules.length,
    percent: modules.length ? Math.round((completedModules / modules.length) * 100) : 0,
    accredited: enrollment.status === 'accredited',
  };
}

// ---------------------------------------------------------------------------
// Resumen académico (fase 04, D-08): lecturas y agregaciones agrupadas.
//
// Las consultas no dependen del número de programas: se agrupan por lista
// de identificadores (fragmentada en bloques) y se leen todas las páginas.
// Cada indicador informa su propio resultado: un error de consulta nunca se
// presenta como cero ni como ausencia de registros. Se usa el cliente de
// servidor con la sesión del usuario: rigen el filtro por titular, RLS y
// permisos vigentes. Sin claves privilegiadas, migraciones ni RPC nuevas.
// La regla de avance es la de getCourseProgress (lección
// «recorrido-completo» registrada y autoevaluación «evaluacion»
// aprobada); la acreditación es la del enrollment.
// ---------------------------------------------------------------------------

/** Tamaño de página de lectura (límite habitual de filas de PostgREST). */
export const FILAS_POR_PAGINA = 1000;
/** Máximo de páginas por consulta: si se excede, el dato no se afirma. */
export const PAGINAS_MAXIMAS = 20;
/** Identificadores por filtro `in` (longitud de la URL). */
export const IDS_POR_BLOQUE = 100;

export type Lectura<T> = { estado: 'ok'; valor: T } | { estado: 'error' };

type Cliente = ReturnType<typeof createClient>;

class ErrorDeLectura extends Error {}

/**
 * Lee todas las filas de una consulta paginando con `range` y el total
 * exacto. Lanza ErrorDeLectura si falla una página, si el total no puede
 * comprobarse o si se supera el límite de páginas.
 */
async function leerTodo<T>(consulta: (desde: number, hasta: number) => PromiseLike<{ data: unknown; error: unknown; count: number | null }>): Promise<T[]> {
  const filas: T[] = [];
  for (let pagina = 0; pagina < PAGINAS_MAXIMAS; pagina += 1) {
    const desde = pagina * FILAS_POR_PAGINA;
    const { data, error, count } = await consulta(desde, desde + FILAS_POR_PAGINA - 1);
    if (error || !Array.isArray(data) || typeof count !== 'number') throw new ErrorDeLectura('lectura');
    filas.push(...(data as T[]));
    if (filas.length >= count || data.length === 0) {
      if (filas.length !== count) throw new ErrorDeLectura('total');
      return filas;
    }
  }
  throw new ErrorDeLectura('limite');
}

function enBloques<T>(lista: T[]): T[][] {
  const bloques: T[][] = [];
  for (let i = 0; i < lista.length; i += IDS_POR_BLOQUE) bloques.push(lista.slice(i, i + IDS_POR_BLOQUE));
  return bloques;
}

/** Lee por bloques de identificadores; con la lista vacía no consulta. */
async function leerPorBloques<T>(
  ids: string[],
  consulta: (bloque: string[], desde: number, hasta: number) => PromiseLike<{ data: unknown; error: unknown; count: number | null }>,
): Promise<T[]> {
  if (ids.length === 0) return [];
  const partes = await Promise.all(
    enBloques(ids).map((bloque) => leerTodo<T>((desde, hasta) => consulta(bloque, desde, hasta))),
  );
  return partes.flat();
}

async function intentar<T>(lectura: () => Promise<T>): Promise<Lectura<T>> {
  try {
    return { estado: 'ok', valor: await lectura() };
  } catch {
    return { estado: 'error' };
  }
}

export interface ProgramaDelResumen {
  courseId: string;
  title: string | null;
  slug: string | null;
  enrollmentStatus: string;
  startedAt: string | null;
  accreditedAt: string | null;
  acreditado: boolean;
  /** Avance con la regla vigente; `null` si no pudo comprobarse. */
  avance: { completados: number; total: number; porcentaje: number } | null;
  /** Siguiente sesión publicada no completada (por posición), si la hay. */
  siguiente: { title: string; slug: string; position: number } | null;
}

export interface CertificadoDelResumen {
  certificateNumber: string | null;
  verificationToken: string | null;
  status: string;
  issuedAt: string | null;
  courseTitle: string | null;
}

export interface ResumenAcademico {
  indicadores: {
    programasInscritos: Lectura<number>;
    sesionesCompletadas: Lectura<number>;
    autoevaluacionesAprobadas: Lectura<number>;
    certificadosEmitidos: Lectura<number>;
  };
  programas: Lectura<ProgramaDelResumen[]>;
  certificados: Lectura<CertificadoDelResumen[]>;
}

type FilaInscripcion = { id: string; course_id: string; status: string; started_at: string | null; accredited_at: string | null };
type FilaCurso = { id: string; title: string | null; slug: string | null };
type FilaModulo = { id: string; course_id: string; title: string; slug: string; position: number };
type FilaLeccion = { id: string; module_id: string };
type FilaEvaluacion = { id: string; module_id: string; slug: string | null };
type FilaCertificado = {
  enrollment_id: string | null;
  certificate_number: string | null;
  verification_token: string | null;
  status: string;
  issued_at: string | null;
};

/** Estado operativo de un certificado emitido y vigente. */
export const CERTIFICADO_EMITIDO = 'issued';

/**
 * Resumen académico del usuario autenticado. Ocho lecturas en cuatro
 * rondas, independientes del número de programas (más bloques y páginas
 * adicionales sólo si las listas superan IDS_POR_BLOQUE o
 * FILAS_POR_PAGINA). Ver el informe de la fase 04 para la trazabilidad de
 * cada indicador.
 */
export async function getResumenAcademico(supabase: Cliente, userId: string): Promise<ResumenAcademico> {
  // Ronda 1: inscripciones y certificados del titular.
  const [inscripciones, certificados] = await Promise.all([
    intentar(() =>
      leerTodo<FilaInscripcion>((desde, hasta) =>
        supabase
          .from('enrollments')
          .select('id,course_id,status,started_at,accredited_at', { count: 'exact' })
          .eq('user_id', userId)
          .order('started_at', { ascending: true })
          .order('id', { ascending: true })
          .range(desde, hasta),
      ),
    ),
    intentar(() =>
      leerTodo<FilaCertificado>((desde, hasta) =>
        supabase
          .from('certificates')
          .select('enrollment_id,certificate_number,verification_token,status,issued_at', { count: 'exact' })
          .eq('user_id', userId)
          .order('issued_at', { ascending: false })
          .order('certificate_number', { ascending: true })
          .range(desde, hasta),
      ),
    ),
  ]);

  const courseIds = inscripciones.estado === 'ok' ? Array.from(new Set(inscripciones.valor.map((e) => e.course_id))) : [];

  // Ronda 2: datos de los programas y sus sesiones publicadas.
  const [cursos, modulos] = await Promise.all([
    intentar(() =>
      leerPorBloques<FilaCurso>(courseIds, (bloque, desde, hasta) =>
        supabase.from('courses').select('id,title,slug', { count: 'exact' }).in('id', bloque).order('id').range(desde, hasta),
      ),
    ),
    intentar(() =>
      leerPorBloques<FilaModulo>(courseIds, (bloque, desde, hasta) =>
        supabase
          .from('course_modules')
          .select('id,course_id,title,slug,position', { count: 'exact' })
          .in('course_id', bloque)
          .eq('status', 'published')
          .order('course_id')
          .order('position')
          .order('id')
          .range(desde, hasta),
      ),
    ),
  ]);

  const moduleIds = modulos.estado === 'ok' ? modulos.valor.map((m) => m.id) : [];

  // Ronda 3: lección requerida y autoevaluaciones de esas sesiones.
  const [lecciones, evaluaciones] = await Promise.all([
    intentar(() =>
      leerPorBloques<FilaLeccion>(moduleIds, (bloque, desde, hasta) =>
        supabase
          .from('lessons')
          .select('id,module_id', { count: 'exact' })
          .in('module_id', bloque)
          .eq('slug', 'recorrido-completo')
          .order('id')
          .range(desde, hasta),
      ),
    ),
    intentar(() =>
      leerPorBloques<FilaEvaluacion>(moduleIds, (bloque, desde, hasta) =>
        supabase
          .from('assessments')
          .select('id,module_id,slug', { count: 'exact' })
          .in('module_id', bloque)
          .order('id')
          .range(desde, hasta),
      ),
    ),
  ]);

  const lessonIds = lecciones.estado === 'ok' ? lecciones.valor.map((l) => l.id) : [];
  const assessmentIds = evaluaciones.estado === 'ok' ? evaluaciones.valor.map((a) => a.id) : [];

  // Ronda 4: cumplimiento del titular.
  const [completadas, aprobados] = await Promise.all([
    intentar(() =>
      leerPorBloques<{ lesson_id: string }>(lessonIds, (bloque, desde, hasta) =>
        supabase
          .from('lesson_completions')
          .select('lesson_id', { count: 'exact' })
          .eq('user_id', userId)
          .in('lesson_id', bloque)
          .order('lesson_id')
          .range(desde, hasta),
      ),
    ),
    intentar(() =>
      leerPorBloques<{ assessment_id: string }>(assessmentIds, (bloque, desde, hasta) =>
        supabase
          .from('assessment_attempts')
          .select('assessment_id', { count: 'exact' })
          .eq('user_id', userId)
          .eq('passed', true)
          .in('assessment_id', bloque)
          .order('assessment_id')
          .range(desde, hasta),
      ),
    ),
  ]);

  // --- Indicador 1: programas inscritos (cursos distintos con enrollment).
  const programasInscritos: Lectura<number> =
    inscripciones.estado === 'ok' ? { estado: 'ok', valor: courseIds.length } : { estado: 'error' };

  // --- Avance por sesión, con la regla de getCourseProgress.
  const avanceComprobable =
    inscripciones.estado === 'ok' &&
    modulos.estado === 'ok' &&
    lecciones.estado === 'ok' &&
    evaluaciones.estado === 'ok' &&
    completadas.estado === 'ok' &&
    aprobados.estado === 'ok';

  let modulosCompletos = new Set<string>();
  let evaluacionesAprobadas = new Set<string>();
  if (avanceComprobable) {
    const leccionPorModulo = new Map(lecciones.valor.map((l) => [l.module_id, l.id]));
    const evaluacionPorModulo = new Map(
      evaluaciones.valor.filter((a) => a.slug === 'evaluacion').map((a) => [a.module_id, a.id]),
    );
    const leccionesHechas = new Set(completadas.valor.map((c) => c.lesson_id));
    evaluacionesAprobadas = new Set(aprobados.valor.map((a) => a.assessment_id));
    modulosCompletos = new Set(
      modulos.valor
        .filter((m) => {
          const leccion = leccionPorModulo.get(m.id);
          const evaluacion = evaluacionPorModulo.get(m.id);
          return Boolean(leccion && evaluacion && leccionesHechas.has(leccion) && evaluacionesAprobadas.has(evaluacion));
        })
        .map((m) => m.id),
    );
  }

  // --- Indicador 2: sesiones completadas (en todos los programas).
  const sesionesCompletadas: Lectura<number> = avanceComprobable
    ? { estado: 'ok', valor: modulosCompletos.size }
    : { estado: 'error' };

  // --- Indicador 3: autoevaluaciones aprobadas, distintas por evaluación,
  // entre las de las sesiones publicadas de los programas inscritos.
  const autoevaluacionesComprobables =
    inscripciones.estado === 'ok' && modulos.estado === 'ok' && evaluaciones.estado === 'ok' && aprobados.estado === 'ok';
  const autoevaluacionesAprobadas: Lectura<number> = autoevaluacionesComprobables
    ? { estado: 'ok', valor: new Set(aprobados.valor.map((a) => a.assessment_id)).size }
    : { estado: 'error' };

  // --- Indicador 4: certificados emitidos (estado operativo «issued»).
  const certificadosEmitidos: Lectura<number> =
    certificados.estado === 'ok'
      ? { estado: 'ok', valor: certificados.valor.filter((c) => c.status === CERTIFICADO_EMITIDO).length }
      : { estado: 'error' };

  // --- Programas con avance y siguiente sesión.
  const cursoPorId = new Map(cursos.estado === 'ok' ? cursos.valor.map((c) => [c.id, c]) : []);
  const programas: Lectura<ProgramaDelResumen[]> =
    inscripciones.estado === 'ok'
      ? {
          estado: 'ok',
          // Una entrada por programa (la primera inscripción, si hubiera más).
          valor: inscripciones.valor
            .filter((inscripcion, i, todas) => todas.findIndex((e) => e.course_id === inscripcion.course_id) === i)
            .map((inscripcion) => {
            const curso = cursoPorId.get(inscripcion.course_id);
            const propias = modulos.estado === 'ok' ? modulos.valor.filter((m) => m.course_id === inscripcion.course_id) : [];
            const completados = propias.filter((m) => modulosCompletos.has(m.id)).length;
            const siguiente = avanceComprobable ? propias.find((m) => !modulosCompletos.has(m.id)) : undefined;
            return {
              courseId: inscripcion.course_id,
              title: curso?.title ?? null,
              slug: curso?.slug ?? null,
              enrollmentStatus: inscripcion.status,
              startedAt: inscripcion.started_at,
              accreditedAt: inscripcion.accredited_at,
              acreditado: inscripcion.status === 'accredited',
              avance: avanceComprobable
                ? {
                    completados,
                    total: propias.length,
                    porcentaje: propias.length ? Math.round((completados / propias.length) * 100) : 0,
                  }
                : null,
              siguiente: siguiente ? { title: siguiente.title, slug: siguiente.slug, position: siguiente.position } : null,
            };
          }),
        }
      : { estado: 'error' };

  const tituloPorInscripcion = new Map(
    inscripciones.estado === 'ok'
      ? inscripciones.valor.map((e) => [e.id, cursoPorId.get(e.course_id)?.title ?? null])
      : [],
  );
  const listaCertificados: Lectura<CertificadoDelResumen[]> =
    certificados.estado === 'ok'
      ? {
          estado: 'ok',
          valor: certificados.valor.map((c) => ({
            certificateNumber: c.certificate_number,
            verificationToken: c.verification_token,
            status: c.status,
            issuedAt: c.issued_at,
            courseTitle: c.enrollment_id ? tituloPorInscripcion.get(c.enrollment_id) ?? null : null,
          })),
        }
      : { estado: 'error' };

  return {
    indicadores: { programasInscritos, sesionesCompletadas, autoevaluacionesAprobadas, certificadosEmitidos },
    programas,
    certificados: listaCertificados,
  };
}
