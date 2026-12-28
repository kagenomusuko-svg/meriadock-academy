import AxeBuilder from '@axe-core/playwright';
import { test, expect, login, CUENTAS, MOCK_URL, expectNoHorizontalOverflow } from './fixtures';
import { interpretarCatalogo, urlDePublicaciones } from '../src/lib/biblioteca/catalogo';
import { UBICACIONES } from '../src/lib/biblioteca/ubicaciones';

/**
 * Fase 07, F07-01: Biblioteca integrada y lector de publicaciones (D-38,
 * D-39: sólo con sesión, lector integrado). Catálogo simulado en
 * e2e/publicaciones-simuladas/catalogo.json y archivos generados por
 * e2e/publicaciones-simuladas.mjs (PDF de 12 páginas, portada de prueba).
 */
const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const KRATOS = 'contrato-fiscal-kratos';
const CAOS = 'reivindicacion-ontologica-del-ego-caos';
const CON_FALLO = 'afrodita-areia-vol-i-sobre-la-pasion';
const SIN_UBICACION = 'obra-de-prueba-sin-ubicacion';
const PDF_KRATOS = urlDePublicaciones(MOCK_URL, UBICACIONES[KRATOS].pdf);

/** Áreas activas visibles de menos de 44 × 44 px dentro de `main`. */
async function objetivosPequenos(page: import('@playwright/test').Page) {
  return page.locator('main a, main button, main input').evaluateAll((els) =>
    els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.width < 44 || r.height < 44);
      })
      .map((el) => `${el.tagName} «${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40)}»`),
  );
}

test.describe('F07-01 · interpretación del catálogo', () => {
  test('descarta entradas no válidas o repetidas, ordena y resuelve ubicaciones', () => {
    expect(interpretarCatalogo({ no: 'lista' }, '')).toBeNull();
    const obras = interpretarCatalogo(
      [
        { id: 'b', title: 'B', sortOrder: 1, year: 2024 },
        { id: KRATOS, title: 'A', sortOrder: 5, doi: '10.1234/x', subtitle: '  ' },
        { id: 'Mal Id', title: 'X' },
        { id: 'sin-titulo' },
        { id: 'b', title: 'Repetida' },
        { id: 'c', title: 'C', sortOrder: 1, year: 2025, doi: 'no-doi' },
        null,
      ],
      '',
    )!;
    expect(obras.map((o) => o.id)).toEqual([KRATOS, 'c', 'b']);
    expect(obras[0].subtitulo).toBeNull();
    expect(obras[0].doi).toBe('10.1234/x');
    expect(obras[1].doi).toBeNull();
    expect(obras[0].pdf).toBe(`/publicaciones/libros/contrato-fiscal-kratos/${encodeURIComponent('El Contrato Fiscal - Kratos.pdf')}`);
    expect(obras[0].portada!.src).toContain('/publicaciones/_next/image?url=%2Fpublicaciones%2Flibros%2Fcontrato-fiscal-kratos%2Fportada.png&w=384');
    expect(obras[1].pdf).toBeNull();
    expect(obras[1].portada).toBeNull();
  });

  test('cada ubicación de la tabla usa rutas servidas bajo libros/', () => {
    for (const [id, u] of Object.entries(UBICACIONES)) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(u.portada).toMatch(/^libros\/[^/]+\/[^/]+\.png$/);
      expect(u.pdf).toMatch(/^libros\/[^/]+\/[^/]+\.pdf$/);
    }
  });
});

test.describe('F07-01 · acceso', () => {
  for (const ruta of ['biblioteca', `biblioteca/${KRATOS}`, `biblioteca/${KRATOS}/leer`]) {
    test(`sin sesión, /${ruta} redirige al acceso antes de transmitir contenido`, async ({ request }) => {
      const r = await request.get(ruta, { maxRedirects: 0 });
      expect(r.status()).toBe(307);
      expect(r.headers()['location']).toMatch(/\/instituto-politecnico-meriadock\/login$/);
      expect(await r.text()).not.toContain('Publicaciones');
    });
  }
});

