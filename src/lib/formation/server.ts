import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { CourseProgress, FormationCourse, FormationModule } from '@/types/formation';
import { costoRegistrado, type CostoRegistrado } from '@/lib/costos';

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

/**
 * Regla de avance, única para toda la Academia: la sesión se completa al
 * registrar su recorrido («recorrido-completo») y aprobar su autoevaluación
 * («evaluacion»). Si la sesión no tiene autoevaluación registrada (programas
 * de estudio autónomo), basta el recorrido. Sin lección de recorrido nunca se
 * completa. Una autoevaluación registrada cuenta aunque no esté publicada.
 */
function sesionCompleta(recorridoRegistrado: boolean, evaluacion: { aprobada: boolean } | null): boolean {
  return recorridoRegistrado && (evaluacion === null || evaluacion.aprobada);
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

  // Sin lectura de las autoevaluaciones no se afirma ninguna sesión completa.
  if (!assessments) {
    return { completedModules: 0, totalModules: modules.length, percent: 0, accredited: enrollment.status === 'accredited' };
  }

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
    return sesionCompleta(
      Boolean(lessonId && completedLessonIds.has(lessonId)),
      assessmentId ? { aprobada: passedAssessmentIds.has(assessmentId) } : null,
    );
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
// aprobada, si la sesión la tiene); la acreditación es la del enrollment.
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
  /** Programa de la inscripción certificada, si pudo determinarse (fase 05). */
  courseId: string | null;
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
          return sesionCompleta(
            Boolean(leccion && leccionesHechas.has(leccion)),
            evaluacion ? { aprobada: evaluacionesAprobadas.has(evaluacion) } : null,
          );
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
  const cursoPorInscripcion = new Map(
    inscripciones.estado === 'ok' ? inscripciones.valor.map((e) => [e.id, e.course_id]) : [],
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
            courseId: c.enrollment_id ? cursoPorInscripcion.get(c.enrollment_id) ?? null : null,
          })),
        }
      : { estado: 'error' };

  return {
    indicadores: { programasInscritos, sesionesCompletadas, autoevaluacionesAprobadas, certificadosEmitidos },
    programas,
    certificados: listaCertificados,
  };
}

// ---------------------------------------------------------------------------
// Formación (fase 05): lecturas agrupadas del catálogo, del programa y de sus
// sesiones. Mismo criterio que el resumen académico: cada lectura informa su
// propio resultado y un error de consulta nunca se presenta como ausencia
// de registros, inexistencia del recurso ni falta de sesión. La regla de
// avance es la de getCourseProgress y getResumenAcademico. Cliente de
// servidor con la sesión del usuario: rigen RLS y permisos vigentes.
// ---------------------------------------------------------------------------

/** Resultado de buscar un registro por su identificador público. */
export type Busqueda<T> =
  | { estado: 'ok'; valor: T }
  | { estado: 'inexistente' }
  | { estado: 'no-publicado' }
  | { estado: 'error' };

export interface ProgramaDelCatalogo {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  access_mode: string | null;
}

/** Programas publicados (todas las páginas), en el orden de alta. */
export async function leerCatalogo(supabase: Cliente): Promise<Lectura<ProgramaDelCatalogo[]>> {
  return intentar(() =>
    leerTodo<ProgramaDelCatalogo>((desde, hasta) =>
      supabase
        .from('courses')
        .select('id,title,description,slug,access_mode', { count: 'exact' })
        .eq('status', 'published')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(desde, hasta),
    ),
  );
}

/**
 * F07-04: costo registrado de los programas con costo, en una consulta
 * aparte. Si falla, la página sigue funcionando y el programa se presenta
 * «Con costo» sin importe (O-03-04: nunca como gratuito).
 */
export async function leerCostos(supabase: Cliente, ids: string[]): Promise<Lectura<Map<string, CostoRegistrado | null>>> {
  if (ids.length === 0) return { estado: 'ok', valor: new Map() };
  const { data, error } = await supabase.from('courses').select('id,price_amount,currency').in('id', ids);
  if (error || !Array.isArray(data)) return { estado: 'error' };
  return {
    estado: 'ok',
    valor: new Map(
      (data as { id: string; price_amount: unknown; currency: unknown }[]).map((f) => [f.id, costoRegistrado(f.price_amount, f.currency)]),
    ),
  };
}

/**
 * Programa por su slug. Se consulta sin filtrar la publicación para
 * distinguir «no publicado» de «inexistente»; en ningún caso se ofrece un
 * programa no publicado (se conserva la restricción de getCourseBySlug).
 */
