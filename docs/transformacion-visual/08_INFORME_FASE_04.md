# Fase 04 — Portal académico, resumen y perfil

- **Estado de la fase:** **CERRADA_POSITIVA** (2026-12-18, dictamen favorable de la dirección sobre `06ce5c2`, instrucción «Cierre de la fase 04 y autorización de la fase 05»). Al entregar: EN_REVISION. Se aceptaron las desviaciones de la §11. **Se conservan los pendientes de validación con el servicio real (§12)**: las 1419 pruebas aprobadas corresponden al simulador y no acreditan por sí mismas la configuración efectiva de Supabase. Este informe conserva los resultados históricos de la entrega.
- **Instrucción:** «Cierre de la fase 03 y autorización de la fase 04 — Academia Meriadock» (2026-12-17), apartados I a XI.
- **Fases 05 a 07 (al entregar):** BLOQUEADAS. No se inició trabajo de la fase 05 en esta entrega.
- **Rama:** `main`, sin ramas auxiliares ni pull requests. Antes de intervenir, `main` coincidía con `origin/main` (`595dd50`, cierre documental de la fase 03). Cada commit se publicó comprobando antes que `origin/main` seguía siendo antecesor de `HEAD` (sin force push).
- **Sin cambios en:**
  - Supabase: esquema, funciones, RPC, triggers, políticas RLS, migraciones y configuración;
  - claves privilegiadas (no se usa ninguna);
  - repositorios de consulta (ecosistema-meriadock, meriadock-site, diplomados);
  - contenido académico, Markdown originales y contratos de acreditación y certificación;
  - capturas históricas de las fases 02 y 03.

## 1. Commits de la entrega

| Commit | Contenido |
| --- | --- |
| `595dd50` | Cierre documental de la fase 03 (apartado I). |
| `8b18ead` | Ajuste de integración de redirecciones de alta y restablecimiento (apartado II), con sus pruebas. |
| `44f7ef7` | Corrección de ese ajuste hallada en la regresión de Firefox: contraste de la verificación con el último cambio de sesión anunciado; esperas de hidratación en las pruebas. |
| `719bf20` | Corrección O-03-04 (apartado VIII) sobre las páginas vigentes, con sus pruebas. |
| `1ea46c3` | Implementación de la fase 04 (apartados III a VII, IX y X): resumen, indicadores, perfil, administración, configuración independiente del servicio real y pruebas. |
| (commit de este informe) | Informe, capturas y documentos rectores (apartado XI); la fase 04 queda EN_REVISION. |

Cada commit se probó de forma aislada: el árbol preparado se exportó con `git checkout-index`, se compiló y se ejecutó la batería completa sobre él (§9).

## 2. Ajuste de integración de redirecciones (apartado II)

| Caso | Antes | Ahora |
| --- | --- | --- |
| Alta sin sesión (confirmación por correo) | Acceso con aviso de confirmación pendiente | Sin cambio: `/login?registro=confirmar`. |
| Alta con sesión y perfil comprobado | Acceso; se volvían a pedir credenciales | Resumen académico (`/dashboard?registro=1`) con el aviso «Cuenta creada». |
| Alta con sesión y perfil sin comprobar | Acceso con aviso | Resumen (`/dashboard?registro=1&perfil=pendiente`); el aviso enlaza a «Mi perfil». |
| Restablecimiento correcto | Mensaje y regreso al acceso con la sesión de recuperación abierta | Confirmación, conclusión explícita de la recuperación y cierre de su sesión con `cerrarSesion` (ampliación correctiva 01); regreso al acceso sólo tras el cierre. |

Detalle del restablecimiento (`src/app/reset-password/page.tsx`, `src/lib/recuperacion.ts`):

- **Resultado del cierre**, con la clasificación comprobada en la ampliación correctiva 01:
  - `cerrada`: «La sesión de recuperación se cerró»; a los 2 s, `/login`;
  - `sin-confirmar`: «se cerró en este dispositivo, pero el servicio no confirmó el cierre»; a los 2 s, `/login?sesion=cierre-sin-confirmar`. **No se afirma un cierre remoto.**
  - `vigente`: aviso «La sesión de recuperación sigue abierta» y botón para reintentar; **no se redirige**.
