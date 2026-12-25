# Convenciones de presentación de cursos en Academia Meriadock

Este documento fija los criterios de presentación y navegación que deben conservarse al incorporar nuevos cursos a Academia Meriadock. No define el contenido académico ni impone una anatomía única a todas las sesiones: su función es evitar que la interfaz exponga estructura técnica, metadatos editoriales o nombres de archivo que estorben la experiencia de estudio.

## Principio general

El estudiante debe ver **contenido académico, no la estructura interna del repositorio**.

La interfaz debe sentirse como un recorrido de estudio continuo, limpio e institucional. Los nombres técnicos, numeraciones auxiliares y metadatos necesarios para organizar el contenido pueden permanecer en la fuente, pero no deben dominar la presentación.

Cuando exista una tensión entre preservar la fuente y limpiar la interfaz, se debe **preservar la fuente y resolver la presentación en Academia**.

## 1. La fuente académica no se reescribe para resolver problemas visuales

Los Markdown del repositorio de contenido son la fuente documental del curso. Encabezados estructurales, metadatos, numeraciones y nombres de archivo pueden ser útiles para edición, localización o procesamiento.

Por tanto:

- No borrar ni reescribir contenido fuente sólo para que la plataforma se vea mejor.
- Aplicar transformaciones de presentación en la capa de Academia.
- Mantener en la fuente los datos que Academia necesite para identificar autor, obra, sesión, selección u orden.
- La interfaz puede ocultar esos datos cuando ya no aporten nada al estudiante.

## 2. Los títulos visibles deben ser semánticos

Las tarjetas y encabezados visibles deben usar el nombre real del contenido, no su etiqueta técnica.

Ejemplos:

- `Bloque 1 · La pregunta que no sabemos habitar` → **La pregunta que no sabemos habitar**
- `Actividad 1 · Reflexión personal` → **Reflexión personal**
- `04_Bloque_1.md` nunca debe aparecer como título visible.
- Los guiones bajos, prefijos numéricos, nombres de archivo y capitalización técnica no deben trasladarse a la interfaz.

La numeración puede seguir existiendo para ordenar recursos, pero no debe sustituir al nombre authored del recurso.

## 3. No repetir la identidad de la sesión dentro de cada recurso

El encabezado estructural de la forma:

`# Sesión N · Nombre de la sesión`

puede permanecer en el Markdown como identidad documental, pero no debe repetirse visualmente dentro de cada página de recurso si la sesión ya está identificada por la navegación y el contexto del módulo.

La sesión se reconoce en el nivel del módulo; el recurso debe comenzar con su propio contenido.

## 4. Bloques y actividades

Los prefijos `Bloque N` y `Actividad N` son organizativos. En la vista del estudiante se debe conservar únicamente el título conceptual o académico.

Esto aplica tanto a:

- las tarjetas/listados dentro del módulo;
- el encabezado del recurso al abrirlo;
- los botones de navegación anterior/siguiente.

La interfaz debe decir qué es el contenido, no cuál era su posición técnica en el archivo.

### 4.1. Material y respuestas que se consultan después

En contenidos y actividades, las secciones finales `## Material que se abre después` y `## Respuesta comentada` (o `## Respuestas comentadas`) se muestran plegadas. Deben ir al final del recurso, con ese encabezado exacto; todo lo que las siga queda dentro de ellas. No son una clave de calificación: el texto viaja con la página.

## 5. Lecturas

Las lecturas requieren una presentación distinta según su procedencia.

### 5.1. Lecturas de autores externos

En tarjetas, navegación y títulos de interfaz, usar preferentemente:

**Nombre de la obra o ensayo · Autor**

Ejemplos:

- **La sociedad del cansancio · Byung-Chul Han**
- **Two Concepts of Liberty · Isaiah Berlin**
- **Ensayo sobre el entendimiento humano · John Locke**
- **Verdad y método · Hans-Georg Gadamer**

No añadir en el título visible capítulos, apartados, selecciones, ediciones, funciones doctrinales o descripciones largas cuando esos datos ya están disponibles dentro de la lectura.

### 5.2. Lecturas del corpus propio de Meriadock

Cuando la lectura provenga de una obra propia de Miguel Hilario Olvera Aguilar, mostrar únicamente el título de la sección, pasaje o núcleo leído.

Ejemplo:

`El telar de las Moiras · Capítulo I — Anestesia existencial y el ego como referencia`

se presenta como:

**Anestesia existencial y el ego como referencia**

No repetir el título del libro ni el número de capítulo en la interfaz cuando el nombre conceptual basta para identificar la lectura.