export async function leerPrograma(supabase: Cliente, slug: string): Promise<Busqueda<FormationCourse>> {
  const { data, error } = await supabase
    .from('courses')
    .select('id,title,description,status,access_mode,slug,source_repository,source_root')
    .eq('slug', slug)
    .limit(1);
  if (error || !Array.isArray(data)) return { estado: 'error' };
  const curso = data[0] as FormationCourse | undefined;
  if (!curso) return { estado: 'inexistente' };
  if (curso.status !== 'published') return { estado: 'no-publicado' };
  return { estado: 'ok', valor: curso };
}

export interface InscripcionPropia {
  id: string;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  accredited_at: string | null;
}

/** Inscripción del titular en el programa (la primera, si hubiera más). */
export async function leerInscripcion(supabase: Cliente, userId: string, courseId: string): Promise<Lectura<InscripcionPropia | null>> {
  const { data, error } = await supabase
    .from('enrollments')
    .select('id,status,started_at,completed_at,accredited_at')
    .eq('course_id', courseId)
    .eq('user_id', userId)
    .order('started_at', { ascending: true })
    .order('id', { ascending: true })
    .limit(1);
  if (error || !Array.isArray(data)) return { estado: 'error' };
  return { estado: 'ok', valor: (data[0] as InscripcionPropia | undefined) ?? null };
}

export interface SesionDelPrograma {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  position: number;
  source_path: string | null;
  /** Número de orden entre las sesiones publicadas (1…total). */
  numero: number;
  /** Lección «recorrido-completo», si es requisito de acreditación y si el titular la registró. */
  recorrido: { leccionId: string; registrado: boolean; requerido: boolean } | null;
  /** Autoevaluación «evaluacion» de la sesión y su resultado. */
  evaluacion: {
    id: string;
    publicada: boolean;
    aprobada: boolean;
    /** Requisito de acreditación del programa (`is_required`). */
    requerida: boolean;
    /** Porcentaje de aprobación registrado (`passing_score`), si existe. */
    aprobacion: number | null;
    /** Reactivos de la definición registrada, si consta. */
    preguntas: number | null;
  } | null;
  /** Recorrido registrado y, si la sesión la tiene, autoevaluación aprobada (regla de avance). */
  completa: boolean;
}

/**
 * El programa no acredita: tiene sesiones con recorrido o autoevaluación y
 * ninguna es requisito (`is_required = false` en todas). Es la condición con
 * la que el servicio no acredita («si no hay ningún requisito configurado, no
 * acredita»; docs/ALTA_DE_NUEVOS_CURSOS.md §11). Ante un dato ausente se
 * supone requisito: nunca se niega una acreditación por falta de lectura.
 */
export function esEstudioAutonomo(sesiones: SesionDelPrograma[]): boolean {
  const registros = sesiones.flatMap((s) => [
    ...(s.recorrido ? [s.recorrido.requerido] : []),
    ...(s.evaluacion ? [s.evaluacion.requerida] : []),
  ]);
  return registros.length > 0 && registros.every((requerido) => !requerido);
}

type FilaSesion = Omit<SesionDelPrograma, 'numero' | 'recorrido' | 'evaluacion' | 'completa'>;
type FilaEvaluacionDeSesion = {
  id: string;
  module_id: string;
  status: string | null;
  is_required: boolean | null;
  passing_score: number | null;
  definition: { questions?: unknown[] } | null;
};

/**
 * Sesiones publicadas del programa con el cumplimiento del titular. Cinco
 * lecturas en tres rondas, independientes del número de sesiones (más
 * bloques y páginas sólo por encima de IDS_POR_BLOQUE o FILAS_POR_PAGINA).
 * Sin inscripción (`userId` nulo) no se consulta el cumplimiento.
 */
