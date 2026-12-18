# Fase 05 — Formación: programas, sesiones, lectura, autoevaluaciones y certificados

- **Estado de la fase:** **EN_REVISION**. No se declara aprobada; queda a dictamen de la dirección.
- **Instrucción:** «Cierre de la fase 04 y autorización de la fase 05 — Academia Meriadock» (2026-12-18), apartados I a XV.
- **Fases 06 y 07:** BLOQUEADAS. No se inició trabajo de la fase 06.
- **Rama:** `main`, sin ramas auxiliares ni pull requests. Antes de intervenir, `main` coincidía con `origin/main` (`6ffb6b6`). Cada commit se publicó comprobando antes que `origin/main` seguía siendo antecesor de `HEAD` (sin force push).
- **Sin cambios en:**
  - Supabase: esquema, funciones, RPC (`start_course`, `mark_lesson_complete`, `submit_assessment`, `verify_certificate`), triggers, políticas RLS, middleware, migraciones y configuración;
  - claves privilegiadas (no se usa ninguna);
  - `src/lib/content/github.ts` y `src/lib/content/assessment.ts` (descubrimiento y lectura de fuentes protegidos), los slugs `recorrido-completo` y `evaluacion`, el cálculo del avance y la calificación del servidor;
  - el documento del certificado (diseño, emisión, folio, QR y su destino, registro, verificación, estados);
  - repositorios de consulta (ecosistema-meriadock, meriadock-site, diplomados) y Markdown originales;
  - capturas históricas de las fases 02 a 04.

## 1. Commits de la entrega

| Commit | Contenido |
| --- | --- |
| `7784b79` | Cierre documental de la fase 04 y autorización de la fase 05 (apartado I). |
| `6ffb6b6` | Ajustes visuales menores del resumen académico (apartado II). |
| `6e1c693` | O-03-04 en Formación (apartado XII): comprobación de acceso común, lecturas que distinguen error, inexistencia y falta de publicación, estados de Formación, límites de error y de carga, ruta de calificación con lista blanca y clasificación de errores. |
| `0f720c3` | Implementación de la fase 05 (apartados III a XI y XIII): páginas de Formación, programa, sesión, recursos, presentación y autoevaluación; lectura editorial; estado de error y barra de acciones del certificado; simulador de fuentes académicas y pruebas. |
| (commit de este informe) | Informe, capturas y documentos rectores; la fase 05 queda EN_REVISION. |

El commit O-03-04 se comprobó de forma aislada con `tsc` y `next build` sobre `HEAD` más los archivos del commit, exportados a un directorio aparte. Introduce el mecanismo que usan las páginas del commit siguiente. La batería completa se ejecutó sobre el árbol final (§11).

## 2. Formación: «Catálogo académico» y «Mis programas» (apartado III)

`src/app/formacion/page.tsx`, componente de servidor.

- **Mis programas:** inscripciones efectivas del titular (una tarjeta por programa: la primera inscripción, como el resumen). Estado de la inscripción, fecha de inscripción, «X de N sesiones completadas» con porcentaje, acreditación con fecha, certificado disponible o revocado, y aviso si el programa ya no está publicado.
- **Catálogo académico:** programas publicados en los que el titular no tiene inscripción, con la modalidad de acceso registrada (`access_mode`): «Acceso abierto» (`free`) o «Acceso sujeto a autorización» (cualquier otro valor). Sin precios, pagos ni licencias.
- **Denominación:** «programa» en toda la interfaz de Formación; no se llama «diplomado» a ninguna figura. El documento del certificado conserva su texto (D-10).
- **Acceso:** la interfaz no presume el resultado. El inicio llama a `start_course` (sin cambios), que decide con `access_mode` y `course_access_grants`; un rechazo se informa sin inventar la causa.
- **Estados:** sin inscripciones («Aún no estás inscrito en ningún programa»), catálogo vacío o agotado, y error de consulta de cada sección por separado (no se presenta como ausencia).

## 3. Presentación y seguimiento del programa (apartado VI; CAP-09, CAP-11, D-20)

`src/app/formacion/[courseSlug]/page.tsx` y `PestanasDelPrograma.tsx`.

