import { test, expect, login, expectNoHorizontalOverflow, CUENTAS, INICIO_URL, SELLO_URL } from './fixtures';

test.describe('Marco autenticado (R-02, R-03; D-02, D-07)', () => {
  test('encabezado blanco: geometría de §5.3, hamburguesa y avatar', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    const header = page.locator('header.site-header[data-marco="autenticado"]');

    const estilo = await header.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, borde: s.borderBottomWidth, ancho: el.getBoundingClientRect().width };
    });
    expect(estilo.bg).toBe('rgb(255, 255, 255)');
    expect(estilo.borde).toBe('1px');
    expect(Math.round(estilo.ancho)).toBe(page.viewportSize()!.width);
    const alto = (await header.boundingBox())!.height;
    expect(Math.round(alto)).toBe(73); // 72 px + filete de 1 px

    const hamburguesa = header.getByRole('button', { name: 'Abrir menú de navegación' });
    const hb = (await hamburguesa.boundingBox())!;
    expect(Math.round(hb.width)).toBe(44);
    expect(Math.round(hb.height)).toBe(44);
    expect(await hamburguesa.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('12px');

    const avatar = header.getByRole('button', { name: /^Cuenta de / });
    const ab = (await avatar.boundingBox())!;
    expect(Math.round(ab.width)).toBe(44);
    await expect(avatar).toHaveText(CUENTAS.estudiante.iniciales);
    const av = await avatar.evaluate((el) => {
      const s = getComputedStyle(el);
      return { bg: s.backgroundColor, borde: s.borderTopWidth, color: s.borderTopColor, radius: s.borderTopLeftRadius };
    });
    expect(av.bg).toBe('rgb(231, 240, 238)');
    expect(av.borde).toBe('2px');
    expect(av.color).toBe('rgb(191, 211, 206)');

    await expect(header.locator(`a[href="${INICIO_URL}"] img[src="${SELLO_URL}"]`)).toHaveCount(1);
    await expectNoHorizontalOverflow(page);
  });

  test('cajón: entradas D-07, entrada activa y sin administración para estudiantes', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    const cajon = page.getByRole('dialog', { name: 'Menú de navegación' });
    await expect(cajon).toBeVisible();

    const nav = cajon.getByRole('navigation', { name: 'Navegación principal' });
    // Fase 07, F07-01: entrada «Biblioteca» (sólo con sesión, D-39).
    await expect(nav.getByRole('link')).toHaveText(['Resumen académico', 'Mi perfil', 'Formación', 'Biblioteca']);
    const activa = nav.getByRole('link', { name: 'Resumen académico' });
    await expect(activa).toHaveAttribute('aria-current', 'page');
    expect(await activa.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(30, 76, 69)');
    const ab = (await activa.boundingBox())!;
    expect(Math.round(ab.height)).toBe(48);
    await expect(cajon.getByText('Administración')).toHaveCount(0);
    await expect(cajon.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();

    // Navegación: Mi perfil queda activo y el cajón se cierra.
    await nav.getByRole('link', { name: 'Mi perfil' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/profile$/);
    await expect(cajon).toBeHidden();
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await expect(
      page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('link', { name: 'Mi perfil' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  test('cajón: administración sólo con system_admin', async ({ page }) => {
    await login(page, CUENTAS.admin);
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    const cajon = page.getByRole('dialog', { name: 'Menú de navegación' });
    await expect(cajon.getByText('Administración', { exact: true })).toBeVisible();
    await expect(cajon.getByRole('link', { name: 'Panel de administración' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/admin');
    await cajon.getByRole('link', { name: 'Usuarios' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/admin\/users$/);
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    const cajon2 = page.getByRole('dialog', { name: 'Menú de navegación' });
    await expect(cajon2.getByRole('link', { name: 'Usuarios' })).toHaveAttribute('aria-current', 'page');
    await expect(cajon2.getByRole('link', { name: 'Panel de administración' })).not.toHaveAttribute('aria-current', 'page');
  });

  test('menú de cuenta: abre, muestra la cuenta y cierra con Escape', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    const avatar = page.getByRole('button', { name: /^Cuenta de / });
    await avatar.click();
    await expect(avatar).toHaveAttribute('aria-expanded', 'true');
    const menu = page.locator('#menu-cuenta');
    await expect(menu).toContainText('Cuenta Prueba');
    await expect(menu).toContainText(CUENTAS.estudiante.email);
    await expect(menu.getByRole('link', { name: 'Mi perfil' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/profile');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(avatar).toBeFocused();
  });

  test('cerrar sesión desde el cajón regresa al marco público', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('button', { name: 'Cerrar sesión' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/?$/);
    await expect(page.locator('header.site-header[data-marco="publico"]')).toBeVisible();
    // La sesión ya no existe: el resumen redirige al acceso.
    await page.goto('dashboard');
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
  });

  test('cerrar sesión desde el menú de cuenta', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.getByRole('button', { name: /^Cuenta de / }).click();
    await page.locator('#menu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/?$/);
    await expect(page.locator('header.site-header[data-marco="publico"]')).toBeVisible();
  });

  test('rutas autenticadas conservan su funcionamiento dentro del marco', async ({ page }) => {
    await login(page, CUENTAS.admin);
    for (const ruta of ['dashboard', 'profile', 'formacion', 'admin', 'admin/users', 'admin/roles', 'admin/scopes', 'admin/audit']) {
      await page.goto(ruta);
      // Cada página termina sus consultas antes de pasar a la siguiente; en
      // WebKit una consulta cancelada al salir dispara una redirección a
      // /login (observación O-03-04 del informe de la fase 03).
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page.locator('header.site-header[data-marco="autenticado"]')).toBeVisible();
      await expect(page).toHaveURL(new RegExp(`/instituto-politecnico-meriadock/${ruta}$`));
      await expect(page.locator('footer.site-footer')).toBeAttached();
      await expectNoHorizontalOverflow(page);
    }
  });
});