export async function leerSesionesDelPrograma(
  supabase: Cliente,
  courseId: string,
  userId: string | null,
): Promise<Lectura<SesionDelPrograma[]>> {
  return intentar(async () => {
    const modulos = await leerTodo<FilaSesion>((desde, hasta) =>
      supabase
        .from('course_modules')
        .select('id,title,description,slug,position,source_path', { count: 'exact' })
        .eq('course_id', courseId)
        .eq('status', 'published')
        .order('position')
        .order('id')
        .range(desde, hasta),
    );
    const moduleIds = modulos.map((m) => m.id);
    const [lecciones, evaluaciones] = await Promise.all([
      leerPorBloques<FilaLeccion & { is_required: boolean | null }>(moduleIds, (bloque, desde, hasta) =>
        supabase
          .from('lessons')
          .select('id,module_id,is_required', { count: 'exact' })
          .in('module_id', bloque)
          .eq('slug', 'recorrido-completo')
          .order('id')
          .range(desde, hasta),
      ),
      leerPorBloques<FilaEvaluacionDeSesion>(moduleIds, (bloque, desde, hasta) =>
        supabase
          .from('assessments')
          .select('id,module_id,status,is_required,passing_score,definition', { count: 'exact' })
          .in('module_id', bloque)
          .eq('slug', 'evaluacion')
          .order('id')
          .range(desde, hasta),
      ),
    ]);
    const [hechas, aprobadas] = userId
      ? await Promise.all([
          leerPorBloques<{ lesson_id: string }>(lecciones.map((l) => l.id), (bloque, desde, hasta) =>
            supabase
              .from('lesson_completions')
              .select('lesson_id', { count: 'exact' })
              .eq('user_id', userId)
              .in('lesson_id', bloque)
              .order('lesson_id')
              .range(desde, hasta),
          ),
          leerPorBloques<{ assessment_id: string }>(evaluaciones.map((a) => a.id), (bloque, desde, hasta) =>
            supabase
              .from('assessment_attempts')
              .select('assessment_id', { count: 'exact' })
              .eq('user_id', userId)
              .eq('passed', true)
              .in('assessment_id', bloque)
              .order('assessment_id')
              .range(desde, hasta),
          ),
        ])
      : [[], []];

    const leccionPorModulo = new Map(lecciones.map((l) => [l.module_id, l]));
    const evaluacionPorModulo = new Map(evaluaciones.map((a) => [a.module_id, a]));
    const registradas = new Set(hechas.map((h) => h.lesson_id));
    const conAprobacion = new Set(aprobadas.map((a) => a.assessment_id));
    return modulos.map((m, i) => {
      const leccion = leccionPorModulo.get(m.id);
      const evaluacion = evaluacionPorModulo.get(m.id);
      const recorrido = leccion
        ? { leccionId: leccion.id, registrado: registradas.has(leccion.id), requerido: leccion.is_required !== false }
        : null;
      const preguntas = Array.isArray(evaluacion?.definition?.questions) ? evaluacion!.definition!.questions!.length : null;
      const datosEvaluacion = evaluacion
        ? {
            id: evaluacion.id,
            publicada: evaluacion.status === 'published',
            aprobada: conAprobacion.has(evaluacion.id),
            requerida: evaluacion.is_required !== false,
            aprobacion: typeof evaluacion.passing_score === 'number' ? evaluacion.passing_score : null,
            preguntas: preguntas && preguntas > 0 ? preguntas : null,
          }
        : null;
      return {
        ...m,
        numero: i + 1,
        recorrido,
        evaluacion: datosEvaluacion,
        completa: sesionCompleta(Boolean(recorrido?.registrado), datosEvaluacion),
      };
    });
  });
}

/** Sesión del programa por su slug, distinguiendo «no publicada». */
export async function leerSesion(
  supabase: Cliente,
  courseId: string,
  slug: string,
): Promise<Busqueda<{ id: string; title: string; slug: string; source_path: string | null }>> {
  const { data, error } = await supabase
    .from('course_modules')
    .select('id,title,slug,status,source_path')
    .eq('course_id', courseId)
    .eq('slug', slug)
    .limit(1);
  if (error || !Array.isArray(data)) return { estado: 'error' };
  const fila = data[0] as { id: string; title: string; slug: string; status: string; source_path: string | null } | undefined;
  if (!fila) return { estado: 'inexistente' };
  if (fila.status !== 'published') return { estado: 'no-publicado' };
  return { estado: 'ok', valor: { id: fila.id, title: fila.title, slug: fila.slug, source_path: fila.source_path } };
}

export interface CertificadoPropio {
  certificate_number: string | null;
  verification_token: string | null;
  status: string;
  issued_at: string | null;
}

/** Certificados del titular para una inscripción, del más reciente al más antiguo. */
export async function leerCertificadosDeInscripcion(
  supabase: Cliente,
  userId: string,
  enrollmentId: string,
): Promise<Lectura<CertificadoPropio[]>> {
  return intentar(() =>
    leerTodo<CertificadoPropio>((desde, hasta) =>
      supabase
        .from('certificates')
        .select('certificate_number,verification_token,status,issued_at', { count: 'exact' })
        .eq('enrollment_id', enrollmentId)
        .eq('user_id', userId)
        .order('issued_at', { ascending: false })
        .order('certificate_number', { ascending: true })
        .range(desde, hasta),
    ),
  );
}
