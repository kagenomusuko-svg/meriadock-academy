# Fase 03 — Ampliación correctiva 01

- **Estado de la fase 03:** **CERRADA_POSITIVA** (2026-12-17, dictamen favorable de la dirección sobre `91cd3da`). Al entregar: EN_REVISION — Ampliación correctiva 01. Los pendientes de validación con el servicio real (§5) se conservan: las pruebas aprobadas corresponden al simulador.
- **Instrucción:** «Revisión de la fase 03 — Ampliación correctiva 01», sobre el commit `7237600`. La revisión visual fue favorable y las desviaciones de la §5 del informe [`06_INFORME_FASE_03.md`](./06_INFORME_FASE_03.md) se aceptaron. Se autorizaron sólo las correcciones enumeradas en la instrucción.
- **Fases 04 a 07 (al entregar):** BLOQUEADAS. No se inició ningún trabajo de la fase 04 en esta entrega.
- **Rama:** `main`, sin ramas auxiliares ni pull requests. Antes de intervenir, `main` coincidía con `origin/main` (`7237600`).
- **Sin cambios en:**
  - Supabase: esquema, funciones, triggers, políticas RLS, migraciones y configuración;
  - claves privilegiadas;
  - repositorios de consulta (ecosistema-meriadock, meriadock-site, diplomados);
  - infraestructura de pago;
  - diseño aprobado: composición, colores, tipografía y componentes.

Versiones consultadas para los comportamientos citados (fuente instalada en `node_modules`):
- `@supabase/ssr` 0.0.10: cliente del navegador con flujo PKCE, `detectSessionInUrl` y sesión en cookies;
- `@supabase/supabase-js` 2.120.1;
- `@supabase/auth-js` 2.112.3;
- `@supabase/postgrest-js` 2.112.3.

## 1. Hallazgos comprobados

### H-01. Cierre de sesión: la interfaz no comprobaba el resultado

- **Hallazgo.** El cierre no se verificaba:
  - `usePortalSession.signOut()` limpiaba la sesión mostrada **antes** de llamar a `supabase.auth.signOut()` e ignoraba su resultado;
  - `SiteHeader` navegaba siempre a la portada;
  - `AccountNotice` tampoco miraba el resultado y navegaba siempre a `/login`.
- **Comportamiento comprobado de auth-js 2.112.3** (`_signOut`, `_callRefreshToken`, `__loadSession`). `signOut()` puede terminar de tres maneras:
  1. **Cerrada.** El servidor confirma el cierre, o responde 401, 403 o 404. Se retira la sesión local y se emite `SIGNED_OUT`; devuelve `error: null`.
  2. **Retirada sin confirmar.** El servidor responde con otro error (500, 503) o no hay conexión durante el cierre. auth-js **retira igualmente la sesión local**, emite `SIGNED_OUT` y devuelve el error.
  3. **Vigente.** Hay que renovar la sesión guardada y la renovación falla por la red. auth-js **conserva la sesión** y devuelve el error sin retirarla.
     - Antes de la corrección, la interfaz presentaba este caso como sesión cerrada mientras la sesión seguía guardada en el navegador.
- **Hallazgo adicional.** Tras un fallo de renovación, auth-js conserva el fallo durante 60 s (`REFRESH_FAILURE_COOLDOWN_MS`). Un nuevo intento de cierre en ese lapso vuelve a fallar al instante, aunque la conexión ya se haya restablecido. El aviso pide reintentar «en un momento».

### H-02. Alta: el resultado de la actualización del perfil no se comprobaba

- **Hallazgo.** El alta no verificaba nada de lo que afirmaba:
  - `RegisterForm` actualizaba `user_profiles` sin leer el error ni las filas afectadas;
  - después mostraba siempre «Cuenta creada».
- **Comportamiento documentado en `signUp`** (auth-js 2.112.3):
  - con «Confirm email» activo, devuelve el usuario **sin sesión**;
  - sin confirmación, devuelve usuario y sesión;
  - si el correo ya existe y la confirmación está activa, puede devolver un usuario ofuscado **sin error**.