### 5.3. Encabezados y metadatos de lectura

No mostrar al estudiante bloques editoriales como:

- Sesión
- Estatuto / Estatus
- Tipo
- Autor
- Obra
- Edición de referencia
- Selección
- Versión
- Tramo sugerido
- Lectura requerida
- Tema de lectura
- Fuente
- Función

Tampoco mostrar encabezados genéricos como `Lectura N · Autor` si Academia ya puede construir un título académico limpio.

Esos datos pueden y deben permanecer en la fuente cuando sean útiles para organización, trazabilidad o extracción automática.

## 6. Navegación secuencial

Cada sesión debe permitir avanzar sin volver obligatoriamente al índice del módulo.

Al final de cada recurso deben existir controles visibles de:

- **Anterior**
- **Siguiente**

Los botones deben mostrar también el nombre real del recurso al que conducen.

El recorrido debe continuar hasta la autoevaluación. El último recurso académico de una sesión debe ofrecer **Siguiente → Autoevaluación de la sesión**, y la autoevaluación debe permitir volver al recurso anterior.

La navegación debe seguir el orden académico real de la sesión, no el orden alfabético de los títulos visibles.

## 7. Autoevaluación

La autoevaluación es parte del recorrido de la sesión, no un elemento aislado fuera de la navegación.

Debe ser alcanzable naturalmente desde el último recurso mediante el botón Siguiente. Cuando corresponda, la propia página de evaluación debe ofrecer navegación hacia atrás.

## 8. Trabajo privado

Los recursos de trabajo privado pueden aparecer dentro del recorrido cuando el curso los incluya, pero deben identificarse con claridad como **trabajo privado** y no confundirse con evidencia entregable o evaluable.

La interfaz debe explicar de forma breve que ese trabajo no se entrega ni forma parte de la calificación cuando esa sea la regla académica del curso.

No utilizar la intimidad del estudiante como criterio de acreditación.

## 8 bis. Práctica con Prometeo

Desde la etapa funcional 01 (EF-03, D-57), una sesión puede incluir prácticas guiadas con Prometeo. La práctica se presenta en Academia y se calcula en Prometeo.

- El archivo es un Markdown cuyo nombre contiene `Practica_Prometeo`, con el encabezado `## Práctica N · Título`.
- La solución comentada es la última sección, `## Solución comentada`. Academia la muestra plegada.
- Es formativa: no se entrega, no se califica y no cuenta para la acreditación.
- Plantilla: `docs/etapa-funcional-01/plantillas/NN_Practica_Prometeo_N_Titulo.md`.
- Sólo se muestra con el interruptor `ACADEMIA_PROMETEO_DIDACTICO` activado en el entorno.

## 9. Jerarquía visual

La presentación debe mantenerse sobria, clara e institucional.

Preferencias consolidadas:

- fondos claros y tarjetas limpias;
- buen espacio en blanco;
- jerarquía tipográfica evidente;
- acento institucional verde para navegación y acciones;
- iconografía discreta;
- evitar ruido visual, etiquetas redundantes y bloques de metadatos;
- mostrar primero el significado académico y después, sólo cuando sea necesario, la estructura operativa.

No rediseñar globalmente la experiencia de Formación para incorporar un curso nuevo si la estructura existente ya resuelve correctamente el recorrido.

## 10. Regla de control para nuevos cursos

Antes de publicar un nuevo curso, revisar al menos lo siguiente:

1. Ninguna tarjeta muestra nombres técnicos de archivo, guiones bajos o prefijos numéricos innecesarios.
2. Bloques y actividades muestran su nombre real, no `Bloque N` o `Actividad N`.
3. Las lecturas externas usan **obra/ensayo · autor**.
4. Las lecturas propias usan sólo el nombre conceptual de la selección cuando corresponda.
5. Los metadatos editoriales de las lecturas no aparecen en la vista del estudiante.
6. La identidad estructural `Sesión N · ...` no se repite dentro de cada recurso.
7. La navegación anterior/siguiente recorre todos los recursos en el orden académico correcto.
8. El último recurso conduce a la autoevaluación.
9. El contenido fuente permanece intacto salvo que exista una razón académica o editorial independiente de la interfaz.

## Criterio rector

**Academia debe mostrar al estudiante el curso, no el andamiaje con el que fue construido.**

Las decisiones de presentación deben favorecer legibilidad, continuidad y sentido académico sin borrar la estructura documental que hace posible mantener, verificar y reutilizar el contenido.
