import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { CUENTAS, MOCK_URL, correoUnico, enviarAcceso, expect, expectNoHorizontalOverflow, login, test } from './fixtures';

/**
 * Fase 05 · Formación: catálogo y programas, presentación y seguimiento del
 * programa, sesiones, lectura editorial, autoevaluaciones, acreditación,
 * certificados y O-03-04. Datos ficticios del Supabase simulado
 * (e2e/mock-datos.mjs) y Markdown ficticio servido por el simulador de la
 * API de contenidos de GitHub (e2e/github-simulado.cjs): ninguna prueba
 * depende de servicios externos.
 *
 * Las pruebas que modifican datos (inicio de programa, recorrido, intentos)
 * usan una cuenta dinámica propia: los proyectos se ejecutan en paralelo.
 */

const ETIQUETAS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const A = 'formacion/programa-de-prueba-a';
const S1 = `${A}/sesion-1`;
const LECTURA_EXTERNA = `${S1}/recurso/03-lecturas-01-externa-md`;

async function sinInfracciones(page: Page, incluir = 'main') {
  const r = await new AxeBuilder({ page }).include(incluir).withTags(ETIQUETAS).analyze();
  expect(r.violations, JSON.stringify(r.violations, null, 2)).toEqual([]);
}

async function irA(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.waitForLoadState('networkidle');
}

/** Alta dinámica con sesión (cuenta sólo de esta prueba). */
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

/** Inicia el programa desde su página (espera la hidratación del botón). */
async function iniciarPrograma(page: Page, slug: string) {
  await irA(page, `formacion/${slug}`);
  const boton = page.getByRole('button', { name: 'Iniciar programa' });
  await expect(async () => {
    if (await boton.isVisible().catch(() => false)) await boton.click({ timeout: 1000 });
    await expect(page.getByText('Seguimiento académico del programa')).toBeVisible({ timeout: 3000 });
  }).toPass({ timeout: 20_000 });
}

/** Responde la autoevaluación y devuelve el cuerpo de la respuesta de la API. */
async function responder(page: Page, claves: string[]) {
  const grupos = page.getByRole('radiogroup');
  await expect(grupos).toHaveCount(claves.length);
  for (let i = 0; i < claves.length; i++) await grupos.nth(i).locator(`input[value="${claves[i]}"]`).check();
  const enviar = page.getByRole('button', { name: /^Enviar/ });
  await expect(enviar).toBeEnabled();
  const [respuesta] = await Promise.all([page.waitForResponse(/api\/formation\/assessment/), enviar.click()]);
  const texto = await respuesta.text();
  const json = JSON.parse(texto);
  await expect(page.locator('main [role="status"]').filter({ hasText: /respuestas correctas/ })).toBeVisible();
  // El envío actualiza la página (router.refresh): se espera a que el
  // historial muestre el intento antes de seguir (en WebKit, navegar con la
  // actualización en curso interrumpe la navegación).
  if (json.attempt_number) {
    await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText(`Intento ${json.attempt_number}`);
  }
  await page.waitForLoadState('networkidle');
  return { estado: respuesta.status(), texto, json };
}

const PANEL = (page: Page, id: string) => page.locator(`#panel-${id}`);