- **Consecuencias.** Sin sesión, la actualización del perfil se ejecuta con la clave pública (rol `anon`). Si RLS lo impide, afecta 0 filas sin devolver error. La afirmación «Cuenta creada» no estaba comprobada en ese caso.
- **Dependencias desconocidas.** El repositorio no contiene SQL, migraciones ni políticas: no se puede saber desde aquí:
  - cómo se crea la fila de `user_profiles` (por ejemplo, un trigger sobre `auth.users`);
  - qué permiten las políticas RLS.

  Quedan como dependencias (§5).

### H-03. Restablecimiento: cualquier sesión se tomaba como enlace válido

- **Hallazgo.** `reset-password/page.tsx` daba por válido el enlace si `getUser()` devolvía un usuario. Por tanto:
  - **una sesión ordinaria** abría el formulario de cambio de contraseña sin enlace de recuperación;
  - **un fallo de comunicación** se presentaba como «Enlace no válido»;
  - **un enlace con error** (`error_code=otp_expired` en la consulta o en el fragmento) seguía mostrando el formulario si había una sesión ordinaria abierta.
- **Comportamiento comprobado de auth-js 2.112.3 con el cliente de `@supabase/ssr`** (flujo PKCE, `_initialize`, `_getSessionFromURL`, `_exchangeCodeForSession`):
  - `resetPasswordForEmail` guarda el verificador PKCE con la marca `/recovery`;
  - al volver con `?code=`, el cliente canjea el código, guarda la sesión y emite `PASSWORD_RECOVERY`;
  - los parámetros `error`, `error_code` o `error_description` producen un error de inicialización sin retirar la sesión existente;
  - si el canje falla, también por la red, auth-js **descarta el verificador** y conserva el resultado de `initialize()`. El mismo enlace ya no puede canjearse en ese navegador.
- **Contraseñas en la URL.** Los formularios no declaraban `method`. Un envío nativo usaría GET y pondría la contraseña en la URL. En el estado entregado ya no ocurría:
  - **/register** se renderiza en el servidor, y su botón está deshabilitado hasta la hidratación, por lo que Intro no envía;
  - **/login** usa `useSearchParams` y Next lo renderiza sólo en el navegador. Sin JavaScript no hay campo de contraseña.

### H-04. Contacto de los avisos de cuenta

Los avisos de cuenta suspendida e inactiva enlazaban `admin@meriadock.org.mx`. Ese buzón no está verificado (O-03-01). El pie ya usaba `contacto@meriadock.org.mx` desde `src/lib/institucional.ts`.

### H-05. Observación de prueba: precargas de Next y el middleware

- **Qué pasa.** Con la sesión del navegador vencida:
  - las precargas de enlaces de Next (por ejemplo, al abrir el menú de cuenta) llegan al middleware;
  - el middleware llama a `getUser()` en el servidor, renueva la sesión y reescribe la cookie.
- **Consecuencias.**
  - Bloquear sólo la renovación en el navegador no reproduce de forma fiable una pérdida de conexión: las pruebas del caso «vigente» emulan la desconexión completa (`setOffline`).
  - En la práctica, el caso «vigente» corresponde a un dispositivo sin conexión.
- No se modificó el middleware: es un archivo protegido.

## 2. Correcciones efectuadas