- **Tarjeta de identidad:** botón de regreso («Mis programas» con inscripción, «Volver a Formación» sin ella); antetítulo («Seguimiento académico del programa» o «Catálogo académico · Programa»); nombre y descripción reales; estado, fecha de inscripción y avance comprobado; «Continuar con la sesión N» hacia la primera sesión no completada.
- **Pestañas (D-20, opción A):** Resumen, Presentación, Sesiones y Certificado, como secciones de una misma página (sin rutas nuevas). Patrón ARIA de pestañas: flechas, Inicio y Fin; tabulación itinerante; la sección activa se refleja en el fragmento (`#sesiones`) y se conserva al recargar o volver.
- **Requisitos (2 columnas en escritorio):**
  - Recorrido de las sesiones: «X de N recorridos registrados» (lección `recorrido-completo`).
  - Autoevaluaciones: «X de M autoevaluaciones aprobadas» (evaluación `evaluacion`).
  - Sesiones completadas: «X de N» (ambos requisitos), con barra y porcentaje.
  - Acreditación del programa: «Programa acreditado» con fecha (`enrollments.status = 'accredited'`) o «Aún no consta la acreditación del programa».
  No se usa «sesiones acreditadas»; no hay porcentajes, asistencia ni horas inventados.
- **Sesiones:** cada sesión publicada con su estado: «Sesión completada: recorrido registrado y autoevaluación aprobada», «Recorrido completado · autoevaluación pendiente», «Autoevaluación aprobada · recorrido pendiente» o «Pendiente». Sin inscripción, la lista no enlaza y se indica cómo acceder.
- **Certificado:** todos los certificados de la inscripción (emitido con enlace; revocado como «ya no es válido»), o estado vacío.
- **Sin inscripción:** tarjeta de inicio con la modalidad de acceso y `StartCourseButton`, y número de sesiones publicadas.

## 4. Sesión (apartado VII; CAP-07, CAP-12)

`src/app/formacion/[courseSlug]/[moduleSlug]/page.tsx`.

- Tarjeta de identidad con «Volver al programa», «Sesión N», nombre y descripción reales, y cuatro mosaicos: Programa, «Sesión N de M», Recorrido y Autoevaluación. Sin fechas (el registro no las contiene).
- Categorías Contenido, Lecturas, Actividades y Trabajo privado sólo cuando tienen recursos reales; la Evaluación sólo si la autoevaluación está publicada. Tarjetas reutilizables (`ResourceTile`) con ícono y etiqueta del tipo; sin nombres de archivo, rutas ni repositorio.
- El texto fijo «5 reactivos · mínimo 3 correctos» se sustituyó por datos registrados: número de preguntas de la definición (`assessments.definition.questions`) y porcentaje de aprobación (`passing_score`). Si no constan, se usa la descripción neutral «Autoevaluación de la sesión»; no se infieren cantidades ni mínimos.
- «Cierre de la sesión» con `CompleteSessionButton` (contrato `mark_lesson_complete` sin cambios) y navegación a la sesión anterior y siguiente con su nombre real.

## 5. Lectura editorial (apartado VIII)

`MarkdownArticle.tsx` (renderizador propio, sin HTML) y páginas de recurso de sesión y de presentación.

- Fondo claro de página y superficie blanca de lectura; EB Garamond; 19 px (móvil) y 20 px (escritorio); interlineado 1,63 y 1,70; columna de 27 em. Medido en escritorio: 62 a 69 caracteres por línea completa (prueba «tipografía de lectura»).
- Encabezados de primer a cuarto nivel con jerarquía clara; citas discretas (una cita de varias líneas es un solo bloque); tablas en una región desplazable con foco de teclado; listas; separadores; saltos de línea forzados (dos espacios); enlaces con etiquetas anidadas (negrita y cursiva) y URL desnudas.
- **Construcciones verificadas en las fuentes reales** (lectura del repositorio diplomados, sin modificarlo): encabezados `#` a `###`, tablas (4 archivos), 71 enlaces https (algunos con negrita y cursiva anidadas), 15 URL desnudas, citas de varias líneas, saltos forzados (148 archivos) y separadores. No se usan bloques de código, imágenes, HTML, listas anidadas ni notas.
- **Seguridad:** no se interpreta HTML; sólo se admiten enlaces `http`, `https` y `mailto` (un enlace `javascript:` se muestra como texto). Los externos abren en pestaña nueva con `rel="noopener noreferrer"` y aviso para lectores de pantalla.
- **Extensiones del renderizador (sólo presentación):** tablas, citas multilínea, saltos forzados, URL desnudas y etiquetas anidadas en enlaces. Corregido: el cierre `***` de una negrita que termina en cursiva mostraba asteriscos.
- **Preparación de los recursos** (`src/lib/formation/presentacion.ts`, capa de Academia): se conserva la de la página vigente (identidad de la sesión, bloques, lecturas propias y externas, metadatos editoriales, actividades) y se añaden la promoción del primer `##` a título cuando no hay `#` y la supresión de prefijos organizativos («Bloque N ·», «Actividad N ·», «Herramienta N ·») en los títulos visibles (CONVENCIONES §2 y §4). Los Markdown originales no se modifican.
- **Navegación secuencial** con el nombre real del destino; tras el último recurso, «Autoevaluación de la sesión». El orden es el visible en la sesión (desviación 3).
- Trabajo privado: aviso «no se entrega ni forma parte de la calificación» (CONVENCIONES §8).

