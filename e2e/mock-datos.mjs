// Datos ficticios del Supabase simulado para la fase 04 (resumen académico,
// perfil y administración). Todos los registros son de prueba: no
// representan personas, programas, calificaciones ni certificados reales
// (D-11). Sólo se usan con el servidor local de e2e/mock-supabase.mjs.

import fs from 'node:fs';

const id = (prefijo, n) => `${prefijo}-0000-4000-8000-${String(n).padStart(12, '0')}`;

// ---- Cuentas de escenario (contraseña común de prueba) ---------------------
export const USUARIOS_DE_ESCENARIO = {
  // Programa con avance parcial: 1 de 3 sesiones publicadas completa; dos
  // intentos aprobados en la misma autoevaluación; uno aprobado en una
  // sesión en borrador (no cuenta).
  'avance@prueba.test': {
    id: '00000000-0000-4000-8000-000000000005',
    profile: { first_name: 'Avance', last_name: 'Parcial', display_name: null },
  },
  // Un programa acreditado (3 de 3) y otro en curso (0 de 2); un
  // certificado emitido y uno revocado.
  'acreditado@prueba.test': {
    id: '00000000-0000-4000-8000-000000000006',
    profile: { first_name: 'Acreditación', last_name: 'Completa', display_name: null },
  },
  // Falla la consulta de inscripciones; los certificados sí responden.
  'error-indicadores@prueba.test': {
    id: '00000000-0000-4000-8000-000000000007',
    profile: { first_name: 'Error', last_name: 'Indicadores', display_name: null },
    errores: ['enrollments'],
  },
  // Falla la consulta de certificados; las inscripciones sí responden.
  'error-certificados@prueba.test': {
    id: '00000000-0000-4000-8000-000000000008',
    profile: { first_name: 'Error', last_name: 'Certificados', display_name: null },
    errores: ['certificates'],
  },
  // Respuestas de tablas lentas (navegación durante solicitudes pendientes).
  'lento@prueba.test': {
    id: '00000000-0000-4000-8000-000000000009',
    profile: { first_name: 'Respuesta', last_name: 'Lenta', display_name: null },
    retraso: 1500,
  },
  // Volumen: 150 sesiones y 12 intentos aprobados por autoevaluación
  // (bloques de identificadores y paginación de 1000 filas).
  'volumen@prueba.test': {
    id: '00000000-0000-4000-8000-00000000000a',
    profile: { first_name: 'Volumen', last_name: 'Prueba', display_name: null },
  },
  // Falla la consulta del estado de la cuenta.
  'error-estado@prueba.test': {
    id: '00000000-0000-4000-8000-00000000000b',
    profile: { first_name: 'Error', last_name: 'Estado', display_name: null },
    errorEstado: true,
  },
};

// ---- Programas ---------------------------------------------------------------
// Fase 05: los programas A, B, breve, restringido y sin sesiones enlazan con
// el Markdown ficticio de e2e/contenido-simulado/ (servido por
// e2e/github-simulado.cjs); «con fallo» apunta a una ruta que responde 500.
export const REPOSITORIO_SIMULADO = 'prueba/contenido-ficticio';
const CURSO_A = id('c0000000', 1);
const CURSO_B = id('c0000000', 2);
const CURSO_V = id('c0000000', 3);
const CURSO_BREVE = id('c0000000', 4);
const CURSO_RESTRINGIDO = id('c0000000', 5);
const CURSO_BORRADOR = id('c0000000', 6);
const CURSO_FALLO = id('c0000000', 7);
const CURSO_SIN_SESIONES = id('c0000000', 8);
const CURSO_CON_COSTO = id('c0000000', 9);
const CURSO_CON_COSTO_SIN_IMPORTE = id('c0000000', 10);
const CURSO_AUTONOMO = id('c0000000', 11);

