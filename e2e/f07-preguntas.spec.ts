import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, expectNoHorizontalOverflow } from './fixtures';
import { PREGUNTAS_FRECUENTES } from '../src/lib/preguntas-frecuentes';

/**
 * Fase 07, F07-03: preguntas frecuentes (FD-11; D-44: borrador verificable,
 * página pública). Cada respuesta cita su origen en `fuente`.
 */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const TODAS = PREGUNTAS_FRECUENTES.flatMap((g) => g.preguntas);

async function sinInfracciones(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(ETIQUETAS).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
}

async function objetivosPequenos(page: Page) {
  return page.locator('main a, main summary').evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.height < 44;
      })
      .map((el) => `${el.tagName} «${(el.textContent || '').trim().slice(0, 40)}»`),
  );
}

test.describe('F07-03 · contenido', () => {
  test('identificadores únicos, origen citado y sin datos no comprobados', () => {
    const ids = [...PREGUNTAS_FRECUENTES.map((g) => g.id), ...TODAS.map((p) => p.id)];
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of TODAS) {
      expect(p.pregunta.trim().length).toBeGreaterThan(5);
      expect(p.fuente.trim().length).toBeGreaterThan(10);
      expect(p.respuesta.length).toBeGreaterThan(0);
      const texto = p.respuesta.join(' ');
      // Sin precios, cifras de duración ni plazos que no consten (D-44).
      expect(texto).not.toMatch(/\$|MXN|\bpesos\b|\bhoras?\b|\bdías?\b|\bsemanas?\b|\bmeses\b/i);
      for (const e of p.enlaces ?? []) {
        expect(e.href).toMatch(/^(\/[a-z-]+$|mailto:contacto@meriadock\.org\.mx$|https:\/\/www\.meriadock\.org\.mx\/)/);
      }
    }
  });
});

test.describe('F07-03 · página pública', () => {
  test('sin sesión se sirve completa desde el servidor', async ({ request }) => {
    const r = await request.get('preguntas-frecuentes', { maxRedirects: 0 });
    expect(r.status()).toBe(200);
    const html = await r.text();
    for (const p of TODAS) expect(html).toContain(p.pregunta);
  });

  test('temas, preguntas desplegables, enlaces y accesibilidad', async ({ page }) => {
    await page.goto('preguntas-frecuentes');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveTitle('Preguntas frecuentes · Instituto Politécnico Meriadock');
    await expect(page.getByRole('heading', { level: 1, name: 'Preguntas frecuentes' })).toBeVisible();
    await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText(PREGUNTAS_FRECUENTES.map((g) => `${g.titulo}.`));
    await expect(page.locator('main details')).toHaveCount(TODAS.length);
    await expect(page.locator('main details[open]')).toHaveCount(0);
    await sinInfracciones(page);
    await expectNoHorizontalOverflow(page);
    expect(await objetivosPequenos(page)).toEqual([]);

    // Navegación por temas.
    await page.getByRole('navigation', { name: 'Temas' }).getByRole('link', { name: 'Biblioteca' }).click();
    await expect(page).toHaveURL(/#biblioteca$/);

    // Ratón y teclado.
    const crear = page.locator('details#crear-cuenta');
    await crear.locator('summary').click();
    await expect(crear).toHaveAttribute('open', '');
    await expect(crear.getByRole('link', { name: 'Crear cuenta' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/register');
    await crear.locator('summary').click();
    await expect(crear).not.toHaveAttribute('open', '');
    const certificado = page.locator('details#certificado');
    await certificado.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(certificado).toHaveAttribute('open', '');
    await expect(certificado).toContainText('No se envía por correo.');

    // Todas abiertas: enlaces y accesibilidad.
    const cerradas = page.locator('main details:not([open]) > summary');
    while ((await cerradas.count()) > 0) await cerradas.first().click();
    await expect(page.locator('main details[open]')).toHaveCount(TODAS.length);
    const correo = page.locator('details#otra-consulta').getByRole('link', { name: 'Escribir por correo' });
    await expect(correo).toHaveAttribute('href', 'mailto:contacto@meriadock.org.mx');
    const externo = page.locator('main').getByRole('link', { name: /^Queremos escucharte/ });
    await expect(externo).toHaveAttribute('href', 'https://www.meriadock.org.mx/queremos-escucharte');
    await expect(externo).toHaveAttribute('target', '_blank');
    await expect(externo).toHaveAttribute('rel', /noopener/);
    await sinInfracciones(page);
    await expectNoHorizontalOverflow(page);
    expect(await objetivosPequenos(page)).toEqual([]);
  });

  test('el pie enlaza la página desde el acceso', async ({ page }) => {
    await page.goto('login');
    await page.waitForLoadState('networkidle');
    const enlace = page.locator('footer.site-footer').getByRole('link', { name: 'Preguntas frecuentes' });
    await expect(enlace).toHaveAttribute('href', '/instituto-politecnico-meriadock/preguntas-frecuentes');
    await enlace.click();
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/preguntas-frecuentes$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Preguntas frecuentes' })).toBeVisible();
  });
});

test.describe('F07-03 · sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('las preguntas se despliegan sin JavaScript', async ({ page }) => {
    await page.goto('preguntas-frecuentes');
    const d = page.locator('details#recuperar-contrasena');
    await d.locator('summary').click();
    await expect(d).toHaveAttribute('open', '');
    await expect(d).toContainText('Si al abrirlo el enlace ya no es válido, solicita uno nuevo');
  });
});