## 6. Autoevaluaciones (apartado X)

`evaluacion/page.tsx`, `AssessmentForm.tsx` y `src/app/api/formation/assessment/route.ts`.

- Preguntas en tarjetas blancas; opciones delineadas con estado de selección visible (borde y fondo) y foco; recuento «X de N preguntas respondidas»; retroalimentación por pregunta según el contrato vigente: explicación de las respuestas correctas y, en las incorrectas, un aviso neutral que no revela la respuesta esperada. Resultado en una región `status` que recibe el foco.
- Historial de intentos registrados (los 10 más recientes y el total exacto), mosaicos con número de preguntas, criterio registrado (sólo si consta), estado e intentos, y navegación al recurso anterior.
- Calificación sin cambios: la hace `submit_assessment` en el servidor.
- **Protección de respuestas (comprobada por pruebas):**
  - al navegador sólo llegan enunciados y opciones (`questions`); la clave, las explicaciones y la condición de avance de la fuente no aparecen en el HTML ni en la carga RSC;
  - la ruta devuelve sólo `attempt_number`, `score`, `correct_count`, `total_questions`, `passed` y `feedback[] = {id, correct, selected, explanation}`, con `explanation` sólo en las correctas.
- **Defecto del contrato protegido documentado:** la ruta anterior reenviaba íntegra la respuesta de `submit_assessment` (`{...data, feedback: [{...item}]}`): cualquier campo que la función devolviera (por ejemplo, la respuesta esperada) llegaba al navegador. El simulador incluye un campo `respuesta_correcta` deliberado y la prueba comprueba que no se reenvía. No se modificó la función; queda por verificar en el servicio real qué campos devuelve (§15).
- Además, la ruta rechaza autoevaluaciones, sesiones o programas no publicados antes de llamar a la función (no debilita: añade la misma restricción que las páginas), y ya no reenvía mensajes técnicos.

## 7. Certificados (apartado XI; D-10, D-12)

Se conservan el documento y su CSS de impresión, la emisión, el folio, el QR y su destino, el registro, la verificación y los estados. Sólo cambió el entorno:
- barra de acciones con «Volver a Formación» (con sesión), «Imprimir o guardar como PDF» y una indicación para guardarlo como PDF;
- en pantallas estrechas el documento carta se reduce proporcionalmente sin desbordamiento (`EscalaDelCertificado`); en la impresión no hay escala. Impresión verificada: una página carta, sin cabecera, pie ni barra de acciones;
- un error al consultar el registro se informa como tal (antes, 404).

## 8. O-03-04 en Formación (apartado XII)

| Causa | Comportamiento |
| --- | --- |
| Sin sesión (ausencia comprobada) | `/login` desde todas las rutas de Formación. |
| Fallo de comunicación con Auth | «No se pudo comprobar el acceso»; la sesión no se da por cerrada; reintento. |
| Cancelación de la solicitud | Comprobación en el servidor ligada a la navegación; en el navegador, el envío de la autoevaluación se cancela al abandonar la página y una respuesta tardía no altera nada (igual en inicio de programa y registro del recorrido). |
| Cuenta suspendida o inactiva | Sus avisos (`/account-suspended`, `/account-inactive`). |
| Error al consultar el estado de la cuenta | «No se pudo comprobar el acceso»; no redirige. |
| Sin inscripción | Redirección al programa con el aviso «Inscripción requerida». |
| Sin autorización | Rechazo de `start_course` informado sin presumir la causa. |
| Recurso inexistente | «No encontramos este programa / esta sesión / este recurso». |
| Recurso no publicado | «Este programa no está disponible actualmente» / «Esta sesión no está disponible». |
| Error al consultar una fuente académica | «No se pudo cargar el contenido académico» o alerta en la sección, con reintento; nunca como vacío. |
| Error de consulta de Supabase | «No se pudo consultar …»; nunca como inexistencia ni falta de inscripción. |

