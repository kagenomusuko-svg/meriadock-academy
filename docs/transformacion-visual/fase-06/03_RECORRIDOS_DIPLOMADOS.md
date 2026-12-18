# Fase 06 — Recorridos académicos de los tres diplomados (apartado V)

- **Instrucción:** apartado V, «Recorridos académicos completos».
- **Código validado:** `main` en `a173b36`, compilación de producción local (`ACADEMIA_SISTEMA_VISUAL=1`).
- **Datos:**
  - **Contenido académico real**: la copia local del repositorio de consulta `kagenomusuko-svg/diplomados`, servida por el simulador de GitHub sin modificarla (`GITHUB_SIMULADO_DIPLOMADOS`).
  - **Registro académico ficticio** en el Supabase simulado (`MOCK_DIPLOMADOS_COTEJO`):
    - 3 programas «Diplomado de prueba N (…)» con 16 sesiones cada uno, derivados del cotejo de fuentes (48 sesiones, 548 recursos, 1182 solicitudes, 0 incidencias);
    - cuentas creadas en el propio recorrido.
- **Medio:** `e2e/f06-recorridos-diplomados.spec.ts`. Se activa con `RECORRIDOS=1`; no forma parte de la regresión ordinaria.
- **Proyectos:** `escritorio-1440` (Chromium), `movil-360` (Chromium) y `webkit-iphone-390` (WebKit): 3 diplomados × 3 proyectos = **9 recorridos completos**.
- **Resultado:**
  - Los 9 recorridos completan las 16 sesiones, la acreditación, el certificado y la verificación.
  - Se visitaron **1500 recursos** (500 por proyecto) sin error de estado, título ausente, alerta ni valor crudo.
  - **0 fugas** de claves o explicaciones evaluativas en las respuestas al navegador.
  - La separación entre usuarios ficticios es conforme en los 9.
  - **5 pruebas aprobadas, 4 fallidas.** Las cuatro fallas son aserciones blandas de desbordamiento horizontal: **V-10**, 3 recursos de los 500 a 360 y 390 px.
  - Hallazgo adicional **V-11**: la verificación pública `/verificar/[token]` muestra «Carga académica … horas» sin cifra cuando el certificado no la trae.
  - Nada se corrigió.

## 1. Límites de lo que se comprueba

**Lo que sí se comprueba.** La mecánica académica de la interfaz con el contenido real:
- navegación, lectura, registro del recorrido, autoevaluación, historial;
- persistencia, acreditación, certificado y verificación;
- separación entre cuentas;
- confidencialidad de las claves en lo que llega al navegador.

**Lo que no se comprueba**, porque depende del Supabase real (`05_SERVICIOS_REALES.md`, DR-01 a DR-08):

| Aspecto | Por qué no se comprueba |
| --- | --- |
| Calificación real | Las claves del simulador son ficticias: la opción `a` en todos los reactivos y un criterio de aprobación del 80 %. No guardan relación con `private.assessment_answer_keys` ni con las condiciones de avance de los Markdown. Se declaran ficticias en `e2e/mock-datos.mjs`. |
| RPC reales | `private.issue_certificate`, el registro de avance y el cálculo de acreditación. |
| RLS real | La separación entre usuarios se comprueba sobre el simulador, que filtra por usuario de forma análoga, pero no sustituye la prueba de las políticas reales (protocolo, condición obligatoria del mapa rector). |
| Datos institucionales | Horas, fechas y convocatorias: no se inventan. El simulador deja `academic_hours` en `null`. |

## 2. Pasos de cada recorrido

| # | Paso | Comprobación |
| --- | --- | --- |
| 1 | Alta de una cuenta ficticia nueva | Llega a `/dashboard?registro=1` con sesión |
| 2 | Catálogo y programa | El diplomado figura en `/formacion`. El programa muestra la Presentación (recursos contados) y lista las 16 sesiones **sin enlace** antes de la inscripción |
| 3 | Inscripción | «Iniciar programa» → «Seguimiento académico del programa». Las 16 sesiones pasan a ser enlaces |
| 4 | Sesión (×16) | Recursos visibles = recursos visibles del cotejo |
| 5 | Lecturas, actividades y herramientas (todos los recursos) | Estado 200, h1 visible, sin alerta, sin valor crudo, sin desbordamiento horizontal |
| 6 | Registro del recorrido (×16) | «Recorrido de la sesión registrado» |
| 7 | Autoevaluación (×16) | Sesión 1: intento fallido (todas `b`) con «Todavía no se alcanza el criterio de aprobación», luego intento aprobado. Sesiones 2–16: intento aprobado |
| 8 | Historial de intentos | La sección de intentos muestra el número del intento recién enviado |
| 9 | Persistencia | Tras recargar el programa: «1 de 16 sesiones completadas» tras la sesión 1 y «8 de 16» tras la sesión 8 |
| 10 | Acreditación | «Acreditado» en el encabezado del programa; «16 de 16 sesiones completadas» |
| 11 | Certificado y verificación | Pestaña Certificado → «Ver y descargar certificado» → documento con el título del programa → `/verificar/<token>` con «Certificado válido» |
| 12 | Resumen académico | El diplomado figura en `/dashboard` |
| 13 | Separación de datos | Otra cuenta (la estudiante ficticia del simulador) en otro contexto del navegador: ve «Iniciar programa», no ve «Acreditado», no ve el diplomado en su resumen ni la sección de intentos de la sesión 1 |
| 14 | Confidencialidad evaluativa (durante todo el recorrido) | Ninguna respuesta HTML, RSC, JSON o JavaScript del servidor contiene «Respuesta correcta:», «**Respuesta correcta» ni «Justificación:» |