- **La evidencia de recuperación no se reutiliza.** Al concluir:
  - se retira la marca de recuperación;
  - se registra el identificador de la sesión concluida (`concluirRecuperacion`).

  `verificarEnlace` trata esa sesión como ordinaria aunque siguiera guardada. Un enlace ya usado muestra «Enlace no válido».
- **Los cambios de sesión invalidan el estado obsoleto.** Una sola suscripción a `onAuthStateChange` reacciona a `SIGNED_OUT` y a `SIGNED_IN` de otra sesión, incluidos los que llegan desde otra pestaña por `BroadcastChannel`:
  - vacía el formulario y vuelve a verificar;
  - el resultado de cada verificación se contrasta con el último cambio de sesión anunciado (tras un cierre, ninguna sesión; tras un acceso, esa sesión).
- **Corrección `44f7ef7`.** En Firefox, el aviso de otra pestaña puede llegar antes de que la cookie compartida refleje la nueva sesión (la cookie se propaga entre procesos de forma asíncrona). La verificación leía «sin sesión» y la página quedaba en «Enlace no válido» (2 de cada 10 ejecuciones). Ahora, si el resultado contradice el último aviso, se verifica de nuevo cada 250 ms, hasta 8 veces; agotados los intentos, prevalece la verificación. Tras la corrección: 120/120 repeticiones entre pestañas, 30 de ellas en Firefox.

## 3. Corrección O-03-04 (apartado VIII)

**Defecto.** El resumen, el perfil y la administración trataban cualquier `getUser` fallido o cancelado como «sin sesión» y hacían `router.push('/login')`. En WebKit, abandonar la página durante la consulta redirigía al acceso y secuestraba la navegación.

**Corrección.** `useAccesoPortal` (`src/components/portal/useAccesoPortal.ts`) en el cliente, y la misma clasificación en el resumen, que ahora se genera en el servidor:

| Situación | Tratamiento |
| --- | --- |
| 1. Sin sesión (o sesión rechazada por el servicio) | `router.replace('/login')` en el cliente; `redirect('/login')` en el servidor. |
| 2. Fallo transitorio (red, 5xx, 429) | Aviso «No se pudo comprobar el acceso» (en el resumen: «No se pudo cargar el resumen académico»): «Tu sesión no se cerró», botón «Reintentar». No se redirige. |
| 3. Cancelación al abandonar la página | Se descarta el resultado: cada consulta lleva un número de generación y sólo actúa si la página sigue montada, en la misma ruta y sin `pagehide`. |
| 4. Cuenta suspendida | `/account-suspended`. |
| 5. Cuenta inactiva | `/account-inactive`. |
| 6. Autenticada sin autorización | Aviso explícito «Acceso no autorizado» con enlace al resumen, sin redirigir; no se monta la página ni se consultan sus datos. |

- La clasificación de errores está en `src/lib/fallos.ts`:
  - `isAuthRetryableFetchError`, 5xx y 429 son **transitorios**;
  - `AuthSessionMissingError` y los JWT inválidos son **ausencia de sesión**.
- Un error al consultar el estado de la cuenta o el permiso se trata como fallo transitorio. Nunca se interpreta como cuenta activa ni como permiso concedido.
- Un cierre de sesión posterior, en esta u otra pestaña, retira el estado autorizado sin navegar («La sesión terminó»). El destino del cierre lo decide el encabezado (AC-01).
- **Respuesta tardía.** Por ejemplo, un `get_my_account_status` que llega «suspendida» después de que la persona navegó a Formación. No redirige: se comprueba en Chromium, WebKit y Firefox (§9).

El commit O-03-04 aplica el gancho a las páginas vigentes **sin cambiar su maquetación**. La fase 04 las rediseña después, conservando el mismo gancho.

## 4. Resumen académico (CAP-02, apartado IV)

`src/app/dashboard/page.tsx` pasa a ser un componente de servidor (`dynamic = 'force-dynamic'`). Las consultas se hacen con el cliente de servidor del usuario: sus cookies, la clave pública y RLS vigente. No se importan módulos de servidor en componentes de cliente.

**Composición:**
1. Identidad institucional y fecha (es-MX, America/Mexico_City).
2. Tarjeta verde con degradado:
   - antetítulo «Portal académico» y título «Resumen académico»;
   - «Estudiante: {nombre mostrado | nombre completo | correo}» y una descripción;
   - acciones existentes: «Ir a Formación» y «Mi perfil».
