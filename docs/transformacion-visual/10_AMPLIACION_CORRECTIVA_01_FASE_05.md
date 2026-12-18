# Fase 05 — Ampliación correctiva 01

- **Estado de la fase:** **EN_REVISION — Ampliación correctiva 01**. No se declara aprobada ni se cierra: queda a dictamen de la dirección.
- **Instrucción:** «Academia Meriadock — Fase 05 — Ampliación correctiva 01» (2026-12-18), apartados I a VII.
- **Fases 06 y 07:** BLOQUEADAS. No se inició trabajo de ninguna de las dos.
- **Rama:** `main`, sin ramas auxiliares ni pull requests. Antes de intervenir, `main` coincidía con `origin/main` (`1afbfab`). Cada commit se publicó comprobando antes que `origin/main` seguía siendo antecesor de `HEAD` (sin force push).
- **Composición visual:** se conservan las composiciones aprobadas en el dictamen (apartado I); no hubo rediseño general. Los únicos cambios visibles son textos (títulos de tarjetas, encabezados y navegación) y los avisos nuevos de la autoevaluación, con los componentes existentes.
- **Sin cambios en:**
  - Supabase: esquema, funciones, RPC (`submit_assessment` incluida), triggers, políticas RLS, middleware, migraciones y configuración; criterios de calificación;
  - autenticación de GitHub, descubrimiento de archivos (`discoverResources`, `classify`), repositorios de origen y `src/lib/content/assessment.ts`;
  - contratos académicos (slugs `recorrido-completo` y `evaluacion`, avance, acreditación) y documento del certificado;
  - repositorios de consulta (ecosistema-meriadock, meriadock-site, diplomados) y Markdown originales: `diplomados` se consultó sólo en lectura (`a2bf09f`, igual a `origin/main`);
  - capturas e informes históricos (fases 02 a 05).

## 1. Commits de la entrega

| Commit | Contenido |
| --- | --- |
| `c7191d1` | AC05-02/03: identidad de las lecturas, títulos de tarjetas y encabezados, categoría de presentación de las carpetas de lecturas; herramienta de cotejo de solo lectura; Markdown ficticio de prueba. |
| `8e35cec` | AC05-04/05: comprobación del resultado de la autoevaluación en la ruta y en el formulario; seis desenlaces distinguidos; modos defectuosos del simulador; especificación `e2e/ac05-correctiva.spec.ts`. |
| `38896e1` | AC05-01: causa de la inestabilidad, tiempo de preparación justificado en `login()` y prueba sin pausas fijas. |
| (este commit) | Informe 10, matriz de cotejo, capturas complementarias, mapa rector, riesgos y README. |

Archivos de autorización restringida que se modificaron, con la autorización de esta instrucción:
- `src/lib/content/github.ts`: sólo las funciones de extracción de títulos (autorización del apartado IV);
- `src/app/api/formation/assessment/route.ts`: sólo la comprobación del resultado y la clasificación de los fallos (apartado V). La llamada a `submit_assessment`, sus parámetros, la lista blanca y la regla de las explicaciones no cambian.

## 2. AC05-01 · Estabilidad de la prueba «resumen: navegar mientras el servidor consulta…»

### 2.1. Evidencia

Mediciones con un script de Playwright contra la compilación de producción y el simulador. Cuenta `lento@prueba.test`: 1500 ms por consulta a tablas y RPC; retraso sin cambios.

| Medida | Chromium | WebKit | Firefox |
| --- | --- | --- | --- |
| Acceso → URL `/dashboard` | 0,09–0,18 s | 0,10–0,42 s | 0,36–0,44 s |
| Acceso → avatar «Cuenta de …» | 1,89 s | 1,90 s | 2,18 s |
| Acceso → título del resumen | 6,2–6,5 s | 6,2–6,8 s | 6,5–6,8 s |
| `page.goto('dashboard')` hasta el evento `load` | 6,05 s | 6,06–6,09 s | 6,07–6,10 s |
| Cuatro sesiones simultáneas: título del resumen | 6,42–6,48 s | 6,67–6,77 s | 6,56–6,80 s |