| Corrección | Archivos | Comportamiento resultante |
| --- | --- | --- |
| **Cierre de sesión comprobado** (§1 de la instrucción) | `src/lib/cerrar-sesion.ts` (nuevo), `usePortalSession.ts`, `SiteHeader.tsx`, `AccountNotice.tsx`, `LoginForm.tsx` | `cerrarSesion()` combina el error de `signOut()` y el evento `SIGNED_OUT` en tres resultados: **cerrada**, **sin confirmar** y **vigente** (detalle debajo de la tabla). Se conservan las correcciones de concurrencia de `1f06c54`: número de generación, eventos diferidos y descarte de respuestas obsoletas. |
| **Alta y perfil** (§2) | `RegisterForm.tsx`, `LoginForm.tsx` | Se conserva la llamada a `signUp` con sus metadatos. La actualización de `user_profiles` se conserva con la misma tabla, filtro y datos; ahora pide el número de filas afectadas (`count: 'exact'`) y lee el error. Los resultados posibles se detallan debajo de la tabla. Nada en Supabase cambió. |
| **Enlace de recuperación** (§3) | `src/lib/recuperacion.ts` (nuevo), `reset-password/page.tsx` | El formulario sólo se ofrece a una **sesión de recuperación**. Las pruebas de recuperación, el orden de verificación y los cinco estados de la página se detallan debajo de la tabla. |
| **Contraseñas fuera de la URL** (§3) | `LoginForm.tsx`, `RegisterForm.tsx`, `reset-password/page.tsx`, `forgot-password/page.tsx` | `method="post"` en los formularios, como defensa adicional al botón deshabilitado hasta la hidratación. Un envío nativo forzado lleva la contraseña en el cuerpo de una petición POST al propio origen, nunca en la URL. |
| **Contacto** (§4) | `account-suspended/page.tsx`, `account-inactive/page.tsx` | `contacto@meriadock.org.mx` desde `CORREO_CONTACTO` (`src/lib/institucional.ts`). Ya no queda `admin@meriadock.org.mx`. |
| **O-03-04** (§5) | `00_MAPA_RECTOR.md`, `06_INFORME_FASE_03.md` | Registrada como requisito obligatorio de las fases 04 y 05 (§6). Las pantallas afectadas no se modificaron. |
| **Precisión documental** (§6) | `06_INFORME_FASE_03.md`, `00_MAPA_RECTOR.md`, `04_RIESGOS_Y_DECISIONES.md`, `README.md` | El párrafo sobre WebKit separa el incidente inicial de las 24 repeticiones satisfactorias, sin atribuir una causa. La validación con el servicio real sigue pendiente y es condición de cierre de la fase 06. |

**Cierre de sesión: los tres resultados.**
- **Cerrada:** el encabezado navega a la portada y el aviso de cuenta, a `/login`.
- **Sin confirmar:** la sesión local se retiró, pero el servidor no confirmó el cierre. Navega a `/login?sesion=cierre-sin-confirmar`, con el aviso «Sesión cerrada en este dispositivo».
- **Vigente:** no se navega ni se limpia la identidad mostrada. Aparece la alerta «No se pudo cerrar la sesión. Tu sesión sigue abierta en este dispositivo…», y el estado se vuelve a leer sin bloquear el aviso.

**Alta: los resultados posibles.**
- **Con sesión y al menos 1 fila actualizada:** «Cuenta creada».
- **Con sesión y error o 0 filas:** «Cuenta creada», con la advertencia de que no se pudo confirmar que el nombre se guardara en el perfil.
- **Sin sesión:** «Solicitud de registro recibida». No se afirma que la cuenta exista ni que el perfil se haya guardado.

**Recuperación: pruebas y verificación.**
- **Pruebas de recuperación:**
  - **principal:** el evento `PASSWORD_RECOVERY`, guardado en la pestaña (`sessionStorage`) junto al `session_id` de la sesión;
  - **secundaria:** el método `recovery` en la reclamación `amr` del token.
- **Orden de verificación:**
  1. los parámetros de error de la URL;
  2. el resultado del canje del código;
  3. `getUser()` contra el servidor;
  4. la sesión.

**Recuperación: los estados de la página.**
1. **Sesión de recuperación:** formulario.
2. **Sesión ordinaria:** «Esta página requiere un enlace de recuperación», sin formulario.
3. **Enlace inválido o vencido:** «Enlace no válido». Cubre:
   - un error en la URL;
   - un código vencido o ya usado;
   - un enlace abierto en otro navegador;
   - la ausencia de sesión.
