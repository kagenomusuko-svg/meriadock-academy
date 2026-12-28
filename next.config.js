/**
 * Cabeceras de seguridad de Academia (fase 06, ampliación correctiva 01,
 * SEG-01). Se aplican a todas las respuestas de esta aplicación, también
 * cuando llegan por la reescritura del sitio institucional
 * (www.meriadock.org.mx/instituto-politecnico-meriadock). No incluyen HSTS: la plataforma de
 * despliegue ya la envía y se conserva allí. La política de contenido (CSP)
 * se publica primero sólo en modo de informe (Content-Security-Policy-Report-Only):
 * no bloquea nada; los navegadores señalan en la consola lo que la
 * infringiría. Detalle y criterios en
 * docs/transformacion-visual/fase-06-ac01/06_SEGURIDAD_Y_DESPLIEGUE.md.
 */
function origenDe(url) {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

const supabase = origenDe(process.env.NEXT_PUBLIC_SUPABASE_URL || '');
const supabaseTiempoReal = supabase ? supabase.replace(/^http/, 'ws') : null;
const INSTITUCIONAL = 'https://www.meriadock.org.mx';

const politicaDeContenido = [
  "default-src 'self'",
  // Next.js inserta guiones en línea para la carga de los componentes del
  // servidor; sin nonces, requieren 'unsafe-inline'.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  ['img-src', "'self'", 'data:', 'blob:', INSTITUCIONAL, supabase].filter(Boolean).join(' '),
  "font-src 'self' data:",
  ['connect-src', "'self'", supabase, supabaseTiempoReal].filter(Boolean).join(' '),
  "frame-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "manifest-src 'self'",
  "worker-src 'self' blob:",
].join('; ');

const cabecerasDeSeguridad = [
  { key: 'Content-Security-Policy-Report-Only', value: politicaDeContenido },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()',
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dirección pública. El sitio institucional desvía la anterior, /academia,
  // porque la usan los certificados ya emitidos y los correos de acceso.
  basePath: '/instituto-politecnico-meriadock',
  reactStrictMode: true,
  typescript: {
    tsconfigPath: './tsconfig.json'
  },
  async redirects() {
    return ['/academia', '/academia/:path*'].map((source) => ({
      source,
      destination: source.replace('/academia', 'https://www.meriadock.org.mx/instituto-politecnico-meriadock'),
      basePath: false,
      permanent: false,
    }));
  },
  async headers() {
    return [{ source: '/:path*', headers: cabecerasDeSeguridad }];
  },
};

module.exports = nextConfig;
