# Informe de entrega — Fase 03: Portal público, autenticación y registro

- **Estado de la fase:** **CERRADA_POSITIVA** (2026-12-17, dictamen favorable de la dirección sobre `91cd3da`). Antes: EN_REVISION — Ampliación correctiva 01 (revisión de la dirección sobre `7237600`). Las correcciones, pruebas y dependencias de esa ampliación están en [`07_AMPLIACION_CORRECTIVA_01_FASE_03.md`](./07_AMPLIACION_CORRECTIVA_01_FASE_03.md). Este informe conserva los resultados históricos de la entrega; sólo se precisaron las observaciones de la §6. La entrega del operador no promueve la fase; el cierre corresponde a la dirección.
- **Autorización:** instrucción de la dirección del 2026-12-17 («Cierre de la fase 02 y autorización de la fase 03»).
- **Rama:** `main`, sin ramas auxiliares ni pull requests. `main` coincidía con `origin/main` (`1bded0b`) antes de publicar.
- **Fases 04 a 07 (al entregar):** BLOQUEADAS. No se inició ningún trabajo de la fase 04 en esta entrega.

## 1. Commits de la fase

| Commit | Contenido |
| --- | --- |
| `ea0eb70` | Cierre de la fase 02 (CERRADA_POSITIVA) y autorización de la fase 03 en el mapa rector, el registro de transiciones y el README. |
| `1bded0b` | **P-02**, commit diferenciado (D-15): el enlace de recuperación del acceso apuntaba a `/forgot-password` en la raíz del dominio; ahora respeta `/academia`. Prueba `e2e/p02-recuperacion.spec.ts` (falló antes de la corrección con `"/forgot-password"`; pasa después). |
| `1f06c54` | `usePortalSession`: concurrencia, respuestas obsoletas tras el cierre de sesión, eventos de Supabase Auth y errores (§4, D3-02). |
| `7ff90b7` | Asociación de etiquetas y campos en el perfil y en la administración de usuarios (§4, D3-03). Sólo atributos `htmlFor`/`id`; sin cambio visual ni de comportamiento. |
| `7ab55e0` | Pantallas de la fase 03: portada, acceso, registro, recuperación, restablecimiento, avisos de cuenta y verificación pública; enlaces del encabezado y del cajón; retirada de `AuthModalProvider`. |
| `496cf04` | Pruebas de la fase 03, Supabase simulado ampliado, proyectos WebKit y Firefox, capturas de la fase 03. |
| (este commit) | Informe, capturas y estado EN_REVISION. |

## 2. Pantallas transformadas

| Pantalla | Ruta | Composición | Contrato conservado |
| --- | --- | --- | --- |
| Portada | `/` | Banda de identidad con geometría tonal bajo el encabezado flotante; antetítulo, título con punto de acento, descripción institucional, «Crear cuenta» (sólido claro) e «Iniciar sesión» (delineado); sello oficial en escritorio. Sección «Desde tu cuenta puedes» con las cuatro funciones reales del portal y sección de pilares con tarjetas blancas y mosaicos verdes. | Redirección a `/dashboard` con sesión activa (`getUser`). |
| Acceso (CAP-06) | `/login` | Fondo de identidad, tarjeta blanca centrada (máx. 480 px, radio 16), antetítulo, título y descripción; campos de línea inferior con íconos discretos; «Entrar al portal» sólido; «Crear cuenta» y «Recuperar contraseña» delineados; aviso «Cuenta creada» con `?registro=1`. | `signInWithPassword({ email, password })` → `/dashboard` + `router.refresh()`. |
| Registro (CAP-03) | `/register` | Banda de identidad con encabezado institucional y vínculo al Aviso de Privacidad; título «Crea tu **cuenta**»; «Volver al portal»; tarjeta blanca «Datos de la cuenta» (máx. 560 px, radio 20). Sólo Nombre, Apellido, Correo, Contraseña y Confirmación. | `signUp` con `options.data.first_name/last_name`; actualización de `user_profiles` (`first_name`, `last_name`) por `user_id`; validaciones vigentes (coincidencia y ≥ 6 caracteres) sin llamada a Supabase; regreso al acceso con aviso. |
| Recuperación | `/forgot-password` | Tarjeta de acceso; estado enviado con ícono, mensaje anunciado (`role="status"`) y orientación «Si no ves el correo». | `resetPasswordForEmail(email, { redirectTo: getSiteUrl() + '/reset-password' })`. |
| Restablecimiento | `/reset-password` | Comprobación del enlace (cargando → válido / no válido), formulario, confirmación y regreso al acceso. | `getUser` para validar la sesión de recuperación; `updateUser({ password })`; regreso a `/login` a los 2 s. |
| Cuenta suspendida / inactiva | `/account-suspended`, `/account-inactive` | Tarjeta de acceso con antetítulo «Estado de la cuenta», textos vigentes en avisos y «Cerrar sesión». | `signOut` → `/login`. La redirección desde el panel no cambió (`get_my_account_status`). |
| Verificación | `/verificar/[token]`, `/verificar-certificado/[token]` | Tarjeta amplia (máx. 640 px) con escudo, antetítulo institucional, distintivo de estado (vigente / revocado / sin registro) y ficha de datos. | Sólo presentación (D-12): ambas rutas conservan su consulta a `verify_certificate`, su validación de formato (sólo `/verificar`) y sus textos. El destino del QR (`src/lib/certificates/url.ts`) no cambió. |