- **Punto exacto del fallo:** `e2e/fixtures.ts`, función `login()`. Fallaba la aserción `expect(page.getByRole('heading', { level: 1 })).toBeVisible()`, con el límite general de 5 s de `expect`. No fallaba ninguna aserción de la propia prueba.
- **Tiempo de preparación de la cuenta:** el resumen hace cuatro rondas de consultas sucesivas: 4 × 1,5 s ≈ 6 s más la representación. El servidor mostraba «Cargando el resumen académico…» hasta entonces.
- **Disponibilidad del servidor:** sin errores ni reinicios. El simulador y Next respondieron en todas las mediciones.
- **Concurrencia:** cuatro sesiones simultáneas apenas cambian el tiempo (+0,3 s): el retraso es por solicitud, no hay cola.
- **Tiempo simulado frente a los límites de Playwright:** el límite de 5 s empezaba a contar al aparecer el avatar (≈1,9 s), es decir, vencía hacia los 6,9 s. El título aparece a los 6,2–6,8 s: quedaba un margen de 0,4–0,7 s. Con la carga de la batería completa (4 trabajadores, WebKit más lento) el margen se agotaba. Por eso fallaba de forma intermitente en WebKit iPhone 390 y pasaba aislada (15 de 15).
- **Pausas fijas de la prueba:**
  - `waitForTimeout(300)` no garantizaba que el servidor ya consultara al abandonar el resumen;
  - `waitForTimeout(4000)` terminaba a los 4,3 s, antes de que concluyeran las consultas del resumen abandonado (≈6 s). No observaba el intervalo en el que una respuesta tardía podría alterar el destino.

### 2.2. Corrección

- **`login()`:** espera el mismo título con un límite de 15 s (`PREPARACION_DEL_RESUMEN`), más del doble del tiempo medido. La aserción y la espera de `networkidle` no cambian. La justificación queda en el código.
- **Simulador:** cuenta las consultas retrasadas por sesión (`session_id` del token) y por origen: servidor de Next (sin cabecera `Origin`) o navegador. Las expone en `/__consultas-lentas`. El retraso no cambia.
- **Prueba:** sin pausas fijas ni reintentos.
  - Tras abrir el perfil, espera a que no haya consultas en curso.
  - Inicia la navegación al resumen y espera a que el servidor haya iniciado una consulta nueva de esa sesión.
  - Abandona el resumen hacia Formación.
  - Espera a que terminen **todas** las consultas de la sesión, incluidas las de la navegación abandonada.
  - Comprueba la URL, `networkidle` y el título «Formación».
- **Cobertura:** se conservan los 11 proyectos y la carga simulada. Ninguna aserción se debilitó.

### 2.3. Resultados

| Ejecución | Resultado |
| --- | --- |
| Prueba en los 11 proyectos | 11 de 11 aprobadas (57 s). |
| Prueba `--repeat-each=5`, 11 proyectos (4 trabajadores) | 55 de 55 aprobadas (4,2 min). |
| Batería completa (§10) | Aprobada en los 11 proyectos, sin fallos; véase §10. |

## 3. AC05-02 · Cotejo de los tres diplomados

### 3.1. Método

- **Herramienta:** `scripts/cotejo-de-fuentes.mjs` ejecuta **los módulos reales** de Academia en Node con una copia local de `diplomados`:
  - `github.ts`: descubrimiento y títulos;
  - `presentacion.ts`: preparación de tarjetas, encabezados y orden;
  - `assessment.ts`: preguntas de la evaluación.
- **Fuente simulada:** se simula sólo la API de contenidos de GitHub. Los ganchos `scripts/ganchos-de-cotejo.mjs` y `scripts/registro-de-cotejo.mjs` resuelven `server-only` y el alias `@/`.
- **Matriz:** `scripts/matriz-de-cotejo.py` la genera desde el JSON del cotejo. La misma herramienta se ejecutó sobre el código anterior (`1afbfab`) para comparar.

Por cada programa se cotejaron la presentación y sus 16 sesiones. Por cada sesión:
- recursos descubiertos frente a todos los `.md` de la carpeta, recursiva;
- visibles por categoría;
- autoevaluación y número de preguntas;
- herramientas;
- carpetas de lecturas;
- omitidos y duplicados;
- orden de lectura frente a la numeración documental.

Por cada recurso:
- tarjeta, encabezado de primer nivel y número de encabezados de primer nivel;
- enlaces anterior y siguiente;
- tipo de lectura (externa, propia o neutral) con autor y obra;
- nombres técnicos, metadatos editoriales visibles, rutas técnicas y secciones internas usadas como título.