**Coincidencia entre listados y acceso directo:** todas las rutas de sesión (sesión, recurso, autoevaluación) pasan por `cargarSesion`, que exige programa publicado, inscripción propia y sesión publicada. **Defecto corregido:** las páginas anteriores de recurso y autoevaluación no filtraban `course_modules.status`, de modo que una sesión en borrador era accesible por URL aunque no figurara en los listados. Las pruebas comprueban que su contenido no aparece en el HTML.

**Límites:** ocultar una tarjeta o un enlace no se usa como autorización; las comprobaciones de servidor y las de `start_course`, `mark_lesson_complete` y `submit_assessment` siguen siendo las efectivas. No se modificaron RLS, RPC, middleware ni esquema.

## 9. Trazabilidad de fuentes y datos visibles

| Dato visible | Fuente |
| --- | --- |
| Programas del catálogo, nombre, descripción, modalidad | `courses` (`status = 'published'`), `access_mode` |
| Mis programas, estado, fecha de inscripción, acreditación | `enrollments` del titular (`status`, `started_at`, `accredited_at`) |
| Sesiones, nombre, descripción, número de orden | `course_modules` publicados, por `position` (número = orden entre las publicadas) |
| Recorrido registrado | `lessons` (`slug = 'recorrido-completo'`) y `lesson_completions` del titular |
| Autoevaluación aprobada | `assessments` (`slug = 'evaluacion'`) y `assessment_attempts` del titular con `passed = true` |
| Sesión completada / avance | Ambos requisitos (regla de `getCourseProgress` y del resumen) |
| Número de preguntas | `assessments.definition.questions` (página de sesión); preguntas analizadas de la fuente (página de la autoevaluación) |
| Criterio de aprobación | `assessments.passing_score`; si es nulo, no se muestra |
| Intentos | `assessment_attempts` del titular (`attempt_number`, `score`, `passed`, `submitted_at`; total con `count=exact`) |
| Certificados | `certificates` del titular por inscripción; documento por `verify_certificate` |
| Recursos, títulos y textos | Fuente académica (`discoverResources`, `readMarkdown`, sin cambios) |

## 10. Rendimiento de consultas

| Página | Antes | Ahora |
| --- | --- | --- |
| Formación | `getUser` + 1 lectura del catálogo + **por programa** 1 `getUser` + 7 lecturas (`getCourseProgress` y la inscripción). Con 7 programas publicados: 8 `getUser` y 50 lecturas. | `getUser` + `get_my_account_status` + 8 lecturas del resumen (4 rondas) + 1 del catálogo, en paralelo; constante respecto del número de programas. |
| Programa | 3 `getUser` + unas 14 lecturas, varias repetidas, y la presentación. | `getUser` + estado + programa + inscripción + {5 lecturas de sesiones (3 rondas) ∥ certificados ∥ presentación}. Sin inscripción: 3 lecturas de sesiones (2 rondas). |
| Sesión | 2 `getUser` + 8 lecturas en serie (por sesión) + descubrimiento. | `getUser` + estado + programa + {inscripción ∥ sesión ∥ 5 lecturas de sesiones} + descubrimiento. |
| Recurso | 2 `getUser` + 3 lecturas + descubrimiento + Markdown. Sin filtro de publicación. | Igual que la sesión + Markdown. |
| Autoevaluación | 2 `getUser` + 4–5 lecturas + descubrimiento + Markdown. | Igual que la sesión + {evaluación ∥ intentos (10, con total) ∥ descubrimiento} + Markdown. |
| Calificación (API) | `getUser` + 2 lecturas + Markdown + RPC. | `getUser` + evaluación + {programa ∥ sesión} + Markdown + RPC. |

