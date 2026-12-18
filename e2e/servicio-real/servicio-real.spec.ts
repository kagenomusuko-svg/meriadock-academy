import { test, expect } from '@playwright/test';

/**
 * Fase 03 — Ampliación correctiva 01. Comprobaciones que sólo el servicio
 * real de Supabase puede demostrar. Se omiten por defecto: el simulador
 * (e2e/mock-supabase.mjs) no puede acreditar la configuración del proyecto
 * real, sus políticas RLS ni el contenido de los correos.
 *
 * Condiciones para ejecutarlas (D-11): un proyecto de Supabase que NO sea
 * el de producción, una cuenta de prueba creada para ese fin y una
 * instancia de la Academia conectada a ese proyecto. Los enlaces se copian
 * a mano desde el buzón de la cuenta de prueba; nada se envía a producción.
 *
 *   E2E_SERVICIO_REAL=1
 *   E2E_ENLACE_RECUPERACION=<enlace del correo de recuperación, sin usar>
 *   E2E_ENLACE_RECUPERACION_USADO=<un enlace ya usado o vencido>
 *
 * Fase 04: se ejecuta sólo con playwright.servicio-real.config.ts (un
 * proyecto, un trabajador, comprobaciones de aislamiento previas). Véanse
 * también E2E_BASE_URL, E2E_SUPABASE_URL, E2E_REF_NO_PRODUCCION y
 * E2E_REF_PRODUCCION en e2e/servicio-real/aislamiento.ts.
 *
 * El enlace válido debe abrirse en el mismo navegador en que se solicitó
 * (verificador PKCE); por eso la prueba usa un perfil persistente indicado
 * en E2E_PERFIL_NAVEGADOR, el mismo con el que se pidió el enlace.
 */
// Sólo con su configuración independiente (playwright.servicio-real.config.ts),
// que comprueba el aislamiento antes de ejecutar; nunca con la del simulador.
const ACTIVO = process.env.E2E_SERVICIO_REAL === '1' && process.env.E2E_CONFIG_SERVICIO_REAL === '1';

test.describe('Servicio real (pendiente de validación; omitido por defecto)', () => {
  test.skip(
    !ACTIVO,
    'Requiere E2E_SERVICIO_REAL=1, playwright.servicio-real.config.ts y un proyecto de Supabase que no sea el de producción.',
  );

  test('enlace de recuperación del correo: formulario y método «recovery» en el token', async ({ playwright }) => {
    const enlace = process.env.E2E_ENLACE_RECUPERACION;
    const perfil = process.env.E2E_PERFIL_NAVEGADOR;
    test.skip(!enlace || !perfil, 'Faltan E2E_ENLACE_RECUPERACION o E2E_PERFIL_NAVEGADOR.');
    const contexto = await playwright.chromium.launchPersistentContext(perfil!);
    try {
      const page = await contexto.newPage();
      await page.goto(enlace!);
      await expect(page.getByRole('heading', { level: 1, name: 'Restablecer contraseña' })).toBeVisible({ timeout: 30_000 });
      // Evidencia secundaria: la reclamación amr del token (dependencia D-AC01-03).
      const metodos = await page.evaluate(() => {
        const cookie = document.cookie.split('; ').find((c) => /^sb-.+-auth-token=/.test(c));
        if (!cookie) return null;
        const sesion = JSON.parse(decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1)));
        const carga = sesion.access_token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return (JSON.parse(atob(carga)).amr ?? []).map((m: { method: string }) => m.method);
      });
      test.info().annotations.push({ type: 'amr', description: JSON.stringify(metodos) });
    } finally {
      await contexto.close();
    }
  });

  test('enlace usado o vencido: «Enlace no válido»', async ({ page }) => {
    const enlace = process.env.E2E_ENLACE_RECUPERACION_USADO;
    test.skip(!enlace, 'Falta E2E_ENLACE_RECUPERACION_USADO.');
    await page.goto(enlace!);
    await expect(page.getByRole('heading', { level: 1, name: 'Enlace no válido' })).toBeVisible({ timeout: 30_000 });
  });
});