### 3.2. Matriz

[`ampliacion-correctiva-01-fase-05/MATRIZ_DE_COTEJO_DIPLOMADOS.md`](./ampliacion-correctiva-01-fase-05/MATRIZ_DE_COTEJO_DIPLOMADOS.md) contiene:
- la matriz de 48 sesiones × 10 comprobaciones del apartado III;
- un anexo con la tarjeta, el encabezado, la categoría, el tipo de lectura y la tarjeta anterior (si cambió) de cada uno de los 548 recursos, en el orden de navegación hasta la autoevaluación.

No contiene texto académico, preguntas, opciones, claves ni explicaciones.

| | Código anterior (`1afbfab`) | Código vigente |
| --- | --- | --- |
| Sesiones con alguna comprobación fallida | **48 de 48** | **0 de 48** |
| Comprobación 3 (categoría) | 1 sesión | 0 |
| Comprobación 4 (título visible) | 48 sesiones | 0 |
| Comprobación 5 (orden académico) | 1 sesión | 0 |
| Comprobación 10 (nombres técnicos, metadatos) | 1 sesión | 0 |
| Comprobaciones 1, 2, 6, 7, 8, 9 | 0 | 0 |
| Tarjetas de sesión que cambian | — | 112 de 548 |
| Recursos descubiertos / solicitudes simuladas a la API | 548 / 994 | 548 / 1182 |

Resultados comunes a las 48 sesiones:
- todos los `.md` se descubren; no hay omitidos ni duplicados;
- una autoevaluación con 5 preguntas, siempre en posición terminal;
- el orden visible coincide con la numeración documental;
- las herramientas están en «Trabajo privado».

En la presentación de los programas (12, 4 y 4 recursos) no se registró ninguna incidencia. Seis tarjetas pasan a tomar el título de su encabezado, por ejemplo «El libro, el diplomado y las fuentes» y «Recorrido de las dieciséis sesiones».

### 3.3. Estructuras examinadas (apartado III)

| Estructura | Dónde | Tratamiento |
| --- | --- | --- |
| Carpetas de lecturas numeradas (`06_Lecturas/`, `05_Lecturas/`, `08_Lecturas/`) | Autodeterminación y disociación | Orden carpeta × 100 + archivo; lecturas antes de las actividades que siguen. |
| Carpeta «Lecturas/» sin número | Disforia, 16 sesiones | Se ordena después de los recursos numerados de la sesión (orden 999, sin cambios), antes de la autoevaluación. Coincide con su posición académica en las 16 sesiones. |
| Recursos de relectura (archivo único, sin carpeta) | Autodeterminación S10 y S16; disforia S10; disociación S10 y S16 | Se presentan en su lugar numerado con el título de su encabezado («Lecturas de relectura», «Texto de relectura orientada»…), como lectura neutral, sin atribución. |
| Sesiones sin carpeta de lecturas | Las cinco anteriores | Sin categoría «Lecturas» vacía; la relectura conserva su categoría documental. |
| Estructuras especiales | Autodeterminación S15 (contenidos 06 y 07, `08_Lecturas`); autodeterminación S16 y disociación S16 (texto de cierre, relaciones clave); disociación S01 (sin conceptos clave); disociación S15 (numeración 01 → 04, sin 02 ni 03) | Se respeta el orden documental sin renumerar ni inferir recursos ausentes. |
| Herramientas numeradas después de la evaluación | Disforia S03, S07, S08, S12, S13, S14 y S16 | Se presentan en «Trabajo privado», antes de la autoevaluación, que conserva su posición terminal (indicación expresa del apartado III). |
| Guía de lectura con «Actividad» en el nombre | Autodeterminación S12, `06_Lecturas/03_Fromm_AmorComoActividad_Guia.md` | El clasificador (sin cambios) la toma por actividad. La capa de presentación la muestra como lectura por estar en una carpeta de lecturas (§4.3). |

## 4. AC05-03 · Identidad de las lecturas

### 4.1. Criterio general (sin condicionales por archivo)

La identidad se deduce del propio documento, con reglas generales. Están documentadas en `github.ts` (`identificarLectura`):

