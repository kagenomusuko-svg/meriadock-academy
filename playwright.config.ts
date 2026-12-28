import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas funcionales y visuales del portal (fases 02 y 03, D-13).
 * Se ejecutan contra una compilación local de producción y un Supabase
 * simulado (e2e/mock-supabase.mjs), sin contaminar proyectos reales (D-11).
 *
 *   npm run test:e2e
 *
 * Variables opcionales:
 *   E2E_SKIP_BUILD=1       reutiliza la compilación existente (.next).
 *   MERIADOCK_SEAL_PATH    archivo local del sello oficial para servirlo en
 *                          lugar de https://www.meriadock.org.mx/ac_seal.png
 *                          cuando la red del entorno no alcanza ese dominio.
 *   CAPTURAS=02 | … | 05  genera las capturas de validación de esa fase en
 *                          docs/transformacion-visual/capturas-fase-NN/.
 */
const MOCK_PORT = 54329;
const APP_PORT = 3100;
const APP_PORT_INTERRUPTOR = 3101;
const MOCK_URL = `http://127.0.0.1:${MOCK_PORT}`;

// Fase 05: el contenido académico se sirve desde e2e/contenido-simulado/
// (Markdown ficticio) en lugar de la API de GitHub; ver e2e/github-simulado.cjs.
const SIMULADOR_GITHUB = path.join(__dirname, 'e2e', 'github-simulado.cjs');

const appEnv = {
  NODE_OPTIONS: `--require ${SIMULADOR_GITHUB}`,
  NEXT_PUBLIC_SUPABASE_URL: MOCK_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'clave-publica-de-prueba',
  NEXT_PUBLIC_SITE_URL: `http://127.0.0.1:${APP_PORT}/instituto-politecnico-meriadock`,
  ACADEMIA_SISTEMA_VISUAL: '1',
  NEXT_TELEMETRY_DISABLED: '1',
  // Fase 07, F07-01: catálogo y archivos simulados de publicaciones.
  PUBLICACIONES_REPOSITORIO: 'prueba/publicaciones-ficticias',
  PUBLICACIONES_ORIGEN: MOCK_URL,
};

const build = process.env.E2E_SKIP_BUILD ? '' : 'npx next build && ';

export default defineConfig({
  testDir: './e2e',
  // Fase 04: las pruebas del servicio real tienen su propia configuración
  // (playwright.servicio-real.config.ts) y nunca corren con el simulador.
  testIgnore: ['**/servicio-real/**'],
  outputDir: './e2e/.resultados',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list']],
  timeout: 45_000,
  use: {
    baseURL: `http://127.0.0.1:${APP_PORT}/instituto-politecnico-meriadock/`,
    trace: 'off',
    screenshot: 'off',
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  },
  projects: [
    { name: 'movil-412', use: { ...devices['Desktop Chrome'], viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true } },
    { name: 'movil-360', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true } },
    { name: 'movil-320', use: { ...devices['Desktop Chrome'], viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true } },
    { name: 'tableta-768', use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 } } },
    { name: 'escritorio-1024', use: { ...devices['Desktop Chrome'], viewport: { width: 1024, height: 768 } } },
    { name: 'escritorio-1440', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'escritorio-1920', use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } } },
    // Fase 03: motores adicionales (WebKit como Safari de iPhone/iPad; Firefox).
    { name: 'webkit-iphone-390', use: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } },
    { name: 'webkit-ipad-768', use: { ...devices['iPad Mini'] } },
    { name: 'webkit-ipad-1024', use: { ...devices['iPad Mini landscape'] } },
    { name: 'firefox-1280', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 } } },
  ],
  webServer: [
    {
      command: `node e2e/mock-supabase.mjs`,
      url: `${MOCK_URL}/__salud`,
      env: { MOCK_SUPABASE_PORT: String(MOCK_PORT) },
      reuseExistingServer: !process.env.CI,
      timeout: 20_000,
    },
    {
      // La caché de datos de fetch se vacía: el contenido simulado puede
      // cambiar entre ejecuciones y no debe servirse una copia anterior.
      command: `${build}rm -rf .next/cache/fetch-cache && npx next start -p ${APP_PORT} -H 127.0.0.1`,
      url: `http://127.0.0.1:${APP_PORT}/instituto-politecnico-meriadock/sistema-visual`,
      env: appEnv,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
    },
    {
      // Etapa funcional 01, EF-03 (modelo M-1, D-56): la misma compilación con
      // el interruptor de la práctica con Prometeo activado. La regresión
      // general corre en APP_PORT, con el interruptor desactivado, como en
      // producción; sólo e2e/ef03-practica-prometeo.spec.ts usa este servidor.
      command: `npx next start -p ${APP_PORT_INTERRUPTOR} -H 127.0.0.1`,
      url: `http://127.0.0.1:${APP_PORT_INTERRUPTOR}/instituto-politecnico-meriadock/sistema-visual`,
      env: { ...appEnv, ACADEMIA_PROMETEO_DIDACTICO: '1' },
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