- **Paginación y límites:** lecturas de tablas en páginas de 1000 filas (`FILAS_POR_PAGINA`, máximo 20 páginas) y filtros `in` en bloques de 100 identificadores (`IDS_POR_BLOQUE`), como en la fase 04. Intentos: 10 visibles y total exacto.
- **Fuente académica:** `discoverResources` (protegido) hace 1 solicitud por directorio, 1 por subdirectorio y 1 por archivo de bloque, lectura o actividad (para el título), con caché de Next de 300 s. No se cambió.
- Sin RPC nuevas, migraciones ni claves privilegiadas.

## 11. Pruebas y resultados (apartado XIII)

Todas las pruebas usan el servidor simulado de Supabase (`e2e/mock-supabase.mjs`) y el simulador de fuentes académicas (`e2e/github-simulado.cjs`), con cuentas, programas y Markdown ficticios. No se ejecutó nada contra producción. La configuración independiente del servicio real (`playwright.servicio-real.config.ts`) se conserva y **no se ejecutó**.

**Proyectos.** 11 proyectos en tres motores:
- Chromium: móvil 412, 360 y 320; tableta 768; escritorio 1024, 1440 y 1920;
- WebKit: iPhone 390, iPad 768 y iPad 1024;
- Firefox: escritorio 1280.

**Nuevas pruebas: `e2e/fase05-formacion.spec.ts`.** 29 pruebas por proyecto (319 en total). Todas incluyen revisión axe (WCAG 2.0/2.1 A y AA) de cada estado mostrado.

| Grupo | Pruebas | Qué comprueban |
| --- | --- | --- |
| Formación | 4 | «Mis programas» y «Catálogo académico» separados; avance igual al del resumen académico; estado vacío; error de consulta distinto de «sin programas». |
| Programa | 6 | Tarjeta de identidad y pestañas (teclado: flechas, Inicio, Fin; sección conservada en la URL); cuatro requisitos distintos, en dos columnas desde 1024 px; certificados emitido y revocado; presentación sin inscripción; sesiones sin enlace y aviso de inscripción requerida. |
| `start_course` | 2 | Rechazo de un programa restringido sin crear inscripción; acceso autorizado y acceso abierto. |
| Sesión | 5 | Identidad, mosaicos y categorías con los recursos de la fuente, sin nombres técnicos; criterios de la autoevaluación sólo con datos registrados; sesión sin recursos (vacío, no error); sesión no publicada, sesión inexistente y recurso inexistente, sin mostrar contenido no publicado; error de la fuente académica. |
| Lectura | 3 | Título, metadatos ocultos, enlaces externos con `rel` seguro, sin `javascript:`, tabla desplazable; EB Garamond 19–20 px, interlineado 1,6–1,71, superficie blanca y 62–72 caracteres por línea en escritorio; lectura propia, trabajo privado y navegación secuencial con nombres reales en el orden visible. |
| Autoevaluación y certificado | 3 | Intento no aprobado y aprobado; retroalimentación sólo con la explicación de la respuesta acertada; ni el HTML ni la carga RSC ni la respuesta de la API contienen explicaciones reservadas ni claves (lista blanca exacta de campos); acreditación hasta el certificado; impresión sin barra de acciones a 816 px; certificado escalado sin desbordamiento en pantallas estrechas. |
| O-03-04 | 7 | Sin sesión (todas las rutas llevan al acceso); cuenta suspendida o inactiva; error del estado de la cuenta; error de inscripción distinto de «sin inscripción»; fallo de Auth en el servidor sin cerrar la sesión; autoevaluación con fallo de red, respuesta no JSON y solicitud cancelada al salir de la página; API sin sesión (401), solicitud inválida (400) y autoevaluación no publicada (404). |

**Resultados.**