1. **Descriptor.** Es el primer encabezado que no es organizativo («Lectura N · X», «Sesión N…») ni una sección interna: «Acceso al texto», «Instrucción de lectura», «Por qué se lee», «Pregunta de lectura» o «Unidad de lectura».
2. **«Lectura N · X»:**
   - X es la **obra** si coincide con el metadato «Obra», si el documento la marca como obra (cursiva o comillas) o si el descriptor empieza por una parte de obra (Presentación, Prólogo, Capítulo…);
   - en otro caso, X es el **autor**.
3. **Autor:** el metadato «Autor» o, en su defecto, X cuando no es la obra. Se retiran los paréntesis (fechas, seudónimos) y se unen varios autores con «, … y …».
4. **Tipo de lectura:**
   - sin autor comprobable → **neutral**: título conceptual, sin atribución;
   - autor institucional (Miguel Hilario Olvera Aguilar) → **propia**: título conceptual (§5.2 de las convenciones);
   - cualquier otro → **externa**: tarjeta «Obra · Autor» (§5.1) y encabezado con el descriptor del fragmento, que empieza por la obra.
5. **Título conceptual:**
   - se retira la obra inicial con su separador;
   - si hay un título entre comillas, ese título;
   - si hay una parte de obra seguida de « — X», X (salvo que X sea «Sección…», «Apartado…» o «Completo…»);
   - en otro caso, el descriptor limpio.

### 4.2. Caso citado: `autodeterminacion-causal/Sesion_01_…/06_Lecturas/01_Telar_Presentacion.md`

- **Antes:** el primer encabezado nombra la obra («El telar de las Moiras») y el código la tomaba por autor. La tarjeta mostraba «Autodeterminación causal · El telar de las Moiras».
- **Ahora:** la obra se reconoce como tal (el descriptor empieza por «Presentación»). El archivo no nombra autor, así que la lectura es **neutral**: tarjeta, encabezado y navegación muestran «Autodeterminación causal», sin atribución.
- **Mismo criterio, otros casos corregidos:**
  - las 14 lecturas de *El dilema de Aquiles* en disociación: tarjetas «… · El dilema de Aquiles o la disociación del ego» → título conceptual;
  - la relectura de disociación S16 («Lecturas · Heráclito de Éfeso (c. 535–475 a.C.)» → «Lecturas — Relectura orientada»);
  - autores con fechas o seudónimos (Marco Aurelio, Montaigne, Goffman, Kierkegaard): ahora sin paréntesis.

### 4.3. Otras correcciones de presentación

- **Un solo título de primer nivel:** tras el título, cualquier otro título de primer nivel del cuerpo baja un nivel, con sus subtítulos. Antes, 58 recursos tenían varios.
- **Metadatos editoriales iniciales ocultos** (convenciones §5.3):
  - se retiran las líneas en negrita contiguas al título cuya primera etiqueta es editorial: Sesión, Estatuto, Tipo, Autor, Obra, Edición, Selección, Versión, Tramo sugerido, Lectura requerida, Tema de lectura, Fuente, Función, ISBN y DOI;
  - no se retiran nunca las indicaciones pedagógicas (Pregunta, Instrucción, Tarea, Consigna, Objetivo, Propósito).
- **Secciones internas:** «Acceso al texto» dejó de usarse como título (Telar S12–S15).
- **Tarjetas desde el encabezado del documento:** herramientas, contenidos y presentaciones toman el título de su encabezado, no del nombre del archivo. Por ejemplo:
  - «Mis contratos implicitos» → título con acentos del documento;
  - «Texto Cierre Curso» → título del texto de cierre.
- **Categoría de presentación:** un recurso dentro de una carpeta de lecturas se presenta como lectura (`presentarRecursos`, `presentacion.ts`), sin tocar `classify` ni el descubrimiento.
- **Correspondencia:** la tarjeta y los enlaces anterior/siguiente usan el mismo título; el encabezado es idéntico, salvo en las lecturas externas («obra · fragmento», que empieza por la misma obra).

### 4.4. Pruebas (Markdown ficticio)

Se añadieron tres lecturas y una herramienta ficticias en `e2e/contenido-simulado/programa-b/Sesion_01_Primera/`:
- lectura de obra sin autor;
- lectura externa con «Actividad» en el nombre del archivo, con fechas del autor, ISBN, edición, una pregunta de lectura y un título de primer nivel en el cuerpo;
- lectura propia con «Acceso al texto» antes del descriptor;
- herramienta numerada después de la evaluación.

