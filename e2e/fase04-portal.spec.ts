import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';
import {
  CUENTAS,
  MOCK_URL,
  PREPARACION_DEL_RESUMEN,
  consultasLentas,
  correoUnico,
  expect,
  expectNoHorizontalOverflow,
  login,
  sesionGuardada,
  test,
} from './fixtures';

/**
 * Fase 04 — Portal académico, resumen y perfil, contra el Supabase
 * simulado con datos ficticios (e2e/mock-datos.mjs). Cubre los indicadores
 * de D-08 y su trazabilidad, los estados vacíos y de error, el perfil y su
 * edición comprobada, la administración (D-09) y la corrección O-03-04.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const PERFIL = /127\.0\.0\.1:54329\/rest\/v1\/user_profiles/;

// Respuestas simuladas entre orígenes: cabeceras CORS del servicio.
const CORS = {
  'Access-Control-Allow-Origin': 'http://127.0.0.1:3100',
  'Access-Control-Allow-Credentials': 'true',
  'Access-Control-Expose-Headers': 'Content-Range',
};

const INDICADORES = ['Programas inscritos', 'Sesiones completadas', 'Autoevaluaciones aprobadas', 'Certificados emitidos'] as const;

function indicador(page: Page, etiqueta: string): Locator {
  return page
    .getByRole('region', { name: 'Indicadores' })
    .locator('div.flex.gap-3')
    .filter({ has: page.getByText(etiqueta, { exact: true }) });
}

async function valoresDeIndicadores(page: Page) {
  const valores: Record<string, string> = {};
  for (const etiqueta of INDICADORES) {
    valores[etiqueta] = ((await indicador(page, etiqueta).locator('p').first().textContent()) ?? '').trim();
  }
  return valores;
}

async function sinInfracciones(page: Page, incluir = 'main') {
  const r = await new AxeBuilder({ page }).include(incluir).withTags(ETIQUETAS).analyze();
  expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
}

/** Alta dinámica con sesión (perfil persistente en el simulado). */
async function altaConSesion(page: Page, prefijo: string) {
  const email = correoUnico(`sesion-${prefijo}`);
  await page.goto('register');
  await page.getByLabel('Nombre').fill('Persona');
  await page.getByLabel('Apellido').fill('De Prueba');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('clave-segura');
  await page.getByLabel('Confirmar contraseña').fill('clave-segura');
  const crear = page.getByRole('button', { name: 'Crear cuenta' });
  await expect(crear).toBeEnabled();
  await crear.click();
  await page.waitForURL(/\/instituto-politecnico-meriadock\/dashboard\?registro=1/);
  await expect(page.getByRole('button', { name: /^Cuenta de / })).toBeVisible();
  await page.waitForLoadState('networkidle');
  return email;
}