const fuente = (raiz) => ({ source_repository: REPOSITORIO_SIMULADO, source_root: raiz });
const cursos = [
  { id: CURSO_A, title: 'Programa de prueba A', slug: 'programa-de-prueba-a', status: 'published', access_mode: 'free', description: 'Programa ficticio para pruebas.', created_at: '2026-01-01T00:00:00Z', ...fuente('programa-a') },
  { id: CURSO_B, title: 'Programa de prueba B', slug: 'programa-de-prueba-b', status: 'published', access_mode: 'free', description: 'Programa ficticio para pruebas.', created_at: '2026-01-02T00:00:00Z', ...fuente('programa-b') },
  { id: CURSO_V, title: 'Programa de volumen', slug: 'programa-de-volumen', status: 'published', access_mode: 'free', description: 'Programa ficticio para pruebas.', created_at: '2026-01-03T00:00:00Z', source_repository: null, source_root: null },
  { id: CURSO_BREVE, title: 'Programa breve de prueba', slug: 'programa-breve', status: 'published', access_mode: 'free', description: 'Programa ficticio de una sesión para probar la acreditación.', created_at: '2026-01-04T00:00:00Z', ...fuente('programa-breve') },
  { id: CURSO_RESTRINGIDO, title: 'Programa restringido de prueba', slug: 'programa-restringido', status: 'published', access_mode: 'restricted', description: 'Programa ficticio con acceso sujeto a autorización.', created_at: '2026-01-05T00:00:00Z', ...fuente('programa-restringido') },
  { id: CURSO_BORRADOR, title: 'Programa en borrador', slug: 'programa-borrador', status: 'draft', access_mode: 'free', description: 'Programa ficticio no publicado.', created_at: '2026-01-06T00:00:00Z', ...fuente('programa-a') },
  { id: CURSO_FALLO, title: 'Programa con fuente no disponible', slug: 'programa-con-fallo', status: 'published', access_mode: 'free', description: 'Programa ficticio cuya fuente académica responde con error.', created_at: '2026-01-07T00:00:00Z', ...fuente('fallo-github') },
  { id: CURSO_SIN_SESIONES, title: 'Programa sin sesiones', slug: 'programa-sin-sesiones', status: 'published', access_mode: 'free', description: 'Programa ficticio sin sesiones publicadas.', created_at: '2026-01-08T00:00:00Z', ...fuente('programa-sin-sesiones') },
  // F07-04: programas con costo (D-45), con y sin importe registrado.
  { id: CURSO_CON_COSTO, title: 'Programa con costo de prueba', slug: 'programa-con-costo', status: 'published', access_mode: 'paid', price_amount: 1500, currency: 'MXN', description: 'Programa ficticio con costo registrado.', created_at: '2026-01-09T00:00:00Z', ...fuente('programa-restringido') },
  { id: CURSO_CON_COSTO_SIN_IMPORTE, title: 'Programa con costo sin importe', slug: 'programa-con-costo-sin-importe', status: 'published', access_mode: 'paid', price_amount: null, currency: null, description: 'Programa ficticio con costo sin importe registrado.', created_at: '2026-01-10T00:00:00Z', ...fuente('programa-restringido') },
  // Estudio autónomo: sin autoevaluaciones ni requisitos de acreditación.
  { id: CURSO_AUTONOMO, title: 'Curso en prueba autónoma', slug: 'curso-autonomo', status: 'published', access_mode: 'free', description: 'Curso ficticio de estudio autónomo.', created_at: '2026-01-11T00:00:00Z', ...fuente('curso-autonomo') },
];