test.describe('F07-01 · Biblioteca con sesión', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, CUENTAS.estudiante);
  });

  test('catálogo: obras válidas en orden y portadas reducidas', async ({ page }) => {
    await page.goto('biblioteca');
    await expect(page.getByRole('heading', { level: 1, name: /Biblioteca/ })).toBeVisible();
    await expect(page.getByText('4 obras disponibles.')).toBeVisible();
    const tarjetas = page.locator('main ul > li article');
    await expect(tarjetas).toHaveCount(4);
    await expect(tarjetas.locator('h3')).toHaveText(['El Contrato Fiscal', 'Caos', 'Afrodita Areia', 'Obra de prueba sin ubicación']);
    await expect(page.getByText('Identificador no válido')).toHaveCount(0);
    await expect(page.getByText('Repetida')).toHaveCount(0);

    const portada = tarjetas.first().locator('img');
    await expect(portada).toHaveAttribute('src', /\/publicaciones\/_next\/image\?url=/);
    await expect(portada).toHaveAttribute('srcset', /w=256&q=75 256w, .*w=640&q=75 640w/);
    await expect(portada).toHaveAttribute('alt', '');
    await expect(tarjetas.nth(3).locator('img')).toHaveCount(0);
    await expect.poll(() => portada.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

    await expectNoHorizontalOverflow(page);
    expect(await objetivosPequenos(page)).toEqual([]);
    const a11y = await new AxeBuilder({ page }).include('main').withTags(ETIQUETAS).analyze();
    expect(a11y.violations, JSON.stringify(a11y.violations, null, 2)).toEqual([]);

    await tarjetas.first().getByRole('link', { name: 'El Contrato Fiscal', exact: true }).click();
    await page.waitForURL(new RegExp(`/instituto-politecnico-meriadock/biblioteca/${KRATOS}$`));
  });

  test('ficha: datos de edición, DOI, lectura y descarga', async ({ page }) => {
    await page.goto(`biblioteca/${KRATOS}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/El Contrato Fiscal/);
    await expect(page.getByText('Kratos', { exact: true })).toBeVisible();
    await expect(page.getByText('Autoría de prueba · 2026')).toBeVisible();
    const doi = page.getByRole('link', { name: /10\.0000\/prueba\.0001/ });
    await expect(doi).toHaveAttribute('href', 'https://doi.org/10.0000/prueba.0001');
    await expect(doi).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('link', { name: 'Leer El Contrato Fiscal: Kratos' })).toHaveAttribute('href', `/instituto-politecnico-meriadock/biblioteca/${KRATOS}/leer`);
    const descarga = page.getByRole('link', { name: 'Descargar el PDF de El Contrato Fiscal: Kratos' });
    await expect(descarga).toHaveAttribute('href', PDF_KRATOS);
    await expect(descarga).toHaveAttribute('download', '');
    await expectNoHorizontalOverflow(page);
    expect(await objetivosPequenos(page)).toEqual([]);
    const a11y = await new AxeBuilder({ page }).include('main').withTags(ETIQUETAS).analyze();
    expect(a11y.violations, JSON.stringify(a11y.violations, null, 2)).toEqual([]);
  });

  test('ficha: sin DOI válido no se muestra DOI; sin ubicación no hay lectura', async ({ page }) => {
    await page.goto(`biblioteca/${CON_FALLO}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Afrodita Areia/);
    await expect(page.getByText('DOI', { exact: true })).toHaveCount(0);

    await page.goto(`biblioteca/${SIN_UBICACION}`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Obra de prueba sin ubicación/);
    await expect(page.getByText('La versión de lectura de esta obra todavía no está disponible en la Biblioteca.')).toBeVisible();
    await expect(page.getByRole('link', { name: /^Leer / })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Descargar/ })).toHaveCount(0);

    await page.goto(`biblioteca/${SIN_UBICACION}/leer`);
    await expect(page.getByRole('heading', { level: 1, name: /Lectura no disponible/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver a la ficha' })).toHaveAttribute('href', `/instituto-politecnico-meriadock/biblioteca/${SIN_UBICACION}`);
  });

  test('obra inexistente: se informa como tal, no como fallo', async ({ page }) => {
    for (const ruta of ['biblioteca/obra-que-no-existe', 'biblioteca/obra-que-no-existe/leer']) {
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1, name: /Obra no encontrada/ })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Volver a la Biblioteca' })).toBeVisible();
    }
  });

  test('lector: primera página con texto, recuento, ampliación e ir a página', async ({ page }) => {
    await page.goto(`biblioteca/${KRATOS}/leer`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('El Contrato Fiscal: Kratos');
    const barra = page.getByRole('toolbar', { name: 'Controles de lectura de El Contrato Fiscal: Kratos' });
    await expect(barra).toBeVisible();
    await expect(barra.getByText(/Página\s*1\s*de 12/)).toBeVisible({ timeout: 15_000 });

    const primera = page.locator('[data-pagina="1"]');
    await expect(primera).toHaveAttribute('data-estado', 'lista', { timeout: 15_000 });
    await expect(primera).toHaveAttribute('aria-label', 'Página 1 de 12');
    await expect(primera.locator('.textLayer')).toContainText('Pagina 1 de prueba');
    const anchoInicial = (await primera.boundingBox())!.width;
    const marco = (await page.locator('main').boundingBox())!.width;
    expect(anchoInicial).toBeLessThanOrEqual(marco);
    await expectNoHorizontalOverflow(page);

    await barra.getByRole('button', { name: 'Ampliar' }).click();
    await expect(barra.getByText('125 %')).toBeVisible();
    await expect.poll(async () => (await primera.boundingBox())!.width).toBeGreaterThan(anchoInicial * 1.2);
    await barra.getByRole('button', { name: 'Ajustar al ancho' }).click();
    await expect(barra.getByText('100 %')).toBeVisible();

    await barra.getByRole('textbox', { name: 'Ir a la página' }).fill('10');
    await barra.getByRole('button', { name: 'Ir', exact: true }).click();
    const decima = page.locator('[data-pagina="10"]');
    await expect(decima).toHaveAttribute('data-estado', 'lista', { timeout: 15_000 });
    await expect(decima.locator('.textLayer')).toContainText('Pagina 10 de prueba');
    await expect(barra.getByText(/Página\s*10\s*de 12/)).toBeVisible();

    await expect(page.getByRole('link', { name: 'Descargar PDF' })).toHaveAttribute('href', PDF_KRATOS);
    expect(await objetivosPequenos(page)).toEqual([]);
    const a11y = await new AxeBuilder({ page }).include('main').withTags(ETIQUETAS).analyze();
    expect(a11y.violations, JSON.stringify(a11y.violations, null, 2)).toEqual([]);
  });

  test('lector: un PDF que no carga se informa con reintento y descarga', async ({ page }) => {
    await page.goto(`biblioteca/${CON_FALLO}/leer`);
    const fallo = page.locator('[data-estado="fallo-pdf"]');
    await expect(fallo).toBeVisible({ timeout: 15_000 });
    await expect(fallo).toHaveAttribute('role', 'alert');
    await expect(fallo.getByText('No se pudo abrir la obra')).toBeVisible();
    await expect(fallo.getByRole('button', { name: 'Reintentar' })).toBeVisible();
    await expect(fallo.getByRole('link', { name: 'Descargar PDF' })).toBeVisible();
    await expect(page.locator('[data-pagina]')).toHaveCount(0);
  });

  test('lector: otra obra se abre de forma independiente', async ({ page }) => {
    await page.goto(`biblioteca/${CAOS}/leer`);
    await expect(page.locator('[data-pagina="1"]')).toHaveAttribute('data-estado', 'lista', { timeout: 15_000 });
    await page.getByRole('link', { name: 'Volver a la ficha' }).click();
    await page.waitForURL(new RegExp(`/instituto-politecnico-meriadock/biblioteca/${CAOS}$`));
  });
});