**Evidencias.** Cada recorrido escribe un JSON con estructura, recuentos y estados, sin texto académico ni reactivos.
- Los JSON y las capturas de error no se versionan: contienen o muestran contenido académico real (D-03 y la confidencialidad de los contenidos).
- La tabla de §3 resume los JSON.

## 3. Resultados

| Diplomado | Proyecto | Sesiones | Recursos de sesión visitados / esperados | Recursos de Presentación | Reactivos | Intentos (aprobados) | Acreditación y certificado | Verificación | Separación | Fugas | Incidencias |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| autodeterminacion-causal | escritorio-1440 | 16 | 171 / 171 | 12 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 0 |
| autodeterminacion-causal | movil-360 | 16 | 171 / 171 | 12 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 2 (V-10) |
| autodeterminacion-causal | webkit-iphone-390 | 16 | 171 / 171 | 12 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 2 (V-10) |
| disforia-de-la-identidad | escritorio-1440 | 16 | 166 / 166 | 4 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 0 |
| disforia-de-la-identidad | movil-360 | 16 | 166 / 166 | 4 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 0 |
| disforia-de-la-identidad | webkit-iphone-390 | 16 | 166 / 166 | 4 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 0 |
| disociacion-del-ego | escritorio-1440 | 16 | 163 / 163 | 4 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 0 |
| disociacion-del-ego | movil-360 | 16 | 163 / 163 | 4 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 1 (V-10) |
| disociacion-del-ego | webkit-iphone-390 | 16 | 163 / 163 | 4 | 80 | 17 (16) | conforme | válido, sin cifra de horas | conforme | 0 | 1 (V-10) |

**Totales.**
- 144 sesiones recorridas y 1500 recursos de sesión visitados (500 por proyecto).
- 153 intentos de autoevaluación: 144 aprobados y 9 fallidos deliberados, uno por recorrido.
- 9 certificados emitidos en el simulador y verificados.

**Ejecución.** 9 pruebas con 4 procesos en 12,0 min, contra los servidores locales.

| Resultado | Pruebas |
| --- | --- |
| Aprobadas | 5: los tres diplomados en escritorio-1440, y disforia-de-la-identidad en movil-360 y en webkit-iphone-390 |
| Fallidas | 4: autodeterminacion-causal y disociacion-del-ego, en movil-360 y en webkit-iphone-390 |

Las cuatro fallidas lo son sólo por las aserciones blandas de V-10. En ellas todos los pasos posteriores se ejecutaron y resultaron conformes, como prueba el JSON, que se escribe al final del recorrido.

**Intermitencias.** No hubo. Ninguna prueba requirió repetición.

## 4. Hallazgos

### V-10 — Desbordamiento horizontal de tres recursos reales en pantallas estrechas

| Recurso | 360 px | 390 px (WebKit) | Elemento causante |
| --- | --- | --- | --- |
| autodeterminacion-causal, sesión 3, lectura de Locke | 73 px | 42 px | Tabla Markdown sin contenedor con desplazamiento propio |
| autodeterminacion-causal, sesión 5, lectura de Rousseau | 62 px | 32 px | Cadena de unos 50 caracteres sin punto de corte, dentro de un elemento de lista con enlace |
| disociacion-del-ego, sesión 10, actividad 1 | 95 px | 65 px | Palabra de unos 56 caracteres en un párrafo |

- **Alcance:** 3 de 500 recursos, sólo en móvil. A 1440 px no se desborda ninguno.
- **Por qué el barrido integral no lo detectó.** El barrido (apartado IV) usa Markdown ficticio, sin tablas anchas ni cadenas largas, por eso no lo detectó.
- **Origen:** el estilo de lectura (`MarkdownArticle` y las reglas de prosa de `globals.css`) no envuelve las tablas en un contenedor desplazable ni permite cortar palabras largas (`overflow-wrap`).
- **Remedio propuesto** (requiere autorización): ajustar el estilo de lectura.
  - Contenedor `overflow-x: auto` para tablas.
  - `overflow-wrap: anywhere` en la prosa.
  - **No** se modifican los Markdown de origen: está prohibido reescribirlos para resolver la presentación.