| Ejecución | Resultado |
| --- | --- |
| Batería completa, 11 proyectos, árbol final | 1742 aprobadas, 1 fallida y 270 omitidas (2013 pruebas; 26,5 min). La fallida es una prueba de la fase 04 en WebKit iPhone 390: «resumen: navegar mientras el servidor consulta no altera el destino». La cuenta lenta del simulador (1,5 s por consulta) tardó más de 5 s en mostrar el título del resumen tras el acceso, con la carga de la batería completa. Esta prueba no toca Formación, y ni la cuenta ni su resumen cambiaron. Repetida aislada ×5 en los tres proyectos WebKit: 15 de 15 aprobadas. Se informa como inestabilidad temporal de la prueba; no se modificó. |
| Batería completa, 11 proyectos, ejecución anterior | 1741 aprobadas, 2 fallidas, 204 omitidas (1947; 25,6 min). Las 2 fallidas eran la prueba de acreditación en WebKit: `page.goto` interrumpido por el `router.refresh` posterior al envío. Se corrigió en la prueba, que ahora espera a que el historial muestre el intento. |
| Grupo «Autoevaluación, acreditación», 11 proyectos, `--repeat-each=5` | 165 de 165 aprobadas. |
| `fase05-formacion.spec.ts`, 11 proyectos | 318 aprobadas y 1 fallida (certificado en iPad 768, medido antes de la hidratación). Tras esperar la escala con `expect.poll`: la prueba ×5 en los 11 proyectos, 55 de 55; la especificación completa, 319 de 319. |
| Capturas (`CAPTURAS=05`) | 18 aprobadas; 78 imágenes. |

Las pruebas de las fases 02 a 04 siguen aprobadas sin cambios en su intención. En `e2e/fase04-portal.spec.ts` sólo cambiaron dos textos esperados: los títulos ficticios de las sesiones del simulador («Segunda sesión de prueba», «Primera sesión del programa B»), que ahora coinciden con los de las fuentes simuladas.

Las omisiones corresponden a pruebas limitadas por diseño a ciertos proyectos o activadas sólo a petición (capturas de las fases 02 a 05, pruebas de un solo viewport).

**Observaciones de WebKit.** Las dos inestabilidades encontradas eran de las pruebas, no de la aplicación:
- la navegación interrumpida por `router.refresh`;
- la medición del certificado antes de que `EscalaDelCertificado` calcule la escala.

Ambas se corrigieron esperando el estado visible.

## 12. Capturas

[`capturas-fase-05/`](./capturas-fase-05/): 78 capturas reales de página completa (26 pantallas × 3 viewports): móvil 412, tableta 768 y escritorio 1440. Nombre: `<viewport>-<nn>-<pantalla>.png`.
- Se generan con `CAPTURAS=05` (`e2e/capturas-fase-05.spec.ts`), sólo con cuentas y datos ficticios del simulador (D-03).
- Las capturas históricas de las fases 02 a 04 no se modificaron.

| N.º | Pantalla | Estado |
| --- | --- | --- |
| 01 | `formacion-catalogo-y-mis-programas` | Formación con «Mis programas» y «Catálogo académico». |
| 02 | `formacion-sin-inscripciones` | Cuenta sin inscripciones: estado vacío. |
| 03 | `formacion-error-de-consulta` | Error al consultar los programas. |
| 04 | `programa-resumen` | Programa con inscripción: pestaña «Resumen» y requisitos. |
| 05 | `programa-presentacion` | Pestaña «Presentación». |
| 06 | `programa-sesiones` | Pestaña «Sesiones» con estados. |
| 07 | `programa-certificado-vacio` | Pestaña «Certificado» sin certificado. |
| 08 | `programa-acreditado` | Programa acreditado. |
| 09 | `programa-acreditado-certificados` | Certificados emitido y revocado. |
| 10 | `programa-sin-inscripcion` | Programa del catálogo sin inscripción. |
| 11 | `programa-restringido-rechazo` | Programa restringido: rechazo del servicio. |
| 12 | `sesion` | Sesión: identidad, mosaicos y categorías. |
| 13 | `contenido` | Recurso de contenido. |
| 14 | `lectura-externa` | Lectura externa. |
| 15 | `lectura-propia` | Lectura propia. |
| 16 | `actividad` | Actividad. |
| 17 | `trabajo-privado` | Herramienta de trabajo privado. |
| 18 | `presentacion-recurso` | Recurso de la presentación del programa. |
| 19 | `autoevaluacion` | Autoevaluación con historial. |
| 20 | `autoevaluacion-retroalimentacion` | Resultado y retroalimentación de un intento. |
| 21 | `sesion-fuente-no-disponible` | Fuente académica no disponible. |
| 22 | `certificado` | Certificado con barra de acciones. |
| 23 | `estado-sesion-no-publicada` | Sesión no publicada. |
| 24 | `estado-programa-inexistente` | Programa inexistente. |
| 25 | `estado-acceso-no-comprobado` | Fallo de comunicación al comprobar el acceso. |
| 26 | `estado-error-de-inscripcion` | Error al consultar la inscripción. |

## 13. Desviaciones