// ---------------------------------------------------------------------------
test.describe('Fase 04 · Resumen académico: indicadores (D-08)', () => {
  test('sin inscripciones: ceros verificados y estados vacíos', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await expect(page.getByRole('heading', { level: 1, name: 'Resumen académico' })).toBeVisible();
    expect(await valoresDeIndicadores(page)).toEqual({
      'Programas inscritos': '0',
      'Sesiones completadas': '0',
      'Autoevaluaciones aprobadas': '0',
      'Certificados emitidos': '0',
    });
    await expect(page.getByText('Aún no tienes programas inscritos')).toBeVisible();
    await expect(page.getByText('Aún no tienes certificados emitidos')).toBeVisible();
    await expect(page.getByText('Continuar recorrido')).toHaveCount(0);
    await expect(page.getByText('Parte de tu información no pudo consultarse.')).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Administración' })).toHaveCount(0);
  });

  test('avance parcial: sesiones por la regla vigente y autoevaluaciones distintas', async ({ page }) => {
    await login(page, CUENTAS.avance);
    // 1 programa; 1 de 3 sesiones publicadas completa (la sesión en
    // borrador no cuenta); 2 intentos aprobados de una misma
    // autoevaluación cuentan una vez.
    expect(await valoresDeIndicadores(page)).toEqual({
      'Programas inscritos': '1',
      'Sesiones completadas': '1',
      'Autoevaluaciones aprobadas': '1',
      'Certificados emitidos': '0',
    });
    const programas = page.getByRole('region', { name: 'Mis programas' });
    await expect(programas.getByText('1 de 3 sesiones completadas')).toBeVisible();
    await expect(programas.getByRole('progressbar', { name: 'Avance en Programa de prueba A' })).toHaveAttribute('aria-valuenow', '33');
    await expect(programas.getByText('En curso')).toBeVisible();

    const continuar = page.getByRole('region', { name: 'Programa de prueba A' });
    await expect(continuar.getByText('Segunda sesión de prueba')).toBeVisible();
    await expect(continuar.getByRole('link', { name: 'Continuar' })).toHaveAttribute(
      'href',
      '/instituto-politecnico-meriadock/formacion/programa-de-prueba-a/sesion-2',
    );
  });

  test('programas acreditados y certificados por estado operativo', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    // 2 programas; 3 sesiones completas; 3 autoevaluaciones distintas
    // (con un intento aprobado repetido); 1 certificado emitido y 1 revocado.
    expect(await valoresDeIndicadores(page)).toEqual({
      'Programas inscritos': '2',
      'Sesiones completadas': '3',
      'Autoevaluaciones aprobadas': '3',
      'Certificados emitidos': '1',
    });
    const programas = page.getByRole('region', { name: 'Mis programas' });
    await expect(programas.getByText('Acreditado', { exact: true })).toBeVisible();
    await expect(programas.getByText('3 de 3 sesiones completadas')).toBeVisible();
    await expect(programas.getByText('0 de 2 sesiones completadas')).toBeVisible();

    const certificados = page.getByRole('region', { name: 'Certificados' });
    await expect(certificados.getByText('Folio PRUEBA-A-0002')).toBeVisible();
    await expect(certificados.getByText('Emitido', { exact: true })).toBeVisible();
    await expect(certificados.getByText('Folio PRUEBA-A-0001')).toBeVisible();
    await expect(certificados.getByText('Revocado', { exact: true })).toBeVisible();
    // Sólo el certificado emitido ofrece su consulta.
    await expect(certificados.getByRole('link', { name: 'Ver certificado' })).toHaveCount(1);
    await expect(certificados.getByRole('link', { name: 'Ver certificado' })).toHaveAttribute(
      'href',
      '/instituto-politecnico-meriadock/certificado/token-prueba-emitido',
    );
    // El programa en curso es el que se ofrece para continuar.
    await expect(page.getByRole('region', { name: 'Programa de prueba B' }).getByText('Primera sesión del programa B')).toBeVisible();
  });

  test('volumen: bloques de identificadores y paginación sin truncar', async ({ page }) => {
    await login(page, CUENTAS.volumen);
    // 150 sesiones (dos bloques de 100 identificadores) y 1800 intentos
    // aprobados (páginas de 1000 filas): se cuentan 150 y 150.
    expect(await valoresDeIndicadores(page)).toEqual({
      'Programas inscritos': '1',
      'Sesiones completadas': '150',
      'Autoevaluaciones aprobadas': '150',
      'Certificados emitidos': '0',
    });
  });

  test('error en inscripciones: «Sin dato», nunca cero ni ausencia de registros', async ({ page }) => {
    await login(page, CUENTAS.errorIndicadores);
    const valores = await valoresDeIndicadores(page);
    expect(valores['Programas inscritos']).toBe('—Sin dato');
    expect(valores['Sesiones completadas']).toBe('—Sin dato');
    expect(valores['Autoevaluaciones aprobadas']).toBe('—Sin dato');
    expect(valores['Certificados emitidos']).toBe('1');
    await expect(indicador(page, 'Programas inscritos').getByText('No se pudo consultar')).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'Parte de tu información no pudo consultarse.' })).toBeVisible();
    const programas = page.getByRole('region', { name: 'Mis programas' });
    await expect(programas.getByText('No se pudo consultar tus programas.')).toBeVisible();
    await expect(programas.getByText('Aún no tienes programas inscritos')).toHaveCount(0);
  });

  test('error en certificados: sólo ese indicador queda sin dato', async ({ page }) => {
    await login(page, CUENTAS.errorCertificados);
    expect(await valoresDeIndicadores(page)).toEqual({
      'Programas inscritos': '1',
      'Sesiones completadas': '0',
      'Autoevaluaciones aprobadas': '0',
      'Certificados emitidos': '—Sin dato',
    });
    const certificados = page.getByRole('region', { name: 'Certificados' });
    await expect(certificados.getByText('No se pudo consultar tus certificados.')).toBeVisible();
    await expect(certificados.getByText('Aún no tienes certificados emitidos')).toHaveCount(0);
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 04 · Resumen académico: composición (CAP-02)', () => {
  test('tarjeta de identidad, acciones y retícula de indicadores', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    const tarjeta = page.locator('header[aria-labelledby="resumen-titulo"]');
    await expect(tarjeta.getByText('Portal académico')).toBeVisible();
    await expect(tarjeta.getByText('Estudiante: Acreditación Completa')).toBeVisible();
    await expect(tarjeta.getByRole('link', { name: 'Ir a Formación' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/formacion');
    await expect(tarjeta.getByRole('link', { name: 'Mi perfil' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/profile');
    const fondo = await tarjeta.evaluate((el) => getComputedStyle(el).backgroundImage);
    expect(fondo).toContain('linear-gradient');
    expect(await tarjeta.evaluate((el) => getComputedStyle(el).borderTopLeftRadius)).toBe('20px');

    // 2 × 2 en móvil y tableta; 4 en una fila desde 1024 px.
    const cajas = [];
    for (const etiqueta of INDICADORES) cajas.push((await indicador(page, etiqueta).boundingBox())!);
    const filas = new Set(cajas.map((c) => Math.round(c.y)));
    const ancho = page.viewportSize()!.width;
    expect(filas.size).toBe(ancho >= 1024 ? 1 : 2);
    for (const c of cajas) expect(c.width).toBeGreaterThan(100);
    // Ninguna etiqueta rebasa su tarjeta (palabras largas en móvil).
    for (const etiqueta of INDICADORES) {
      const desborde = await indicador(page, etiqueta).evaluate((tarjeta) => {
        const limite = tarjeta.getBoundingClientRect();
        return Math.max(
          0,
          ...Array.from(tarjeta.querySelectorAll('p')).map((p) => {
            const r = document.createRange();
            r.selectNodeContents(p);
            return Math.max(...Array.from(r.getClientRects()).map((c) => c.right - limite.right + 1), 0);
          }),
        );
      });
      expect(desborde, `«${etiqueta}» rebasa su tarjeta`).toBe(0);
    }
    // Ajuste autorizado con el cierre de la fase 04: desde 360 px ninguna
    // palabra de las etiquetas se parte; en móvil el mosaico va encima.
    if (ancho >= 360) {
      for (const etiqueta of INDICADORES) {
        const partidas = await page.getByText(etiqueta, { exact: true }).evaluate((p) => {
          const t = p.firstChild as Text;
          let i = 0;
          const res: string[] = [];
          for (const w of t.data.split(' ')) {
            const r = document.createRange();
            r.setStart(t, i);
            r.setEnd(t, i + w.length);
            if (new Set(Array.from(r.getClientRects()).map((c) => Math.round(c.top))).size > 1) res.push(w);
            i += w.length + 1;
          }
          return res;
        });
        expect(partidas, `«${etiqueta}» se parte`).toEqual([]);
      }
    }
    const caja = indicador(page, 'Programas inscritos');
    const icono = (await caja.locator('span[aria-hidden="true"]').first().boundingBox())!;
    const cifra = (await caja.locator('p').first().boundingBox())!;
    if (ancho < 640) expect(cifra.y).toBeGreaterThan(icono.y + icono.height - 1);
    else expect(cifra.x).toBeGreaterThan(icono.x + icono.width - 1);
    await expectNoHorizontalOverflow(page);
  });

  test('escritorio: las tarjetas complementarias no se estiran', async ({ page }) => {
    test.skip(page.viewportSize()!.width < 1024, 'Dos columnas sólo desde 1024 px');
    await login(page, CUENTAS.acreditado);
    for (const nombre of ['Mis programas', 'Certificados', 'Roles y ámbitos']) {
      const hueco = await page.getByRole('region', { name: nombre }).evaluate((s) => {
        const b = s.getBoundingClientRect();
        const ultimo = s.lastElementChild!.getBoundingClientRect();
        return b.bottom - ultimo.bottom - parseFloat(getComputedStyle(s).paddingBottom);
      });
      expect(hueco, `«${nombre}» estirada`).toBeLessThan(2);
    }
  });

  test('accesibilidad del resumen (con datos y con errores)', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await sinInfracciones(page);
    await page.context().clearCookies();
    await login(page, CUENTAS.errorIndicadores);
    await sinInfracciones(page);
    await expectNoHorizontalOverflow(page);
  });

  test('administración: sólo con autorización efectiva', async ({ page }) => {
    await login(page, CUENTAS.admin);
    const admin = page.getByRole('region', { name: 'Administración' });
    await expect(admin.getByRole('link')).toHaveText(['Panel de administración', 'Usuarios', 'Roles', 'Ámbitos', 'Auditoría']);
    await expect(page.getByRole('region', { name: 'Roles y ámbitos' }).getByText('Administración del sistema')).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 04 · Acceso (O-03-04) en el resumen del servidor', () => {
  // Los casos comunes a resumen, perfil y administración están en
  // e2e/o-03-04-acceso.spec.ts.
  test('fallo al consultar el estado de la cuenta: se informa sin redirigir', async ({ page }) => {
    await login(page, CUENTAS.errorEstado);
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo cargar el resumen académico' })).toBeVisible();
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/dashboard$/);
    await page.goto('profile');
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo comprobar el acceso' })).toBeVisible();
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/profile$/);
  });

  test('resumen: fallo de comunicación con Auth en el servidor, sin redirigir; reintento', async ({ page }) => {
    const email = await altaConSesion(page, 'fallo-servidor');
    await page.request.get(`${MOCK_URL}/__fallo-servidor?email=${encodeURIComponent(email)}&activo=1`);
    await page.goto('dashboard');
    await expect(page.getByRole('heading', { level: 1, name: 'No se pudo cargar el resumen académico' })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: 'No fue posible comunicarse' })).toContainText('Tu sesión no se cerró');
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/dashboard$/);
    await page.request.get(`${MOCK_URL}/__fallo-servidor?email=${encodeURIComponent(email)}&activo=0`);
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Resumen académico' })).toBeVisible();
  });

  test('resumen: navegar mientras el servidor consulta no altera el destino', async ({ page }) => {
    // AC05-01: sin pausas fijas. Cada paso espera un hecho comprobable en el
    // Supabase simulado (consultas retrasadas de esta sesión, 1500 ms cada
    // una, sin reducir): la navegación al resumen ya consulta en el
    // servidor cuando se abandona, y la comprobación final ocurre cuando
    // todas sus consultas terminaron (el momento en que una respuesta
    // tardía podría alterar el destino).
    await login(page, CUENTAS.lento);
    const sesion = await sesionGuardada(page);
    await page.goto('profile');
    await expect(page.getByRole('heading', { level: 1, name: 'Mi perfil' })).toBeVisible({ timeout: PREPARACION_DEL_RESUMEN });
    await page.waitForLoadState('networkidle');
    const enCurso = async () => {
      const c = await consultasLentas(page, sesion);
      return c.servidor.enCurso + c.navegador.enCurso;
    };
    await expect.poll(enCurso, { timeout: PREPARACION_DEL_RESUMEN }).toBe(0);
    const antes = (await consultasLentas(page, sesion)).servidor.iniciadas;

    // Navegación al resumen y salida en cuanto el servidor consulta.
    void page.goto('dashboard').catch(() => undefined);
    await expect.poll(async () => (await consultasLentas(page, sesion)).servidor.iniciadas, { timeout: PREPARACION_DEL_RESUMEN }).toBeGreaterThan(antes);
    await page.goto('formacion');
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/formacion$/);

    // Todas las consultas de esta sesión terminaron, incluidas las de la
    // navegación abandonada: el destino se conserva.
    await expect.poll(enCurso, { timeout: 30_000 }).toBe(0);
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/formacion$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Formación' })).toBeVisible({ timeout: PREPARACION_DEL_RESUMEN });
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 04 · Administración (D-09)', () => {
  for (const [ruta, titulo] of [
    ['admin', 'Panel de administración'],
    ['admin/users', 'Gestión de usuarios'],
    ['admin/roles', 'Gestión de roles'],
    ['admin/scopes', 'Gestión de ámbitos'],
    ['admin/audit', 'Auditoría global'],
  ] as const) {
    test(`${ruta}: con autorización, en el marco común`, async ({ page }) => {
      await login(page, CUENTAS.admin);
      await page.goto(ruta);
      await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
      await page.waitForLoadState('networkidle');
      await expect(page.getByText('Administración', { exact: true }).first()).toBeVisible();
      await sinInfracciones(page);
      await expectNoHorizontalOverflow(page);
    });
  }

  test('panel: cifras de la consulta y «Sin dato» ante un error', async ({ page }) => {
    await login(page, CUENTAS.admin);
    await page.route(/127\.0\.0\.1:54329\/rest\/v1\/scopes/, (route) => route.fulfill({ status: 500, headers: CORS, json: { message: 'Error simulado' } }));
    await page.goto('admin');
    await expect(page.getByRole('heading', { level: 1, name: 'Panel de administración' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Usuarios totales/ })).toContainText('11');
    await expect(page.getByRole('link', { name: /Ámbitos/ })).toContainText('Sin dato');
    await expect(page.getByRole('alert').filter({ hasText: 'Datos incompletos' })).toContainText('no equivalen a cero');
  });

  test('auditoría personal para cuentas sin el permiso global', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.goto('admin/audit');
    await expect(page.getByRole('heading', { level: 1, name: 'Auditoría personal' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 04 · Mi perfil (CAP-04, CAP-01, CAP-08)', () => {
  test('credencial y ficha sin identificador interno', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await page.goto('profile');
    await expect(page.getByRole('heading', { level: 1, name: 'Mi perfil' })).toBeVisible();
    const credencial = page.getByRole('region', { name: 'Cuenta Prueba' });
    await expect(credencial.getByText('Nombre completo')).toBeVisible();
    await expect(credencial.getByText(CUENTAS.estudiante.email)).toBeVisible();
    await expect(credencial.getByText(CUENTAS.estudiante.iniciales, { exact: true })).toBeVisible();
    await expect(credencial.locator('img[alt]')).toHaveCount(1);

    const ficha = page.getByRole('region', { name: 'Datos registrados' });
    await expect(ficha.getByRole('button', { name: 'Editar datos' })).toBeVisible();
    for (const etiqueta of ['Nombre', 'Apellido', 'Nombre mostrado', 'Teléfono', 'Puesto o cargo', 'Correo de acceso', 'Cuenta creada']) {
      await expect(ficha.locator('dt', { hasText: new RegExp(`^${etiqueta}$`) })).toHaveCount(1);
    }
    // El UUID de Supabase no se presenta como identificador académico.
    expect(await page.locator('main').textContent()).not.toContain('00000000-0000-4000-8000-000000000001');
    await expect(page.getByText(/matr[ií]cula/i)).toHaveCount(0);

    // Dos columnas en escritorio (D-16).
    const filas = ficha.locator('dl > div');
    const a = (await filas.nth(0).boundingBox())!;
    const b = (await filas.nth(1).boundingBox())!;
    if (page.viewportSize()!.width >= 1024) expect(Math.round(a.y)).toBe(Math.round(b.y));
    else expect(b.y).toBeGreaterThan(a.y);
    await sinInfracciones(page);
    await expectNoHorizontalOverflow(page);
  });

  test('consulta sólo el perfil propio', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    const consultas: string[] = [];
    page.on('request', (r) => {
      if (PERFIL.test(r.url()) && r.method() === 'GET') consultas.push(r.url());
    });
    await page.goto('profile');
    await expect(page.getByRole('region', { name: 'Datos registrados' })).toBeVisible();
    expect(consultas.length).toBeGreaterThan(0);
    for (const url of consultas) expect(url).toContain('user_id=eq.00000000-0000-4000-8000-000000000001');
  });

  test('edición: se guarda, se comprueba y el encabezado se actualiza', async ({ page }) => {
    await altaConSesion(page, 'perfil-edicion');
    await page.goto('profile');
    await expect(page.getByRole('button', { name: 'Cuenta de Persona De Prueba' })).toBeVisible();
    await page.getByRole('button', { name: 'Editar datos' }).click();
    await expect(page.getByLabel('Nombre', { exact: true })).toBeFocused();
    await page.getByLabel('Nombre', { exact: true }).fill('Ana');
    await page.getByLabel('Apellido').fill('Ficticia Uno');
    await page.getByLabel('Teléfono').fill('5500000000');
    await page.getByLabel('Puesto o cargo').fill('Cargo de prueba');
    await sinInfracciones(page);
    await page.getByRole('button', { name: 'Guardar cambios' }).click();

    await expect(page.getByRole('status').filter({ hasText: 'Perfil actualizado' })).toBeVisible();
    const ficha = page.getByRole('region', { name: 'Datos registrados' });
    await expect(ficha.getByText('Ficticia Uno')).toBeVisible();
    await expect(ficha.getByText('5500000000')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Ana Ficticia Uno' })).toBeVisible();
    // Encabezado: nombre e iniciales nuevos sin recargar.
    const avatar = page.getByRole('button', { name: 'Cuenta de Ana Ficticia Uno' });
    await expect(avatar).toBeVisible();
    await expect(avatar).toHaveText('AU');
    // Lo mostrado corresponde a lo almacenado.
    await page.reload();
    await expect(page.getByRole('region', { name: 'Datos registrados' }).getByText('Cargo de prueba')).toBeVisible();
  });

  test('edición rechazada por el servicio: no se afirma el guardado', async ({ page }) => {
    await altaConSesion(page, 'perfil-error');
    await page.goto('profile');
    await page.getByRole('button', { name: 'Editar datos' }).click();
    await page.getByLabel('Teléfono').fill('5511111111');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'No se guardaron los cambios' })).toContainText('no tiene permiso');
    await expect(page.getByText('Perfil actualizado')).toHaveCount(0);
  });

  test('edición sin filas afectadas: no se afirma el guardado', async ({ page }) => {
    await altaConSesion(page, 'perfil-cero');
    await page.goto('profile');
    await page.getByRole('button', { name: 'Editar datos' }).click();
    await page.route(PERFIL, (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({ status: 204, headers: { ...CORS, 'Content-Range': '*/0' } })
        : route.fallback(),
    );
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'No se encontró un perfil' })).toBeVisible();
    await expect(page.getByText('Perfil actualizado')).toHaveCount(0);
  });

  test('edición que no puede comprobarse o no se refleja: no se afirma el guardado', async ({ page }) => {
    await altaConSesion(page, 'perfil-comprobacion');
    await page.goto('profile');
    await page.getByRole('button', { name: 'Editar datos' }).click();
    await page.getByLabel('Puesto o cargo').fill('Otro cargo');

    // Lectura de comprobación fallida.
    await page.route(PERFIL, (route) => (route.request().method() === 'GET' ? route.abort() : route.fallback()));
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    // postgrest-js reintenta por sí mismo las lecturas fallidas por red
    // (1 s, 2 s y 4 s) antes de entregar el error.
    await expect(page.getByRole('alert').filter({ hasText: 'Cambios sin comprobar' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Perfil actualizado')).toHaveCount(0);
    await page.unroute(PERFIL);

    // Respuesta favorable sin que el dato cambie.
    await page.route(PERFIL, (route) =>
      route.request().method() === 'PATCH'
        ? route.fulfill({ status: 204, headers: { ...CORS, 'Content-Range': '*/1' } })
        : route.fallback(),
    );
    await page.getByLabel('Puesto o cargo').fill('Cargo que no se guarda');
    await page.getByRole('button', { name: 'Guardar cambios' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Cambios no reflejados' })).toBeVisible();
    await expect(page.getByLabel('Puesto o cargo')).toHaveValue('Otro cargo');
    await expect(page.getByText('Perfil actualizado')).toHaveCount(0);
  });

  test('perfil inexistente: sin edición ni datos inventados', async ({ page }) => {
    await altaConSesion(page, 'sin-fila');
    await page.goto('profile');
    await expect(page.getByText('No hay un perfil registrado para esta cuenta.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Editar datos' })).toHaveCount(0);
  });
});