`AuthModalProvider` se retiró después de examinar a todos sus consumidores:

- el encabezado: botones y cajón;
- la portada: dos botones;
- `layout.tsx`;
- la apertura automática por `pathname` en `/login` y `/register`;
- las pruebas.

Las páginas cubren todas sus funciones: acceso, registro, aviso de cuenta creada y paso de una a otra. El cierre con Escape del diálogo (R-AUTH-06) deja de aplicar porque ya no hay diálogo (D-04).

## 3. Verificación

### 3.1 Entorno

- Compilación de producción (`next build`) con `basePath` `/academia` y un **Supabase simulado** local (`e2e/mock-supabase.mjs`, sólo 127.0.0.1).
- Ningún proyecto real de Supabase recibió solicitudes; no se crearon usuarios, acreditaciones ni certificados en producción (D-11).
- Se incorporaron motores nuevos con Playwright 1.63:
  - **WebKit** como iPhone 390×844 y como iPad 768×1024 y 1024×768;
  - **Firefox** a 1280×800.
- La dirección aprobó añadir al entorno los dominios de descarga de Playwright (`cdn.playwright.dev` y `playwright.download.prss.microsoft.com`). Las bibliotecas del sistema que necesita WebKit se instalaron en el contenedor efímero de la sesión.

### 3.2 Resultado de la regresión completa

Ejecución final (`npx playwright test --trace off`, 11 proyectos, 4 trabajadores):

- **561 aprobadas, 0 fallidas, 99 omitidas** (las capturas, que sólo corren con `CAPTURAS`), en 5,6 min;
- 51 pruebas en cada uno de los 7 proyectos Chromium (móvil 412, 360 y 320; tableta 768; escritorio 1024, 1440 y 1920);
- 51 en cada uno de los 4 proyectos nuevos (WebKit iPhone 390, WebKit iPad 768 y 1024, Firefox 1280);
- `tsc --noEmit` y `next build`: sin errores.

En una ejecución anterior, WebKit devolvió un error interno en una prueba; véase O-03-03.

| Archivo | Pruebas por proyecto | Proyectos | Contenido |
| --- | --- | --- | --- |
| `marco-publico.spec.ts`, `marco-autenticado.spec.ts`, `accesibilidad.spec.ts` | 19 | 11 | Las 19 pruebas de la fase 02. En 7 proyectos Chromium son las **133 anteriores**; ahora corren también en WebKit y Firefox (209). |
| `p02-recuperacion.spec.ts` | 1 | 11 | P-02. |
| `fase03-flujos.spec.ts` | 19 | 11 | Flujos funcionales (§3.3). |
| `fase03-visual.spec.ts` | 12 | 11 | Correspondencia visual, accesibilidad de página completa, objetivos táctiles y desbordamiento (§3.4). |
| `capturas.spec.ts`, `capturas-fase-03.spec.ts` | 3 + 6 | — | Sólo con `CAPTURAS=02` o `CAPTURAS=03` (omitidas en la regresión). |

**Expectativas adaptadas.** El comportamiento autorizado sustituyó al anterior en estos casos, sin pérdida de cobertura:

- «el cajón abre el acceso existente» pasa a «el cajón lleva a las páginas completas de acceso y registro»: comprueba las dos páginas y que no queda ningún diálogo;
- «Iniciar sesión» y «Registrarse» del encabezado y del cajón son enlaces, no botones;
- `login()` usa el formulario de la página;
- la comprobación de la tipografía acepta la serialización de `font-family` de WebKit, que omite las comillas;
- el recorrido autenticado espera a que cada página cargue antes de pasar a la siguiente (O-03-04);
- las capturas de la fase 02 sólo se regeneran con `CAPTURAS=02`, para conservar la evidencia histórica.

### 3.3 Flujos (`fase03-flujos.spec.ts`)

| Protocolo | Prueba |
| --- | --- |
| R-AUTH-01, R-AUTH-05 | Navegación pública: portada → registro → portada → acceso (desde el encabezado o el cajón) → registro → acceso → recuperación → acceso. Acceso directo a nueve rutas: respuesta 200, título correcto y todos los enlaces internos bajo `/academia`. |
| R-AUTH-02 | Acceso correcto → `/dashboard`, encabezado autenticado con iniciales. |
| R-AUTH-03 | Credenciales incorrectas: alerta en español, sin redirección ni sesión. Validación nativa (obligatorio y formato de correo). |
| R-AUTH-04 | Cierre de sesión desde el menú de cuenta: regreso a `/`, sin estado autenticado tras recargar; `/dashboard` redirige al acceso. |
| R-AUTH-07 | Contraseñas distintas y cortas: mensajes por campo (`aria-invalid`, `aria-describedby`) y **ninguna** solicitud de alta. |
| R-AUTH-08 | Alta: el simulador registra `signUp` con `{ first_name, last_name }` y el `PATCH` a `user_profiles` filtrado por `user_id`; aviso «Cuenta creada» en el acceso. Correo ya registrado: mensaje en español. Sólo los cinco campos vigentes; sin matrícula, INE, CURP, teléfono, CAPTCHA ni `iframe`. |
| R-AUTH-09 | P-02 (`p02-recuperacion.spec.ts`). |
| R-AUTH-10 | Recuperación: el simulador registra `redirect_to = http://127.0.0.1:3100/academia/reset-password`. |
| R-AUTH-11 | Restablecimiento: enlace sin sesión → «Enlace no válido» y «Solicitar un nuevo enlace»; con sesión → validación, `PUT /auth/v1/user` registrado y regreso a `/login`. *La sesión de recuperación real del correo no se reprodujo (§6).* |
| R-AUTH-12, R-AUTH-14 | Persistencia: la recarga conserva la sesión; la portada redirige a `/dashboard` con sesión activa. |
| R-AUTH-13 | Cuentas `suspended` e `inactive`: redirección desde el panel al aviso, «Cerrar sesión» → `/login`, sin sesión residual. |
| R-CERT-04, R-CERT-05 | `/verificar/[token]` vigente, revocado, mal formado y desconocido; `/verificar-certificado/[token]` vigente, revocado y desconocido. |
| D3-02 | Una respuesta de roles retrasada 2,5 s que llega después de cerrar sesión no restablece el estado autenticado del encabezado. |

### 3.4 Correspondencia visual y accesibilidad (`fase03-visual.spec.ts`)

**CAP-06, acceso.**

- Fondo `#0F2A26` con geometría tonal que empieza en y = 0, debajo del encabezado flotante.
- Tarjeta blanca de radio 16 px, ancho ≤ 480 px, centrada (±1 px) y con márgenes de 24 px en móvil.
- Campos con borde inferior de 2 px, sin otros bordes, alto ≥ 48 px y con etiqueta asociada.
- Botón principal `#1E4C45`; secundarios blancos con borde de 2 px `#1E4C45`.
- Título en EB Garamond 800; íconos de campo decorativos (`aria-hidden`).
- Foco visible en los campos; ningún `iframe` ni CAPTCHA.

**CAP-03, registro.** Banda de identidad, tarjeta blanca de radio 20 px y ancho ≤ 560 px, campos de línea y controles ≥ 44 px.

**Portada.**

- Ningún color de la portada anterior (azul, verde y morado de Tailwind) ni el degradado a gris.
- Enlaces reales a `/academia/register` y `/academia/login`.
- Los tres pilares.
- Ninguna cifra, porcentaje o indicador.

**Recuperación, restablecimiento, avisos y verificación.** Mismas comprobaciones de fondo y tarjeta; la verificación, con ancho ≤ 640 px.

**Accesibilidad.**

