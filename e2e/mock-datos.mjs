// Datos ficticios del Supabase simulado para la fase 04 (resumen académico,
// perfil y administración). Todos los registros son de prueba: no
// representan personas, programas, calificaciones ni certificados reales
// (D-11). Sólo se usan con el servidor local de e2e/mock-supabase.mjs.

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
const CURSO_A = id('c0000000', 1);
const CURSO_B = id('c0000000', 2);
const CURSO_V = id('c0000000', 3);

const cursos = [
  { id: CURSO_A, title: 'Programa de prueba A', slug: 'programa-de-prueba-a', status: 'published', access_mode: 'free', description: 'Programa ficticio para pruebas.', created_at: '2026-01-01T00:00:00Z' },
  { id: CURSO_B, title: 'Programa de prueba B', slug: 'programa-de-prueba-b', status: 'published', access_mode: 'free', description: 'Programa ficticio para pruebas.', created_at: '2026-01-02T00:00:00Z' },
  { id: CURSO_V, title: 'Programa de volumen', slug: 'programa-de-volumen', status: 'published', access_mode: 'free', description: 'Programa ficticio para pruebas.', created_at: '2026-01-03T00:00:00Z' },
];

const modulos = [];
const lecciones = [];
const evaluaciones = [];
function agregarModulo(curso, n, posicion, status = 'published') {
  const m = id('d0000000', n);
  modulos.push({ id: m, course_id: curso, title: `Sesión ${posicion}`, slug: `sesion-${posicion}`, position: posicion, status, description: null, source_path: null });
  lecciones.push({ id: id('e0000000', n), module_id: m, course_id: curso, slug: 'recorrido-completo', title: 'Recorrido completo', kind: 'content', is_required: true });
  evaluaciones.push({ id: id('f0000000', n), module_id: m, course_id: curso, slug: 'evaluacion', title: 'Autoevaluación', is_required: true, passing_score: 80 });
  return { modulo: m, leccion: id('e0000000', n), evaluacion: id('f0000000', n) };
}
const A = [1, 2, 3].map((p) => agregarModulo(CURSO_A, p, p));
const A_BORRADOR = agregarModulo(CURSO_A, 4, 4, 'draft');
const B = [1, 2].map((p) => agregarModulo(CURSO_B, 10 + p, p));
const V = Array.from({ length: 150 }, (_, i) => agregarModulo(CURSO_V, 100 + i, i + 1));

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
const intentar = (usuario, evaluacion, passed) =>
  intentos.push({ id: sig(), user_id: usuario, assessment_id: evaluacion, passed, score: passed ? 90 : 40, submitted_at: '2026-02-01T00:00:00Z' });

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
  { id: sig(), user_id: ACR, enrollment_id: inscripcionA.id, certificate_number: 'PRUEBA-A-0002', verification_token: 'token-prueba-emitido', status: 'issued', issued_at: '2026-03-01T18:00:00Z' },
  { id: sig(), user_id: ACR, enrollment_id: inscripcionA.id, certificate_number: 'PRUEBA-A-0001', verification_token: 'token-prueba-revocado', status: 'revoked', issued_at: '2026-02-20T18:00:00Z' },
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

export function tablasDeAdministracion(usuarios) {
  const lista = Object.entries(usuarios)
    .filter(([, u]) => !u.dinamico)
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
