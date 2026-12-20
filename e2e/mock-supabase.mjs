// Servidor local que simula las respuestas de Supabase necesarias para
// probar el marco del portal (fases 02 y 03) sin tocar ningún proyecto real
// (D-11). Sólo atiende 127.0.0.1. Las cuentas y valores son ficticios y
// están marcados como de prueba; no representan personas ni registros.
import http from 'node:http';
import { createHash } from 'node:crypto';
import {
  TABLAS_ACADEMICAS,
  TABLAS_DEL_TITULAR,
  TABLAS_DE_ADMINISTRACION,
  USUARIOS_DE_ESCENARIO,
  calificar,
  certificadoPorToken,
  concesiones,
  consultar,
  escribirConcesiones,
  iniciarPrograma,
  registrarRecorrido,
  tablasDeAdministracion,
  accesosAPrometeo,
  escribirAccesosAPrometeo,
} from './mock-datos.mjs';
import { atenderPublicaciones } from './publicaciones-simuladas.mjs';

const PORT = Number(process.env.MOCK_SUPABASE_PORT || 54329);

const USERS = {
  'estudiante@prueba.test': {
    id: '00000000-0000-4000-8000-000000000001',
    password: 'clave-de-prueba',
    profile: { first_name: 'Cuenta', last_name: 'Prueba', display_name: null },
    admin: false,
  },
  'admin@prueba.test': {
    id: '00000000-0000-4000-8000-000000000002',
    password: 'clave-de-prueba',
    profile: { first_name: 'Administración', last_name: 'Prueba', display_name: null },
    admin: true,
  },
  'suspendida@prueba.test': {
    id: '00000000-0000-4000-8000-000000000003',
    password: 'clave-de-prueba',
    profile: { first_name: 'Suspendida', last_name: 'Prueba', display_name: null },
    admin: false,
    status: 'suspended',
  },
  'inactiva@prueba.test': {
    id: '00000000-0000-4000-8000-000000000004',
    password: 'clave-de-prueba',
    profile: { first_name: 'Inactiva', last_name: 'Prueba', display_name: null },
    admin: false,
    status: 'inactive',
  },
};

// Fase 04: cuentas de escenario con datos académicos ficticios
// (e2e/mock-datos.mjs).
for (const [correo, datos] of Object.entries(USUARIOS_DE_ESCENARIO)) {
  USERS[correo] = { password: 'clave-de-prueba', admin: false, ...datos };
}
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// AC05-01: consultas retrasadas por sesión (session_id del token) y origen
// (servidor de Next: sin cabecera Origin; navegador: con ella). Permite a
// las pruebas esperar hechos comprobables (consulta iniciada, consultas
// terminadas) en lugar de pausas fijas. No cambia el retraso simulado.
const CONSULTAS_LENTAS = new Map();
function consultasDe(sesion) {
  if (!CONSULTAS_LENTAS.has(sesion)) {
    CONSULTAS_LENTAS.set(sesion, { servidor: { enCurso: 0, iniciadas: 0, terminadas: 0 }, navegador: { enCurso: 0, iniciadas: 0, terminadas: 0 } });
  }
  return CONSULTAS_LENTAS.get(sesion);
}
async function retrasar(req, user) {
  const c = consultasDe(user.sesionDelToken ?? 'sin-sesion')[req.headers.origin ? 'navegador' : 'servidor'];
  c.enCurso += 1;
  c.iniciadas += 1;
  try {
    await esperar(user.retraso);
  } finally {
    c.enCurso -= 1;
    c.terminadas += 1;
  }
}

// Registro de solicitudes de escritura (fase 03): permite comprobar que
// las páginas conservan los contratos de alta, recuperación y cambio de
// contraseña. Nada se persiste: las contraseñas de prueba no cambian.
const REGISTRO = [];
function registrar(tipo, datos) {
  REGISTRO.push({ tipo, ...datos, en: Date.now() });
}