const modulos = [];
const lecciones = [];
const evaluaciones = [];
/** Claves de calificación (equivalente simulado de private.assessment_answer_keys). */
const CLAVES = {};
function agregarModulo(curso, n, posicion, status = 'published', opciones = {}) {
  const m = id('d0000000', n);
  const { titulo = `Sesión ${posicion}`, ruta = null, descripcion = null, evaluacion = {}, requerido = true } = opciones;
  modulos.push({ id: m, course_id: curso, title: titulo, slug: `sesion-${posicion}`, position: posicion, status, description: descripcion, source_path: ruta });
  lecciones.push({ id: id('e0000000', n), module_id: m, course_id: curso, slug: 'recorrido-completo', title: 'Recorrido de la sesión', kind: 'supplemental', status: 'published', is_required: requerido });
  if (evaluacion !== null) {
    const clave = evaluacion.clave ?? 'abcde';
    const { archivo = null, aprobacion = 80 } = evaluacion;
    evaluaciones.push({
      id: id('f0000000', n),
      module_id: m,
      course_id: curso,
      slug: 'evaluacion',
      title: 'Autoevaluación de la sesión',
      status: 'published',
      is_required: true,
      passing_score: aprobacion,
      source_path: archivo,
      definition: { type: 'multiple_choice', questions: [...clave].map((_, i) => ({ id: `q${i + 1}` })) },
    });
    CLAVES[id('f0000000', n)] = Object.fromEntries([...clave].map((letra, i) => [`q${i + 1}`, letra]));
  }
  return { modulo: m, leccion: id('e0000000', n), evaluacion: evaluacion === null ? null : id('f0000000', n) };
}
const rutaA = (dir) => `programa-a/${dir}`;
const A = [
  agregarModulo(CURSO_A, 1, 1, 'published', {
    titulo: 'Primera sesión de prueba',
    ruta: rutaA('Sesion_01_Primera_sesion'),
    descripcion: 'Descripción ficticia de la primera sesión.',
    evaluacion: { archivo: rutaA('Sesion_01_Primera_sesion/06_Evaluacion.md'), clave: 'bcadb', aprobacion: 60 },
  }),
  agregarModulo(CURSO_A, 2, 2, 'published', {
    titulo: 'Segunda sesión de prueba',
    ruta: rutaA('Sesion_02_Segunda_sesion'),
    evaluacion: { archivo: rutaA('Sesion_02_Segunda_sesion/02_Evaluacion.md'), clave: 'aca', aprobacion: 100 },
  }),
  agregarModulo(CURSO_A, 3, 3, 'published', {
    titulo: 'Tercera sesión de prueba',
    ruta: rutaA('Sesion_03_Tercera_sesion'),
    // Criterio no registrado: la interfaz no debe inferirlo.
    evaluacion: { archivo: rutaA('Sesion_03_Tercera_sesion/02_Evaluacion.md'), clave: 'dddd', aprobacion: null },
  }),
];
const A_BORRADOR = agregarModulo(CURSO_A, 4, 4, 'draft', {
  titulo: 'Sesión en borrador',
  ruta: rutaA('Sesion_04_Borrador'),
  evaluacion: { archivo: rutaA('Sesion_01_Primera_sesion/06_Evaluacion.md'), clave: 'bcadb', aprobacion: 60 },
});
const B = [
  agregarModulo(CURSO_B, 11, 1, 'published', {
    titulo: 'Primera sesión del programa B',
    ruta: 'programa-b/Sesion_01_Primera',
    evaluacion: { archivo: 'programa-b/Sesion_01_Primera/02_Evaluacion.md', clave: 'ab', aprobacion: 50 },
  }),
  agregarModulo(CURSO_B, 12, 2, 'published', {
    titulo: 'Sesión sin recursos',
    ruta: 'programa-b/Sesion_02_Sin_recursos',
    evaluacion: { archivo: 'programa-b/Sesion_02_Sin_recursos/01_Evaluacion.md', clave: 'ba', aprobacion: 50 },
  }),
];
const V = Array.from({ length: 150 }, (_, i) => agregarModulo(CURSO_V, 100 + i, i + 1));
agregarModulo(CURSO_BREVE, 300, 1, 'published', {
  titulo: 'Sesión única',
  ruta: 'programa-breve/Sesion_01_Unica',
  evaluacion: { archivo: 'programa-breve/Sesion_01_Unica/02_Evaluacion.md', clave: 'cd', aprobacion: 50 },
});
agregarModulo(CURSO_RESTRINGIDO, 310, 1, 'published', {
  titulo: 'Sesión restringida',
  ruta: 'programa-restringido/Sesion_01_Unica',
  evaluacion: null,
});
agregarModulo(CURSO_FALLO, 320, 1, 'published', {
  titulo: 'Sesión con fuente no disponible',
  ruta: 'fallo-github/Sesion_01',
  evaluacion: { archivo: 'fallo-github/Sesion_01/01_Evaluacion.md', clave: 'ab', aprobacion: 50 },
});
agregarModulo(CURSO_AUTONOMO, 330, 1, 'published', {
  titulo: 'Primera sesión autónoma',
  ruta: 'curso-autonomo/Sesion_01_Primera',
  evaluacion: null,
  requerido: false,
});
agregarModulo(CURSO_AUTONOMO, 331, 2, 'published', {
  titulo: 'Segunda sesión autónoma',
  ruta: 'curso-autonomo/Sesion_02_Segunda',
  evaluacion: null,
  requerido: false,
});

