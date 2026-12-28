import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, login, expectNoHorizontalOverflow, paginaEstable, solicitarEnlace, CUENTAS } from './fixtures';

/**
 * Fase 03: correspondencia visual con CAP-06 (acceso), CAP-03 (registro)
 * y la portada; accesibilidad de página completa (incluido el contraste),
 * objetivos táctiles y ausencia de desbordamiento horizontal.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const IDENTIDAD_FONDO = 'rgb(15, 42, 38)'; // verde-975
const VERDE_900 = 'rgb(30, 76, 69)';

async function listo(page: Page) {
  await page.evaluate(() => document.fonts.ready);
}

/** Fondo de identidad oscuro que continúa debajo del encabezado flotante. */
async function expectFondoIdentidad(page: Page) {
  const fondo = page.locator('.fondo-identidad').first();
  const datos = await fondo.evaluate((el) => {
    const s = getComputedStyle(el);
    return { bg: s.backgroundColor, imagen: s.backgroundImage, top: el.getBoundingClientRect().top + window.scrollY };
  });
  expect(datos.bg).toBe(IDENTIDAD_FONDO);
  expect(datos.imagen).toContain('linear-gradient'); // geometría tonal
  expect(Math.round(datos.top)).toBe(82); // justo debajo del encabezado
}

/** Tarjeta blanca centrada de CAP-06 (radio 16, ancho máximo dado). */
async function expectTarjetaCentrada(page: Page, maximo: number) {
  const tarjeta = page.locator('main section[aria-labelledby="titulo-pagina"]').first();
  const datos = await tarjeta.evaluate((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return { bg: s.backgroundColor, radio: s.borderTopLeftRadius, sombra: s.boxShadow, x: r.left, w: r.width };
  });
  const vw = page.viewportSize()!.width;
  expect(datos.bg).toBe('rgb(255, 255, 255)');
  expect(datos.radio).toBe('16px');
  expect(datos.sombra).not.toBe('none');
  expect(datos.w).toBeLessThanOrEqual(maximo + 0.5);
  expect(Math.abs(datos.x + datos.w / 2 - vw / 2)).toBeLessThanOrEqual(1);
  // Márgenes laterales en móvil (24 px).
  if (vw < 640) expect(Math.round(datos.x)).toBe(24);
}

/** Campos con línea inferior: borde inferior de 2 px, sin otros bordes, ≥ 48 px. */
async function expectCamposLinea(page: Page) {
  const campos = page.locator('main form input');
  const n = await campos.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    const d = await campos.nth(i).evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        abajo: s.borderBottomWidth,
        arriba: s.borderTopWidth,
        izq: s.borderLeftWidth,
        der: s.borderRightWidth,
        alto: el.getBoundingClientRect().height,
        etiqueta: (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ?? '',
      };
    });
    expect(d.abajo).toBe('2px');
    expect([d.arriba, d.izq, d.der]).toEqual(['0px', '0px', '0px']);
    expect(d.alto).toBeGreaterThanOrEqual(48);
    expect(d.etiqueta, 'cada campo tiene una etiqueta asociada').not.toBe('');
  }
}

async function expectBotones48(page: Page) {
  const botones = page.locator('main button, main a.rounded-boton');
  const n = await botones.count();
  for (let i = 0; i < n; i++) {
    const b = botones.nth(i);
    if (!(await b.isVisible())) continue;
    const alto = (await b.boundingBox())!.height;
    expect(Math.round(alto), await b.evaluate((el) => el.outerHTML.slice(0, 100))).toBeGreaterThanOrEqual(44);
  }
}

async function expectAxe(page: Page) {
  await paginaEstable(page);
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  expect(r.violations, JSON.stringify(r.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })), null, 2)).toEqual([]);
}