// Certificado de prueba: sólo para comprobar la impresión sin marco.
const CERT_TOKEN = 'token-de-prueba';
const TOKEN_DE_FALLO_DE_VERIFICACION = 'f0000000000000000000000000000500';
const CERTIFICATE = {
  certificate_number: 'PRUEBA-0000',
  holder_name: 'CUENTA DE PRUEBA',
  course_title: 'PROGRAMA DE PRUEBA',
  academic_hours: 0,
  issued_at: '2026-01-01T12:00:00Z',
  status: 'issued',
};

// Verificación pública (fase 03): códigos de 32 caracteres hexadecimales
// como los de la ruta /verificar. Registros ficticios, sólo de prueba.
const CERTIFICADOS_VERIFICACION = {
  '0123456789abcdef0123456789abcdef': {
    certificate_number: 'PRUEBA-0001',
    holder_name: 'CUENTA DE PRUEBA',
    course_title: 'PROGRAMA DE PRUEBA',
    academic_hours: 12,
    issued_place: null,
    issued_at: '2026-01-01T18:00:00Z',
    status: 'issued',
  },
  'fedcba9876543210fedcba9876543210': {
    certificate_number: 'PRUEBA-0002',
    holder_name: 'CUENTA DE PRUEBA',
    course_title: 'PROGRAMA DE PRUEBA',
    academic_hours: 12,
    issued_place: null,
    issued_at: '2026-01-01T18:00:00Z',
    status: 'revoked',
  },
};

// Fase 06, ampliación correctiva 01 (apartado IV): duración académica
// presente, ausente, nula, cero e inválida, para comprobar el criterio único
// de las tres vistas del certificado. Registros ficticios.
const DURACIONES_DE_PRUEBA = {
  d0000000000000000000000000000001: { academic_hours: 40 },
  d0000000000000000000000000000002: { academic_hours: null },
  d0000000000000000000000000000003: {},
  d0000000000000000000000000000004: { academic_hours: 0 },
  d0000000000000000000000000000005: { academic_hours: -8 },
  d0000000000000000000000000000006: { academic_hours: 'doce' },
  d0000000000000000000000000000007: { academic_hours: 7.5 },
  d0000000000000000000000000000008: { academic_hours: '36' },
  d0000000000000000000000000000009: { academic_hours: 'NaN' },
};
for (const [token, duracion] of Object.entries(DURACIONES_DE_PRUEBA)) {
  CERTIFICADOS_VERIFICACION[token] = {
    certificate_number: `PRUEBA-H-${token.slice(-2)}`,
    holder_name: 'CUENTA DE PRUEBA',
    course_title: 'PROGRAMA DE PRUEBA',
    issued_place: null,
    issued_at: '2026-01-01T18:00:00Z',
    status: 'issued',
    ...duracion,
  };
}

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

// Ampliación correctiva 01: cada sesión lleva `session_id` y el método de
// autenticación en `amr` (password o recovery), como los tokens de
// Supabase. El token de actualización conserva ambos datos.
let SESIONES = 0;
function nuevaSesion() {
  SESIONES += 1;
  return `20000000-0000-4000-8000-${String(SESIONES).padStart(12, '0')}`;
}