1. **Pestañas sobre la tarjeta de identidad.** Las secciones del programa se presentan como pestañas dentro de la tarjeta de identidad y paneles bajo ella (D-20, opción A), con «Continuar con la sesión N» como acción principal.
2. **Columna de lectura de 27 em.** Para cumplir 62–72 caracteres por línea con EB Garamond a 20 px; la superficie blanca mide 44 rem.
3. **Orden de la navegación secuencial.** El descubrimiento protegido ordena una carpeta numerada «03_Lecturas» como 301, 302… (después de los archivos 04 y 05) y una carpeta sin número como 999xx. Sin cambiar `github.ts`, la navegación sigue el orden visible de la sesión: categorías en su orden académico y, dentro de cada una, el orden del descubrimiento.
4. **Lectura de la presentación sin inscripción.** La presentación forma parte de la oferta publicada y se consulta sin inscripción (como antes), sólo en programas publicados.
5. **Estado de error del certificado.** Un error de consulta ya no se presenta como 404.
6. **Escala del certificado en pantalla.** En pantallas de menos de 816 px, el documento se reduce con `transform: scale` en pantalla (`EscalaDelCertificado`); la impresión usa el tamaño original. Antes de la hidratación se muestra un instante a tamaño completo dentro de un marco sin desbordamiento horizontal.
7. **Simulador de fuentes académicas.** `e2e/github-simulado.cjs` sustituye, sólo en el servidor de pruebas, las solicitudes a la API de contenidos de GitHub por Markdown ficticio (`e2e/contenido-simulado/`), sin modificar `github.ts`.
8. **Archivos fuera de la tabla de la fase 05 del mapa rector (§3, «Archivos previstos por fase»).** La tabla prevé cambios «sólo de marcado» o «sólo de presentación». Además se modificaron:
   - `src/app/api/formation/assessment/route.ts`: protección de respuestas en la API (apartado X) y O-03-04; la llamada a `submit_assessment` no cambia;
   - `MarkdownArticle.tsx`: ampliaciones del renderizador limitadas a la presentación (apartado VIII, §5), no sólo clases;
   - `src/app/certificado/[token]/page.tsx`: sólo el entorno del documento (D-10, D-12);
   - `src/lib/formation/server.ts`: lecturas agrupadas de Formación;
   - archivos nuevos: `src/lib/formation/{acceso.ts,contexto.tsx,presentacion.ts}`, `src/components/formation/{Formacion.tsx,operaciones.ts,PestanasDelPrograma.tsx,EscalaDelCertificado.tsx}`, `src/app/formacion/{error,loading}.tsx`.

## 14. Limitaciones funcionales

- No hay biblioteca, cursos nuevos, laboratorios, simuladores, investigación, pagos, licencias, sistemas de inscripción ni módulos docentes (apartado XIV); no se añadieron componentes ficticios.
- El número de preguntas de la tarjeta de la sesión procede de la definición registrada; la página de la autoevaluación muestra las preguntas analizadas de la fuente. Si no coincidieran, la calificación seguiría siendo la del servidor.

## 15. Pendientes de validación con el servicio real

- **Forma de la respuesta de `submit_assessment`:** qué campos devuelve; la ruta ya filtra con lista blanca (§6).
- **`start_course`:** códigos de rechazo efectivos con `access_mode` distinto de `free` y `course_access_grants`.
- **RLS efectiva** de `courses`, `course_modules`, `lessons`, `assessments` (incluidas `definition` y `passing_score`), `assessment_attempts`, `enrollments` y `certificates` para el titular; en especial, que las filas no publicadas no sean legibles fuera de lo previsto.
- **Valores de estado:** `courses.status`, `course_modules.status`, `assessments.status` = `published`; `enrollments.status` y `certificates.status` como en la fase 04.
- **Fuentes reales:** orden de las carpetas de lecturas (desviación 3) y títulos de los recursos con el token de contenido de producción.
- Se conservan los pendientes D-AC01-01 a D-AC01-09 y los de la fase 04. Las pruebas aprobadas corresponden al simulador y no acreditan por sí mismas la configuración efectiva de Supabase. La configuración independiente del servicio real no se ejecutó.

## 16. Estado de las fases

| Fase | Estado |
| --- | --- |
| 01–04 | CERRADA_POSITIVA |
| 05 | **EN_REVISION** |
| 06–07 | BLOQUEADAS |