// ---- Fase 06: registro de prueba de los tres diplomados (apartado V) --------
// Sólo con MOCK_DIPLOMADOS_COTEJO=<salida JSON de scripts/cotejo-de-fuentes.mjs>
// (desactivado en la regresión). Los programas apuntan al repositorio
// kagenomusuko-svg/diplomados, que e2e/github-simulado.cjs sirve desde la
// copia local de sólo lectura (GITHUB_SIMULADO_DIPLOMADOS). El registro es
// FICTICIO: títulos de programa y de sesión derivados de los nombres de las
// carpetas, claves de calificación ficticias (todas «a») y criterio de
// aprobación ficticio (80 %). No reproduce las claves reales, que pertenecen
// a private.assessment_answer_keys, ni el registro de producción.
export const DIPLOMADOS_DE_PRUEBA = [];
if (process.env.MOCK_DIPLOMADOS_COTEJO) {
  const cotejo = JSON.parse(fs.readFileSync(process.env.MOCK_DIPLOMADOS_COTEJO, 'utf8'));
  cotejo.cursos.forEach((c, i) => {
    const curso = id('c0000000', 100 + i);
    const slug = `diplomado-de-prueba-${c.curso}`;
    cursos.push({
      id: curso,
      title: `Diplomado de prueba ${i + 1} (${c.curso})`,
      slug,
      status: 'published',
      access_mode: 'free',
      description: 'Registro ficticio de pruebas sobre la copia local del repositorio de contenidos.',
      created_at: `2026-02-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
      source_repository: 'kagenomusuko-svg/diplomados',
      source_root: c.curso,
    });
    // Sin ninguna autoevaluación, el programa es de estudio autónomo.
    const requerido = c.sesiones.some((s) => s.evaluaciones.length > 0);
    const sesiones = c.sesiones.map((s, j) => ({
      carpeta: s.sesion,
      visibles: s.visibles,
      preguntas: s.preguntas,
      ...agregarModulo(curso, 5000 + i * 100 + j, j + 1, 'published', {
        titulo: `Sesión ${j + 1} (${s.sesion.replace(/^Sesion_\d+_?/, '').replace(/_/g, ' ')})`,
        ruta: `${c.curso}/${s.sesion}`,
        requerido,
        evaluacion: s.evaluaciones.length
          ? { archivo: `${c.curso}/${s.sesion}/${s.evaluaciones[0]}`, clave: 'a'.repeat(s.preguntas), aprobacion: 80 }
          : null,
      }),
    }));
    DIPLOMADOS_DE_PRUEBA.push({ curso: c.curso, id: curso, slug, presentacion: c.presentacion?.descubiertos ?? 0, sesiones });
  });
}

// ---- Registros por cuenta ----------------------------------------------------
const U = Object.fromEntries(Object.entries(USUARIOS_DE_ESCENARIO).map(([correo, u]) => [correo, u.id]));
const inscripciones = [];
const completadas = [];
const intentos = [];
const certificados = [];
let contador = 0;
const sig = () => id('a0000000', ++contador);

function inscribir(usuario, curso, status, started_at, accredited_at = null) {
  const e = { id: sig(), user_id: usuario, course_id: curso, status, started_at, completed_at: accredited_at, accredited_at };
  inscripciones.push(e);
  return e;
}
const completar = (usuario, leccion) => completadas.push({ id: sig(), user_id: usuario, lesson_id: leccion, completed_at: '2026-02-01T00:00:00Z' });
const numeroDeIntento = (usuario, evaluacion) =>
  intentos.filter((i) => i.user_id === usuario && i.assessment_id === evaluacion).length + 1;
const intentar = (usuario, evaluacion, passed) =>
  intentos.push({
    id: sig(),
    user_id: usuario,
    assessment_id: evaluacion,
    attempt_number: numeroDeIntento(usuario, evaluacion),
    passed,
    score: passed ? 90 : 40,
    submitted_at: '2026-02-01T00:00:00Z',
  });

// avance@
inscribir(U['avance@prueba.test'], CURSO_A, 'active', '2026-01-10T15:00:00Z');
completar(U['avance@prueba.test'], A[0].leccion);
intentar(U['avance@prueba.test'], A[0].evaluacion, false);
intentar(U['avance@prueba.test'], A[0].evaluacion, true);
intentar(U['avance@prueba.test'], A[0].evaluacion, true);
completar(U['avance@prueba.test'], A[1].leccion);
intentar(U['avance@prueba.test'], A[1].evaluacion, false);
completar(U['avance@prueba.test'], A_BORRADOR.leccion);
intentar(U['avance@prueba.test'], A_BORRADOR.evaluacion, true);

// acreditado@
const ACR = U['acreditado@prueba.test'];
const inscripcionA = inscribir(ACR, CURSO_A, 'accredited', '2026-01-05T15:00:00Z', '2026-03-01T18:00:00Z');
inscribir(ACR, CURSO_B, 'active', '2026-03-05T15:00:00Z');
for (const s of A) {
  completar(ACR, s.leccion);
  intentar(ACR, s.evaluacion, true);
}
intentar(ACR, A[2].evaluacion, true);
certificados.push(
  { id: sig(), user_id: ACR, enrollment_id: inscripcionA.id, certificate_number: 'PRUEBA-A-0002', verification_token: 'token-prueba-emitido', status: 'issued', issued_at: '2026-03-01T18:00:00Z', holder_name: 'ACREDITACIÓN COMPLETA', course_title: 'Programa de prueba A', academic_hours: 12 },
  { id: sig(), user_id: ACR, enrollment_id: inscripcionA.id, certificate_number: 'PRUEBA-A-0001', verification_token: 'token-prueba-revocado', status: 'revoked', issued_at: '2026-02-20T18:00:00Z', holder_name: 'ACREDITACIÓN COMPLETA', course_title: 'Programa de prueba A', academic_hours: 12 },
);

// error-indicadores@ (sus inscripciones fallan; el certificado responde)
inscribir(U['error-indicadores@prueba.test'], CURSO_A, 'active', '2026-01-10T15:00:00Z');
certificados.push({ id: sig(), user_id: U['error-indicadores@prueba.test'], enrollment_id: null, certificate_number: 'PRUEBA-E-0001', verification_token: 'token-prueba-error', status: 'issued', issued_at: '2026-03-01T18:00:00Z' });

// error-certificados@
inscribir(U['error-certificados@prueba.test'], CURSO_B, 'active', '2026-01-10T15:00:00Z');

// lento@
inscribir(U['lento@prueba.test'], CURSO_A, 'active', '2026-01-10T15:00:00Z');

// volumen@
const VOL = U['volumen@prueba.test'];
inscribir(VOL, CURSO_V, 'active', '2026-01-10T15:00:00Z');
for (const s of V) {
  completar(VOL, s.leccion);
  for (let i = 0; i < 12; i += 1) intentar(VOL, s.evaluacion, true);
}

// ---- Administración (sólo para cuentas con administración) ------------------
const ROL_ADMIN = id('b0000000', 1);
const ROL_EST = id('b0000000', 2);
const roles = [
  { id: ROL_ADMIN, name: 'system_admin', description: 'Administración técnica del sistema (prueba).', is_system_role: true, created_at: '2026-01-01T00:00:00Z' },
  { id: ROL_EST, name: 'estudiante', description: 'Rol de prueba.', is_system_role: false, created_at: '2026-01-01T00:00:00Z' },
];
const ambitos = [
  { id: id('b1000000', 1), code: 'AMBITO-PRUEBA', scope_type: 'grupo', metadata: null, created_at: '2026-01-01T00:00:00Z' },
];

export function tablasDeAdministracion(usuarios, { conDinamicos = false } = {}) {
  // F07-02: las cuentas creadas durante las pruebas sólo aparecen en
  // búsquedas filtradas (por correo o identificador), para no alterar los
  // recuentos fijos del panel.
  const lista = Object.entries(usuarios)
    .filter(([, u]) => conDinamicos || !u.dinamico)
    .map(([correo, u], i) => ({
      id: u.id,
      email: correo,
      status: u.status ?? 'active',
      created_at: `2026-01-${String(1 + (i % 27)).padStart(2, '0')}T00:00:00Z`,
      user_profiles: { first_name: u.profile?.first_name ?? null, last_name: u.profile?.last_name ?? null, display_name: null },
    }));
  const admin = lista.find((u) => u.email === 'admin@prueba.test');
  const estudiante = lista.find((u) => u.email === 'estudiante@prueba.test');
  return {
    users: lista,
    roles,
    scopes: ambitos,
    role_assignments: [
      { id: id('b2000000', 1), user_id: admin?.id, role_id: ROL_ADMIN, scope_id: null, assigned_at: '2026-01-01T00:00:00Z', roles: { name: 'system_admin', is_system_role: true }, users: { email: 'admin@prueba.test' }, user_profiles: admin?.user_profiles },
      { id: id('b2000000', 2), user_id: estudiante?.id, role_id: ROL_EST, scope_id: null, assigned_at: '2026-01-02T00:00:00Z', roles: { name: 'estudiante', is_system_role: false }, users: { email: 'estudiante@prueba.test' }, user_profiles: estudiante?.user_profiles },
    ],
    audit_logs: [
      { id: id('b3000000', 1), actor_id: admin?.id, action: 'assign_role', resource_type: 'user', resource_name: 'estudiante@prueba.test', old_values: null, new_values: { role: 'estudiante' }, created_at: '2026-01-02T00:00:00Z' },
    ],
  };
}

export const TABLAS_ACADEMICAS = {
  courses: cursos,
  course_modules: modulos,
  lessons: lecciones,
  assessments: evaluaciones,
  enrollments: inscripciones,
  lesson_completions: completadas,
  assessment_attempts: intentos,
  certificates: certificados,
};

// ---- Operaciones académicas simuladas (fase 05) ----------------------------
// Equivalentes ficticios de start_course, mark_lesson_complete,
// submit_assessment, private.recalculate_enrollment_accreditation y
// private.issue_certificate, con las reglas documentadas en
// docs/ALTA_DE_NUEVOS_CURSOS.md (§§ 7–13). Sólo existen en este servidor.
// El acceso a programas no gratuitos se concede a las cuentas de prueba
// cuyo correo contiene «autorizada» (equivalente de course_access_grants).
const rechazo = (code, message, status = 400) => ({ error: { status, code, message } });

function inscripcionDe(usuario, curso) {
  return inscripciones.find((e) => e.user_id === usuario && e.course_id === curso) ?? null;
}

export function iniciarPrograma(usuario, correo, curso) {
  const programa = cursos.find((c) => c.id === curso && c.status === 'published');
  if (!programa) return rechazo('P0001', 'Course not available (simulado)');
  if (programa.access_mode !== 'free' && !String(correo).includes('autorizada') && !concesionVigente(usuario, curso)) {
    return rechazo('42501', 'Access to this course requires authorization (simulado)', 403);
  }
  const existente = inscripcionDe(usuario, curso);
  if (existente) return { data: existente.id };
  return { data: inscribir(usuario, curso, 'active', new Date().toISOString()).id };
}

function recalcular(usuario, curso, titular) {
  const inscripcion = inscripcionDe(usuario, curso);
  if (!inscripcion || inscripcion.status === 'accredited') return;
  const requeridas = lecciones.filter((l) => l.course_id === curso && l.status === 'published' && l.is_required);
  const obligatorias = evaluaciones.filter((a) => a.course_id === curso && a.status === 'published' && a.is_required);
  if (requeridas.length === 0 && obligatorias.length === 0) return;
  const hechas = requeridas.every((l) => completadas.some((c) => c.user_id === usuario && c.lesson_id === l.id));
  const aprobadas = obligatorias.every((a) => intentos.some((i) => i.user_id === usuario && i.assessment_id === a.id && i.passed));
  if (!hechas || !aprobadas) return;
  const ahora = new Date().toISOString();
  inscripcion.status = 'accredited';
  inscripcion.accredited_at = ahora;
  inscripcion.completed_at = ahora;
  const programa = cursos.find((c) => c.id === curso);
  certificados.push({
    id: sig(),
    user_id: usuario,
    enrollment_id: inscripcion.id,
    certificate_number: `PRUEBA-${String(certificados.length + 1).padStart(4, '0')}`,
    verification_token: Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join(''),
    status: 'issued',
    issued_at: ahora,
    holder_name: titular,
    course_title: programa?.title ?? null,
    academic_hours: null,
  });
}

export function registrarRecorrido(usuario, titular, leccion) {
  const fila = lecciones.find((l) => l.id === leccion && l.status === 'published');
  if (!fila) return rechazo('P0001', 'Lesson not available (simulado)');
  if (!inscripcionDe(usuario, fila.course_id)) return rechazo('42501', 'Not enrolled (simulado)', 403);
  if (!completadas.some((c) => c.user_id === usuario && c.lesson_id === leccion)) {
    completadas.push({ id: sig(), user_id: usuario, lesson_id: leccion, completed_at: new Date().toISOString() });
  }
  recalcular(usuario, fila.course_id, titular);
  return { data: null };
}

export function calificar(usuario, titular, evaluacion, respuestas) {
  const fila = evaluaciones.find((a) => a.id === evaluacion && a.status === 'published');
  if (!fila) return rechazo('P0001', 'Assessment not available (simulado)');
  if (!inscripcionDe(usuario, fila.course_id)) return rechazo('42501', 'Not enrolled (simulado)', 403);
  const clave = CLAVES[evaluacion] ?? {};
  const preguntas = fila.definition.questions.map((q) => q.id);
  const feedback = preguntas.map((q) => ({
    id: q,
    correct: respuestas?.[q] === clave[q],
    selected: respuestas?.[q] ?? null,
    // Campo ajeno al contrato de la interfaz: la ruta de la API no debe
    // reenviarlo al navegador (prueba de protección de respuestas).
    respuesta_correcta: clave[q],
  }));
  const correctas = feedback.filter((f) => f.correct).length;
  const score = preguntas.length ? Math.round((correctas / preguntas.length) * 100) : 0;
  const passed = score >= (fila.passing_score ?? 60);
  const attempt_number = numeroDeIntento(usuario, evaluacion);
  intentos.push({ id: sig(), user_id: usuario, assessment_id: evaluacion, attempt_number, passed, score, submitted_at: new Date().toISOString() });
  recalcular(usuario, fila.course_id, titular);
  return { data: { attempt_number, score, correct_count: correctas, total_questions: preguntas.length, passed, feedback } };
}

/** Datos públicos de verificación de un certificado (verify_certificate). */
export function certificadoPorToken(token) {
  const c = certificados.find((x) => x.verification_token === token);
  if (!c) return null;
  return {
    certificate_number: c.certificate_number,
    holder_name: c.holder_name ?? 'CUENTA DE PRUEBA',
    course_title: c.course_title ?? 'PROGRAMA DE PRUEBA',
    academic_hours: c.academic_hours ?? null,
    issued_place: null,
    issued_at: c.issued_at,
    status: c.status,
  };
}

/** Tablas cuyas filas pertenecen a su titular (emulación de RLS). */
export const TABLAS_DEL_TITULAR = new Set(['enrollments', 'lesson_completions', 'assessment_attempts', 'certificates']);
/** Tablas sólo legibles con administración (emulación de RLS). */
export const TABLAS_DE_ADMINISTRACION = new Set(['users', 'roles', 'scopes', 'role_assignments', 'audit_logs']);

// ---- Motor mínimo de consultas PostgREST -----------------------------------
// Filtros eq, neq, in, is, gt, gte, lt, lte; orden; offset y limit con un
// máximo de 1000 filas por respuesta (como max_rows de Supabase).
export const MAXIMO_DE_FILAS = 1000;
const RESERVADOS = new Set(['select', 'order', 'limit', 'offset', 'columns', 'on_conflict']);

function cumple(valor, expresion) {
  const punto = expresion.indexOf('.');
  const op = expresion.slice(0, punto);
  const arg = expresion.slice(punto + 1);
  const texto = valor === null || valor === undefined ? null : String(valor);
  switch (op) {
    case 'eq':
      return texto === arg;
    case 'neq':
      return texto !== arg;
    case 'ilike': {
      if (texto === null) return false;
      const patron = arg.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[*%]/g, '.*');
      return new RegExp(`^${patron}$`, 'i').test(texto);
    }
    case 'in':
      return arg.replace(/^\(|\)$/g, '').split(',').map((v) => v.replace(/^"|"$/g, '')).includes(texto);
    case 'is':
      return arg === 'null' ? texto === null : arg === 'true' ? valor === true : arg === 'false' ? valor === false : false;
    case 'gt':
      return texto !== null && texto > arg;
    case 'gte':
      return texto !== null && texto >= arg;
    case 'lt':
      return texto !== null && texto < arg;
    case 'lte':
      return texto !== null && texto <= arg;
    default:
      return false;
  }
}

export function consultar(filas, url) {
  let resultado = filas.filter((fila) =>
    [...url.searchParams.entries()].every(([clave, expresion]) => RESERVADOS.has(clave) || cumple(fila[clave], expresion)),
  );
  const orden = url.searchParams.get('order');
  if (orden) {
    const criterios = orden.split(',').map((c) => {
      const [col, dir] = c.split('.');
      return { col, desc: dir === 'desc' };
    });
    resultado = [...resultado].sort((a, b) => {
      for (const { col, desc } of criterios) {
        const x = a[col] ?? '';
        const y = b[col] ?? '';
        if (x < y) return desc ? 1 : -1;
        if (x > y) return desc ? -1 : 1;
      }
      return 0;
    });
  }
  const total = resultado.length;
  const desde = Number(url.searchParams.get('offset') ?? 0);
  const limite = Math.min(Number(url.searchParams.get('limit') ?? MAXIMO_DE_FILAS), MAXIMO_DE_FILAS);
  const pagina = resultado.slice(desde, desde + limite);
  const rango = pagina.length ? `${desde}-${desde + pagina.length - 1}/${total}` : `*/${total}`;
  return { filas: pagina, total, rango };
}

// ---- F07-02: concesiones de acceso (course_access_grants) ------------------
// Contrato confirmado por Q5 (src/lib/accesos/contrato.ts; documento 21):
// source_type obligatorio (free, payment, admin, institutional); status
// active, suspended, revoked o expired; unicidad (user_id, course_id,
// source_type, source_reference) con NULLS NOT DISTINCT; escritura sólo con
// el permiso de administración y lectura de las filas propias.
const ORIGENES = ['free', 'payment', 'admin', 'institutional'];
const ESTADOS = ['active', 'suspended', 'revoked', 'expired'];
export const concesiones = [
  {
    id: id('d0000000', 1),
    user_id: '00000000-0000-4000-8000-000000000005',
    course_id: CURSO_RESTRINGIDO,
    source_type: 'admin',
    source_reference: null,
    status: 'active',
    granted_at: '2026-01-10T00:00:00Z',
    expires_at: '2026-02-10T05:59:59.999Z',
    revoked_at: null,
    created_at: '2026-01-10T00:00:00Z',
    updated_at: '2026-01-10T00:00:00Z',
  },
  // Concesión de otro origen (la crearía start_course): la administración de
  // F07-02 no la lista ni la modifica.
  {
    id: id('d0000000', 2),
    user_id: '00000000-0000-4000-8000-000000000005',
    course_id: CURSO_RESTRINGIDO,
    source_type: 'free',
    source_reference: null,
    status: 'revoked',
    granted_at: '2025-11-01T00:00:00Z',
    expires_at: null,
    revoked_at: '2025-12-01T00:00:00Z',
    created_at: '2025-11-01T00:00:00Z',
    updated_at: '2025-12-01T00:00:00Z',
  },
];
let contadorDeConcesiones = 2;
const mismaClave = (a, b) =>
  a.user_id === b.user_id && a.course_id === b.course_id && a.source_type === b.source_type && (a.source_reference ?? null) === (b.source_reference ?? null);

export function concesionVigente(usuario, curso, ahora = Date.now()) {
  return concesiones.some(
    (c) =>
      c.user_id === usuario &&
      c.course_id === curso &&
      c.status === 'active' &&
      !c.revoked_at &&
      (!c.expires_at || new Date(c.expires_at).getTime() > ahora),
  );
}

const CAMPOS_DE_CONCESION = ['status', 'granted_at', 'expires_at', 'revoked_at'];

/** Escritura simulada: devuelve { status, filas } o { status, error }. */
export function escribirConcesiones(metodo, url, cuerpo, admin) {
  if (!admin) return { status: 403, error: { code: '42501', message: 'permission denied for table course_access_grants (simulado)' } };
  const ahora = new Date().toISOString();
  if (metodo === 'POST') {
    const nuevas = (Array.isArray(cuerpo) ? cuerpo : [cuerpo]).map((c) => ({
      id: id('d0000000', ++contadorDeConcesiones),
      user_id: c.user_id,
      course_id: c.course_id,
      source_type: c.source_type ?? null,
      source_reference: c.source_reference ?? null,
      status: c.status ?? 'active',
      granted_at: c.granted_at ?? ahora,
      expires_at: c.expires_at ?? null,
      revoked_at: c.revoked_at ?? null,
      created_at: ahora,
      updated_at: ahora,
    }));
    for (const n of nuevas) {
      if (!n.user_id || !n.course_id || !n.source_type) return { status: 400, error: { code: '23502', message: 'null value (simulado)' } };
      if (!ORIGENES.includes(n.source_type) || !ESTADOS.includes(n.status))
        return { status: 400, error: { code: '23514', message: 'check constraint (simulado)' } };
      if (concesiones.some((c) => mismaClave(c, n)))
        return { status: 409, error: { code: '23505', message: 'duplicate key value violates unique constraint (simulado)' } };
    }
    concesiones.push(...nuevas);
    return { status: 201, filas: nuevas };
  }
  if (metodo === 'PATCH') {
    if ('status' in cuerpo && !ESTADOS.includes(cuerpo.status))
      return { status: 400, error: { code: '23514', message: 'check constraint (simulado)' } };
    const { filas } = consultar(concesiones, url);
    for (const fila of filas) {
      for (const campo of CAMPOS_DE_CONCESION) if (campo in cuerpo) fila[campo] = cuerpo[campo];
      fila.updated_at = ahora;
    }
    return { status: 200, filas };
  }
  return { status: 405, error: { code: 'PGRST', message: 'Operación no simulada' } };
}

// ---- F07-05: acceso a Prometeo (prometeo_access) ---------------------------
// Contrato confirmado por Q7 (src/lib/prometeo/contrato.ts; documento 21):
// clave primaria `user_id`, sin disparadores, lectura de la fila propia, y
// lectura completa y escritura sólo con el permiso de administración.
const ADMIN_DE_PRUEBA = '00000000-0000-4000-8000-000000000002';
export const accesosAPrometeo = [
  { user_id: '00000000-0000-4000-8000-000000000005', enabled: true, granted_at: '2026-03-01T18:00:00Z', granted_by: ADMIN_DE_PRUEBA },
  { user_id: '00000000-0000-4000-8000-000000000006', enabled: false, granted_at: '2026-02-01T18:00:00Z', granted_by: ADMIN_DE_PRUEBA },
];

const CAMPOS_DE_PROMETEO = ['enabled', 'granted_at', 'granted_by'];

/** Escritura simulada: devuelve { status, filas } o { status, error }. */
export function escribirAccesosAPrometeo(metodo, url, cuerpo, admin) {
  if (!admin) return { status: 403, error: { code: '42501', message: 'permission denied for table prometeo_access (simulado)' } };
  if (metodo === 'POST') {
    const nuevas = (Array.isArray(cuerpo) ? cuerpo : [cuerpo]).map((c) => ({
      user_id: c.user_id,
      enabled: c.enabled ?? false,
      granted_at: c.granted_at ?? new Date().toISOString(),
      granted_by: c.granted_by ?? null,
    }));
    for (const n of nuevas) {
      if (!n.user_id) return { status: 400, error: { code: '23502', message: 'null value (simulado)' } };
      if (accesosAPrometeo.some((a) => a.user_id === n.user_id))
        return { status: 409, error: { code: '23505', message: 'duplicate key value violates unique constraint (simulado)' } };
    }
    accesosAPrometeo.push(...nuevas);
    return { status: 201, filas: nuevas };
  }
  if (metodo === 'PATCH') {
    const { filas } = consultar(accesosAPrometeo, url);
    for (const fila of filas) for (const campo of CAMPOS_DE_PROMETEO) if (campo in cuerpo) fila[campo] = cuerpo[campo];
    return { status: 200, filas };
  }
  return { status: 405, error: { code: 'PGRST', message: 'Operación no simulada' } };
}