function tokenFor(email, sesion = nuevaSesion(), metodo = 'password') {
  const user = USERS[email];
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    sub: user.id,
    email,
    role: 'authenticated',
    aud: 'authenticated',
    iat: now,
    exp: now + 3600,
    session_id: sesion,
    amr: [{ method: metodo, timestamp: now }],
  };
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(payload)}.firma-de-prueba`;
}

function sesionPara(email, sesion = nuevaSesion(), metodo = 'password') {
  const user = USERS[email];
  return {
    access_token: tokenFor(email, sesion, metodo),
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    refresh_token: `refresh-${user.id}.${sesion}.${metodo}`,
    user: authUser(email, user),
  };
}

// Códigos de recuperación (flujo PKCE): se emiten al solicitar el enlace y
// se canjean una sola vez con el verificador correspondiente.
const CODIGOS = new Map();

function userFromAuth(req) {
  const header = req.headers.authorization || '';
  const token = header.replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    const email = payload.email;
    return USERS[email] ? { email, ...USERS[email], sesionDelToken: payload.session_id ?? null } : null;
  } catch {
    return null;
  }
}

function authUser(email, user) {
  return {
    id: user.id,
    aud: 'authenticated',
    role: 'authenticated',
    email,
    email_confirmed_at: '2026-01-01T00:00:00Z',
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    created_at: user.creada ?? '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  };
}

function send(req, res, status, body, extra = {}) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': req.headers.origin || '*',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Expose-Headers': 'Content-Range, X-Total-Count',
    ...extra,
  });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

/** AC05-04: respuestas defectuosas de submit_assessment (sólo pruebas). */
function enviarCalificacionAlterada(req, res, modo, datos) {
  const d = { ...datos };
  switch (modo) {
    case 'nula':
      return send(req, res, 200, null);
    case 'vacia':
      return send(req, res, 200, {});
    case 'incompleta':
      delete d.passed;
      delete d.score;
      return send(req, res, 200, d);
    case 'aprobacion-nula':
      return send(req, res, 200, { ...d, passed: null });
    case 'inconsistente':
      return send(req, res, 200, { ...d, correct_count: d.total_questions + 1 });
    case 'tipos':
      return send(req, res, 200, { ...d, passed: String(d.passed), score: String(d.score) });
    case 'retroalimentacion':
      return send(req, res, 200, { ...d, feedback: d.feedback.map((f) => ({ ...f, correct: !f.correct })) });
    // Ampliación correctiva 02: retroalimentación parcial (sólo la primera
    // pregunta), válida o contradictoria con los recuentos del servicio.
    case 'retro-parcial':
      return send(req, res, 200, { ...d, feedback: d.feedback.slice(0, 1) });
    case 'retro-exceso-aciertos':
      return send(req, res, 200, { ...d, correct_count: 0, feedback: [{ ...d.feedback[0], correct: true }] });
    case 'retro-exceso-errores':
      return send(req, res, 200, { ...d, correct_count: d.total_questions, feedback: [{ ...d.feedback[0], correct: false }] });
    case 'sin-codigo':
      res.writeHead(504, { 'Content-Type': 'text/html', 'Access-Control-Allow-Origin': req.headers.origin || '*' });
      return res.end('<html>Gateway Timeout</html>');
    default:
      return send(req, res, 200, d);
  }
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        resolve({});
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  const path = url.pathname;

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': req.headers.origin || '*',
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,HEAD,OPTIONS',
      'Access-Control-Allow-Headers': req.headers['access-control-request-headers'] || '*',
      'Access-Control-Max-Age': '600',
    });
    return res.end();
  }

  if (path === '/__salud') return send(req, res, 200, { ok: true });
  // Fase 07, F07-01: archivos simulados de la aplicación de publicaciones.
  if (atenderPublicaciones(req, res, path)) return;
  if (path === '/__registro') return send(req, res, 200, REGISTRO);
  // Fase 04: fallo de comunicación de Auth sólo para las solicitudes del
  // servidor de Next (sin cabecera Origin), por cuenta dinámica.
  if (path === '/__fallo-servidor') {
    const cuenta = USERS[url.searchParams.get('email')];
    if (cuenta?.dinamico) cuenta.falloServidor = url.searchParams.get('activo') === '1';
    return send(req, res, 200, { ok: Boolean(cuenta?.dinamico) });
  }
  // AC05-04: respuesta alterada de submit_assessment por cuenta dinámica. El
  // intento se registra y después se altera la respuesta (resultado nulo,
  // incompleto, incoherente o fallo sin código), como en un servicio que
  // responde de forma defectuosa después de calificar.
  if (path === '/__modo-de-calificacion') {
    const cuenta = USERS[url.searchParams.get('email')];
    if (cuenta?.dinamico) cuenta.modoDeCalificacion = url.searchParams.get('modo') || null;
    return send(req, res, 200, { ok: Boolean(cuenta?.dinamico) });
  }
  if (path === '/__consultas-lentas') {
    return send(req, res, 200, consultasDe(url.searchParams.get('sesion') ?? 'sin-sesion'));
  }
  if (path === '/__vencer-codigo') {
    const entrada = CODIGOS.get(url.searchParams.get('codigo'));
    if (entrada) entrada.vencido = true;
    return send(req, res, 200, { ok: Boolean(entrada) });
  }

  if (path === '/auth/v1/signup' && req.method === 'POST') {
    const body = await readBody(req);
    registrar('alta', { email: body.email, data: body.data ?? null });
    // Identificador asignado al alta: permite atribuir las escrituras del
    // perfil a esta alta aunque otras pruebas se ejecuten en paralelo.
    const idDelAlta = `10000000-0000-4000-8000-${String(REGISTRO.length).padStart(12, '0')}`;
    REGISTRO[REGISTRO.length - 1].id = idDelAlta;
    if (USERS[body.email]) {
      return send(req, res, 422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
    }
    // Escenario «sin confirmación por correo»: Supabase devuelve usuario y
    // sesión. Se activa con correos de prueba que contienen «sesion». El
    // perfil existe salvo que el correo contenga «sin-fila» (mecanismo de
    // la base de datos no simulado: dependencia del servicio real).
    if (String(body.email).includes('sesion')) {
      USERS[body.email] = {
        id: idDelAlta,
        password: body.password,
        profile: { first_name: null, last_name: null, display_name: null },
        admin: false,
        sinPerfil: String(body.email).includes('sin-fila'),
        errorPerfil: String(body.email).includes('perfil-error'),
        // F07-04: falla sólo la consulta del costo registrado.
        falloCostos: String(body.email).includes('fallo-costos'),
        // F07-05: falla la consulta del acceso a Prometeo.
        ...(String(body.email).includes('fallo-prometeo') ? { errores: ['prometeo_access'] } : {}),
        // Fase 04: el perfil de las cuentas dinámicas se actualiza de verdad
        // (sólo existen en este servidor y en una sola prueba).
        dinamico: true,
        creada: new Date().toISOString(),
      };
      return send(req, res, 200, sesionPara(body.email));
    }
    // Confirmación por correo pendiente: Supabase devuelve el usuario sin sesión.
    return send(req, res, 200, {
      id: idDelAlta,
      aud: 'authenticated',
      role: 'authenticated',
      email: body.email,
      confirmation_sent_at: new Date().toISOString(),
      app_metadata: { provider: 'email', providers: ['email'] },
      user_metadata: body.data ?? {},
      identities: [{ id: 'identidad-de-prueba', provider: 'email' }],
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  }

  if (path === '/auth/v1/recover' && req.method === 'POST') {
    const body = await readBody(req);
    const codigo = `codigo-${CODIGOS.size + 1}-${Date.now()}`;
    if (USERS[body.email] && body.code_challenge) {
      CODIGOS.set(codigo, {
        email: body.email,
        reto: body.code_challenge,
        metodoReto: body.code_challenge_method,
        usado: false,
        vencido: false,
      });
    }
    registrar('recuperacion', {
      email: body.email,
      redirect_to: url.searchParams.get('redirect_to'),
      pkce: Boolean(body.code_challenge),
      reto: body.code_challenge ?? null,
      // Sólo para las pruebas: el código que el correo llevaría en el enlace.
      codigo: CODIGOS.has(codigo) ? codigo : null,
    });
    return send(req, res, 200, {});
  }

  // ---- Auth ----
  if (path === '/auth/v1/token' && url.searchParams.get('grant_type') === 'password') {
    const body = await readBody(req);
    const user = USERS[body.email];
    if (!user || user.password !== body.password) {
      return send(req, res, 400, {
        code: 400,
        error_code: 'invalid_credentials',
        msg: 'Invalid login credentials',
      });
    }
    return send(req, res, 200, sesionPara(body.email));
  }

  if (path === '/auth/v1/token' && url.searchParams.get('grant_type') === 'pkce') {
    const body = await readBody(req);
    const entrada = CODIGOS.get(body.auth_code);
    if (!entrada || entrada.usado) {
      return send(req, res, 404, { code: 404, error_code: 'flow_state_not_found', msg: 'invalid flow state, no valid flow state found' });
    }
    if (entrada.vencido) {
      return send(req, res, 403, { code: 403, error_code: 'flow_state_expired', msg: 'invalid flow state, flow state has expired' });
    }
    const reto = entrada.metodoReto === 's256'
      ? createHash('sha256').update(String(body.code_verifier ?? '')).digest('base64url')
      : String(body.code_verifier ?? '');
    if (reto !== entrada.reto) {
      return send(req, res, 403, { code: 403, error_code: 'bad_code_verifier', msg: 'code challenge does not match previously saved code verifier' });
    }
    entrada.usado = true;
    registrar('canje-de-recuperacion', { email: entrada.email });
    return send(req, res, 200, sesionPara(entrada.email, nuevaSesion(), 'recovery'));
  }

  if (path === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token') {
    const body = await readBody(req);
    const [idUsuario, sesion, metodo] = String(body.refresh_token ?? '').replace(/^refresh-/, '').split('.');
    const entry = Object.entries(USERS).find(([, u]) => u.id === idUsuario);
    if (!entry || !sesion) {
      return send(req, res, 400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    }
    return send(req, res, 200, sesionPara(entry[0], sesion, metodo || 'password'));
  }

  if (path === '/auth/v1/user') {
    const user = userFromAuth(req);
    if (!user) return send(req, res, 401, { code: 401, error_code: 'no_authorization', msg: 'No user' });
    if (user.falloServidor && !req.headers.origin) {
      return send(req, res, 503, { code: 503, msg: 'Servicio no disponible (simulado)' });
    }
    if (req.method === 'PUT') {
      const body = await readBody(req);
      registrar('cambio-de-contrasena', { email: user.email, longitud: String(body.password ?? '').length });
    }
    return send(req, res, 200, authUser(user.email, user));
  }

  if (path === '/auth/v1/logout') {
    const user = userFromAuth(req);
    let sesion = null;
    try {
      const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
      sesion = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()).session_id ?? null;
    } catch {
      sesion = null;
    }
    registrar('cierre', { email: user?.email ?? null, sesion, alcance: url.searchParams.get('scope') });
    return send(req, res, 204);
  }

  // ---- RPC ----
  if (path.startsWith('/rest/v1/rpc/')) {
    const fn = path.slice('/rest/v1/rpc/'.length);
    const body = await readBody(req);
    const user = userFromAuth(req);
    switch (fn) {
      case 'get_my_roles':
        return send(req, res, 200, user?.admin
          ? [{ role_name: 'system_admin', role_id: 'rol-prueba', scope_id: null, scope_code: null, scope_type: null }]
          : []);
      case 'get_my_account_status':
        if (user?.errorEstado) return send(req, res, 500, { code: 'XX000', message: 'Error simulado', details: null, hint: null });
        return send(req, res, 200, user ? [{ id: user.id, status: user.status ?? 'active' }] : []);
      case 'can_do':
      case 'can_do_in_scope':
        return send(req, res, 200, Boolean(user?.admin));
      case 'start_course':
      case 'mark_lesson_complete':
      case 'submit_assessment': {
        if (!user) return send(req, res, 401, { code: '42501', message: 'Not authenticated (simulado)' });
        if (user.retraso) await retrasar(req, user);
        if (user.errores?.includes(fn)) return send(req, res, 500, { code: 'XX000', message: 'Error simulado', details: null, hint: null });
        const titular = [user.profile?.first_name, user.profile?.last_name].filter(Boolean).join(' ').toLocaleUpperCase('es-MX') || 'CUENTA DE PRUEBA';
        const r =
          fn === 'start_course'
            ? iniciarPrograma(user.id, user.email, body.p_course_id)
            : fn === 'mark_lesson_complete'
              ? registrarRecorrido(user.id, titular, body.p_lesson_id)
              : calificar(user.id, titular, body.p_assessment_id, body.p_responses);
        registrar('operacion-academica', { fn, email: user.email, ok: !r.error });
        if (r.error) return send(req, res, r.error.status, { code: r.error.code, message: r.error.message, details: null, hint: null });
        if (fn === 'submit_assessment' && user.modoDeCalificacion) return enviarCalificacionAlterada(req, res, user.modoDeCalificacion, r.data);
        return send(req, res, 200, r.data);
      }
      case 'verify_certificate':
        if (certificadoPorToken(body.p_verification_token)) return send(req, res, 200, [certificadoPorToken(body.p_verification_token)]);
        if (body.p_verification_token === CERT_TOKEN) return send(req, res, 200, [CERTIFICATE]);
        if (CERTIFICADOS_VERIFICACION[String(body.p_verification_token).toLowerCase()])
          return send(req, res, 200, [CERTIFICADOS_VERIFICACION[String(body.p_verification_token).toLowerCase()]]);
        // INC-01: fallo de la consulta (no de inexistencia), para O-03-04.
        if (body.p_verification_token === TOKEN_DE_FALLO_DE_VERIFICACION)
          return send(req, res, 500, { code: 'XX000', message: 'Error simulado', details: null, hint: null });
        // Contrato real (comprobado en producción el 2026-12-19): un token
        // inexistente no devuelve [], sino la excepción P0001.
        return send(req, res, 400, { code: 'P0001', message: 'Certificate not found or invalid verification token', details: null, hint: null });
      default:
        return send(req, res, 200, []);
    }
  }

  // ---- Tablas ----
  if (path.startsWith('/rest/v1/')) {
    const table = path.slice('/rest/v1/'.length);
    const user = userFromAuth(req);
    if (user?.retraso) await retrasar(req, user);
    if (user?.errores?.includes(table)) {
      return send(req, res, 500, { code: 'XX000', message: 'Error simulado', details: null, hint: null });
    }
    if (table === 'courses' && user?.falloCostos && String(url.searchParams.get('select') || '').includes('price_amount')) {
      return send(req, res, 500, { code: 'XX000', message: 'Error simulado', details: null, hint: null });
    }

    // F07-02: concesiones de acceso (lectura propia; escritura y lectura
    // completa con el permiso de administración).
    if (table === 'course_access_grants') {
      if (!user) return send(req, res, 401, { code: '42501', message: 'Not authenticated (simulado)' });
      if (req.method === 'POST' || req.method === 'PATCH') {
        const cuerpo = await readBody(req);
        const r = escribirConcesiones(req.method, url, cuerpo, Boolean(user.admin));
        registrar('escritura', { tabla: table, metodo: req.method, filtro: url.search, cuerpo, autenticado: true, ok: !r.error });
        if (r.error) return send(req, res, r.status, { ...r.error, details: null, hint: null });
        const representar = String(req.headers.prefer || '').includes('return=representation');
        return send(req, res, r.status, representar ? r.filas : undefined);
      }
      const base = user.admin ? concesiones : concesiones.filter((c) => c.user_id === user.id);
      const { filas, rango } = consultar(base, url);
      return send(req, res, 200, filas, { 'Content-Range': rango });
    }

    // F07-05: acceso a Prometeo (lectura propia; escritura y lectura completa
    // con el permiso de administración).
    if (table === 'prometeo_access') {
      if (!user) return send(req, res, 401, { code: '42501', message: 'Not authenticated (simulado)' });
      if (req.method === 'POST' || req.method === 'PATCH') {
        const cuerpo = await readBody(req);
        const r = escribirAccesosAPrometeo(req.method, url, cuerpo, Boolean(user.admin));
        registrar('escritura', { tabla: table, metodo: req.method, filtro: url.search, cuerpo, autenticado: true, ok: !r.error });
        if (r.error) return send(req, res, r.status, { ...r.error, details: null, hint: null });
        const representar = String(req.headers.prefer || '').includes('return=representation');
        return send(req, res, r.status, representar ? r.filas : undefined);
      }
      const base = user.admin ? accesosAPrometeo : accesosAPrometeo.filter((a) => a.user_id === user.id);
      const { filas, rango } = consultar(base, url);
      return send(req, res, 200, filas, { 'Content-Range': rango });
    }

    // Fase 04: tablas académicas y de administración con datos ficticios.
    if (table in TABLAS_ACADEMICAS || TABLAS_DE_ADMINISTRACION.has(table)) {
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        return send(req, res, 405, { message: 'Escritura no simulada' });
      }
      let base = [];
      if (user && table in TABLAS_ACADEMICAS) {
        base = TABLAS_ACADEMICAS[table];
        if (TABLAS_DEL_TITULAR.has(table)) base = base.filter((fila) => fila.user_id === user.id);
      }
      if (user?.admin && TABLAS_DE_ADMINISTRACION.has(table))
        base = tablasDeAdministracion(USERS, { conDinamicos: url.searchParams.has('email') || url.searchParams.has('id') })[table];
      const { filas, rango } = consultar(base, url);
      const cabeceras = { 'Content-Range': rango };
      if (req.method === 'HEAD') return send(req, res, 200, undefined, cabeceras);
      if (String(req.headers.accept || '').includes('vnd.pgrst.object')) {
        if (filas.length !== 1) {
          return send(req, res, 406, { code: 'PGRST116', details: `The result contains ${filas.length} rows`, hint: null, message: 'JSON object requested, multiple (or no) rows returned' });
        }
        return send(req, res, 200, filas[0], cabeceras);
      }
      return send(req, res, 200, filas, cabeceras);
    }

    let rows = [];
    if (table === 'user_profiles' && user && !user.sinPerfil) {
      rows = [{
        id: `perfil-${user.id}`,
        user_id: user.id,
        phone: null,
        official_position: null,
        ...user.profile,
        avatar_url: null,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      }];
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const body = await readBody(req);
      registrar('escritura', {
        tabla: table,
        metodo: req.method,
        filtro: url.search,
        cuerpo: body,
        autenticado: Boolean(user),
      });
      if (req.method === 'PATCH' && user?.errorPerfil) {
        return send(req, res, 403, {
          code: '42501',
          details: null,
          hint: null,
          message: 'permission denied for table user_profiles (simulado)',
        });
      }
      // Filas afectadas: sólo la propia fila del perfil y sólo con sesión
      // (emulación de RLS; las políticas reales no están en el repositorio).
      const propias = rows.filter((row) => url.searchParams.get('user_id') === `eq.${row.user_id}`).length;
      if (req.method === 'PATCH' && propias > 0 && user.dinamico) {
        const permitidos = ['first_name', 'last_name', 'display_name', 'phone', 'official_position'];
        for (const campo of permitidos) if (campo in body) USERS[user.email].profile[campo] = body[campo];
      }
      const conteo = String(req.headers.prefer || '').includes('count=exact') ? { 'Content-Range': `*/${propias}` } : {};
      return send(req, res, req.method === 'PATCH' ? 204 : 201, req.method === 'PATCH' ? undefined : rows, conteo);
    }
    const range = `0-${Math.max(rows.length - 1, 0)}/${rows.length}`;
    const wantsObject = String(req.headers.accept || '').includes('vnd.pgrst.object');
    if (wantsObject) {
      if (rows.length !== 1) {
        return send(req, res, 406, {
          code: 'PGRST116',
          details: `The result contains ${rows.length} rows`,
          hint: null,
          message: 'JSON object requested, multiple (or no) rows returned',
        });
      }
      return send(req, res, 200, rows[0], { 'Content-Range': range });
    }
    if (req.method === 'HEAD') return send(req, res, 200, undefined, { 'Content-Range': range });
    return send(req, res, 200, rows, { 'Content-Range': range });
  }

  return send(req, res, 404, { message: 'No simulado' });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Supabase simulado en http://127.0.0.1:${PORT}`);
});
