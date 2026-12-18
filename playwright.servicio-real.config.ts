import { defineConfig, devices } from '@playwright/test';
import { DIRECTORIO_RESULTADOS } from './e2e/servicio-real/aislamiento';

/**
 * Pruebas contra el servicio real de Supabase (fase 04: preparación; su
 * ejecución corresponde a la fase 06 y requiere autorización). Es
 * independiente de playwright.config.ts (simulador):
 *
 * - un único proyecto y un único trabajador: un enlace de recuperación de un
 *   solo uso no se reparte entre proyectos y el perfil persistente del
 *   navegador no se comparte en paralelo;
 * - sin servidor web propio: se prueba una instancia ya conectada al
 *   proyecto de PRUEBA (E2E_BASE_URL), cuya configuración se comprueba antes
 *   de ejecutar (e2e/servicio-real/aislamiento.ts);
 * - sin trazas, capturas ni vídeos; resultados fuera del repositorio y
 *   revisados al terminar para que no contengan credenciales, cookies ni
 *   tokens.
 *
 *   npx playwright test -c playwright.servicio-real.config.ts
 */
process.env.E2E_CONFIG_SERVICIO_REAL = '1';

export default defineConfig({
  testDir: './e2e/servicio-real',
  testMatch: /servicio-real\.spec\.ts$/,
  outputDir: `${DIRECTORIO_RESULTADOS}/resultados`,
  globalSetup: './e2e/servicio-real/preparacion.ts',
  globalTeardown: './e2e/servicio-real/cierre.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: true,
  reporter: [['list']],
  timeout: 90_000,
  use: {
    baseURL: process.env.E2E_BASE_URL,
    trace: 'off',
    screenshot: 'off',
    video: 'off',
    locale: 'es-MX',
    timezoneId: 'America/Mexico_City',
  },
  projects: [{ name: 'servicio-real-chromium', use: { ...devices['Desktop Chrome'] } }],
});
