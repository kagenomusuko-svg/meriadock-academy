# Fase 05 — Ampliación correctiva 02

- **Estado de la fase:** **EN_REVISION — Ampliación correctiva 02**. No se declara aprobada ni se cierra: queda pendiente de dictamen expreso de la dirección.
- **Instrucción:** «Dictamen de dirección — Fase 05 — Ampliación correctiva 02» (2026-12-18), apartados I a VI. Dictamen favorable con observaciones sobre la ampliación correctiva 01.
- **Fases 06 y 07:** BLOQUEADAS. No se inició trabajo de ninguna de las dos. El riesgo de consumo de GitHub (§6) sólo se registra como comprobación obligatoria de la fase 06; no hubo optimizaciones de arquitectura.
- **Rama:** `main`, sin ramas auxiliares ni pull requests. Antes de intervenir, `main` coincidía con `origin/main` (`de1c790`). Cada commit se publicó comprobando antes que `origin/main` seguía siendo antecesor de `HEAD` (sin force push).
- **Sin cambios en:**
  - Supabase: esquema, funciones, RPC (`submit_assessment` incluida), políticas RLS, middleware, migraciones y configuración; criterios de calificación y de aprobación. La aprobación no se recalcula en Academia;
  - `src/app/api/formation/assessment/route.ts` y `src/lib/content/*` (autenticación de GitHub, descubrimiento, repositorios de origen y extracción de títulos);
  - repositorios de consulta y Markdown originales: `diplomados` se consultó sólo en lectura (`a2bf09f`, sin cambios locales);
  - informes y capturas históricos (informes 09 y 10, `capturas-fase-05/`, `capturas-fase-05-ac01/`).
- No se operó contra producción ni contra Supabase real; `playwright.servicio-real.config.ts` **no se ejecutó**.

## 1. Commits de la entrega

| Commit | Contenido |
| --- | --- |
| `ad9cbfc` | Apartados I, II y III: validador de la retroalimentación parcial; historial frente a envío actual; regla general de control editorial y rutas internas; comprobaciones nuevas del cotejo y matriz regenerada; modos del simulador; Markdown ficticio; `e2e/ac05-correctiva-02.spec.ts`. |
| `5939001` | Ajuste tipográfico del resultado del envío: «Intento N» y «Z %» no se separan al final de línea (visto en las capturas a 412 px); especificación y capturas complementarias `CAPTURAS=05-AC02`. |
| (commit documental) | Este informe, mapa rector, riesgos y README. |

## 2. Apartado I · Integridad de la retroalimentación parcial

### 2.1. Defecto

El validador compartido (`comprobarResultado`, `src/lib/formation/calificacion.ts`) sólo exigía la coincidencia del recuento de aciertos cuando la retroalimentación era completa. Una retroalimentación parcial podía informar más aciertos que `correct_count`, o más errores que las respuestas no acertadas, y presentarse como resultado comprobado.

### 2.2. Corrección

Con cualquier retroalimentación (parcial o completa) se comprueban simultáneamente:

- aciertos informados ≤ `correct_count`;
- errores informados ≤ `total_questions − correct_count`;
- con retroalimentación completa, además, aciertos informados = `correct_count` (comprobación anterior).

Se conservan todas las comprobaciones anteriores: campos indispensables, tipos, rangos, preguntas presentadas, identificadores duplicados y longitud. Cualquier contradicción produce **«resultado no comprobable»**: sin calificación, sin «no aprobada» y con registro incierto, de modo que se actualiza el historial.

El mismo validador lo usan la ruta y el formulario, así que la corrección rige en ambos.

No cambian los criterios de calificación, `submit_assessment`, la RPC, el esquema ni la RLS. `passed` se sigue tomando del servicio, sin recalcular la aprobación.

### 2.3. Pruebas

En `e2e/ac05-correctiva-02.spec.ts`, el validador se prueba directamente, sin página:

| Caso | Resultado esperado |
| --- | --- |
| Parcial válida (4 preguntas, 2 correctas; 1 acierto + 1 error; 2 aciertos + 1 error), vacía y completa coherente | Válido |
| Exceso de aciertos (1 correcta; 2 aciertos informados) | No comprobable (`feedback`) |
| Exceso de errores (3 correctas de 4; 2 errores informados) | No comprobable (`feedback`) |
| Completa contradictoria (2 preguntas, 1 correcta; 2 aciertos, o 2 errores) | No comprobable |
| Comprobaciones anteriores (sin datos, tipo de `passed`, `correct_count` fuera de rango, duplicados, preguntas distintas de las presentadas) | Sin cambio |

La prueba por la ruta usa modos nuevos del simulador (`e2e/mock-supabase.mjs`):

- `retro-parcial` devuelve sólo la primera retroalimentación de un resultado coherente: se presenta el resultado («2 de 2 respuestas correctas · 100 %»);
- `retro-exceso-aciertos` y `retro-exceso-errores` producen 502 `resultado-no-comprobable` con registro incierto: sin resultado ni «no aprobada», y el historial se actualiza.

## 3. Apartado II · Historial frente a envío actual

### 3.1. Defecto

Con un intento anterior aprobado, un envío nuevo incompleto, inconsistente o incierto mostraba a la vez:

- «Estado: Aprobada» en el encabezado (derivado del historial);
- el aviso de fallo del envío;
- un historial donde no se distinguía qué intento correspondía al envío.

No era inequívoco a qué intento pertenecía cada estado.

### 3.2. Corrección

Sin cambios de componentes, colores ni composición aprobada.

| Elemento | Antes | Ahora |
| --- | --- | --- |
| Mosaico del encabezado | «Estado: Aprobada / Pendiente» | **«Estado en el historial»: Aprobada / Pendiente** |
| Resultado comprobado del formulario | «Intento N» | **«Resultado de este envío · Intento N»** |
| Aviso de fallo | Mensaje | Primera línea **«Este envío: …»** con su desenlace: respuesta incompleta, resultado no comprobable, registro sin confirmar, sin comunicación con el servicio, sesión no válida o intento no registrado. Mensaje. Cuando el intento pudo registrarse: «El estado del encabezado y el historial de intentos proceden de los intentos registrados; no son el resultado de este envío.» |
| Historial | Lista de intentos | Subtítulo: «Intentos registrados por el servicio. El estado de la autoevaluación en el encabezado se deriva de este historial.» Con resultado comprobado, el intento del envío se marca con la etiqueta «Este envío» (`aria-current="true"`). Sin resultado comprobable y con registro posible, una nota indica que ningún intento de la lista se identifica como ese envío. Si llegó a registrarse, figura con el resultado que registró el servicio. |

Implementación:

- el estado del envío actual se comparte entre el formulario y el historial mediante un contexto de cliente (`src/components/formation/SeguimientoDelIntento.tsx`);
- el historial se sigue obteniendo en el servidor, con los mismos datos, y se actualiza tras un registro incierto (`router.refresh()`);
- cambiar una respuesta o iniciar otro envío borra la identificación del envío anterior;
- **no hay reenvíos automáticos:** cada envío es una acción expresa;
- un fallo previo a la calificación (registro «no registrado») no muestra la nota del historial ni la advertencia del encabezado, porque no hay intento que buscar.

### 3.3. Pruebas

Recorrido con cuenta dinámica en el programa breve ficticio:

1. Intento 1, válido y aprobado: «Resultado de este envío · Intento 1»; el intento 1 aparece marcado «Este envío»; el encabezado indica «Estado en el historial: Aprobada».
2. Envíos con respuesta incompleta, resultado inconsistente y respuesta sin código (registro sin confirmar). En cada uno:
   - «Este envío: …» con el desenlace correcto, más la advertencia sobre el origen del estado;
   - sin resultado;
   - el encabezado sigue «Aprobada»;
   - el historial muestra el nuevo intento, con la nota y sin ningún intento marcado;
   - el número de solicitudes coincide con el de envíos (sin reenvío).