`e2e/ac05-correctiva.spec.ts` (grupo AC05-03, 5 pruebas por proyecto) comprueba:
- categorías y orden;
- presentación neutral sin atribución;
- «Obra · Autor» sin fechas, con los metadatos ocultos, la pregunta visible y un solo h1;
- el título conceptual arriba;
- la correspondencia entre tarjeta, encabezado y navegación hasta «Autoevaluación de la sesión».

## 5. AC05-04 · Integridad del resultado de la autoevaluación

### 5.1. Defecto

La ruta devolvía `passed: resultado.passed === true` y números `null` cuando faltaban. Por eso una respuesta del servicio nula, incompleta o incoherente se presentaba como **«Todavía no se alcanza el criterio de aprobación»**.

Además, un error de la RPC sin código se informaba como «Tu intento no se registró». Esa afirmación no es comprobable: la solicitud pudo llegar al servicio.

### 5.2. Corrección

**Comprobación compartida** (`src/lib/formation/calificacion.ts`, módulo puro, usado por la ruta y por el formulario):
- **Campos indispensables:** `attempt_number`, `score`, `correct_count`, `total_questions` y `passed`. Si falta alguno, o la respuesta no es un objeto, el resultado es **incompleto**.
- **Coherencia:**
  - `passed` booleano;
  - `attempt_number` entero ≥ 1 y `total_questions` entero ≥ 1;
  - `correct_count` entero entre 0 y `total_questions`;
  - `score` finito entre 0 y 100;
  - en el navegador, `total_questions` igual al número de preguntas del formulario;
  - retroalimentación sin identificadores repetidos y, si cubre todas las preguntas, con el mismo recuento de aciertos.

  Si algo falla, el resultado es **no comprobable**.
- **Criterio de aprobación:** `passed` es siempre el del servicio. No se recalcula ni se contrasta con `passing_score`, para no introducir criterios de calificación.

**Ruta:**
- La lista blanca y la regla de explicaciones no cambian; la respuesta correcta conserva exactamente sus seis campos.
- Los fallos llevan `registro`:
  - `no-registrado` si ocurrieron antes de invocar la calificación, o si el servicio la rechazó con código (la excepción revierte la transacción);
  - `incierto` si ya se invocó y no hay un resultado comprobable.

**Formulario:** comprueba de nuevo el resultado antes de mostrarlo. Ante la incertidumbre:
- **no reenvía** nada;
- actualiza la página con `router.refresh()`, para que el historial muestre el intento si se registró;
- el botón pasa a «Enviar un nuevo intento», de modo que un reenvío es siempre una acción expresa.

| Desenlace | Condición | Presentación |
| --- | --- | --- |
| Evaluación aprobada | 200 con resultado comprobado y `passed: true` | «Intento N · X de Y respuestas correctas · Z %» y «Autoevaluación aprobada.» |
| Evaluación no aprobada | 200 con resultado comprobado y `passed: false` | Mismo resumen y «Todavía no se alcanza el criterio de aprobación…» |
| Resultado no comprobable | 502 `resultado-no-comprobable` (o 200 incoherente detectado en el navegador) | Aviso sin calificación; «tu intento pudo haberse registrado: revisa el historial…»; historial actualizado. |
| Respuesta incompleta | 502 `respuesta-incompleta` (o 200 incompleto detectado en el navegador) | Ídem. |
| Error de comunicación | El navegador no obtuvo respuesta | Aviso «No fue posible comunicarse con el servicio…»; no se afirma que el intento no se registró; sin actualización automática (podría no haber red). |
| Registro sin confirmar | 503 `registro-incierto`: error de la RPC sin código (tiempo de espera, intermediario) o excepción posterior a la invocación; o respuesta ajena a la ruta | Aviso «No fue posible confirmar si tu intento se registró…»; historial actualizado. |
| Fallos previos (sesión, solicitud, no disponible, fuente, rechazo con código) | Como en la fase 05 | Sin cambios; `registro: 'no-registrado'`. |

### 5.3. Pruebas

El simulador altera la respuesta **después** de registrar el intento, como un servicio que falla tras calificar. Modos por cuenta dinámica (`/__modo-de-calificacion`):
- respuesta nula, vacía, incompleta, `passed` nulo;
- `correct_count` mayor que el total;
- tipos de texto;
- retroalimentación contradictoria;
- 504 sin código.