3. Indicadores (D-08), en retícula 2 × 2 en móvil y tableta y 4 en una fila desde 1024 px.
4. Tarjetas complementarias permitidas:
   - «Continuar recorrido»: siguiente sesión publicada no completada del primer programa en curso;
   - «Mis programas»: avance real con barra `progressbar`, «Acreditado» o «En curso»;
   - «Certificados»: folio y estado; «Ver certificado» sólo si está emitido;
   - «Roles y ámbitos»;
   - «Administración»: sólo si `can_do` lo confirma.
5. No hay calendarios, sesiones futuras, convocatorias, asistencia ni matrículas.

**Estados:**
- **Ausencia verificada:** 0 y estados vacíos («Aún no tienes programas inscritos», «Aún no tienes certificados emitidos»).
- **Error de consulta:**
  - el indicador muestra «—» con «Sin dato» y el detalle «No se pudo consultar»;
  - la lista afectada dice «No se pudo consultar…» y no muestra el estado vacío;
  - aviso general «Parte de tu información no pudo consultarse. … no equivalen a cero» con «Reintentar» (`router.refresh()`).

  **Un error nunca se presenta como cero ni como ausencia de registros.**
- Mientras el servidor consulta, se muestra «Cargando el resumen académico…» (`loading.tsx`).

## 5. Indicadores: trazabilidad (apartado V)

Toda la agregación está en `getResumenAcademico` (`src/lib/formation/server.ts`):
- **Ocho lecturas en cuatro rondas**, con número fijo de consultas por indicador, **independiente del número de programas**. No hay consultas por programa.
- **Límites:**
  - `FILAS_POR_PAGINA = 1000`;
  - `PAGINAS_MAXIMAS = 20`;
  - `IDS_POR_BLOQUE = 100` (filtros `in`).
- **Paginación.** Cada lectura pide el total exacto (`count: 'exact'`) y pagina con `range`:
  - si una página falla, el total no puede comprobarse, lo leído no coincide con el total o se supera el límite de páginas, **la lectura completa se marca como error**;
  - nunca se usan datos truncados.
- **Bloques y lecturas vacías.** Las listas de identificadores se dividen en bloques de 100 leídos en paralelo. Una lista vacía no consulta: es un conjunto vacío verificado.

| Ronda | Lecturas (en paralelo) | Filtros |
| --- | --- | --- |
| 1 | `enrollments` · `certificates` | `user_id = titular` |
| 2 | `courses` · `course_modules` | `id in (cursos inscritos)` · `course_id in (…)`, `status = 'published'` |
| 3 | `lessons` · `assessments` | `module_id in (sesiones publicadas)`; `lessons.slug = 'recorrido-completo'` |
| 4 | `lesson_completions` · `assessment_attempts` | `user_id = titular`, `in (lecciones / evaluaciones)`; `passed = true` |

### Programas inscritos

- **Fuente:** `enrollments` del titular.
- **Criterio:** número de `course_id` **distintos**. Varias inscripciones al mismo programa cuentan una vez y la lista de programas muestra una entrada por programa.
- **Consultas:** 1, más 1 por cada página adicional de 1000 inscripciones.
- **Si falla:** «Sin dato». Sesiones y autoevaluaciones también quedan sin dato: dependen de saber qué programas tiene la persona.
- **Sin filas:** 0.

### Sesiones completadas

- **Fuentes:**
  - `course_modules` publicados de los programas inscritos;
  - `lessons` («recorrido-completo»);
  - `assessments` («evaluacion»);
  - `lesson_completions` y `assessment_attempts` aprobados del titular.
- **Criterio:** la regla vigente de `getCourseProgress`. Una sesión está completa si su lección «recorrido-completo» está completada **y** su autoevaluación «evaluacion» tiene un intento aprobado. Las sesiones en borrador no cuentan. El valor suma todas las sesiones de todos los programas.
- **Consultas:** las 6 lecturas de las rondas 1 a 4 que intervienen, más bloques y páginas adicionales.
- **Duplicados:** completados e intentos se reducen a conjuntos.
- **Si falla:** cualquiera de las lecturas que intervienen deja el valor en «Sin dato».
- **Sin programas o sin sesiones:** 0.

