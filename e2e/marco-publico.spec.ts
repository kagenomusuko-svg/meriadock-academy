import { test, expect, box, expectNoHorizontalOverflow, INICIO_URL, SELLO_URL } from './fixtures';

const ACCESOS = [
  ['Inicio', 'https://www.meriadock.org.mx/home'],
  ['Transparencia', 'https://www.meriadock.org.mx/transparencia'],
  ['Aviso de Privacidad', 'https://www.meriadock.org.mx/aviso-de-privacidad'],
  ['Código de Conducta', 'https://drive.google.com/file/d/1iE31g4YxZgIZ2Z9GIJuSqmh9gX-fyh2F/view?usp=drive_link'],
  ['Queremos escucharte', 'https://www.meriadock.org.mx/queremos-escucharte'],
] as const;

test.describe('Marco público (R-01, R-05; D-01, D-19)', () => {
  test('encabezado flotante: geometría de §5.3 e identidad', async ({ page }) => {
    await page.goto('');
    const header = page.locator('header.site-header[data-marco="publico"]');
    await expect(header).toBeVisible();

    const card = header.locator('> div').first();
    const b = await card.boundingBox();
    const vw = page.viewportSize()!.width;
    expect(b).not.toBeNull();
    // Alto 64 px; margen superior 20 px; margen lateral 20/32/40 o centrado a 1120 px.
    expect(Math.round(b!.height)).toBe(64);
    expect(Math.round(b!.y)).toBe(20);
    const lateral = vw < 640 ? 20 : vw < 1024 ? 32 : 40;
    const esperado = Math.max(lateral, (vw - 1120) / 2);
    expect(Math.abs(b!.x - esperado)).toBeLessThanOrEqual(1);

    const estilo = await card.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, radius: s.borderTopLeftRadius, shadow: s.boxShadow };
    });
    expect(estilo.bg).toBe('rgb(255, 255, 255)');
    expect(estilo.radius).toBe('8px');
    expect(estilo.shadow).not.toBe('none');

    // Sello oficial: circular, sin filtros, enlazado a /home.
    const sello = header.locator(`img[src="${SELLO_URL}"]`);
    await expect(sello).toHaveCount(1);
    const selloEstilo = await sello.evaluate((el) => {
      const s = getComputedStyle(el);
      return { radius: s.borderTopLeftRadius, filter: s.filter, w: el.getBoundingClientRect().width };
    });
    expect(selloEstilo.filter).toBe('none');
    expect(selloEstilo.radius).toMatch(/9999px|50%/);
    expect(Math.round(selloEstilo.w)).toBe(40);
    await expect(header.locator(`a[href="${INICIO_URL}"]`)).toContainText('Academia Meriadock');
    const color = await header.getByText('Academia Meriadock').evaluate((el) => getComputedStyle(el).color);
    expect(color).toBe('rgb(30, 76, 69)');

    // Acciones de acceso visibles desde tableta (R-01); hamburguesa en todos los tamaños.
    // Fase 03: el acceso es una página completa; la acción es un enlace.
    const acceder = header.getByRole('link', { name: 'Iniciar sesión' });
    if (vw >= 640) await expect(acceder).toBeVisible();
    else await expect(acceder).toBeHidden();
    await expect(header.getByRole('button', { name: 'Abrir menú de navegación' })).toBeVisible();

    await expectNoHorizontalOverflow(page);
  });

  test('cajón público: abre, atrapa el foco, cierra con Escape y devuelve el foco', async ({ page }) => {
    await page.goto('');
    const abrir = page.getByRole('button', { name: 'Abrir menú de navegación' });
    await abrir.click();
    const cajon = page.getByRole('dialog', { name: 'Menú de navegación' });
    await expect(cajon).toBeVisible();
    await cajon.evaluate((el) => Promise.all(el.getAnimations().map((a) => a.finished)));

    const vw = page.viewportSize()!.width;
    const b = (await cajon.boundingBox())!;
    expect(Math.round(b.x)).toBe(0);
    expect(Math.abs(b.width - Math.min(vw * 0.72, 320))).toBeLessThanOrEqual(1);

    await expect(cajon.getByRole('link', { name: 'Inicio' })).toHaveAttribute('aria-current', 'page');
    await expect(cajon.getByRole('link', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(cajon.getByRole('link', { name: 'Registrarse' })).toBeVisible();

    // El foco no sale del cajón.
    for (let i = 0; i < 8; i++) await page.keyboard.press('Tab');
    expect(await cajon.evaluate((el) => el.contains(document.activeElement))).toBe(true);

    await page.keyboard.press('Escape');
    await expect(cajon).toBeHidden();
    await expect(abrir).toBeFocused();

    // El velo también cierra.
    await abrir.click();
    await expect(cajon).toBeVisible();
    await page.mouse.click(vw - 10, 400);
    await expect(cajon).toBeHidden();
  });

  // Fase 03: el modal de AuthModalProvider se sustituyó por páginas completas.
  test('el cajón lleva a las páginas completas de acceso y registro', async ({ page }) => {
    await page.goto('');
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('link', { name: 'Iniciar sesión' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Acceso al portal' })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('link', { name: 'Registrarse' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/register$/);
    await expect(page.getByRole('heading', { level: 1, name: /Crea tu cuenta/ })).toBeVisible();
  });

  test('pie institucional: sólo enlaces y datos reales (D-19)', async ({ page }) => {
    await page.goto('');
    const pie = page.locator('footer.site-footer');
    await pie.scrollIntoViewIfNeeded();
    await expect(pie).toBeVisible();

    const estilo = await pie.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, borde: s.borderTopColor, ancho: s.borderTopWidth };
    });
    expect(estilo.bg).toBe('rgb(30, 76, 69)');
    expect(estilo.borde).toBe('rgb(217, 217, 217)');
    expect(estilo.ancho).toBe('3px');

    await expect(pie.locator(`a[href="${INICIO_URL}"] img[src="${SELLO_URL}"]`)).toHaveCount(1);

    const accesos = pie.getByRole('navigation', { name: 'Accesos rápidos' }).getByRole('link');
    await expect(accesos).toHaveCount(ACCESOS.length);
    for (const [i, [texto, href]] of ACCESOS.entries()) {
      await expect(accesos.nth(i)).toHaveText(texto);
      await expect(accesos.nth(i)).toHaveAttribute('href', href);
    }
    await expect(pie.getByRole('link', { name: 'contacto@meriadock.org.mx' })).toHaveAttribute(
      'href',
      'mailto:contacto@meriadock.org.mx',
    );
    const youtube = pie.getByRole('link', { name: /YouTube/ });
    await expect(youtube).toHaveAttribute('href', 'https://www.youtube.com/@CentroMeriadock');
    await expect(youtube).toHaveAttribute('rel', /noopener/);

    // Todos los enlaces del pie apuntan a destinos de Meriadock verificados
    // (F07-03: más la página propia de preguntas frecuentes, FD-11).
    const hrefs = await pie.locator('a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    for (const href of hrefs) {
      expect(href).toMatch(
        /^(https:\/\/www\.meriadock\.org\.mx\/|https:\/\/drive\.google\.com\/file\/d\/1iE31g4YxZgIZ2Z9GIJuSqmh9gX-fyh2F\/|https:\/\/www\.youtube\.com\/@CentroMeriadock$|mailto:contacto@meriadock\.org\.mx$|\/instituto-politecnico-meriadock\/preguntas-frecuentes$)/,
      );
    }

    // Columnas lado a lado desde tableta (§5.4).
    const vw = page.viewportSize()!.width;
    const accesosBox = await box(page, 'footer.site-footer nav');
    const contactoBox = (await pie.getByRole('heading', { name: 'Contacto' }).boundingBox())!;
    if (vw >= 640) expect(Math.abs(accesosBox.y - contactoBox.y)).toBeLessThanOrEqual(2);
    else expect(contactoBox.y).toBeGreaterThan(accesosBox.y + accesosBox.height - 1);

    await expectNoHorizontalOverflow(page);
  });

  test('rutas públicas conservan el marco y no desbordan', async ({ page }) => {
    for (const ruta of ['', 'forgot-password', 'verificar/token-inexistente', 'account-inactive']) {
      await page.goto(ruta);
      await expect(page.locator('header.site-header')).toBeVisible();
      await expect(page.locator('footer.site-footer')).toBeAttached();
      await expectNoHorizontalOverflow(page);
    }
  });
});

test.describe('Certificado (R-CERT-03)', () => {
  test('la impresión del certificado no muestra el marco del portal', async ({ page }) => {
    await page.goto('certificado/token-de-prueba');
    await expect(page.locator('.certificate-shell')).toBeAttached();
    await expect(page.locator('header.site-header')).toBeHidden();
    await expect(page.locator('footer.site-footer')).toBeHidden();
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('header.site-header')).toBeHidden();
    await expect(page.locator('footer.site-footer')).toBeHidden();
    await expect(page.locator('.certificate-actions')).toBeHidden();
  });
});