// ---------------------------------------------------------------------------
test.describe('Fase 05 · Formación: catálogo y programas', () => {
  test('separa «Mis programas» y «Catálogo académico» con información comprobada', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, 'formacion');
    await expect(page.getByRole('heading', { level: 1, name: 'Formación' })).toBeVisible();

    const mios = page.locator('section#mis-programas');
    await expect(mios.getByRole('heading', { level: 3 })).toHaveText(['Programa de prueba A']);
    await expect(mios).toContainText('1 de 3 sesiones completadas');
    await expect(mios).toContainText('33 %');
    await expect(mios).toContainText('Inscripción: 10 de enero de 2026');

    const catalogo = page.locator('section#catalogo');
    await expect(catalogo).toContainText('Programa de prueba B');
    await expect(catalogo).toContainText('Programa restringido de prueba');
    await expect(catalogo.getByText('Acceso sujeto a autorización', { exact: true })).toBeVisible();
    // Inscritos y no publicados no se ofrecen en el catálogo.
    await expect(catalogo).not.toContainText('Programa de prueba A');
    await expect(page.locator('main')).not.toContainText('Programa en borrador');
    // Denominación neutral: no se llama «diplomado» a todo programa. Sin
    // precios inventados: la única cifra es el costo registrado de un
    // programa con costo (F07-04, D-45).
    await expect(page.locator('main')).not.toContainText(/diplomado/i);
    await expect(page.locator('main')).not.toContainText(/precio|pago/i);
    await expect(catalogo.locator('article', { hasText: 'Programa con costo de prueba' })).toContainText('Con costo · $1,500 MXN');
    expect((await page.locator('main').innerText()).match(/\$/g) ?? []).toHaveLength(1);
    await expectNoHorizontalOverflow(page);
    await sinInfracciones(page);
  });

  test('el avance coincide con el resumen académico', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await expect(page.locator('main')).toContainText('1 de 3');
    await irA(page, 'formacion');
    await expect(page.locator('section#mis-programas')).toContainText('1 de 3 sesiones completadas');
    await irA(page, A);
    await expect(page.locator('main header')).toContainText('1 de 3 sesiones completadas');
    await expect(page.getByRole('progressbar', { name: /Avance en Programa de prueba A/ }).first()).toHaveAttribute('aria-valuenow', '33');
  });

  test('sin inscripciones: estado vacío de «Mis programas»', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await irA(page, 'formacion');
    await expect(page.getByText('Aún no estás inscrito en ningún programa')).toBeVisible();
    await expect(page.locator('section#catalogo')).toContainText('Programa de prueba A');
  });

  test('error de consulta: se informa como tal, no como ausencia de programas', async ({ page }) => {
    await login(page, CUENTAS.errorIndicadores);
    await irA(page, 'formacion');
    await expect(page.locator('section#mis-programas [role="alert"]')).toContainText('No se pudo consultar tus programas');
    await expect(page.getByText('Aún no estás inscrito en ningún programa')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Reintentar' }).first()).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 05 · Presentación y seguimiento del programa', () => {
  test('tarjeta de identidad, pestañas accesibles y sección activa conservada', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, A);
    const identidad = page.locator('main header').filter({ has: page.getByRole('heading', { level: 1 }) });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Programa de prueba A.');
    await expect(identidad.getByRole('link', { name: 'Mis programas' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/formacion#mis-programas');
    await expect(identidad).toContainText('Seguimiento académico del programa');
    await expect(identidad).toContainText('En curso');
    await expect(identidad).toContainText('Inscripción: 10 de enero de 2026');

    const pestanas = page.getByRole('tab');
    await expect(pestanas).toHaveText(['Resumen', 'Presentación', 'Sesiones', 'Certificado']);
    await expect(page.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('aria-selected', 'true');
    await expect(PANEL(page, 'resumen')).toBeVisible();

    // Teclado: flechas, Inicio y Fin (patrón de pestañas, tabulación itinerante).
    await page.getByRole('tab', { name: 'Resumen' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Presentación' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Presentación' })).toHaveAttribute('aria-selected', 'true');
    await expect(PANEL(page, 'presentacion')).toBeVisible();
    await expect(PANEL(page, 'resumen')).toBeHidden();
    await page.keyboard.press('End');
    await expect(page.getByRole('tab', { name: 'Certificado' })).toBeFocused();
    await page.keyboard.press('Home');
    await expect(page.getByRole('tab', { name: 'Resumen' })).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tab', { name: 'Certificado' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Resumen' })).toHaveAttribute('tabindex', '-1');

    // La sección activa se conserva en la URL, sin rutas adicionales.
    await page.getByRole('tab', { name: 'Sesiones' }).click();
    await expect(page).toHaveURL(/programa-de-prueba-a#sesiones$/);
    await page.reload();
    await expect(page.getByRole('tab', { name: 'Sesiones' })).toHaveAttribute('aria-selected', 'true');
    await expect(PANEL(page, 'sesiones')).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await sinInfracciones(page);
  });

  test('requisitos: recorrido, autoevaluación, sesión completada y acreditación son distintos', async ({ page }, info) => {
    await login(page, CUENTAS.avance);
    await irA(page, A);
    const resumen = PANEL(page, 'resumen');
    await expect(resumen).toContainText('2 de 3 recorridos registrados');
    await expect(resumen).toContainText('1 de 3 autoevaluaciones aprobadas');
    await expect(resumen).toContainText('1 de 3 sesiones completadas');
    await expect(resumen).toContainText('Aún no consta la acreditación del programa.');
    await expect(page.locator('main')).not.toContainText(/sesiones acreditadas|asistencia|horas/i);

    // Tarjetas de requisitos en dos columnas en escritorio.
    const tarjetas = resumen.locator('.grid > div');
    const [t1, t2] = [await tarjetas.nth(0).boundingBox(), await tarjetas.nth(1).boundingBox()];
    if ((page.viewportSize()?.width ?? 0) >= 1024) expect(Math.abs(t1!.y - t2!.y)).toBeLessThan(2);
    else expect(t2!.y).toBeGreaterThan(t1!.y);

    await page.getByRole('tab', { name: 'Sesiones' }).click();
    const sesiones = PANEL(page, 'sesiones').getByRole('listitem');
    await expect(sesiones).toHaveCount(3);
    await expect(sesiones.nth(0)).toContainText('Sesión completada: recorrido registrado y autoevaluación aprobada');
    await expect(sesiones.nth(1)).toContainText('Recorrido completado · autoevaluación pendiente');
    await expect(sesiones.nth(2)).toContainText('Pendiente');
    // La sesión en borrador no se lista.
    await expect(PANEL(page, 'sesiones')).not.toContainText('Sesión en borrador');
    void info;
  });

  test('programa acreditado: certificados emitido y revocado', async ({ page }) => {
    await login(page, CUENTAS.acreditado);
    await irA(page, `${A}#certificado`);
    const panel = PANEL(page, 'certificado');
    await expect(panel).toBeVisible();
    await expect(panel).toContainText('Folio PRUEBA-A-0002');
    await expect(panel.getByRole('link', { name: 'Ver y descargar certificado' })).toHaveAttribute(
      'href',
      '/instituto-politecnico-meriadock/certificado/token-prueba-emitido',
    );
    await expect(panel).toContainText('Certificado revocado');
    await expect(panel).toContainText('Este certificado ya no es válido.');
    await expect(page.locator('main header')).toContainText('Acreditado');
    await page.getByRole('tab', { name: 'Resumen' }).click();
    await expect(PANEL(page, 'resumen')).toContainText('Programa acreditado');
  });

  test('presentación del programa: recursos y lectura sin inscripción', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await irA(page, 'formacion/programa-de-prueba-b#presentacion');
    const panel = PANEL(page, 'presentacion');
    await expect(panel).toBeVisible();
    await panel.getByRole('link').first().click();
    await page.waitForURL(/presentacion\/recurso\//);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/Presentación del diplomado|\.md|Presentacion_Diplomado/);
    await expect(page.getByRole('link', { name: 'Programa de prueba B' })).toHaveAttribute(
      'href',
      '/instituto-politecnico-meriadock/formacion/programa-de-prueba-b#presentacion',
    );
  });

  test('sin inscripción: sesiones sin enlace y aviso al acceder por URL', async ({ page }) => {
    await login(page, CUENTAS.estudiante);
    await irA(page, `${A}#sesiones`);
    await expect(PANEL(page, 'sesiones')).toContainText('Inicia el programa para acceder a sus sesiones.');
    await expect(PANEL(page, 'sesiones').getByRole('link')).toHaveCount(0);
    for (const ruta of [S1, `${S1}/evaluacion`, LECTURA_EXTERNA]) {
      await irA(page, ruta);
      await expect(page).toHaveURL(/programa-de-prueba-a\?aviso=inscripcion$/);
      await expect(page.getByText('Para abrir las sesiones de este programa primero debes iniciarlo.')).toBeVisible();
    }
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 05 · Inicio del programa (start_course)', () => {
  test('acceso restringido: el servicio rechaza y no se crea inscripción', async ({ page }) => {
    await altaConSesion(page, 'restringido');
    await irA(page, 'formacion/programa-restringido');
    await expect(page.locator('main header')).toContainText('Acceso sujeto a autorización');
    const boton = page.getByRole('button', { name: 'Iniciar programa' });
    const alerta = page.locator('main [role="alert"]');
    await expect(async () => {
      if (await boton.isEnabled().catch(() => false)) await boton.click({ timeout: 1000 });
      await expect(alerta).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });
    await expect(alerta).toContainText('El servicio no permitió iniciar este programa');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Iniciar programa' })).toBeVisible();
    await irA(page, 'formacion/programa-restringido/sesion-1');
    await expect(page).toHaveURL(/\?aviso=inscripcion$/);
  });

  test('acceso autorizado y acceso abierto: se registra la inscripción', async ({ page }) => {
    await altaConSesion(page, 'autorizada');
    await iniciarPrograma(page, 'programa-restringido');
    await expect(page.locator('main header')).toContainText('En curso');
    await iniciarPrograma(page, 'programa-de-prueba-b');
    await expect(page.locator('main header')).toContainText('0 de 2 sesiones completadas');
    await irA(page, 'formacion');
    await expect(page.locator('section#mis-programas').getByRole('heading', { level: 3 })).toHaveText([
      'Programa restringido de prueba',
      'Programa de prueba B',
    ]);
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 05 · Sesión', () => {
  test('identidad, mosaicos, categorías con recursos reales y navegación', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, S1);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Primera sesión de prueba.');
    const identidad = page.locator('main header').filter({ has: page.getByRole('heading', { level: 1 }) });
    await expect(identidad.getByRole('link', { name: 'Volver al programa' })).toHaveAttribute('href', '/instituto-politecnico-meriadock/formacion/programa-de-prueba-a#sesiones');
    await expect(identidad).toContainText('Sesión 1 de 3');
    await expect(identidad).toContainText('Programa de prueba A');
    await expect(identidad.getByRole('listitem')).toHaveCount(4);
    await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText([
      'Contenido',
      'Lecturas',
      'Actividades',
      'Trabajo privado',
      'Evaluación',
      'Cierre de la sesión',
    ]);
    await expect(page.locator('main')).toContainText('Estos recursos son de trabajo personal');
    // Sin nombres técnicos, rutas, repositorios ni el texto fijo anterior.
    const texto = await page.locator('main').innerText();
    expect(texto).not.toMatch(/\.md\b|Sesion_0|prueba\/contenido-ficticio|github|Herramienta 1|Bloque 1|5 reactivos|mínimo 3/i);
    await expect(page.getByRole('link', { name: /Autoevaluación de la sesión/ })).toContainText(
      '5 preguntas · aprobación con 60 % de respuestas correctas',
    );
    await expect(page.getByRole('navigation', { name: 'Navegación entre sesiones' })).toContainText('Sesión 2 · Segunda sesión de prueba');
    await expectNoHorizontalOverflow(page);
    await sinInfracciones(page);
  });

  test('criterios de autoevaluación con datos registrados, sin inferencias', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, `${A}/sesion-2`);
    await expect(page.getByRole('link', { name: /Autoevaluación de la sesión/ })).toContainText(
      '3 preguntas · aprobación con 100 % de respuestas correctas',
    );
    await irA(page, `${A}/sesion-3`);
    const tarjeta = page.getByRole('link', { name: /Autoevaluación de la sesión/ });
    await expect(tarjeta).toContainText('4 preguntas');
    await expect(tarjeta).not.toContainText('aprobación');
    await irA(page, `${A}/sesion-3/evaluacion`);
    await expect(page.locator('main header')).toContainText('Preguntas');
    await expect(page.locator('main header')).not.toContainText('Aprobación');
    await expect(page.getByRole('radiogroup')).toHaveCount(4);
  });

  test('sesión sin recursos publicados: estado vacío, no error', async ({ page }) => {
    await altaConSesion(page, 'sin-recursos');
    await iniciarPrograma(page, 'programa-de-prueba-b');
    await irA(page, 'formacion/programa-de-prueba-b/sesion-2');
    await expect(page.getByRole('heading', { level: 2, name: 'Contenido' })).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: 'Evaluación' })).toBeVisible();
    await expect(page.locator('main [role="alert"]')).toHaveCount(0);
  });

  test('sesión no publicada, inexistente y recurso inexistente', async ({ page }) => {
    await login(page, CUENTAS.avance);
    for (const ruta of [`${A}/sesion-4`, `${A}/sesion-4/evaluacion`, `${A}/sesion-4/recurso/01-proposito-md`]) {
      await irA(page, ruta);
      await expect(page.locator('[data-estado="no-publicado"]')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta sesión no está disponible.');
      expect(await page.content()).not.toContain('CONTENIDO-NO-PUBLICADO');
    }
    await irA(page, `${A}/sesion-99`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No encontramos esta sesión.');
    await irA(page, `${S1}/recurso/no-existe`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No encontramos este recurso.');
    await irA(page, 'formacion/programa-borrador');
    await expect(page.locator('[data-estado="no-publicado"]')).toBeVisible();
    await irA(page, 'formacion/programa-borrador/sesion-1');
    await expect(page.locator('[data-estado="no-publicado"]')).toBeVisible();
    await irA(page, 'formacion/no-existe');
    await expect(page.locator('[data-estado="inexistente"]')).toBeVisible();
    await sinInfracciones(page);
  });

  test('fuente académica con error: se informa, no se presenta como vacía', async ({ page }) => {
    await altaConSesion(page, 'fuente');
    await irA(page, 'formacion/programa-con-fallo#presentacion');
    await expect(PANEL(page, 'presentacion').getByRole('alert')).toContainText('No se pudo consultar la presentación del programa');
    await iniciarPrograma(page, 'programa-con-fallo');
    await irA(page, 'formacion/programa-con-fallo/sesion-1');
    await expect(page.locator('main [role="alert"]')).toContainText('No se pudieron cargar los recursos de la sesión.');
    await expect(page.getByText('Esta sesión todavía no tiene recursos publicados')).toHaveCount(0);
    await irA(page, 'formacion/programa-con-fallo/sesion-1/evaluacion');
    await expect(page.locator('[data-estado="fuente"]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 05 · Lectura editorial', () => {
  test('lectura externa: título, metadatos ocultos, enlaces seguros y tabla desplazable', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, LECTURA_EXTERNA);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tratado ficticio de prueba · Capítulo I — Sección inicial');
    const articulo = page.locator('article.lectura');
    await expect(articulo).not.toContainText('METADATO-EDITORIAL-OCULTO');
    await expect(articulo).not.toContainText('**');
    await expect(articulo.locator('em', { hasText: 'Tratado ficticio de prueba' }).first()).toBeVisible();
    const externo = articulo.getByRole('link', { name: /ejemplo\.test\/tratado-ficticio/ });
    await expect(externo).toHaveAttribute('target', '_blank');
    await expect(externo).toHaveAttribute('rel', 'noopener noreferrer');
    const tabla = page.getByRole('region', { name: /Tabla/ });
    await expect(tabla.locator('table')).toBeVisible();
    await expect(tabla).toHaveAttribute('tabindex', '0');
    await expectNoHorizontalOverflow(page);
    await sinInfracciones(page);
  });

  test('tipografía de lectura: EB Garamond, 19–20 px, interlineado y medida', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, `${S1}/recurso/01-proposito-md`);
    await page.evaluate(() => document.fonts.ready);
    const m = await page.evaluate(() => {
      const p = [...document.querySelectorAll('article.lectura p')].find((x) => (x as HTMLElement).innerText.length > 300) as HTMLElement;
      const estilo = getComputedStyle(p);
      const cuenta: Record<number, number> = {};
      const recorrido = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      let n: Node | null;
      while ((n = recorrido.nextNode())) {
        for (let i = 0; i < (n as Text).length; i++) {
          const r = document.createRange();
          r.setStart(n, i);
          r.setEnd(n, i + 1);
          const top = Math.round(r.getBoundingClientRect().top);
          cuenta[top] = (cuenta[top] ?? 0) + 1;
        }
      }
      const lineas = Object.values(cuenta);
      return {
        fuente: estilo.fontFamily,
        tamano: parseFloat(estilo.fontSize),
        interlineado: parseFloat(estilo.lineHeight) / parseFloat(estilo.fontSize),
        completas: lineas.slice(0, -1),
        fondo: getComputedStyle(p.closest('article')!.parentElement!).backgroundColor,
      };
    });
    expect(m.fuente).toContain('EB Garamond');
    expect(m.tamano).toBeGreaterThanOrEqual(19);
    expect(m.tamano).toBeLessThanOrEqual(20);
    expect(m.interlineado).toBeGreaterThanOrEqual(1.6);
    expect(m.interlineado).toBeLessThanOrEqual(1.71);
    expect(m.fondo).toBe('rgb(255, 255, 255)');
    if ((page.viewportSize()?.width ?? 0) >= 1024) {
      const media = m.completas.reduce((a, b) => a + b, 0) / m.completas.length;
      expect(media, JSON.stringify(m.completas)).toBeGreaterThanOrEqual(62);
      expect(media, JSON.stringify(m.completas)).toBeLessThanOrEqual(72);
    }
    // Construcciones: encabezados, cita en un solo bloque, enlaces sin esquemas ejecutables.
    const articulo = page.locator('article.lectura');
    await expect(articulo.locator('h3')).toHaveText('Un subtítulo de tercer nivel');
    await expect(articulo.locator('blockquote')).toHaveCount(1);
    await expect(articulo.locator('a[href^="javascript:"]')).toHaveCount(0);
    await expect(articulo.getByRole('link', { name: /enlace destacado con obra en cursiva/ })).toBeVisible();
    await expect(articulo.getByText('enlace ejecutable')).toBeVisible();
    await expect(articulo).not.toContainText('Sesión 1 ·');
  });

  test('lectura propia, trabajo privado y navegación secuencial con nombres reales', async ({ page }) => {
    await login(page, CUENTAS.avance);
    await irA(page, `${S1}/recurso/01-proposito-md`);
    const nav = () => page.getByRole('navigation', { name: 'Navegación entre recursos de la sesión' });
    const visitados: string[] = [];
    for (let i = 0; i < 8; i++) {
      visitados.push(await page.getByRole('heading', { level: 1 }).innerText());
      const siguiente = nav().getByRole('link', { name: /Siguiente/ });
      if ((await siguiente.count()) === 0) break;
      if ((await siguiente.innerText()).includes('Autoevaluación de la sesión')) {
        visitados.push('→ Autoevaluación');
        break;
      }
      const destino = await siguiente.getAttribute('href');
      await siguiente.click();
      await page.waitForURL((u) => u.pathname === destino);
      await page.waitForLoadState('networkidle');
    }
    // Orden visible de la sesión: contenido, lecturas, actividades, trabajo privado.
    expect(visitados).toEqual([
      'Propósito',
      'Un bloque conceptual de prueba',
      'Tratado ficticio de prueba · Capítulo I — Sección inicial',
      'Concepto ficticio de lectura',
      'Reflexión ficticia',
      'Registro de prueba',
      '→ Autoevaluación',
    ]);
    await expect(page.locator('main')).toContainText('Este recurso no se entrega ni forma parte de la calificación.');
    await irA(page, `${S1}/recurso/03-lecturas-02-propia-md`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Concepto ficticio de lectura');
    await expect(page.locator('article.lectura')).not.toContainText('Miguel Hilario Olvera Aguilar');
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 05 · Autoevaluación, acreditación y certificado', () => {
  test('intentos aprobado y no aprobado, retroalimentación y protección de respuestas', async ({ page }) => {
    await altaConSesion(page, 'evaluacion');
    await iniciarPrograma(page, 'programa-breve');
    await irA(page, 'formacion/programa-breve/sesion-1/evaluacion');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('main header')).toContainText('50 % de respuestas correctas');

    // Ni la clave ni las explicaciones viajan en el HTML ni en la carga RSC.
    const html = await page.content();
    const rsc = await (await page.request.get(page.url(), { headers: { RSC: '1' } })).text();
    for (const carga of [html, rsc]) {
      expect(carga).not.toContain('EXPLICACION-RESERVADA');
      expect(carga).not.toContain('Respuesta correcta:');
      expect(carga).not.toContain('CONDICION-DE-LA-FUENTE');
    }

    // Intento no aprobado (clave «cd»): 0 de 2.
    const fallido = await responder(page, ['a', 'a']);
    expect(fallido.estado).toBe(200);
    expect(fallido.json.passed).toBe(false);
    expect(fallido.texto).not.toContain('respuesta_correcta');
    expect(fallido.texto).not.toContain('EXPLICACION-RESERVADA');
    expect(Object.keys(fallido.json).sort()).toEqual(['attempt_number', 'correct_count', 'feedback', 'passed', 'score', 'total_questions']);
    await expect(page.getByText('Respuesta no correcta')).toHaveCount(2);
    await expect(page.locator('main [role="status"]')).toContainText('Todavía no se alcanza el criterio de aprobación');
    await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText('Intento 1');

    // Intento parcial (1 de 2, aprueba con 50 %): sólo la explicación de la correcta.
    const parcial = await responder(page, ['c', 'a']);
    expect(parcial.json.passed).toBe(true);
    expect(parcial.json.feedback.find((f: any) => f.id === 'q2').explanation).toBeNull();
    expect(parcial.texto).toContain('EXPLICACION-RESERVADA-C1-1');
    expect(parcial.texto).not.toContain('EXPLICACION-RESERVADA-C1-2');
    await expect(page.getByText('Respuesta correcta', { exact: true })).toHaveCount(1);
    await expect(page.locator('main [role="status"]')).toContainText('Autoevaluación aprobada.');
    await expect(page.locator('section[aria-labelledby="intentos-titulo"]')).toContainText('Intento 2');
    await expect(page.locator('main header')).toContainText('Aprobada');

    // Autoevaluación aprobada sin recorrido: estado distinto de «sesión completada».
    await irA(page, 'formacion/programa-breve#sesiones');
    await expect(PANEL(page, 'sesiones')).toContainText('Autoevaluación aprobada · recorrido pendiente');
    await expect(page.locator('main header')).toContainText('En curso');
    await sinInfracciones(page);
  });

  test('acreditación del programa y certificado imprimible', async ({ page }) => {
    await altaConSesion(page, 'acreditacion');
    await iniciarPrograma(page, 'programa-breve');
    await irA(page, 'formacion/programa-breve/sesion-1');
    const registrar = page.getByRole('button', { name: 'Registrar el recorrido de la sesión' });
    await expect(async () => {
      if (await registrar.isVisible().catch(() => false)) await registrar.click({ timeout: 1000 });
      await expect(page.getByText('Recorrido de la sesión registrado')).toBeVisible({ timeout: 3000 });
    }).toPass({ timeout: 20_000 });
    await irA(page, 'formacion/programa-breve#sesiones');
    await expect(PANEL(page, 'sesiones')).toContainText('Recorrido completado · autoevaluación pendiente');

    await irA(page, 'formacion/programa-breve/sesion-1/evaluacion');
    await responder(page, ['c', 'd']);
    await irA(page, 'formacion/programa-breve');
    await expect(page.locator('main header')).toContainText('Acreditado');
    await expect(PANEL(page, 'resumen')).toContainText('Programa acreditado');
    await page.getByRole('tab', { name: 'Certificado' }).click();
    const enlace = PANEL(page, 'certificado').getByRole('link', { name: 'Ver y descargar certificado' });
    await expect(enlace).toBeVisible();
    await enlace.click();
    await page.waitForURL(/\/certificado\/[0-9a-f]{32}$/);
    await expect(page.locator('.certificate-shell')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Imprimir o guardar como PDF' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Volver a Formación' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.certificate-actions')).toBeHidden();
    await expect(page.locator('header.site-header')).toBeHidden();
    await expect(page.locator('footer.site-footer')).toBeHidden();
    const caja = await page.locator('.certificate-shell').boundingBox();
    expect(Math.round(caja!.width)).toBe(816);
  });

  test('certificado en pantallas estrechas: documento escalado sin desbordamiento', async ({ page }) => {
    await page.goto('certificado/token-prueba-emitido');
    await expect(page.locator('.certificate-shell')).toBeVisible();
    const ancho = page.viewportSize()!.width;
    // La escala se aplica al hidratarse la página (EscalaDelCertificado).
    await expect
      .poll(async () => {
        const c = await page.locator('.certificate-shell').boundingBox();
        return c ? c.x + c.width : Infinity;
      })
      .toBeLessThanOrEqual(ancho + 1);
    await expectNoHorizontalOverflow(page);
    const caja = await page.locator('.certificate-shell').boundingBox();
    expect(caja!.x).toBeGreaterThanOrEqual(0);
    expect(caja!.x + caja!.width).toBeLessThanOrEqual(ancho + 1);
    // Proporción carta conservada.
    expect(caja!.height / caja!.width).toBeCloseTo(11 / 8.5, 1);
  });
});

// ---------------------------------------------------------------------------
test.describe('Fase 05 · O-03-04 en Formación', () => {
  test('sin sesión: todas las rutas de Formación llevan al acceso', async ({ page }) => {
    for (const ruta of ['formacion', A, S1, `${S1}/evaluacion`, LECTURA_EXTERNA]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/instituto-politecnico-meriadock\/login/);
    }
  });

  test('cuenta suspendida o inactiva: sus avisos', async ({ page }) => {
    await enviarAcceso(page, CUENTAS.suspendida);
    await page.waitForURL(/account-suspended/);
    await page.goto(A);
    await expect(page).toHaveURL(/account-suspended/);
  });

  test('error al consultar el estado de la cuenta o la inscripción', async ({ page }) => {
    await enviarAcceso(page, CUENTAS.errorEstado);
    await page.waitForURL(/dashboard/);
    await irA(page, A);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo comprobar el acceso.');
    await expect(page).toHaveURL(/programa-de-prueba-a$/);
  });

  test('error al consultar la inscripción: no se trata como falta de inscripción', async ({ page }) => {
    await login(page, CUENTAS.errorIndicadores);
    await irA(page, S1);
    await expect(page).toHaveURL(/sesion-1$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo consultar tu inscripción en el programa.');
    await expect(page.getByRole('button', { name: 'Reintentar' })).toBeVisible();
  });

  test('fallo de comunicación con Auth en el servidor: la sesión no se da por cerrada', async ({ page }) => {
    const email = await altaConSesion(page, 'fallo-auth');
    await page.request.get(`${MOCK_URL}/__fallo-servidor?email=${encodeURIComponent(email)}&activo=1`);
    try {
      await irA(page, A);
      await expect(page).toHaveURL(/programa-de-prueba-a$/);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText('No se pudo comprobar el acceso.');
      await expect(page.locator('main')).toContainText('Tu sesión no se cerró');
    } finally {
      await page.request.get(`${MOCK_URL}/__fallo-servidor?email=${encodeURIComponent(email)}&activo=0`);
    }
  });

  test('autoevaluación: fallo de red, respuesta no JSON y solicitud cancelada', async ({ page }) => {
    await altaConSesion(page, 'red');
    await iniciarPrograma(page, 'programa-breve');
    const ruta = 'formacion/programa-breve/sesion-1/evaluacion';
    await irA(page, ruta);
    const grupos = page.getByRole('radiogroup');
    const marcar = async () => {
      await grupos.nth(0).locator('input[value="c"]').check();
      await grupos.nth(1).locator('input[value="d"]').check();
    };
    // Fallo de comunicación.
    await page.route('**/api/formation/assessment', (r) => r.abort());
    await marcar();
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(page.locator('main [role="alert"]')).toContainText('No fue posible comunicarse con el servicio');
    await page.unroute('**/api/formation/assessment');
    // Respuesta no JSON de un intermediario.
    await page.route('**/api/formation/assessment', (r) => r.fulfill({ status: 502, contentType: 'text/html', body: '<html>Bad gateway</html>' }));
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(page.locator('main [role="alert"]')).toContainText('No fue posible obtener la calificación');
    await page.unroute('**/api/formation/assessment');
    // Solicitud en curso al abandonar la página: no altera la navegación.
    await page.route('**/api/formation/assessment', async (r) => {
      await new Promise((f) => setTimeout(f, 2000));
      await r.continue().catch(() => undefined);
    });
    await page.getByRole('button', { name: /^Enviar/ }).click();
    await expect(page.getByRole('button', { name: 'Calificando…' })).toBeVisible();
    await page.getByRole('link', { name: 'Volver a la sesión' }).click();
    await page.waitForURL(/programa-breve\/sesion-1$/);
    await page.waitForTimeout(3000);
    await expect(page).toHaveURL(/sesion-1$/);
    await expect(page.locator('main [role="alert"]')).toHaveCount(0);
  });

  test('API: sin sesión, solicitud inválida y autoevaluación no publicada', async ({ page, request }) => {
    const sinSesion = await request.post('api/formation/assessment', { data: { assessmentId: 'x', responses: { q1: 'a' } } });
    expect(sinSesion.status()).toBe(401);
    expect((await sinSesion.json()).codigo).toBe('sesion');
    await login(page, CUENTAS.avance);
    const invalida = await page.request.post('api/formation/assessment', { data: { assessmentId: 'x', responses: { q1: { a: 1 } } } });
    expect(invalida.status()).toBe(400);
    const inexistente = await page.request.post('api/formation/assessment', {
      data: { assessmentId: 'no-existe', responses: { q1: 'a' } },
    });
    expect(inexistente.status()).toBe(404);
    expect(await inexistente.text()).not.toMatch(/simulado|PGRST|XX000/);
  });
});