### Autoevaluaciones aprobadas

- **Fuentes:**
  - `assessments` de las sesiones publicadas de los programas inscritos;
  - `assessment_attempts` del titular con `passed = true`.
- **Criterio:** número de **evaluaciones distintas** con al menos un intento aprobado. Dos intentos aprobados de la misma evaluación cuentan una vez. No cuentan los intentos de sesiones en borrador ni los de programas sin inscripción.
- **Consultas:** rondas 1 a 4 (inscripciones, sesiones, evaluaciones e intentos), con bloques y páginas.
- **Si falla:** cualquiera de esas lecturas deja el valor en «Sin dato».
- **Sin filas:** 0.

### Certificados emitidos

- **Fuente:** `certificates` del titular.
- **Criterio:** estado operativo `status = 'issued'`, el mismo valor que usan `verificar-certificado` y Formación. Los revocados se listan como «Revocado», pero no cuentan.
- **Consultas:** 1, más páginas.
- **Si falla:** sólo este indicador y la lista de certificados quedan sin dato.
- **Sin filas:** 0.

**Comprobación con datos ficticios** (`e2e/mock-datos.mjs`; §9):

| Escenario | Programas | Sesiones | Autoevaluaciones | Certificados |
| --- | --- | --- | --- | --- |
| Sin inscripciones | 0 | 0 | 0 | 0 |
| Avance parcial: 3 sesiones publicadas y 1 en borrador; 2 aprobados de la misma evaluación; intento aprobado en borrador | 1 | 1 | 1 | 0 |
| Acreditado y en curso: aprobado repetido; un certificado emitido y otro revocado | 2 | 3 | 3 | 1 |
| Volumen: 150 sesiones (2 bloques), 1800 intentos aprobados (2 páginas) | 1 | 150 | 150 | 0 |
| Error en inscripciones | Sin dato | Sin dato | Sin dato | 1 |
| Error en certificados | 1 | 0 | 0 | Sin dato |

**Seguridad:**
- todas las lecturas filtran por el titular (`user_id`) además de RLS;
- no se usan claves privilegiadas ni RPC nuevas;
- no se modifica el esquema.

El simulador también filtra por titular las tablas académicas: la prueba comprobaría una consulta sin filtro.

## 6. Perfil (CAP-04, CAP-01, CAP-08; apartado VI)

`src/app/profile/page.tsx`:

- **Credencial** (superficie verde):
  - sello oficial (`ac_seal.png`, el único autorizado) y avatar de iniciales;
  - «Nombre completo» y «Correo de acceso» en un recuadro interior;
  - identificación «Centro Multidisciplinario Meriadock · Identificación en Academia Meriadock».

  **Sin matrícula ni QR. El UUID de Supabase no se muestra.**
- **Ficha «Datos registrados»:**
  - banda verde de encabezado (variante `band="header"` de `DataSheet`);
  - pares etiqueta/valor: nombre, apellido, nombre mostrado, teléfono, puesto o cargo, correo de acceso y cuenta creada;
  - «Editar datos»;
  - 2 columnas desde 1024 px;
  - los valores vacíos dicen «Sin registrar»;
  - no se añadieron campos.
- **Edición:** mismo contrato. `update` de `user_profiles` con los mismos cinco campos, filtrado por `user_id` del titular. Cada resultado se comprueba:

  | Resultado | Aviso |
  | --- | --- |
  | Error del servicio | «No se guardaron los cambios» (42501: «Tu cuenta no tiene permiso…») |
  | 0 filas afectadas | «No se encontró un perfil de esta cuenta que pudiera actualizarse» |
  | Relectura fallida | «Cambios sin comprobar» |
  | Relectura distinta de lo enviado | «Cambios no reflejados»; el formulario muestra lo registrado |
  | Correcto | «Perfil actualizado — Los cambios se guardaron y se comprobaron» |

  **No se afirma la actualización si no pudo comprobarse.**