4. **Fallo de comunicación al canjear el código:** «No se pudo validar el enlace». Ofrece un enlace nuevo, porque auth-js descartó el verificador, y no declara vencido el enlace.
5. **Fallo de comunicación al verificar una sesión ya guardada:** «No se pudo verificar el enlace», con «Reintentar».

**Cambios deliberados de comportamiento visible.** Los autorizó la instrucción y la dirección debe conocerlos:
- **Restablecimiento con sesión ordinaria.** `/reset-password` con una sesión ordinaria ya no permite cambiar la contraseña. Cambiar la contraseña desde una sesión iniciada no forma parte de este alcance: no se añadió esa función al perfil.
- **Alta sin sesión.** Con «Confirm email» activo, o con el simulador, el alta sin sesión ya no muestra «Cuenta creada».
- **Texto del aviso tras el alta.** El aviso anterior decía «Si tu correo requiere verificación, confírmalo antes de iniciar sesión». Se sustituyó por los textos de cada resultado.

**Observación para la dirección (sin cambio).** Sigue vigente el contrato de redirigir a `/login` después de:
- un alta con sesión;
- un restablecimiento correcto.

En ambos casos el acceso se muestra con la sesión ya iniciada. Cambiarlo excede las correcciones autorizadas.

## 3. Pruebas incorporadas

**Simulador ampliado** (`e2e/mock-supabase.mjs`):
- **Tokens y sesiones:**
  - los tokens llevan `session_id` y `amr` (`password` o `recovery`);
  - la renovación conserva la sesión.
- **Recuperación con PKCE:**
  - `/recover` emite un código asociado al reto PKCE;
  - `/token?grant_type=pkce` comprueba el verificador (S256), rechaza el código usado (404 `flow_state_not_found`) o vencido (403 `flow_state_expired`) y devuelve una sesión `recovery`.
- **Registro y cierre:**
  - `/logout` queda registrado con el `session_id`;
  - las altas con «sesion» en el correo devuelven sesión, como un proyecto sin confirmación por correo.
- **Perfil:**
  - las actualizaciones de `user_profiles` devuelven el número de filas con `Prefer: count=exact`;
  - el número es 0 sin sesión, como emulación de RLS; las políticas reales no están en el repositorio;
  - se simulan un perfil inexistente y un error de permisos.

**Pruebas nuevas.** Todas están en `e2e/ampliacion-correctiva-01.spec.ts` y se ejecutan en los 11 proyectos.

| § | Prueba | Qué demuestra |
| --- | --- | --- |
| 1 | cierre exitoso | El servidor registra el cierre de **esa** sesión; sin sesión tras recargar. |
| 1 | cierre fallido con la sesión vigente (encabezado) | Sin conexión y con la sesión vencida: alerta, la URL no cambia, el avatar sigue y el servidor no registra ningún cierre. Al volver la conexión, el reintento cierra la sesión una sola vez. |
| 1 | cierre sin confirmar (error del servidor / sin conexión) | Aviso en `/login`; sin acceso residual a `/dashboard`. |
| 1 | aviso de cuenta: cierre fallido con la sesión vigente | Igual que el encabezado, en `AccountNotice`. |
| 1 | aviso de cuenta: cierre sin confirmar (503) | Aviso en `/login`. |
| 1 | respuesta asíncrona tardía | Se conserva la prueba de la fase 03 (`fase03-flujos.spec.ts`, «una respuesta retrasada no restablece la sesión después de cerrarla»). |
| 2 | alta con sesión: perfil comprobado | «Cuenta creada» sin advertencia; la actualización se hizo autenticada. |
| 2 | alta con sesión y 0 filas | Advertencia de perfil sin confirmar. |
| 2 | alta con sesión y error del perfil | Advertencia de perfil sin confirmar. |
| 2 | alta sin sesión (confirmación por correo) | «Solicitud de registro recibida», sin «Cuenta creada»; la actualización (contrato) se intentó sin sesión. |
| 3 | `PASSWORD_RECOVERY` basta y se conserva al recargar | Sin `amr` en el token, el evento abre el formulario y la marca de la pestaña lo conserva tras recargar. |
| 3 | sesión ordinaria | Sin campos de contraseña; ofrece solicitar un enlace o ir al resumen académico. |
| 3 | enlace vencido informado por Supabase (consulta y fragmento) | «Enlace no válido». |
| 3 | enlace vencido con una sesión ordinaria abierta | Sigue siendo «Enlace no válido». |
| 3 | código vencido al canjearlo | «Enlace no válido». |
| 3 | enlace abierto en otro navegador | «Enlace no válido». |
| 3 | fallo de comunicación al canjear | «No se pudo validar el enlace»; no se declara vencido. |
| 3 | fallo transitorio al verificar la sesión | «No se pudo verificar el enlace»; «Reintentar» recupera el formulario. |
| 3 | `method="post"` en acceso, registro, recuperación y restablecimiento | Atributo presente. |
| 3 | acceso y registro sin hidratación | El acceso no tiene campo de contraseña. En el registro, Intro no envía, y un envío nativo forzado lleva la contraseña en el cuerpo POST, no en la URL. |
| 3 | acceso, registro y restablecimiento sin JavaScript | Sin campo de contraseña en el acceso ni en el restablecimiento; en el registro, Intro no envía y la URL no contiene la contraseña. |
| 4 | contacto en los avisos de cuenta | `mailto:contacto@meriadock.org.mx`; ninguna aparición de `admin@`. |

