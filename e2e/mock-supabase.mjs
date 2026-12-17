// Servidor local que simula las respuestas de Supabase necesarias para
// probar el marco del portal (fase 02) sin tocar ningún proyecto real
// (D-11). Sólo atiende 127.0.0.1. Las cuentas y valores son ficticios y
// están marcados como de prueba; no representan personas ni registros.
import http from 'node:http';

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
};

// Certificado de prueba: sólo para comprobar la impresión sin marco.
const CERT_TOKEN = 'token-de-prueba';
const CERTIFICATE = {
  certificate_number: 'PRUEBA-0000',
  holder_name: 'CUENTA DE PRUEBA',
  course_title: 'PROGRAMA DE PRUEBA',
  academic_hours: 0,
  issued_at: '2026-01-01T12:00:00Z',
};

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

function tokenFor(email) {
  const user = USERS[email];
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: user.id, email, role: 'authenticated', aud: 'authenticated', iat: now, exp: now + 3600 };
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url(payload)}.firma-de-prueba`;
}

function userFromAuth(req) {
  const header = req.headers.authorization || '';
  const token = header.replace(/^Bearer\s+/i, '');
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    const email = payload.email;
    return USERS[email] ? { email, ...USERS[email] } : null;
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
    created_at: '2026-01-01T00:00:00Z',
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
    return send(req, res, 200, {
      access_token: tokenFor(body.email),
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: `refresh-${user.id}`,
      user: authUser(body.email, user),
    });
  }

  if (path === '/auth/v1/token' && url.searchParams.get('grant_type') === 'refresh_token') {
    const body = await readBody(req);
    const entry = Object.entries(USERS).find(([, u]) => `refresh-${u.id}` === body.refresh_token);
    if (!entry) return send(req, res, 400, { code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token' });
    const [email, user] = entry;
    return send(req, res, 200, {
      access_token: tokenFor(email),
      token_type: 'bearer',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: `refresh-${user.id}`,
      user: authUser(email, user),
    });
  }

  if (path === '/auth/v1/user') {
    const user = userFromAuth(req);
    if (!user) return send(req, res, 401, { code: 401, error_code: 'no_authorization', msg: 'No user' });
    return send(req, res, 200, authUser(user.email, user));
  }

  if (path === '/auth/v1/logout') return send(req, res, 204);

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
        return send(req, res, 200, user ? [{ id: user.id, status: 'active' }] : []);
      case 'can_do':
      case 'can_do_in_scope':
        return send(req, res, 200, Boolean(user?.admin));
      case 'verify_certificate':
        return send(req, res, 200, body.p_verification_token === CERT_TOKEN ? [CERTIFICATE] : []);
      default:
        return send(req, res, 200, []);
    }
  }

  // ---- Tablas ----
  if (path.startsWith('/rest/v1/')) {
    const table = path.slice('/rest/v1/'.length);
    const user = userFromAuth(req);
    let rows = [];
    if (table === 'user_profiles' && user) {
      rows = [{
        id: `perfil-${user.id}`,
        user_id: user.id,
        ...user.profile,
        phone: null,
        official_position: null,
        avatar_url: null,
        created_at: '2026-01-01T00:00:00Z',
        updated_at: '2026-01-01T00:00:00Z',
      }];
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return send(req, res, 201, rows);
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