- **Encabezado.** Tras guardar se emite `meriadock:perfil-actualizado`; el encabezado vuelve a leer el perfil y actualiza nombre e iniciales sin recargar.
- **Sin fila de perfil:** «No hay un perfil registrado para esta cuenta. No es posible editarlo desde aquí.» No se ofrece «Editar datos» y no se crean filas.
- **Error al consultar:** «No se pudieron consultar tus datos registrados. Esto no significa que no existan.» y «Reintentar».
- **Accesibilidad:**
  - etiquetas asociadas y foco al primer campo al abrir la edición;
  - foco devuelto a «Editar datos» al cancelar;
  - `aria-busy` al guardar;
  - avisos con `role="alert"` o `status`.
- **Datos propios:** la lectura filtra `user_id = titular` (prueba «consulta sólo el perfil propio»). RLS no se modificó.

## 7. Administración (D-09, apartado VII)

- Las cinco páginas (`admin`, `users`, `roles`, `scopes`, `audit`) adoptan el marco común (`MarcoAdministracion`), tarjetas, tablas, píldoras de estado y avisos del sistema visual.
- **Se conservan** consultas, RPC (`admin_update_user_status`, `admin_assign_role`, `admin_revoke_role`, `can_do`), permisos (`users.view_all`, `permissions.view`, `audit.view_all`) y la auditoría personal o global.
- **Autorización efectiva.** Cada página consulta `can_do` antes de montar su contenido: sin permiso muestra «Acceso no autorizado».
  - La entrada del cajón y la tarjeta del resumen sólo aparecen con el permiso confirmado.
  - **La ocultación visual no sustituye la comprobación de la ruta.**
- **Panel.** Una cifra que no pudo consultarse se muestra como «Sin dato» con el aviso «Datos incompletos… no equivalen a cero». Antes se mostraba 0.
- **Usuarios.** El identificador interno aparece sólo en el detalle, como «Identificador técnico». No se presenta como matrícula.

## 8. Pendientes de la fase 06: configuración independiente del servicio real (apartado IX)

Preparada; **no ejecutada contra ningún proyecto**:
- **Configuración propia:** `playwright.servicio-real.config.ts`;
  - un proyecto y un trabajador;
  - sin trazas, capturas ni video;
  - resultados en un directorio temporal fuera del repositorio;
  - sin servidor local ni simulador.
- **Especificación:** se trasladó a `e2e/servicio-real/`. La configuración principal la excluye (`testIgnore`), así que ya no aparece como «omitida» en la batería del simulador. Además, exige `E2E_CONFIG_SERVICIO_REAL=1`, que sólo pone esa configuración: **una variable de entorno sola no basta para activarla**.
- **Comprobaciones previas** (`e2e/servicio-real/aislamiento.ts`, `globalSetup`). Las pruebas no se ejecutan si alguna falla:
  1. La URL de Supabase corresponde a la referencia declarada de prueba, y esa referencia es distinta de la de producción (ambas obligatorias). La instancia de la aplicación se compiló con el host de prueba y no contiene la referencia de producción.
  2. Los enlaces de un solo uso se registran por huella SHA-256: un enlace ya usado no se reutiliza en otra ejecución ni en otro proyecto.
  3. El perfil persistente del navegador está fuera del repositorio y no está en uso por otro proceso (`SingletonLock`).
  4. Al terminar (`globalTeardown`) se revisan los resultados en busca de JWT, tokens, cookies o códigos. Si aparece alguno, la ejecución falla.
- **Pendientes D-AC01** (ampliación correctiva 01, §5): se mantienen sin cambios. Su validación requiere un proyecto de Supabase **no productivo** autorizado por la dirección. No se creó infraestructura.

## 9. Pruebas y resultados (apartado X)

Ejecutadas contra el Supabase simulado (`e2e/mock-supabase.mjs` y `e2e/mock-datos.mjs`, datos ficticios), en 11 proyectos:
- Chromium: 7 viewports, de 320 a 1920;
- WebKit: iPhone 390, iPad 768 e iPad 1024;
- Firefox: 1280.

**Ninguna prueba se dio por aprobada sin ejecutarse.**