**Pruebas de la fase 03 adaptadas.** Su contrato cambió por instrucción. Ninguna se eliminó:
- `fase03-flujos.spec.ts`:
  - «alta con metadatos y perfil» espera ahora `registro=confirmar`, porque el simulador responde sin sesión;
  - «cambio de contraseña con sesión válida» pasa a «… con sesión de recuperación válida» y usa el enlace simulado en lugar de una sesión ordinaria. Mantiene la comprobación del contrato `updateUser`.
- `fase03-visual.spec.ts`:
  - la composición y la accesibilidad del restablecimiento usan el enlace de recuperación;
  - se añadieron rutas y estados nuevos al análisis de accesibilidad: avisos del acceso, enlace vencido, fallo de canje, fallo transitorio y sesión ordinaria.
- `capturas-fase-03.spec.ts`: la captura 10 usa el enlace de recuperación. Las 48 capturas no se regeneraron.

**Pruebas que requieren el servicio real**, separadas en `e2e/servicio-real.spec.ts`. Se omiten salvo `E2E_SERVICIO_REAL=1` y exigen un proyecto de Supabase que no sea el de producción (D-11):
- el enlace real del correo abre el formulario y registra los métodos `amr` del token;
- un enlace usado o vencido muestra «Enlace no válido».

## 4. Resultados obtenidos

**Regresión final.** Ejecutada con `npx playwright test --trace off`, sobre los 11 proyectos y con 4 trabajadores, en la compilación de producción con las correcciones.

- **902 aprobadas, 0 fallidas, 187 omitidas**, en 13,5 min.
- Las omitidas son las capturas, que sólo corren con `CAPTURAS`, y las pruebas del servicio real (`servicio-real.spec.ts`): 17 por proyecto.
- Se ejecutaron 82 pruebas en cada proyecto. Proyectos: Chromium móvil 412, 360 y 320, tableta 768, escritorio 1024, 1440 y 1920; WebKit iPhone 390, iPad 768 y 1024; Firefox 1280.
- `tsc --noEmit` y `next build`: sin errores.
- `tsc --noEmit` pasa además sobre el árbol de cada commit de esta ampliación.

| Archivo | Pruebas por proyecto | Respecto de la fase 03 |
| --- | --- | --- |
| `ampliacion-correctiva-01.spec.ts` | 30 | Nuevo. |
| `fase03-flujos.spec.ts` | 19 | Igual número; dos pruebas adaptadas (§3). |
| `fase03-visual.spec.ts` | 13 | Una prueba nueva de accesibilidad de los estados del enlace; dos adaptadas. |
| `marco-publico`, `marco-autenticado`, `accesibilidad`, `p02-recuperacion` | 20 | Sin cambios. |