### V-11 — Verificación pública sin cifra de horas

- **Síntoma.** `/verificar/[token]` (`src/app/verificar/[token]/page.tsx:70`) presenta `{certificate.academic_hours} horas` sin comprobar el valor. Con `academic_hours` nulo, la fila dice «Carga académica» y «horas», sin número.
- **El mismo dato en las otras dos vistas:**

| Vista | Archivo | Tratamiento del valor nulo |
| --- | --- | --- |
| `/verificar-certificado/[token]` | `src/app/verificar-certificado/[token]/page.tsx:41` | Omite la fila si el valor no es positivo |
| Documento del certificado | `src/app/certificado/[token]/page.tsx:111` | Muestra `academic_hours \|\| 120`: un valor por omisión de 120 horas, ya señalado en V-06 |

- **Origen:** la expresión procede de `01bee25` (anterior a la transformación) y la fase 03 (`7ab55e0`) la conservó al rehacer la página.
- **Alcance:** se manifiesta en los 9 recorridos porque el simulador no inventa horas. En producción depende de que `private.issue_certificate` copie al certificado las horas del programa. No se ha podido comprobar (DR-01).
- **Las vistas discrepan entre sí.** Un mismo certificado sin horas aparecería:
  - con 120 horas en el documento;
  - sin la fila en `/verificar-certificado`;
  - con «horas» sin cifra en `/verificar`.
- **Remedio propuesto** (requiere autorización):
  - adoptar en `/verificar/[token]` la guarda de `/verificar-certificado`;
  - decidir por dictamen el valor por omisión del documento (V-06).

### Observaciones conformes

- **Confidencialidad evaluativa.** En ningún recorrido llegó al navegador una marca de clave o de justificación de los Markdown. Esto vale para los 9 recorridos y para cada página de recurso, sesión, evaluación, envío y certificado.
- **Recursos visibles.** El recuento coincide con el cotejo en las 144 sesiones recorridas. En el cotejo, «Condición de avance» y las evaluaciones se excluyen de la lista de recursos.
- **Inscripción.** Antes de inscribirse, las sesiones no son accesibles desde el programa.
- **Separación.** La segunda cuenta no hereda inscripción, avance, intentos, acreditación ni certificado de la primera.

## 5. Consumo de contenidos durante los recorridos

El simulador de GitHub registró cada solicitud que llegó a él, es decir, cada fallo de la caché de datos de Next.js. El análisis completo está en `04_CONSUMO_GITHUB.md`.

| Dato | Valor |
| --- | --- |
| Solicitudes, 9 recorridos, unos 22 min | 1271 (todas 200) |
| Rutas distintas | 662 |
| Máximo de repeticiones de una misma ruta | 4 |
| autodeterminacion-causal | 486 solicitudes |
| disociacion-del-ego | 438 solicitudes |
| disforia-de-la-identidad | 347 solicitudes |

Las repeticiones corresponden a la revalidación de 300 s.

## 6. Reproducción

1. Cotejo:
   ```bash
   node --experimental-strip-types --no-warnings --import ./scripts/registro-de-cotejo.mjs scripts/cotejo-de-fuentes.mjs <copia-de-diplomados> <cotejo.json>
   ```
2. Servidores:
   - simulador de Supabase con `MOCK_DIPLOMADOS_COTEJO=<cotejo.json>`;
   - `next start` con `NODE_OPTIONS=--require e2e/github-simulado.cjs` y `GITHUB_SIMULADO_DIPLOMADOS=<copia-de-diplomados>`;
   - opcionalmente `GITHUB_SIMULADO_REGISTRO=<registro.jsonl>`.
3. Pruebas:
   ```bash
   RECORRIDOS=1 MOCK_DIPLOMADOS_COTEJO=<cotejo.json> RECORRIDOS_DIR=<dir> E2E_SKIP_BUILD=1 npx playwright test e2e/f06-recorridos-diplomados.spec.ts --project=escritorio-1440 --project=movil-360 --project=webkit-iphone-390 --trace off
   ```

Sin las variables, el simulador y las pruebas se comportan como antes: no se añaden programas y la especificación se omite.

## 7. Autorizaciones pendientes

| Asunto | Intervención | Ámbito |
| --- | --- | --- |
| V-10 | Contenedor desplazable para tablas y corte de palabras largas en el estilo de lectura | Formación (estilo de lectura), fase correctiva |
| V-11 | Guarda de horas en `/verificar/[token]`; dictamen sobre el valor por omisión del documento (V-06) | Verificación y certificado |
| Calificación, RPC y RLS reales | Ejecutar estos recorridos contra un Supabase aislado con el registro académico real | DR-01 a DR-08 (`05_SERVICIOS_REALES.md`) |