| Árbol probado | Aprobadas | Fallidas | Omitidas | Observaciones |
| --- | --- | --- | --- | --- |
| `8b18ead` (redirecciones) | 978 | 1 | 187 | El fallo fue un `page.goto` interrumpido por WebKit («internal error») en una prueba nueva. Repetida 8 veces en los 3 proyectos WebKit: 168/168. Se endureció la prueba (espera de inactividad de red) y se repitió 3 veces en los 11 proyectos: 33/33. |
| `44f7ef7` (corrección) | 977 (completa) · 759 (recuperación) · 178 (Firefox ×2) | 2 · 0 · 0 | 187 · 0 · 34 | La regresión completa mostró el clic sin envío en Firefox (2 pruebas). Corregida la prueba, se repitieron las cuatro especificaciones que solicitan enlaces en los 11 proyectos (759/759) y la batería completa dos veces en Firefox (178/178). |
| `719bf20` (O-03-04) | 1132 (completa) · 462 (O-03-04 ×3) | 1 · 0 | 187 · 0 | El fallo fue otro `page.goto` interrumpido por WebKit («internal error») mientras cargaba la redirección de cliente al aviso de cuenta inactiva. La prueba espera ahora a que esa página termine; la especificación O-03-04 repetida 3 veces en los 11 proyectos: 462/462. Una ejecución anterior del mismo árbol sin la corrección `44f7ef7` dio 1132/1 (la prueba entre pestañas de Firefox). |
| `1ea46c3` (fase 04) | 1419 (completa, árbol publicado) · 1418 (completa, árbol previo) · 33 + 16 (tarjetas) · 9 (capturas) | 0 · 1 · 0 · 0 | 198 · 198 · 0 · 0 | La regresión completa del árbol publicado no tuvo fallos (1617 pruebas, 20,5 min). La ejecución previa, anterior al ajuste de `StatCard` por debajo de 400 px, dio 1418/1: el fallo fue la prueba F-NAV de `fase03-flujos` en `webkit-ipad-1024`, otro `page.goto` interrumpido por WebKit («internal error»); repetida 30 veces en los 3 proyectos WebKit: 30/30. Tras el ajuste de `StatCard` se ejecutaron las pruebas de composición, catálogo y accesibilidad en los 11 proyectos (33/33) y, de nuevo, en 320, 360, iPhone 390 y Firefox 1280 (16/16). Las capturas se generaron con `CAPTURAS=04` sobre el árbol publicado: 9 pruebas aprobadas, 42 imágenes. |

Las omitidas son las especificaciones de capturas, que sólo se ejecutan con `CAPTURAS=…`, y, antes de la fase 04, las del servicio real.

**Pruebas nuevas:**
- `e2e/fase04-integracion.spec.ts`: redirecciones posteriores a la recuperación, cierre confirmado, sin confirmar y vigente, no reutilización de la evidencia, y cambios de sesión en otra pestaña.
- `e2e/o-03-04-acceso.spec.ts`, por cada página:
  - sin sesión, fallo transitorio con reintento, error del estado de la cuenta;
  - salida durante la comprobación y respuesta tardía de una página abandonada;
  - cuentas suspendida e inactiva, falta de autorización.
- `e2e/fase04-portal.spec.ts`:
  - indicadores contra sus registros (seis escenarios, incluidos errores, volumen, paginación y bloques);
  - composición CAP-02 (tarjeta, retícula 2 × 2 / 4, desbordamiento) y accesibilidad con datos y con errores;
  - administración con y sin autorización, cifras y «Sin dato»;
  - resumen del servidor ante fallo de Auth, error del estado de la cuenta y navegación durante una carga lenta;
  - perfil: credencial y ficha sin UUID, dos columnas, filtro del titular;
  - edición: guardado comprobado con actualización del encabezado, rechazo, 0 filas, relectura fallida, relectura distinta y perfil inexistente.

**Hallazgos durante las pruebas** (corregidos en la fase 04):
- la etiqueta «Autoevaluaciones» rebasaba su tarjeta de indicador a 412 px (visto en la revisión de las capturas; la prueba de desbordamiento sólo medía el documento): desviación 5 de la §11;
- la tabla de usuarios desbordaba en móvil: la retícula sin columna explícita crecía al ancho mínimo de la tabla;
- `aria-controls` apuntaba al formulario aún inexistente;
- «Editar datos» aparecía sin fila de perfil.

**Observación de Firefox en las pruebas.** Con carga, un clic sobre el botón «Enviar enlace de recuperación», recién habilitado tras la hidratación, no llegó a enviar el formulario: ni «Enviando…», ni error, ni solicitud. Ocurrió 2 veces en 1166 pruebas. La prueba repite el clic sólo si el botón sigue habilitado sin respuesta; con la solicitud en curso el botón está deshabilitado y no se duplica. No se observó en Chromium ni en WebKit, ni se reprodujo manualmente. Queda como observación para la validación de la fase 06.