**Resultados históricos de la fase 03.** Se conservan sin cambios en la §3 de [`06_INFORME_FASE_03.md`](./06_INFORME_FASE_03.md): 561 aprobadas, 0 fallidas y 99 omitidas, con 51 pruebas por proyecto.

**Comprobaciones previas a la regresión.**
- **Sesión vigente.** Las pruebas del cierre con la sesión vigente se ejecutaron por separado en Chromium (escritorio 1440), WebKit (iPhone 390) y Firefox (1280), con 6 de 6 aprobadas.
  - Durante su preparación, Firefox y WebKit terminaban con la sesión cerrada.
  - Causa: con sólo bloquear la renovación en el navegador, el middleware renovaba la sesión en el servidor (H-05).
  - Las pruebas emulan ahora la desconexión completa.
- **Sin incidentes de WebKit.** En esta regresión no hubo ningún error interno de WebKit (véase O-03-03).

**Capturas.** Se generaron las 33 capturas de las pantallas modificadas (18 de 18 pruebas de captura aprobadas). Se revisaron visualmente, lo que llevó a dos correcciones:
- un texto que no cabía en el botón a 412 px: «Solicitar un enlace de recuperación» pasó a «Solicitar un enlace»;
- un aviso con el texto anterior, porque la compilación era anterior al cambio; se recompiló y se regeneraron todas las capturas.

## 5. Dependencias del servicio real (pendientes de validación)

Ninguna de estas condiciones puede demostrarse con el simulador. Se registran sin presentarlas como comprobadas:

| Id | Dependencia | Efecto si no se cumple |
| --- | --- | --- |
| D-AC01-01 | **«Confirm email»** del proyecto: si `signUp` devuelve sesión o no. | Determina si el alta muestra «Cuenta creada» o «Solicitud de registro recibida». |
| D-AC01-02 | **Creación de la fila de `user_profiles`** (trigger u otro mecanismo de la base de datos) en el momento del alta. | Sin la fila, la actualización afecta 0 filas: se muestra la advertencia de perfil sin confirmar. Los metadatos de `signUp` se conservan en `auth.users`. |
| D-AC01-03 | **Políticas RLS de `user_profiles`:** que un usuario autenticado pueda actualizar su propia fila y que `anon` no pueda actualizar ninguna. | Si la actualización autenticada está prohibida, el perfil no se guarda: se advierte. Si `anon` pudiera actualizar filas ajenas, sería un defecto de seguridad del servicio, no de la interfaz. |
| D-AC01-04 | **PostgREST devuelve el número de filas** (`Content-Range: */N`) en un `PATCH` con `Prefer: count=exact`. | Sin el número, el alta mostraría siempre la advertencia de perfil sin confirmar. |
| D-AC01-05 | **Enlace de recuperación:** se cumplen las cuatro condiciones de la lista debajo de la tabla. | Sin el evento ni la reclamación, el formulario no se ofrece: se muestra «Enlace no válido» o «Esta página requiere un enlace de recuperación». |
| D-AC01-06 | **Errores del enlace:** formato real de `error`, `error_code` (`otp_expired`) y `error_description` en la redirección. | Un formato distinto podría presentarse como «sin sesión» («Enlace no válido»), con el mismo resultado para el usuario. |
| D-AC01-07 | **Cambio de contraseña con la sesión de recuperación:** política de contraseñas del proyecto, «Secure password change» y reautenticación. | Mensajes reales de error de `updateUser`. |
| D-AC01-08 | **Respuestas reales de `/logout`** (códigos ante token vencido o revocado). | El comportamiento de la interfaz ante cada código está comprobado con la biblioteca; los códigos del servidor real no. |
| D-AC01-09 | **Límites de frecuencia** de alta, recuperación y acceso. | Mensajes reales de error. |