`e2e/ac05-correctiva.spec.ts` (grupo AC05-04, 5 pruebas por proyecto):
- **Respuestas nulas, incompletas e incoherentes, y sin código, por la ruta (8 casos):**
  - estado ≥ 500 y cuerpo con exactamente `codigo`, `error` y `registro`;
  - nada de la respuesta del servicio se reenvía;
  - ningún resultado ni «no aprobada»;
  - el historial muestra el intento registrado;
  - una sola solicitud por envío (sin reenvío automático).

  Después, una respuesta válida: seis campos exactos, «2 de 2 · 100 %», «Autoevaluación aprobada.».
- **Resultado válido no aprobado:** «0 de 2 · 0 %» y «Todavía no se alcanza…».
- **Comprobación en el navegador:** respuestas 200 interceptadas (nula, incompleta, `passed` de texto, número de preguntas distinto) → aviso sin resultado. Fallo de red → `registro: desconocido`, sin afirmar que el intento no se registró.
- **AC05-05:** véase §6.
- **Fallo previo a la calificación:** 404 con `registro: 'no-registrado'`.

Siguen vigentes las pruebas de la fase 05:
- intento aprobado y no aprobado, lista blanca, explicaciones sólo de la respuesta acertada;
- fallo de red, respuesta no JSON y solicitud cancelada.

## 6. AC05-05 · Protección evaluativa

**Verificado en la aplicación (simulador):**
- La protección de la primera entrega se conserva:
  - sin claves, «Respuesta correcta» ni explicaciones reservadas en el HTML, la carga RSC o la API;
  - lista blanca exacta de campos;
  - explicación sólo de las respuestas acertadas.
- **`assessments.definition`:** se consulta sólo en el servidor (`leerSesionesDelPrograma`, `src/lib/formation/server.ts`) para contar las preguntas de la tarjeta de la sesión. Sólo ese número llega al navegador. La página de la autoevaluación no la usa: toma las preguntas de la fuente (`parseAssessmentMarkdown`).
  - Según `ALTA_DE_NUEVOS_CURSOS.md` §8, la definición contiene sólo `type` e identificadores de preguntas; las claves están en `private.assessment_answer_keys`.
  - Se conserva la consulta porque contar desde la fuente exigiría leer GitHub por cada sesión del listado.
  - Nueva prueba: ni `"definition"` ni `multiple_choice`, `passing_score`, `answer_keys`, `respuesta_correcta` o las explicaciones reservadas aparecen en el HTML ni en la carga RSC del programa, de la sesión ni de la autoevaluación.
- Comprobación del resultado antes de mostrarlo (§5).

**Depende de la configuración efectiva de Supabase** (pendiente de validación real; no se ejecutó nada contra producción):

| Pendiente | Qué hay que comprobar |
| --- | --- |
| Permisos sobre definiciones de evaluación | Que la RLS de `assessments` sólo permita leer `definition` y `passing_score` de evaluaciones publicadas y que `definition` no contenga claves ni explicaciones en ningún programa cargado. |
| Campos devueltos por la función de calificación | Forma efectiva de la respuesta de `submit_assessment`: nombres, tipos, `score` en porcentaje (0–100) y presencia de `feedback`. Si difiriera, la ruta respondería «resultado no comprobable», nunca «no aprobada». |
| Restricciones de lectura de recursos no publicados | Que `courses`, `course_modules`, `lessons` y `assessments` no publicados no sean legibles por estudiantes fuera de lo previsto. |
| Autorización efectiva de inscripciones | Que `start_course` aplique `access_mode` y `course_access_grants`; códigos de rechazo efectivos. |
| Aislamiento de intentos y certificados | Que `assessment_attempts` y `certificates` sólo sean legibles por su titular (y administración autorizada), y que `submit_assessment` registre el intento a nombre del titular autenticado. |
| Atomicidad del intento | Que un rechazo con código de PostgreSQL implique que el intento no quedó registrado (supuesto de `registro: 'no-registrado'`). |

## 7. Incidencias encontradas y corregidas