test.describe('Acceso — CAP-06', () => {
  test('composición: fondo de identidad, tarjeta, campos de línea y acciones', async ({ page }) => {
    await page.goto('login');
    await listo(page);
    await expectFondoIdentidad(page);
    await expectTarjetaCentrada(page, 480);
    await expectCamposLinea(page);
    await expectBotones48(page);

    const tarjeta = page.locator('main section[aria-labelledby="titulo-pagina"]');
    await expect(tarjeta.getByText('Instituto Politécnico Meriadock', { exact: true })).toBeVisible(); // antetítulo
    const titulo = tarjeta.getByRole('heading', { level: 1, name: 'Acceso al portal' });
    expect(await titulo.evaluate((el) => getComputedStyle(el).fontWeight)).toBe('800');
    expect(await titulo.evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"?EB Garamond"?(,|$)/);

    // Botón principal sólido; secundarios delineados.
    const entrar = tarjeta.getByRole('button', { name: 'Entrar al portal' });
    expect(await entrar.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(VERDE_900);
    for (const nombre of ['Crear cuenta', 'Recuperar contraseña']) {
      const s = await tarjeta.getByRole('link', { name: nombre }).evaluate((el) => {
        const c = getComputedStyle(el);
        return { bg: c.backgroundColor, borde: c.borderTopWidth, color: c.borderTopColor };
      });
      expect(s.bg).toBe('rgb(255, 255, 255)');
      expect(s.borde).toBe('2px');
      expect(s.color).toBe(VERDE_900);
    }

    // Íconos discretos y decorativos en los campos.
    const iconos = tarjeta.locator('form svg');
    expect(await iconos.count()).toBeGreaterThan(0);
    for (const v of await iconos.evaluateAll((els) => els.map((e) => e.closest('[aria-hidden="true"]') !== null || e.getAttribute('aria-hidden') === 'true'))) {
      expect(v).toBe(true);
    }

    // Sin funciones inexistentes.
    await expect(page.locator('iframe')).toHaveCount(0);
    await expect(page.locator('main').getByText(/matr[ií]cula|captcha/i)).toHaveCount(0);
    await expectNoHorizontalOverflow(page);
  });

  test('foco visible en los campos', async ({ page }) => {
    await page.goto('login');
    const correo = page.getByLabel('Correo electrónico');
    await correo.focus();
    const s = await correo.evaluate((el) => {
      const c = getComputedStyle(el);
      return { borde: c.borderBottomColor, sombra: c.boxShadow, outline: c.outlineStyle };
    });
    expect(s.borde).toBe(VERDE_900);
    expect(s.sombra === 'none' && s.outline === 'none').toBe(false);
  });
});

test.describe('Registro — CAP-03', () => {
  test('página completa: banda de identidad, encabezado y tarjeta blanca', async ({ page }) => {
    await page.goto('register');
    await listo(page);
    await expectFondoIdentidad(page);
    const h1 = page.getByRole('heading', { level: 1, name: /Crea tu cuenta/ });
    await expect(h1).toBeVisible();
    const tarjeta = page.locator('main section').filter({ has: page.getByRole('heading', { level: 2, name: 'Datos de la cuenta' }) });
    const d = await tarjeta.evaluate((el) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { bg: s.backgroundColor, radio: s.borderTopLeftRadius, w: r.width, x: r.left };
    });
    expect(d.bg).toBe('rgb(255, 255, 255)');
    expect(d.radio).toBe('20px');
    expect(d.w).toBeLessThanOrEqual(560.5);
    await expectCamposLinea(page);
    await expectBotones48(page);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('Portada', () => {
  test('identidad institucional sin el degradado ni las tarjetas de colores anteriores', async ({ page }) => {
    await page.goto('');
    await listo(page);
    // Portada del Instituto: Verde Meriadock unido al encabezado; foto y logotipo cargados.
    const portada = await page.locator('main > section').first().evaluate((el) => ({
      bg: getComputedStyle(el).backgroundColor,
      top: Math.round(el.getBoundingClientRect().top + window.scrollY),
    }));
    expect(portada).toEqual({ bg: VERDE_900, top: 82 });
    expect(await page.locator('main > section').first().locator('img[alt=""]').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const logotipo = page.getByRole('img', { name: 'Instituto Politécnico Meriadock' });
    expect(await logotipo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);

    // Colores de la portada anterior (azul, verde y morado de Tailwind).
    const ajenos = await page.locator('main').evaluate((main) => {
      const prohibidos = new Set([
        'rgb(239, 246, 255)', 'rgb(191, 219, 254)', 'rgb(37, 99, 235)', // blue-50/200/600
        'rgb(240, 253, 244)', 'rgb(187, 247, 208)', 'rgb(22, 163, 74)', // green-50/200/600
        'rgb(250, 245, 255)', 'rgb(233, 213, 255)', 'rgb(147, 51, 234)', // purple-50/200/600
      ]);
      const hallados: string[] = [];
      for (const el of Array.from(main.querySelectorAll('*'))) {
        const s = getComputedStyle(el);
        for (const c of [s.backgroundColor, s.color, s.borderTopColor]) if (prohibidos.has(c)) hallados.push(c);
        if (/gray|249, 250, 251/.test(s.backgroundImage)) hallados.push(s.backgroundImage);
      }
      return hallados;
    });
    expect(ajenos).toEqual([]);

    // Funciones y enlaces reales.
    const main = page.getByRole('main');
    await expect(main.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/register');
    await expect(main.getByRole('link', { name: 'Iniciar sesión' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/login');
    await expect(main.getByRole('heading', { level: 2, name: /Pilares del Instituto Politécnico Meriadock/ })).toBeVisible();
    for (const pilar of ['Formación', 'Investigación y Desarrollo', 'Trabajo Comunitario']) {
      await expect(main.getByRole('heading', { level: 3, name: pilar }).first()).toBeVisible();
    }
    // Sin cifras ni indicadores inventados.
    await expect(main.getByText(/\d+\s*%|\+\d+|\d+\s+(estudiantes|alumnos|cursos|programas)/i)).toHaveCount(0);
    await expectBotones48(page);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('Recuperación, avisos y verificación', () => {
  test('recuperación y restablecimiento con la tarjeta de acceso', async ({ page }) => {
    await page.goto('forgot-password');
    await expectFondoIdentidad(page);
    await expectTarjetaCentrada(page, 480);
    await expectCamposLinea(page);
    await expectNoHorizontalOverflow(page);

    // Ampliación correctiva 01: el formulario requiere el enlace de recuperación.
    await page.goto((await solicitarEnlace(page, CUENTAS.estudiante.email)).enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'Restablecer contraseña' })).toBeVisible();
    await expectTarjetaCentrada(page, 480);
    await expectCamposLinea(page);
    await expectNoHorizontalOverflow(page);
  });

  for (const ruta of ['account-suspended', 'account-inactive']) {
    test(`aviso de estado: ${ruta}`, async ({ page }) => {
      await page.goto(ruta);
      await expectFondoIdentidad(page);
      await expectTarjetaCentrada(page, 480);
      await expectBotones48(page);
      await expectNoHorizontalOverflow(page);
    });
  }

  test('verificación pública con tarjeta amplia', async ({ page }) => {
    await page.goto('verificar/0123456789abcdef0123456789abcdef');
    await expectFondoIdentidad(page);
    await expectTarjetaCentrada(page, 640);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe('Accesibilidad de página completa — fase 03 (F-A11Y)', () => {
  const RUTAS = [
    '',
    'login',
    'login?registro=1',
    'login?registro=1&perfil=pendiente',
    'login?registro=confirmar',
    'login?sesion=cierre-sin-confirmar',
    'register',
    'forgot-password',
    'reset-password',
    'reset-password?error=access_denied&error_code=otp_expired',
    'account-suspended',
    'account-inactive',
    'verificar/0123456789abcdef0123456789abcdef',
    'verificar/fedcba9876543210fedcba9876543210',
    'verificar/no-es-un-codigo',
    'verificar-certificado/token-de-prueba',
    'verificar-certificado/desconocido',
  ];

  test('rutas públicas sin infracciones, contraste incluido', async ({ page }) => {
    for (const ruta of RUTAS) {
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await listo(page);
      await expectAxe(page);
    }
  });

  test('estados de error y de envío sin infracciones', async ({ page }) => {
    await page.goto('login');
    await page.getByLabel('Correo electrónico').fill(CUENTAS.estudiante.email);
    await page.getByLabel('Contraseña', { exact: true }).fill('otra-clave');
    await page.getByRole('button', { name: 'Entrar al portal' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toBeVisible();
    await expectAxe(page);

    await page.goto('register');
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill('a@prueba.test');
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('distinta');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();
    await expectAxe(page);

    await page.goto('forgot-password');
    await page.getByLabel('Correo electrónico').fill('a@prueba.test');
    await page.getByRole('button', { name: 'Enviar enlace de recuperación' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Revisa tu correo' })).toBeVisible();
    await expectAxe(page);
  });

  test('restablecimiento con sesión de recuperación sin infracciones', async ({ page }) => {
    await page.goto((await solicitarEnlace(page, CUENTAS.estudiante.email)).enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'Restablecer contraseña' })).toBeVisible();
    await expectAxe(page);

    // Ampliación correctiva 01: fallo transitorio con reintento.
    await page.route(/127\.0\.0\.1:54329\/auth\/v1\/user/, (route) => route.abort());
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo verificar el enlace' })).toBeVisible();
    await listo(page);
    await expectAxe(page);
  });

  test('estados del enlace de recuperación sin infracciones (ampliación correctiva 01)', async ({ page }) => {
    await page.route(/127\.0\.0\.1:54329\/auth\/v1\/token\?grant_type=pkce/, (route) => route.abort());
    await page.goto((await solicitarEnlace(page, CUENTAS.estudiante.email)).enlace);
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo validar el enlace' })).toBeVisible();
    await listo(page);
    await expectAxe(page);

    await login(page, CUENTAS.estudiante);
    await page.goto('reset-password');
    await expect(page.getByRole('heading', { level: 1, name: 'Esta página requiere un enlace de recuperación' })).toBeVisible();
    await listo(page);
    await expectAxe(page);
  });

  test('el mensaje de error se anuncia y el campo inválido se describe', async ({ page }) => {
    await page.goto('register');
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill('a@prueba.test');
    await page.getByLabel('Contraseña', { exact: true }).fill('corta');
    await page.getByLabel('Confirmar contraseña').fill('corta');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    const clave = page.getByLabel('Contraseña', { exact: true });
    await expect(clave).toHaveAttribute('aria-invalid', 'true');
    const descrita = await clave.evaluate((el) =>
      (el.getAttribute('aria-describedby') ?? '')
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' '),
    );
    expect(descrita).toContain('al menos 6 caracteres');
  });
});