**Condiciones del enlace de recuperación (D-AC01-05):**
- la URL de retorno `…/academia/reset-password` está admitida en la configuración de Auth;
- la plantilla del correo produce un enlace del flujo PKCE (`?code=`);
- se emite `PASSWORD_RECOVERY`;
- los tokens incluyen `session_id` y, presumiblemente, `amr` con `recovery`.

## 6. Pendientes trasladados expresamente

- **Fase 04 — requisito obligatorio (O-03-04).**
  - Corregir en el resumen académico, el perfil y las páginas de administración el tratamiento de un `getUser` fallido o cancelado como «sin sesión», que hoy produce `router.push('/login')`.
  - Distinguir la ausencia de sesión, el fallo de red y la cancelación de la solicitud al abandonar la página, con pruebas en WebKit.
- **Fase 05 — requisito obligatorio (O-03-04).** Verificar y, en su caso, corregir el mismo defecto en las pantallas de Formación, con la misma distinción.
- **Fase 06 — condición de cierre.** No podrá cerrarse positivamente sin resolver o comprobar expresamente:
  - la autenticación real;
  - la confirmación por correo (D-AC01-01);
  - la recuperación de contraseña (D-AC01-05 a D-AC01-07);
  - las políticas RLS (D-AC01-02 a D-AC01-04).

  Para ello se usarán `e2e/servicio-real.spec.ts` y un proyecto que no sea el de producción.

Quedan registrados en `00_MAPA_RECTOR.md`, en las secciones de las fases 04, 05 y 06.

## 7. Commits publicados en `main`

Publicados sobre `7237600`, en este orden:

| Commit | Contenido |
| --- | --- |
| `2de5c55` | `fix(sesion)`: resultado comprobado del cierre de sesión (§1). |
| `dca80ef` | `fix(registro)`: resultado comprobado del alta y del perfil (§2). |
| `4a8e5d3` | `fix(recuperacion)`: validación del enlace de recuperación y `method="post"` en los formularios con contraseña (§3). |
| `6ec460a` | `fix(contacto)`: `contacto@meriadock.org.mx` en los avisos de cuenta (§4). |
| `7f69b5e` | `test(e2e)`: simulador ampliado, pruebas de la ampliación, pruebas del servicio real (omitidas por defecto), capturas y adaptación de pruebas de la fase 03. |
| commit de documentación (el que publica este informe) | Este informe, las 33 capturas, O-03-04 y la condición de cierre de la fase 06 en el mapa rector, precisiones del informe de la fase 03, registro de transiciones y README. |

## Capturas de las pantallas modificadas

**Qué se capturó y qué no.**
- Las 48 capturas de la fase 03 **no se repitieron**: siguen siendo el registro de la entrega.
- Sólo se capturaron las pantallas cuyo texto o estado cambió en esta ampliación, en [`capturas-fase-03-ac01/`](./capturas-fase-03-ac01/): 11 pantallas a 412, 768 y 1440 px, 33 archivos en total.
- Usan cuentas ficticias del simulador (D-03).

**Pantallas capturadas.**

| N.º | Pantalla |
| --- | --- |
| 01 | Acceso con aviso de solicitud de registro recibida |
| 02 | Acceso con advertencia de perfil sin confirmar |
| 03 | Acceso tras un cierre sin confirmar |
| 04 | Restablecimiento: enlace no válido (texto ampliado) |
| 05 | Restablecimiento: fallo de comunicación al canjear |
| 06 | Restablecimiento: fallo transitorio con reintento |
| 07 | Restablecimiento con sesión ordinaria |
| 08 | Cuenta suspendida (contacto institucional) |
| 09 | Cuenta inactiva (contacto institucional) |
| 10 | Aviso de cuenta: cierre fallido con la sesión vigente |
| 11 | Encabezado: cierre fallido con la sesión vigente |

**Reproducción:**

```bash
MERIADOCK_SEAL_PATH=<ruta local de ac_seal.png> CAPTURAS=03-ac01 npx playwright test e2e/capturas-ac01.spec.ts --project=movil-412 --project=tableta-768 --project=escritorio-1440
```