| # | Incidencia | Alcance (código anterior) | Corrección |
| --- | --- | --- | --- |
| I-01 | La obra se presentaba como autor («… · El telar de las Moiras», «… · El dilema de Aquiles…», «Lecturas · Heráclito…») | 16 lecturas | Identidad por criterio general (§4.1); presentación neutral sin autor comprobable. |
| I-02 | Tarjeta distinta del encabezado, o encabezado genérico «Lectura N · Autor» | 168 recursos | Mismo título en la tarjeta, el encabezado y la navegación (§4.3). |
| I-03 | Varios títulos de primer nivel | 58 recursos | Un solo h1; los títulos del cuerpo bajan un nivel. |
| I-04 | Metadatos editoriales visibles (ISBN, edición, fuente…) | 17 recursos | Retirada de los metadatos iniciales; indicaciones pedagógicas conservadas. |
| I-05 | Sección interna «Acceso al texto» como título | 4 lecturas (Telar S12–S15) | Descriptor tras las secciones internas. |
| I-06 | Títulos desde el nombre del archivo, sin acentos | Herramientas, contenidos y presentaciones | Título del encabezado del documento. |
| I-07 | Guía de lectura presentada como actividad («Fromm AmorComoActividad Guia») | 1 recurso (autodeterminación S12) | Categoría de presentación por carpeta de lecturas; título «Obra · Autor». |
| I-08 | Autores con fechas o seudónimos en el título | 4 autores | Paréntesis retirados del autor. |
| I-09 | Una respuesta nula, incompleta o incoherente del servicio se mostraba como «no aprobada» | Toda autoevaluación | Comprobación del resultado (§5). |
| I-10 | «Tu intento no se registró» sin poder comprobarlo (error de la RPC sin código) | Toda autoevaluación | Registro sin confirmar; consulta del historial; sin reenvío. |
| I-11 | Prueba intermitente del resumen (AC05-01) | 1 prueba, WebKit | §2. |

## 8. Excepciones académicas que requieren resolución de la dirección

| Id | Caso | Dónde | Tratamiento provisional |
| --- | --- | --- | --- |
| E-1 | El propio texto contiene rutas internas del corpus (`corpus/libros/…`) en secciones «Control editorial» o líneas «Fuente del texto» al final del documento | Autodeterminación S01, S04, S08, S09, S11, S12 y S13 (lecturas del *Telar*) | **Se muestran tal como están.** No son metadatos iniciales, y ocultarlos exigiría filtrar contenido del cuerpo; la fuente no se reescribe. Se requiere decidir si se corrige la fuente o se autoriza ocultar esas secciones al presentar. |
| E-2 | Lecturas sin autor comprobable en el documento | 23 lecturas: autodeterminación S01, S13, S14 y S15 (*Telar*); las 14 lecturas de *El dilema de Aquiles* en disociación; 5 relecturas (autodeterminación S10 y S16, disforia S10, disociación S10 y S16) | **Presentación neutral:** título conceptual, sin atribución. No se infiere el autor desde otros archivos. Visualmente es igual a una lectura propia, que tampoco muestra autor. Se requiere confirmar la autoría si se desea declararla en la fuente. |
| E-3 | Lecturas propias o neutrales sin título conceptual en la fuente; el descriptor sólo indica la parte de la obra | Autodeterminación S11, S12 (*Capítulo VIII, apartados…*), S13–S15 (*Capítulo IX…*, *Capítulo X y Epílogo*); disforia S15 (*Capítulos IX y X — Selecciones…*); disociación S03 y S07 (*Capítulo I (secciones VI–VII) + Capítulo II…*, *Capítulo IV — Secciones III, IV y V*) | Se muestra el descriptor de la fuente. No se inventa un título. Se requiere un título conceptual en la fuente, si la dirección lo estima necesario. |
| E-4 | Herramientas numeradas después de la evaluación | Disforia S03, S07, S08, S12, S13, S14 y S16 | Se presentan antes de la autoevaluación (terminal, según el apartado III). Se informa por si la numeración documental debe ajustarse. |
| E-5 | Numeración documental con huecos | Disociación S15 (01 → 04) | Se respeta; no se infieren recursos ausentes. |
| E-6 | Carpeta «Lecturas/» sin número | Disforia, 16 sesiones | Orden después de los recursos numerados, antes de la autoevaluación; coincide con su posición académica. |

## 9. Rendimiento

Para presentar el título del documento, `titleForResource` lee ahora el Markdown de todos los recursos que no son autoevaluaciones. Antes, algunos títulos se derivaban del nombre del archivo.