- axe (WCAG 2.0/2.1 A y AA, contraste incluido) sobre la **página completa** de 13 rutas públicas.
- Estados de error y de envío del acceso, el registro y la recuperación.
- Restablecimiento con sesión.

**Desbordamiento horizontal.** Ninguno en todas las pantallas y proyectos.

## 4. Defectos corregidos

| Id. | Defecto | Evidencia | Corrección |
| --- | --- | --- | --- |
| P-02 | Enlace de recuperación fuera de `/academia`. | Prueba fallida antes de `1bded0b`. | Commit diferenciado `1bded0b`. |
| D3-02 | `usePortalSession`: <br>(a) consultas concurrentes (carga inicial y eventos `SIGNED_IN`/`USER_UPDATED`) podían resolverse fuera de orden; <br>(b) una consulta en curso al cerrar sesión **restablecía el estado autenticado** del encabezado; <br>(c) `getUser()` se llamaba dentro de la devolución de llamada de `onAuthStateChange`, con riesgo de bloqueo del candado de auth-js; <br>(d) un fallo de red lanzaba una excepción no atendida. | Prueba de regresión ejecutada contra el hook original: **falla** (el encabezado muestra «Cuenta de …» en `/login` después de cerrar sesión). Con la corrección pasa en los 11 proyectos. | Número de generación por consulta; limpieza inmediata e invalidación al cerrar sesión o al recibir `SIGNED_OUT`; eventos atendidos fuera de la devolución de llamada; `try/catch` que conserva el estado previo ante fallos de red; un fallo al leer los roles mantiene oculta la administración (falla cerrado). No cambia el modelo de autorización. |
| D3-03 | Etiquetas no asociadas: cinco campos del perfil y dos selectores de la administración de usuarios. El diálogo retirado también las tenía. | Revisión de `<label>` sin `htmlFor`. | `htmlFor`/`id`. Los campos de la fase 03 usan `Field`, que asocia etiqueta, ayuda y error. |
| D3-04 | Pérdida de lo escrito antes de la hidratación en el acceso, el registro y la recuperación: el input controlado se vaciaba al volver a renderizar y la validación `required` bloqueaba el envío. Un envío nativo antes de la hidratación habría hecho un GET con la contraseña en la URL. | Fallos reproducibles en WebKit (iPhone, iPad): el campo «Nombre» quedaba vacío. | Campos no controlados leídos con `FormData` al enviar (mismo contrato); botón de envío deshabilitado hasta la hidratación (`useHidratado`). |
| D3-05 | `/verificar-certificado` mostraba un «0» suelto cuando `academic_hours` es 0 (`{0 && …}` en React). | Prueba con el certificado de prueba de 0 horas. | La fila se omite si las horas no son positivas. |
| D3-06 | Mensajes de Supabase Auth en inglés («Invalid login credentials»…). | — | `mensajeAuth` traduce sólo el texto mostrado; las llamadas no cambian y un mensaje no registrado se muestra tal cual. |

## 5. Desviaciones visuales y de contenido (para decisión de la dirección)

1. **Registro sin fotografía.** La banda de CAP-03 lleva una fotografía de terceros. Se sustituye por el fondo de identidad con geometría tonal (D-03; no se usan recursos gráficos ajenos).
2. **Campos de línea con fondo tenue.** CAP-06 muestra la línea inferior sobre blanco. Se añade un fondo `superficie` muy claro que marca el área táctil; al enfocar pasa a blanco con la línea en `#1E4C45`.
3. **Textos nuevos o ajustados:**
   - descripción del acceso;
   - aviso de cuenta creada: «Si tu correo requiere verificación, confírmalo antes de iniciar sesión.»;
   - distintivo «Sin registro verificable» en la verificación sin resultado;
   - sección de la portada «Desde tu cuenta puedes».
4. **Confirmación de recuperación.** El texto pasa de «Hemos enviado…» a «Si existe una cuenta asociada a {correo}, recibirás un enlace…». Supabase no envía correo cuando la cuenta no existe, y el texto anterior afirmaba un envío no comprobado.
5. **Portada:**
   - el botón principal pasa de «Crear cuenta gratis» a «Crear cuenta», porque la gratuidad no está documentada;
   - el secundario pasa de «Tengo cuenta» a «Iniciar sesión»;
   - el lema anterior «Conecta, aprende y crece con nosotros» se retira;
   - la descripción principal es la institucional (`DESCRIPCION_ACADEMIA`);
   - el sello oficial aparece ampliado en escritorio.