**Comportamiento del cliente documentado.** postgrest-js 2.112.3 reintenta por sí mismo las lecturas GET que fallan por red o con 503/520, con esperas de 1, 2 y 4 s. Una relectura fallida tarda unos 7 s en mostrarse como «Cambios sin comprobar». Mientras tanto, la interfaz sigue en «Guardando…».

## 10. Capturas (apartado XI)

[`capturas-fase-04/`](./capturas-fase-04/): 42 capturas (14 pantallas × 3 viewports) reales de página completa, en móvil 412, tableta 768 y escritorio 1440. Se generan con `CAPTURAS=04` (`e2e/capturas-fase-04.spec.ts`), sólo con cuentas y datos ficticios del simulador (D-03).

| N.º | Pantalla |
| --- | --- |
| 01 | Resumen sin inscripciones (estados vacíos verificados) |
| 02 | Resumen con avance parcial |
| 03 | Resumen con programa acreditado, certificado emitido y revocado |
| 04 | Resumen con error de consulta («Sin dato») |
| 05 | Resumen de una cuenta con administración, con el aviso de alta y perfil por revisar |
| 06 | Mi perfil: credencial y ficha |
| 07 | Edición del perfil |
| 08 | Perfil guardado y comprobado |
| 09 | Edición rechazada por el servicio |
| 10 | Error al consultar el perfil |
| 11 | Administración: panel |
| 12 | Administración: usuarios |
| 13 | Acceso no autorizado |
| 14 | Fallo transitorio al comprobar el acceso |

Las capturas de las fases 02, 03 y de la ampliación correctiva 01 no se modificaron.

## 11. Desviaciones

1. **`DataSheet` con banda de encabezado.** Nueva variante `band="header"` del componente de la fase 02 para la ficha del perfil (CAP-04). La variante anterior (`strip`) sigue siendo la predeterminada.
2. **Resumen en el servidor.** El resumen pasó de componente de cliente a componente de servidor para agregar los indicadores sin exponer la lógica ni hacer consultas por programa. Su carga y sus errores se presentan con el sistema visual.
3. **«Sin dato» en el panel de administración.** Antes una cifra fallida se mostraba como 0.
4. **«Identificador técnico».** En el detalle de usuarios de administración, el UUID se rotula así para no presentarlo como matrícula.
5. **Indicadores en móviles estrechos.** CAP-02 coloca el mosaico del ícono a la izquierda de la cifra y la etiqueta, y así se conserva desde 400 px. Por debajo de 400 px el mosaico pasa encima del texto: con la escala tipográfica aprobada (etiqueta de 17 px frente a ≈ 15 px en la referencia), las etiquetas de D-08 se partían en cada sílaba junto al ícono y «Autoevaluaciones» rebasaba la tarjeta a 412 px. Las etiquetas usan además guiones del idioma (`hyphens: auto`, `lang="es"`). La prueba de composición comprueba que ninguna etiqueta rebase su tarjeta.
6. **Especificación del servicio real.** Se excluyó de la configuración principal (§8). Las 2 pruebas por proyecto que antes figuraban como omitidas ya no aparecen en el recuento del simulador.

## 12. Pendientes

- **D-AC01-01 a D-AC01-09** (servicio real): sin cambios; requieren un proyecto no productivo autorizado (§8).
- **Valores de estado en el servicio real:**
  - `enrollments.status = 'accredited'` y `certificates.status = 'issued' | 'revoked'` se toman del código vigente;
  - verificar en el servicio real que no existan otros estados operativos.
- **RLS efectiva** de `enrollments`, `certificates`, `lesson_completions` y `assessment_attempts` para lecturas del titular, y de `user_profiles` para su actualización. El repositorio no contiene las políticas; las pruebas aprobadas corresponden al simulador.
- **Formación (fase 05):** queda pendiente el requisito O-03-04 en sus pantallas.

## 13. Estado de las fases

| Fase | Estado |
| --- | --- |
| 01–03 | CERRADA_POSITIVA |
| 04 | **EN_REVISION** |
| 05–07 | BLOQUEADAS |