En el cotejo, las solicitudes simuladas a la API de contenidos pasaron de 994 a 1182 (+19 %) para las 48 sesiones y las tres presentaciones. Las lecturas siguen la caché de datos vigente de Next (sin cambios). Con el token de producción conviene observar el consumo de cuota de la API de GitHub (pendiente de la §11).

## 10. Pruebas y resultados

Todas las pruebas usan el simulador de Supabase y el de fuentes académicas, con cuentas, programas y Markdown ficticios. No se ejecutó nada contra producción. La configuración del servicio real (`playwright.servicio-real.config.ts`) **no se ejecutó**.

| Ejecución | Resultado |
| --- | --- |
| `npx tsc --noEmit -p .` | Sin errores. |
| `next build` (producción) | Correcta. |
| `e2e/ac05-correctiva.spec.ts` (10 pruebas) en Chromium 1440, WebKit iPhone 390 y Firefox 1280 | 27 de 27 aprobadas antes de añadir la prueba AC05-05, que luego se aprobó en Chromium; en los 11 proyectos, dentro de la batería completa. |
| Formación y O-03-04 (`fase05-formacion.spec.ts` y `o-03-04-acceso.spec.ts`), 11 proyectos | 473 de 473 aprobadas (7,3 min). |
| AC05-01, prueba del resumen ×5, 11 proyectos | 55 de 55 aprobadas. |
| **Batería completa, 11 proyectos** (árbol de `38896e1`) | **1853 aprobadas, 0 fallidas, 270 omitidas** (2123 pruebas; 28,5 min). La prueba de AC05-01 se aprobó en los 11 proyectos dentro de la batería. |
| Capturas complementarias (`CAPTURAS=05-AC01`) | 6 aprobadas (16 omitidas: viewports sin capturas); 21 imágenes. |

**Cobertura:** se conserva la cobertura anterior; ninguna prueba se eliminó ni se debilitó.
- `e2e/ac05-correctiva.spec.ts` añade 10 pruebas por proyecto (110).
- `e2e/fase04-portal.spec.ts` sólo cambia en la prueba de AC05-01 (§2).
- `e2e/fixtures.ts` sólo cambia el límite justificado de `login()` y una ayuda de lectura de las consultas del simulador.

**Pruebas omitidas, por diseño:**
- las de capturas (fases 02 a 05 y esta ampliación), activadas sólo con `CAPTURAS=…`;
- las limitadas a ciertos proyectos (un solo viewport o motor).

Ninguna omisión oculta un fallo. Las 270 omisiones coinciden con las de la entrega de la fase 05. `e2e/capturas-ac05.spec.ts` se añadió después de iniciar la batería. Sin `CAPTURAS=05-AC01` se omite (22 pruebas más en ejecuciones posteriores) y no contiene aserciones de regresión.

## 11. Capturas complementarias

[`capturas-fase-05-ac01/`](./capturas-fase-05-ac01/): móvil 412, tableta 768 y escritorio 1440, sólo con cuentas y Markdown ficticios (D-03):

1. tarjetas de la sesión;
2. lectura neutral;
3. lectura externa recategorizada;
4. lectura propia;
5. herramienta antes de la autoevaluación;
6. autoevaluación con respuesta incompleta;
7. autoevaluación con registro sin confirmar.

Las capturas de la fase 05 (`capturas-fase-05/`) no se modificaron. Conservan su valor histórico, aunque algunas tarjetas del programa B usen hoy otro Markdown ficticio.

## 12. Pendientes reservados al servicio real

- Los de la §6 (definiciones, respuesta de `submit_assessment`, recursos no publicados, inscripciones, aislamiento de intentos y certificados, atomicidad del intento).
- Títulos y orden con el token de producción y el repositorio `diplomados` vigente. El cotejo usó una copia local de `a2bf09f`; cambios posteriores de la fuente requieren repetirlo con `scripts/cotejo-de-fuentes.mjs`.
- Consumo de cuota de la API de GitHub con las lecturas adicionales (§9).
- Se conservan los pendientes del informe 09 (§15), los de la fase 04 y D-AC01-01 a D-AC01-09.

Las pruebas aprobadas corresponden al simulador y no acreditan por sí mismas la configuración efectiva de Supabase.

## 13. Estado de las fases

| Fase | Estado |
| --- | --- |
| 01–04 | CERRADA_POSITIVA |
| 05 | **EN_REVISION — Ampliación correctiva 01** |
| 06–07 | BLOQUEADAS |
