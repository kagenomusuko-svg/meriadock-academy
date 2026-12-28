import type { Page } from '@playwright/test';
import { test, expect, login, solicitarEnlace, CUENTAS } from './fixtures';

/**
 * Fase 06, ampliación correctiva 01, apartado VI (SEG-01): cabeceras de
 * seguridad de Academia (next.config.js).
 *
 * 1. Cada tipo de respuesta lleva las cabeceras (páginas públicas,
 *    certificados, 404, recursos estáticos, redirecciones de acceso).
 * 2. Compatibilidad: la política de contenido, aún en modo de informe, no
 *    señalaría ninguna infracción en autenticación, recuperación,
 *    navegación, Formación, certificados ni impresión. Se recogen los
 *    eventos «securitypolicyviolation», que el navegador emite también en
 *    modo de informe.
 */
const CERTIFICADO = 'd0000000000000000000000000000001';
const A = 'formacion/programa-de-prueba-a';
const S1 = `${A}/sesion-1`;

function comprobarCabeceras(cabeceras: Record<string, string>, ruta: string) {
  const csp = cabeceras['content-security-policy-report-only'];
  expect(csp, `CSP en modo de informe en ${ruta}`).toBeTruthy();
  for (const directiva of ["default-src 'self'", "frame-ancestors 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'"]) {
    expect(csp).toContain(directiva);
  }
  expect(csp).toMatch(/connect-src [^;]*http:\/\/127\.0\.0\.1:54329/);
  expect(csp).toMatch(/img-src [^;]*https:\/\/www\.meriadock\.org\.mx/);
  // Aún no se aplica: sólo informa.
  expect(cabeceras['content-security-policy'], `sin CSP aplicada en ${ruta}`).toBeUndefined();
  expect(cabeceras['x-frame-options']).toBe('SAMEORIGIN');
  expect(cabeceras['x-content-type-options']).toBe('nosniff');
  expect(cabeceras['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(cabeceras['permissions-policy']).toContain('camera=()');
}

test.describe('AC06-VI · cabeceras de seguridad', () => {
  // '/instituto-politecnico-meriadock' (portada) se pide sin barra final: con ella, Next.js responde
  // 308 hacia la forma sin barra.
  for (const ruta of ['/instituto-politecnico-meriadock', 'login', 'forgot-password', `certificado/${CERTIFICADO}`, `verificar/${CERTIFICADO}`, 'ruta-que-no-existe']) {
    test(`respuesta de «${ruta}»`, async ({ page }) => {
      const r = await page.request.get(ruta, { maxRedirects: 0 });
      expect([200, 404]).toContain(r.status());
      comprobarCabeceras(r.headers(), ruta);
    });
  }

  test('redirección de acceso y recurso estático', async ({ page }) => {
    const r = await page.request.get('dashboard', { maxRedirects: 0 });
    expect(r.status()).toBe(307);
    comprobarCabeceras(r.headers(), 'dashboard');

    await page.goto('login');
    const hoja = await page.locator('link[rel="stylesheet"]').first().getAttribute('href');
    expect(hoja).toBeTruthy();
    const estatico = await page.request.get(hoja!);
    expect(estatico.status()).toBe(200);
    expect(estatico.headers()['x-content-type-options']).toBe('nosniff');
  });
});

/** Registra en la página los avisos de la política de contenido. */
async function vigilarPolitica(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __infracciones: string[] };
    w.__infracciones = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      w.__infracciones.push(`${e.effectiveDirective} ← ${e.blockedURI || '(en línea)'} [${e.disposition}]`);
    });
  });
}

async function infracciones(page: Page): Promise<string[]> {
  // Margen para recursos y guiones diferidos.
  await page.waitForLoadState('networkidle').catch(() => undefined);
  return page.evaluate(() => (window as unknown as { __infracciones?: string[] }).__infracciones ?? []);
}

async function visitar(page: Page, ruta: string, listo: (p: Page) => Promise<void>) {
  await page.goto(ruta);
  await listo(page);
  expect(await infracciones(page), `infracciones de la CSP en «/${ruta}»`).toEqual([]);
}

const titulo = (p: Page) => expect(p.getByRole('heading', { level: 1 }).first()).toBeVisible();

test.describe('AC06-VI · compatibilidad de la política de contenido', () => {
  test.beforeEach(async ({ page }) => {
    await vigilarPolitica(page);
  });

  test('páginas públicas, certificados e impresión', async ({ page }) => {
    for (const ruta of ['', 'login', 'register', 'forgot-password', 'verificar-certificado', 'ruta-que-no-existe']) {
      await visitar(page, ruta, titulo);
    }
    for (const ruta of [`verificar-certificado/${CERTIFICADO}`, `verificar/${CERTIFICADO}`]) {
      await visitar(page, ruta, (p) => expect(p.locator('main')).toContainText('PROGRAMA DE PRUEBA'));
    }
    await visitar(page, `certificado/${CERTIFICADO}`, async (p) => {
      await expect(p.locator('.certificate-shell')).toBeVisible();
      // Sello institucional (imagen externa autorizada) cargado.
      await expect
        .poll(() => p.locator('.certificate-shell img').first().evaluate((img: HTMLImageElement) => img.naturalWidth))
        .toBeGreaterThan(0);
    });
    await page.emulateMedia({ media: 'print' });
    expect(await infracciones(page)).toEqual([]);
  });

  test('recuperación de la contraseña', async ({ page }) => {
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    expect(await infracciones(page)).toEqual([]);
    await page.goto(enlace);
    await expect(page.getByLabel(/Nueva contraseña/).first()).toBeVisible();
    expect(await infracciones(page)).toEqual([]);
  });

  test('sesión, navegación y Formación', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    expect(await infracciones(page)).toEqual([]);
    // Navegación del lado del cliente desde el marco.
    await page.getByRole('link', { name: 'Formación' }).first().click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/formacion$/);
    // El enrutador actualiza el historial dos veces; se espera a que la
    // página quede presentada antes de la siguiente navegación.
    await titulo(page);
    expect(await infracciones(page)).toEqual([]);
    for (const ruta of [
      'dashboard',
      'profile',
      'formacion',
      A,
      `${A}/presentacion/recurso/01-proposito-md`,
      S1,
      `${S1}/recurso/03-lecturas-01-externa-md`,
      `${S1}/evaluacion`,
    ]) {
      await visitar(page, ruta, titulo);
    }
  });
});
