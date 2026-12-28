import {
  test,
  expect,
  login,
  enviarAcceso,
  registroSimulado,
  correoUnico,
  solicitarEnlace,
  CUENTAS,
} from './fixtures';

/**
 * Fase 03: flujos del portal público, acceso y registro contra el Supabase
 * simulado (D-11). Comprueban que las páginas completas conservan los
 * contratos vigentes de Supabase Auth y de user_profiles.
 */

const VERIFICACION_VIGENTE = '0123456789abcdef0123456789abcdef';
const VERIFICACION_REVOCADA = 'fedcba9876543210fedcba9876543210';

async function abrirAccesoDesdeEncabezado(page: import('@playwright/test').Page) {
  const vw = page.viewportSize()!.width;
  if (vw >= 640) {
    await page.locator('header.site-header').getByRole('link', { name: 'Iniciar sesión' }).click();
  } else {
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    await page.getByRole('dialog', { name: 'Menú de navegación' }).getByRole('link', { name: 'Iniciar sesión' }).click();
  }
  await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
}

test.describe('Acceso (F-AUTH)', () => {
  test('acceso correcto lleva al resumen académico', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toContainText(CUENTAS.estudiante.iniciales);
  });

  test('credenciales incorrectas: mensaje en español y sin sesión', async ({ page }) => {
    await enviarAcceso(page, { email: CUENTAS.estudiante.email, password: 'otra-clave' });
    const alerta = page.getByRole('main').getByRole('alert');
    await expect(alerta).toContainText('No se pudo iniciar sesión');
    await expect(alerta).toContainText('El correo o la contraseña no son correctos.');
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/login$/);
    await expect(page.locator('header[data-marco="publico"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
  });

  test('validación nativa: campos obligatorios y formato de correo', async ({ page }) => {
    await page.goto('login');
    await page.getByRole('button', { name: 'Entrar al portal' }).click();
    const correo = page.getByLabel('Correo electrónico');
    expect(await correo.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    await correo.fill('sin-arroba');
    expect(await correo.evaluate((el: HTMLInputElement) => el.validity.typeMismatch)).toBe(true);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/login$/);
  });

  test('cierre de sesión desde el menú de cuenta', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.getByRole('button', { name: /^Cuenta de / }).click();
    await page.locator('#menu-cuenta').getByRole('button', { name: 'Cerrar sesión' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/?$/);
    await expect(page.locator('header[data-marco="publico"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);

    // Sin estado autenticado residual: ni tras recargar ni en rutas protegidas.
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: /Instituto Politécnico Meriadock/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
    await page.goto('dashboard');
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
  });

  test('persistencia de la sesión al recargar y al volver a la portada', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.reload();
    await expect(page.locator('header[data-marco="autenticado"]')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
    // La portada conserva su redirección para una sesión activa.
    await page.goto('');
    await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard$/);
  });
});

test.describe('Registro (F-REG)', () => {
  // Ampliación correctiva 01: el simulador responde como Supabase con
  // «Confirm email» activo (usuario sin sesión); el acceso ya no afirma
  // «Cuenta creada» en ese caso. Los demás escenarios del alta están en
  // ampliacion-correctiva-01.spec.ts.
  test('alta con metadatos y perfil; aviso en el acceso', async ({ page }) => {
    const email = correoUnico('alta');
    await page.goto('register');
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('clave-segura');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();

    await page.waitForURL(/\/instituto-politecnico-meriadock\/login\?registro=confirmar$/);
    await expect(page.getByText('Solicitud de registro recibida')).toBeVisible();

    const registro = await registroSimulado(page);
    const alta = registro.find((r) => r.tipo === 'alta' && r.email === email);
    expect(alta?.data).toEqual({ first_name: 'Persona', last_name: 'De Prueba' });
    const perfil = registro.find(
      // Escritura de esta alta (por su identificador): las pruebas corren en paralelo.
      (r) =>
        r.tipo === 'escritura' &&
        r.tabla === 'user_profiles' &&
        r.metodo === 'PATCH' &&
        r.en >= alta!.en &&
        String(r.filtro).includes(`user_id=eq.${alta!.id}`),
    );
    expect(perfil?.cuerpo).toEqual({ first_name: 'Persona', last_name: 'De Prueba' });
    expect(perfil?.filtro).toContain('user_id=eq.');
  });

  test('validación: longitud y coincidencia de contraseñas, sin alta', async ({ page }) => {
    const email = correoUnico('invalida');
    await page.goto('register');
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill(email);

    const clave = page.getByLabel('Contraseña', { exact: true });
    const confirmar = page.getByLabel('Confirmar contraseña');
    await clave.fill('corta');
    await confirmar.fill('distinta');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();
    await expect(confirmar).toHaveAttribute('aria-invalid', 'true');

    await confirmar.fill('corta');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByText('La contraseña debe tener al menos 6 caracteres.')).toBeVisible();
    await expect(clave).toHaveAttribute('aria-invalid', 'true');

    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/register$/);
    const registro = await registroSimulado(page);
    expect(registro.some((r) => r.tipo === 'alta' && r.email === email)).toBe(false);
  });

  test('correo ya registrado: mensaje en español', async ({ page }) => {
    await page.goto('register');
    await page.getByLabel('Nombre', { exact: true }).fill('Persona');
    await page.getByLabel('Apellido').fill('De Prueba');
    await page.getByLabel('Correo electrónico').fill(CUENTAS.estudiante.email);
    await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
    await page.getByLabel('Confirmar contraseña').fill('clave-segura');
    await page.getByRole('button', { name: 'Crear cuenta' }).click();
    await expect(page.getByRole('main').getByRole('alert')).toContainText('Ya existe una cuenta con este correo.');
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/register$/);
  });

  test('sólo solicita los datos del registro vigente', async ({ page }) => {
    await page.goto('register');
    const campos = page.locator('form input:not([type="hidden"]), form select, form textarea');
    await expect(campos).toHaveCount(5);
    for (const prohibido of [/matr[ií]cula/i, /\bINE\b/, /CURP/i, /tel[eé]fono/i, /captcha/i]) {
      await expect(page.locator('main').getByText(prohibido)).toHaveCount(0);
    }
    await expect(page.locator('iframe')).toHaveCount(0);
  });
});