6. **Pie bajo las pantallas de acceso.** Se conserva el pie institucional de la fase 02 debajo de las pantallas de acceso. CAP-06 no lo muestra.
7. **Título duplicado en el registro.** La banda dice «CREA TU CUENTA» y el título de la página «Crea tu **cuenta**», como en la jerarquía de CAP-03.

## 6. Limitaciones y validación pendiente

- **Supabase real o aislado: no ejecutado.** La validación contra el servidor simulado no equivale a una validación contra Supabase real. Quedan **pendientes de validación** (precisados en la §5 del informe de la ampliación correctiva 01):
  - la autenticación real;
  - la confirmación por correo;
  - el enlace real de recuperación (sesión de recuperación por URL);
  - los límites de frecuencia;
  - los mensajes reales de error;
  - las políticas RLS sobre `user_profiles` durante el alta.

  **La fase 06 no podrá cerrarse positivamente** sin resolver o comprobar expresamente la autenticación real, la confirmación por correo, la recuperación de contraseña y las políticas RLS.
- **WebKit y Firefox son los navegadores de Playwright 1.63 en Linux**, no Safari de iOS ni dispositivos reales. Tampoco se probó en dispositivos físicos.
- **O-03-01 (resuelta en la ampliación correctiva 01).** En la entrega, los avisos de cuenta conservaban el contacto preexistente `admin@meriadock.org.mx`, sin verificar. Ahora usan `contacto@meriadock.org.mx` desde `CORREO_CONTACTO` (`src/lib/institucional.ts`), el mismo valor del pie.
- **O-03-02.** Siguen dos rutas de verificación (D-12). Sólo se unificó su presentación.
- **O-03-03.** Incidente inicial: en una de las ejecuciones completas, WebKit (iPad 768) devolvió «WebKit encountered an internal error» en un `page.goto`. Repeticiones posteriores: la misma prueba se repitió 24 veces en los tres proyectos WebKit y pasó las 24. No se determinó la causa del incidente inicial. No se añadieron reintentos ni se omitió la prueba.
- **O-03-04 (fuera del alcance de la fase 03; requisito obligatorio de las fases 04 y 05).** El panel, el perfil y las páginas de administración tratan un `getUser` fallido o cancelado como «sin sesión» y hacen `router.push('/login')`. En WebKit, al salir de una de esas páginas mientras carga, la solicitud se cancela y esa redirección puede secuestrar la navegación del usuario. Se reprodujo 2 veces en 24 intentos con cuatro contextos en paralelo. Por instrucción de la dirección (ampliación correctiva 01) es requisito obligatorio: la fase 04 debe corregirlo en el resumen académico, el perfil y la administración; la fase 05 debe verificarlo y corregirlo en Formación. Ambas deben distinguir la ausencia de sesión, el fallo de red y la cancelación de la solicitud al abandonar la página. Esas pantallas no se modifican en la fase 03.
- **RG-20, Código de Conducta.** Sin cambios: es una intervención institucional independiente y `meriadock-site` no se modificó.
- **Repositorios de consulta.** No se modificaron (ecosistema-meriadock, meriadock-site, diplomados).
- **Supabase.** Sin migraciones.

## 7. Capturas

En [`capturas-fase-03/`](./capturas-fase-03/) hay 48 capturas de página completa, a 412, 768 y 1440 px:

| N.º | Pantalla |
| --- | --- |
| 01 | Portada |
| 02 | Acceso |
| 03 | Acceso con error |
| 04 | Acceso con aviso de cuenta creada |
| 05 | Registro |
| 06 | Registro con validación |
| 07 | Recuperación |
| 08 | Recuperación enviada |
| 09 | Restablecimiento con enlace no válido |
| 10 | Restablecimiento |
| 11 | Cuenta suspendida |
| 12 | Cuenta inactiva |
| 13 | Verificación vigente |
| 14 | Verificación revocada |
| 15 | Verificación no válida |
| 16 | `/verificar-certificado` |

Usan cuentas y certificados ficticios del simulador («CUENTA DE PRUEBA», «PRUEBA-0001»): no contienen datos personales ni académicos reales.

Reproducción:

```bash
MERIADOCK_SEAL_PATH=<ruta local de ac_seal.png> CAPTURAS=03 npx playwright test e2e/capturas-fase-03.spec.ts --project=movil-412 --project=tableta-768 --project=escritorio-1440
```