3. Nuevo envío válido: se marca su intento, sólo uno, y la nota desaparece.
4. Fallo previo a la calificación (`no-disponible`): «Este envío: intento no registrado.», sin advertencia ni nota.

## 4. Apartado III · Control editorial y rutas internas del corpus (E-1)

### 4.1. Regla general

`ocultarControlEditorial` (`src/lib/formation/presentacion.ts`) es el último paso de la preparación de cada recurso de sesión y de presentación. No hay excepciones por nombre de archivo. Opera sobre bloques Markdown; el código cercado nunca se toca.

1. **Sección de control editorial.** Se oculta entera, hasta el siguiente encabezado de igual o mayor nivel, toda sección cuyo encabezado declare «control editorial».
2. **Párrafo de control editorial.** Se oculta el párrafo cuyo rótulo en negrita declare «control editorial» (p. ej. «**Fuente de control editorial:** …»).
3. **Rutas internas.** Se retiran del texto, junto con su conector («, …», «de …», «en …»), las rutas internas, tanto en código como sueltas:
   - `Paradigma/…`;
   - cualquier ruta que contenga `corpus/`, incluidas `corpus/libros/` y `corpus/fuentes/`;
   - rutas con carpetas que terminan en `.md`.
   
   Las URL no se tocan.
4. **Párrafo vacío.** Si un párrafo queda vacío, o sólo con su rótulo, se oculta.
5. **Introducción huérfana.** Se oculta el párrafo terminado en «:» que introducía sólo lo retirado (p. ej. «Corpus doctrinal del proyecto:»).
6. **Encabezado sin contenido.** Se oculta un encabezado cuya sección tenía contenido y quedó sin contenido visible (p. ej. «## Fuente»). Las secciones vacías en la fuente se conservan. Se recortan los separadores y líneas en blanco sobrantes al final.

Se conservan expresamente:

- el contenido doctrinal;
- las referencias bibliográficas (p. ej. «Fuente del texto: *El dilema de Aquiles*, Capítulo…»);
- las notas académicas y editoriales (la «Nota editorial» sólo pierde la ruta);
- los enlaces pertinentes, incluido el enlace de acceso `https://github.com/kagenomusuko-svg/Paradigma/tree/main/corpus` de las instrucciones de lectura;
- las consignas de lectura, incluidas las secciones «Pasajes de control» y «Precisión editorial de la sesión», que son contenido de lectura y no control editorial.

### 4.2. Verificación sobre los 574 Markdown de `diplomados`

Se aplicó la regla a los 574 Markdown versionados de `diplomados` (`a2bf09f`), comparando línea a línea. **Cambian exactamente 7 archivos**, las 7 lecturas del *Telar* señaladas en E-1. Ningún otro archivo cambia.

| Lectura (autodeterminación causal) | Antes | Después |
| --- | --- | --- |
| S01 · `01_Telar_Presentacion.md` | «**Fuente del texto:** corpus del proyecto *Paradigma*, `corpus/libros/telar-de-las-moiras/01-presentacion.md`.» | «**Fuente del texto:** corpus del proyecto *Paradigma*.» |
| S04 · `01_Telar_Capitulo03.md` | Nota editorial terminada en «…prevalece la fuente canónica de `Paradigma/corpus/fuentes/`.» | Nota editorial conservada: «…prevalece la fuente canónica.» |
| S08 · `01_Telar_Capitulo06_…` | Sección «## Control editorial» con la fuente de control y la ruta | Sección oculta |
| S09 · `01_Telar_Capitulo07_…` | Sección «## Control editorial» | Sección oculta |
| S11 · `01_Telar_Capitulo08_ApartadosI_VII.md` | Sección «## Control editorial» | Sección oculta |
| S12 · `01_Telar_Capitulo08_ApartadosVIII_XIV.md` | «**Fuente de control editorial:** `Paradigma/corpus/…`» | Línea oculta; se conservan «Pasajes de control» y «Precisión editorial de la sesión» |
| S13 · `01_Telar_Capitulo09_ApartadosI_VII.md` | «## Fuente / Corpus doctrinal del proyecto: / `Paradigma/corpus/…`» | Sección oculta |

**Estructuras equivalentes identificadas en el cotejo:**
- `Paradigma/corpus/libros/…`, `corpus/libros/…` y `Paradigma/corpus/fuentes/` aparecen en las 7 lecturas, y la regla cubre las tres.
- Las únicas otras rutas en código de la fuente (`autodeterminacion-causal/`, `kagenomusuko-svg/…`) están en los `README.md` del repositorio y del diplomado. Esos archivos están fuera de los directorios de sesión y de presentación: Academia no los presenta.

Los repositorios originales no se modificaron.

### 4.3. Cotejo repetido de las 48 sesiones

Se repitió el cotejo (`scripts/cotejo-de-fuentes.mjs`) con dos comprobaciones nuevas:
- ruta técnica: también `Paradigma/…` y rutas `corpus/` sueltas;
- control editorial visible.

| Código | Incidencias |
| --- | --- |
| `de1c790` (ampliación correctiva 01), con las comprobaciones nuevas | `ruta-tecnica-en-el-texto`: 7; `control-editorial-visible`: 4 |
| Esta entrega | **Ninguna.** 48 sesiones, 548 recursos, 1182 solicitudes simuladas |

La [matriz de cotejo](./ampliacion-correctiva-01-fase-05/MATRIZ_DE_COTEJO_DIPLOMADOS.md) se regeneró:
- la comprobación 10 incluye ahora rutas técnicas y control editorial visible;
- no queda ninguna marca ✘ ni E-1;
- se añadió, por programa, el recuento de carpetas de lecturas numeradas y sin número, y las sesiones sin carpeta (§5).

### 4.4. Prueba con Markdown ficticio

`e2e/contenido-simulado/programa-b/Sesion_01_Primera/Lecturas/03_Propia_AccesoPrevio.md` reproduce las estructuras con textos ficticios:
- enlace de acceso;
- nota editorial con ruta;
- «Pasajes de control»;
- «Fuente de control editorial»;
- «Notas del capítulo» con referencia;
- «Fuente del texto» con ruta;
- «## Fuente / Corpus doctrinal…»;
- separador y «## Control editorial».

La prueba e2e comprueba que:
- desaparecen el marcador de control editorial, «Control editorial», `corpus/`, `Paradigma/`, las rutas `.md` y el encabezado «Fuente» vacío;
- se conservan la nota editorial, los pasajes, la referencia bibliográfica, «Fuente del texto» (sin ruta), el enlace y sus encabezados.

## 5. Apartado IV · Criterios autorizados (E-2 a E-6) y rectificación de E-6

Se aplican los criterios autorizados; no hubo cambios de código para ellos, porque coinciden con la presentación vigente:

| Excepción | Criterio autorizado | Aplicación |
| --- | --- | --- |
| E-2 | Presentación neutral cuando no consta la autoría | Título conceptual sin atribución; no se infiere el autor de otros archivos |
| E-3 | Descriptores bibliográficos cuando no existe título conceptual | Se muestra el descriptor de la fuente; no se inventan títulos |
| E-4 | Herramientas antes de la autoevaluación terminal | Las herramientas numeradas después de la evaluación se presentan antes de ella |
| E-5 | Conservar los huecos de numeración originales | Sin inferir recursos ausentes (disociación S15: 01 → 04) |
| E-6 | Conservar el criterio de presentación de las carpetas de lecturas sin número | Después de los recursos numerados y antes de la autoevaluación |

**Rectificación del inventario de E-6.** El informe 10 (§8) decía «Disforia, 16 sesiones»; es inexacto. El informe 10 se conserva como evidencia histórica y se rectifica aquí.

Recuento verificado documentalmente sobre `diplomados` (`a2bf09f`), con `git ls-files`:

- **Disforia de la identidad:** 15 carpetas `Lecturas/` sin numerar, en las sesiones S01–S09 y S11–S16, con 3 archivos cada una (45 archivos).
- La **sesión 10** («Síntesis intermedia, pausa filosófica») no tiene carpeta de lecturas. Contiene el archivo `06_Lecturas_de_relectura.md`, que se presenta en su posición numerada.

La matriz regenerada registra el recuento por programa:

| Programa | Carpetas de lecturas | Sesiones sin carpeta |
| --- | --- | --- |
| Autodeterminación causal | 14 numeradas | S10 y S16 |
| Disforia de la identidad | 15 sin número | S10 |
| Disociación del ego | 14 numeradas | S10 y S16 |

## 6. Apartado V · Riesgo de consumo de la API de GitHub

Documentación del aumento (cotejo de 48 sesiones y 3 presentaciones, con el simulador de fuentes):

| Código | Solicitudes simuladas a la API de contenidos |
| --- | --- |
| `1afbfab` (antes de la ampliación correctiva 01) | 994 |
| `de1c790` (ampliación correctiva 01) y esta entrega | 1182 (+188; +19 %) |

**Causa.** Para presentar el título académico del documento, `titleForResource` lee el Markdown de todos los recursos que no son autoevaluaciones; antes, algunos títulos se derivaban del nombre del archivo.

Esta ampliación no añade solicitudes: la regla del apartado III opera sobre el Markdown ya leído.

Se registra como **comprobación obligatoria de la fase 06**, sin iniciarla y sin optimizaciones de arquitectura en esta entrega. Hay que medir el consumo de solicitudes y de cuota con el token de producción:
- con **caché fría**;
- con **caché caliente**;
- en **navegación ordinaria** (catálogo, programa, sesión, lectura y autoevaluación);
- con **concurrencia** de varias personas.

Véanse `00_MAPA_RECTOR.md` (fase 06) y `04_RIESGOS_Y_DECISIONES.md` (RG-24).

## 7. Apartado VI · Pruebas y resultados

Todas las pruebas usan el simulador de Supabase y el de fuentes académicas, con cuentas, programas y Markdown ficticios.

| Ejecución | Resultado |
| --- | --- |
| `npx tsc --noEmit -p .` | Sin errores. |
| `next build` (producción) | Correcta. |
| `e2e/ac05-correctiva-02.spec.ts` (9 pruebas), Chromium 1440 | 9 de 9 aprobadas. |
| Especificaciones específicas en los 11 proyectos: `ac05-correctiva-02`, `ac05-correctiva` (AC01) y `fase05-formacion`; árbol de `ad9cbfc` | **528 aprobadas, 0 fallidas, 66 omitidas** (594 pruebas; 8,0 min). |
| `ac05-correctiva-02` y capturas tras el ajuste tipográfico (móvil 412, tableta 768, escritorio 1440) | 33 de 33 aprobadas. |
| Batería completa, 11 proyectos, 1.ª ejecución (árbol final) | Interrumpida por un reinicio del contenedor en la prueba 2258 de 2266, sin resumen. Hasta ese punto, una sola prueba fallida: `fase04-portal.spec.ts:454`, en WebKit iPhone 390 (§7.1). |
| **Batería completa, 11 proyectos, 2.ª ejecución** (árbol final) | **1951 aprobadas, 1 fallida, 314 omitidas** (2266 pruebas; 28,5 min). Fallida: `fase05-formacion.spec.ts:581`, en WebKit iPad 1024 (§7.1). |
| Capturas complementarias (`CAPTURAS=05-AC02`) | 6 aprobadas; 15 imágenes. |

### 7.1. Fallos intermitentes observados (ajenos a esta ampliación)

Las dos baterías completas mostraron, cada una, un fallo distinto. Ambos son intermitentes, de WebKit y bajo carga (4 trabajadores). Ninguno se reprodujo de forma aislada. Ninguno toca código modificado en esta ampliación: los cambios de `src/` desde `de1c790` se limitan a la autoevaluación (página, formulario y seguimiento del intento), al validador y a la preparación de recursos.

| Prueba | Proyecto | Síntoma | Reproducción | Último cambio del código implicado |
| --- | --- | --- | --- | --- |
| `fase04-portal.spec.ts:454` («edición sin filas afectadas: no se afirma el guardado») | WebKit iPhone 390 | El clic en «Guardar cambios» no produce el envío: formulario abierto, sin aviso ni estado «Guardando…» | 1 fallo en 10 repeticiones de las pruebas del perfil con carga paralela; 30 de 30 aprobadas aislada | Perfil y prueba sin cambios desde la fase 04 y `38896e1` |
| `fase05-formacion.spec.ts:581` («sin sesión: todas las rutas de Formación llevan al acceso») | WebKit iPad 1024 | En la primera ruta (`formacion`, catálogo), la redirección al acceso no concluye en 5 s; la página muestra el marco con el contenido vacío | 20 de 20 aprobadas aislada | Catálogo sin cambios desde `0f720c3` (fase 05); `middleware` sin cambios |

En la batería completa de la ampliación correctiva 01 (`38896e1`), ambas pruebas se aprobaron en los 11 proyectos.

Las pruebas **no se modificaron**: ampliar sus límites o alterar sus exigencias excede el alcance autorizado y podría debilitarlas. Se registran como observación para el dictamen y para la comprobación de estabilidad de la fase 06 (`04_RIESGOS_Y_DECISIONES.md`, RG-26).

**Cobertura.** Se conservan las exigencias de las pruebas existentes; ninguna prueba se eliminó ni se debilitó. Las pruebas anteriores que leían «Intento N» o el resultado siguen aprobándose con el nuevo antetítulo, que conserva ese texto.

Cambios en archivos de prueba existentes:
- `e2e/mock-supabase.mjs`: tres modos nuevos;
- `03_Propia_AccesoPrevio.md`: contenido añadido al final (ficticio). Sus comprobaciones anteriores, título y encabezado de la lectura propia, siguen vigentes.

**Pruebas omitidas, por diseño:**
- las de capturas, que se activan sólo con `CAPTURAS=…`;
- las limitadas a ciertos proyectos.

Las 314 omisiones se desglosan así:
- 270 de la batería de la ampliación correctiva 01;
- 22 de `capturas-ac05.spec.ts`, añadida después de iniciar aquella batería;
- 22 de `capturas-ac05-02.spec.ts`.

El total de aprobadas y fallidas (1952) equivale a las 1853 de la ampliación correctiva 01 más las 99 nuevas (9 pruebas × 11 proyectos). Ninguna omisión oculta un fallo.

## 8. Capturas complementarias

[`capturas-fase-05-ac02/`](./capturas-fase-05-ac02/): móvil 412, tableta 768 y escritorio 1440, con cuentas, datos y Markdown ficticios (D-03):

1. historial aprobado y envío actual con respuesta incompleta;
2. historial aprobado y envío actual con registro sin confirmar;
3. retroalimentación parcial contradictoria (resultado no comprobable);
4. envío válido identificado en el historial («Este envío»);
5. lectura con el control editorial y las rutas internas ocultos.

Las capturas de `capturas-fase-05/` y `capturas-fase-05-ac01/` no se modificaron.

## 9. Pendientes reservados al servicio real

- Se conservan los del informe 10 (§6 y §12), los del informe 09 (§15), los de la fase 04 y D-AC01-01 a D-AC01-09.
- La comprobación de consumo de GitHub (§6) pasa a ser obligatoria en la fase 06.
- La forma efectiva de la retroalimentación de `submit_assessment` (completa o parcial) se comprobará con el servicio real. El validador acepta ambas sólo si son coherentes.

Las pruebas aprobadas corresponden al simulador y no acreditan por sí mismas la configuración efectiva de Supabase.

## 10. Estado de las fases

| Fase | Estado |
| --- | --- |
| 01–04 | CERRADA_POSITIVA |
| 05 | **EN_REVISION — Ampliación correctiva 02**, pendiente de dictamen expreso de la dirección |
| 06–07 | BLOQUEADAS |
