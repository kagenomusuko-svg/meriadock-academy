import AxeBuilder from '@axe-core/playwright';
import { test, expect, login, CUENTAS } from './fixtures';

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * F-A11Y: análisis automático del marco de la fase 02 (encabezado, cajón,
 * menú de cuenta, pie) y del catálogo de componentes. El contenido interno
 * de las páginas de las fases 03–05 queda fuera de este alcance.
 */
test.describe('Accesibilidad del marco (F-A11Y)', () => {
  test('marco público sin infracciones', async ({ page }) => {
    await page.goto('');
    const r = await new AxeBuilder({ page }).include('header.site-header').include('footer.site-footer').withTags(ETIQUETAS).analyze();
    expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
  });

  test('cajón público abierto sin infracciones', async ({ page }) => {
    await page.goto('');
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await expect(page.getByRole('dialog', { name: 'Menú de navegación' })).toBeVisible();
    await page.waitForTimeout(300);
    const r = await new AxeBuilder({ page }).include('#cajon-navegacion').withTags(ETIQUETAS).analyze();
    expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
  });

  test('marco autenticado, cajón y menú de cuenta sin infracciones', async ({ page }) => {
    await login(page, CUENTAS.admin);
    let r = await new AxeBuilder({ page }).include('header.site-header').include('footer.site-footer').withTags(ETIQUETAS).analyze();
    expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);

    await page.getByRole('button', { name: /^Cuenta de / }).click();
    r = await new AxeBuilder({ page }).include('header.site-header').withTags(ETIQUETAS).analyze();
    expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await page.waitForTimeout(300);
    r = await new AxeBuilder({ page }).include('#cajon-navegacion').withTags(ETIQUETAS).analyze();
    expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
  });

  test('catálogo de componentes sin infracciones', async ({ page }) => {
    await page.goto('sistema-visual');
    const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
    expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
  });

  test('objetivos táctiles del marco ≥ 44 px (F-A11Y-03)', async ({ page }) => {
    await login(page, CUENTAS.admin);
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    const controles = page.locator('header.site-header a, header.site-header button');
    const n = await controles.count();
    for (let i = 0; i < n; i++) {
      const c = controles.nth(i);
      if (!(await c.isVisible())) continue;
      const b = (await c.boundingBox())!;
      expect(Math.round(b.height), await c.evaluate((el) => el.outerHTML.slice(0, 120))).toBeGreaterThanOrEqual(44);
    }
  });

  test('tipografía EB Garamond en todo el marco (F-ID-01)', async ({ page }) => {
    await page.goto('');
    const ajenos = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('header.site-header *, footer.site-footer *'));
      return nodes
        .filter((el) => (el as HTMLElement).innerText?.trim() && el.children.length === 0)
        .map((el) => getComputedStyle(el).fontFamily)
        .filter((f) => !/^"?EB Garamond"?(,|$)/.test(f)); // WebKit serializa sin comillas
    });
    expect(ajenos).toEqual([]);

    // D-17: el peso 800 de la dependencia instalada se carga y se usa en los títulos.
    await page.goto('sistema-visual');
    await page.evaluate(() => document.fonts.ready);
    const titulo = await page.getByRole('heading', { level: 1, name: 'Sistema visual' }).evaluate((el) => getComputedStyle(el).fontWeight);
    expect(titulo).toBe('800');
    const cargado = await page.evaluate(() =>
      Array.from(document.fonts).some((f) => f.family.includes('EB Garamond') && f.weight === '800' && f.status === 'loaded'),
    );
    expect(cargado).toBe(true);
  });
});