test.describe('Recuperación y restablecimiento (F-REC)', () => {
  test('solicitud de recuperación con redirección bajo /instituto-politecnico-meriadock', async ({ page }) => {
    const email = correoUnico('recupera');
    await page.goto('forgot-password');
    await page.getByLabel('Correo electrónico').fill(email);
    await page.getByRole('button', { name: 'Enviar enlace de recuperación' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Revisa tu correo' })).toBeVisible();
    await expect(page.getByRole('status')).toContainText(email);

    const registro = await registroSimulado(page);
    const solicitud = registro.find((r) => r.tipo === 'recuperacion' && r.email === email);
    expect(solicitud?.redirect_to).toBe('http://127.0.0.1:3100/instituto-politecnico-meriadock/reset-password');

    await page.getByRole('link', { name: 'Volver al acceso' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
  });

  test('enlace sin sesión de recuperación: aviso y nuevo enlace', async ({ page }) => {
    await page.goto('reset-password');
    await expect(page.getByRole('heading', { level: 1, name: 'Enlace no válido' })).toBeVisible();
    await page.getByRole('link', { name: 'Solicitar un nuevo enlace' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/forgot-password$/);
  });

  // Ampliación correctiva 01: el formulario exige una sesión obtenida con
  // el enlace de recuperación (canje PKCE simulado), no una sesión
  // ordinaria; ese caso está en ampliacion-correctiva-01.spec.ts.
  test('cambio de contraseña con sesión de recuperación válida', async ({ page }) => {
    const { enlace } = await solicitarEnlace(page, CUENTAS.estudiante.email);
    await page.goto(enlace);
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/reset-password$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Restablecer contraseña' })).toBeVisible();

    await page.getByLabel('Nueva contraseña').fill('nueva-clave');
    await page.getByLabel('Confirmar contraseña').fill('otra-clave');
    await page.getByRole('button', { name: 'Restablecer contraseña' }).click();
    await expect(page.getByText('Las contraseñas no coinciden.')).toBeVisible();

    await page.getByLabel('Confirmar contraseña').fill('nueva-clave');
    const antes = Date.now();
    await page.getByRole('button', { name: 'Restablecer contraseña' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Contraseña actualizada' })).toBeVisible();
    const registro = await registroSimulado(page);
    expect(
      registro.some((r) => r.tipo === 'cambio-de-contrasena' && r.email === CUENTAS.estudiante.email && r.en >= antes - 1000 && r.longitud === 11),
    ).toBe(true);
    // Fase 04: la sesión de recuperación se cierra antes de volver al acceso.
    await expect(page.getByText('La sesión de recuperación se cerró.', { exact: false })).toBeVisible();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/, { timeout: 10_000 });
  });
});

test.describe('Estado de la cuenta (F-EST)', () => {
  for (const [cuenta, ruta, titulo] of [
    [CUENTAS.suspendida, 'account-suspended', 'Cuenta suspendida'],
    [CUENTAS.inactiva, 'account-inactive', 'Cuenta inactiva'],
  ] as const) {
    test(`${titulo}: redirección desde el panel y cierre de sesión`, async ({ page }) => {
      await enviarAcceso(page, cuenta);
      await page.waitForURL(new RegExp(`/instituto-politecnico-meriadock/${ruta}$`));
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
      await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click();
      await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
      await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
      await page.goto('dashboard');
      await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
    });
  }
});

test.describe('Verificación pública de certificados (F-VER)', () => {
  test('/verificar: vigente, revocado y no válido', async ({ page }) => {
    await page.goto(`verificar/${VERIFICACION_VIGENTE}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Verificación de certificado' })).toBeVisible();
    await expect(page.getByText('Certificado válido')).toBeVisible();
    await expect(page.getByText('PRUEBA-0001')).toBeVisible();
    await expect(page.getByText('12 horas')).toBeVisible();
    await expect(page.getByText(/Guanajuato, 1 de enero de 2026/)).toBeVisible();

    await page.goto(`verificar/${VERIFICACION_REVOCADA}`);
    await expect(page.getByText('Certificado revocado')).toBeVisible();
    await expect(page.getByText('PRUEBA-0002')).toBeVisible();

    // Formato inválido: no se consulta y se informa.
    await page.goto('verificar/no-es-un-codigo');
    await expect(page.getByRole('heading', { level: 1, name: 'Certificado no válido' })).toBeVisible();
    await page.goto(`verificar/${'0'.repeat(32)}`);
    await expect(page.getByRole('heading', { level: 1, name: 'Certificado no válido' })).toBeVisible();
  });

  test('/verificar-certificado: vigente, revocado y no verificable', async ({ page }) => {
    await page.goto('verificar-certificado/token-de-prueba');
    await expect(page.getByRole('heading', { level: 1, name: 'Verificación de certificado' })).toBeVisible();
    await expect(page.getByText('PRUEBA-0000')).toBeVisible();
    // Carga académica 0: la fila se omite y no queda un «0» suelto.
    await expect(page.getByText('Carga académica')).toHaveCount(0);
    expect(await page.locator('dl').evaluate((el) => /(^|\s)0(\s|$)/.test(el.textContent ?? ''))).toBe(false);

    await page.goto(`verificar-certificado/${VERIFICACION_REVOCADA}`);
    await expect(page.locator('dl').getByText('Revocado')).toBeVisible();

    await page.goto('verificar-certificado/desconocido');
    await expect(page.getByRole('heading', { level: 1, name: 'Certificado no verificable' })).toBeVisible();
  });
});

test.describe('Navegación pública y rutas bajo /instituto-politecnico-meriadock (F-NAV)', () => {
  test('portada → registro → portada → acceso → recuperación → acceso', async ({ page }) => {
    await page.goto('');
    await expect(page.getByRole('heading', { level: 1, name: /Instituto Politécnico Meriadock/ })).toBeVisible();
    await page.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/register$/);
    await page.getByRole('link', { name: 'Volver al portal' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/?$/);

    await abrirAccesoDesdeEncabezado(page);
    await page.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/register$/);
    await page.getByRole('main').getByRole('link', { name: 'Iniciar sesión' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
    await page.getByRole('link', { name: 'Recuperar contraseña' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/forgot-password$/);
    await page.getByRole('link', { name: 'Volver al acceso' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
  });

  const RUTAS: Array<[string, RegExp]> = [
    ['', /Instituto Politécnico Meriadock/],
    ['login', /Acceso al portal/],
    ['register', /Crea tu cuenta/],
    ['forgot-password', /Recuperar contraseña/],
    ['reset-password', /Enlace no válido/],
    ['account-suspended', /Cuenta suspendida/],
    ['account-inactive', /Cuenta inactiva/],
    [`verificar/${VERIFICACION_VIGENTE}`, /Verificación de certificado/],
    ['verificar-certificado/token-de-prueba', /Verificación de certificado/],
  ];

  test('acceso directo a cada ruta y enlaces internos con /instituto-politecnico-meriadock', async ({ page }) => {
    for (const [ruta, titulo] of RUTAS) {
      const respuesta = await page.goto(ruta);
      expect(respuesta?.status(), ruta).toBe(200);
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
      const internos = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')!));
      const fuera = internos.filter((href) => !href.startsWith('/instituto-politecnico-meriadock'));
      expect(fuera, `enlaces fuera de /instituto-politecnico-meriadock en «${ruta}»`).toEqual([]);
    }
  });
});

test.describe('Sesión del marco (usePortalSession)', () => {
  test('una respuesta retrasada no restablece la sesión después de cerrarla', async ({ page }) => {
    await enviarAcceso(page, CUENTAS.suspendida);
    await page.waitForURL(/\/instituto-politecnico-meriadock\/account-suspended$/);

    // Los roles tardan: la consulta del encabezado sigue en curso al cerrar sesión.
    let retrasadas = 0;
    await page.route(/127\.0\.0\.1:54329\/rest\/v1\/rpc\/get_my_roles/, async (route) => {
      retrasadas += 1;
      await new Promise((r) => setTimeout(r, 2500));
      await route.continue().catch(() => undefined);
    });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Cuenta suspendida' })).toBeVisible();
    await expect.poll(() => retrasadas).toBeGreaterThan(0);

    await page.getByRole('main').getByRole('button', { name: 'Cerrar sesión' }).click();
    await page.waitForURL(/\/instituto-politecnico-meriadock\/login$/);
    // Tiempo suficiente para que llegue la respuesta retrasada.
    await page.waitForTimeout(3500);
    await expect(page.locator('header.site-header').getByRole('link', { name: 'Iniciar sesión' }).or(
      page.getByRole('button', { name: 'Abrir menú de navegación' }),
    ).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Cuenta de / })).toHaveCount(0);
  });
});
