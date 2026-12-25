# Alta de nuevos cursos en Academia Meriadock

Este documento permite incorporar nuevos cursos a Academia Meriadock sin depender del contexto de conversaciones anteriores. Debe leerse junto con [`CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`](./CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md).

## Objetivo

Un operador nuevo —humano o asistido— debe poder revisar los repositorios y el proyecto Supabase, preparar un curso, registrarlo, publicarlo y comprobar su recorrido sin reconstruir decisiones históricas del primer diplomado.

La regla general es:

**GitHub conserva el contenido académico. Supabase conserva el estado operativo del LMS. Academia une ambos en tiempo de ejecución.**

No trasladar el cuerpo académico de los cursos a Supabase salvo que la arquitectura se cambie explícitamente en el futuro.

## 1. Arquitectura vigente de Formación

Academia lee Markdown desde un repositorio GitHub privado mediante `GITHUB_CONTENT_TOKEN`, exclusivamente del lado servidor. La referencia de contenido se controla con `DIPLOMADOS_CONTENT_REF`.

Variables relevantes:

- `GITHUB_CONTENT_TOKEN`: token server-only con permiso de lectura al repositorio de contenido. Nunca usar prefijo `NEXT_PUBLIC_`.
- `DIPLOMADOS_CONTENT_REF`: rama o referencia de contenido, actualmente `main`.
- `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`: conexión pública normal de Academia con Supabase.
- `NEXT_PUBLIC_SITE_URL`: URL base de Academia.

El contenido publicado de referencia se encuentra en `kagenomusuko-svg/diplomados`.

## 2. Contrato de contenido en GitHub

Cada curso debe tener una raíz propia, por ejemplo:

```text
<slug-del-curso>/
├── Presentacion_Diplomado/
│   ├── 01_...
│   ├── 02_...
│   └── ...
├── Sesion_01_.../
│   ├── 01_Proposito.md
│   ├── 02_Conceptos_clave.md
│   ├── 03_Apertura.md
│   ├── 04_Bloque_1.md
│   ├── ...
│   ├── Lecturas/
│   │   └── ...
│   ├── Actividad_1.md
│   └── Evaluacion.md
├── Sesion_02_.../
└── ...
```

La anatomía interna puede variar. No todos los cursos necesitan exactamente los mismos nombres o cantidades de recursos. Sin embargo, la implementación actual sí presupone módulos/sesiones ordenados, una presentación en `Presentacion_Diplomado` y una evaluación por módulo cuando el curso acredita mediante evaluaciones.

### Descubrimiento de recursos

`src/lib/content/github.ts` descubre recursos a partir de los nombres y rutas del repositorio:

- los prefijos numéricos determinan orden;
- `Lectura` / directorios de lecturas se clasifican como lecturas;
- `Actividad` se clasifica como actividad;
- `Herramienta` se clasifica como trabajo privado;
- `Evaluacion` se clasifica como evaluación;
- el resto se trata como contenido.

El descubridor actual lee archivos Markdown del directorio del módulo y un nivel de subdirectorios. Si un curso nuevo necesita una profundidad diferente, modificar primero el descubridor; no deformar el contenido para satisfacer una limitación accidental del código.

## 3. Presentación visual

Antes de publicar un curso, aplicar las convenciones documentadas en:

[`docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`](./CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md)

Principio rector:

**Academia debe mostrar al estudiante el curso, no el andamiaje con el que fue construido.**

El contenido fuente se preserva. Las limpiezas visuales se resuelven en Academia.

## 4. Proyecto Supabase

Academia usa el proyecto Supabase de producción asociado a la aplicación. Antes de cualquier alta, inspeccionar el esquema actual: la base de datos es la autoridad operativa y puede haber evolucionado desde la fecha de este documento.

Tablas principales de Formación:

- `public.courses`
- `public.course_modules`
- `public.lessons`
- `public.lesson_completions`
- `public.assessments`
- `private.assessment_answer_keys`
- `public.assessment_attempts`
- `public.enrollments`
- `public.course_access_grants`
- `public.course_prerequisites`
- `public.certificates`

RPC principales:

- `start_course(p_course_id uuid)`
- `mark_lesson_complete(p_lesson_id uuid)`
- `submit_assessment(p_assessment_id uuid, p_responses jsonb)`
- `private.recalculate_enrollment_accreditation(p_enrollment_id uuid)`
- `private.issue_certificate(p_enrollment_id uuid)`
- `verify_certificate(p_verification_token text)`

No reemplazar estos flujos con escrituras directas de progreso o certificados salvo una migración deliberada de arquitectura.

## 5. Registro de un curso

La tabla `courses` enlaza el registro operativo con GitHub. Para un nuevo curso deben definirse, como mínimo:

- `title`
- `slug` único y estable
- `description`
- `status` (`draft` mientras se prepara; `published` al liberar)
- `access_mode`
- `source_repository`
- `source_root`
- `academic_hours`, si el certificado debe mostrar carga académica
- `published_at` al publicar

Ejemplo conceptual:

```sql
insert into public.courses (
  title,
  slug,
  description,
  status,
  access_mode,
  source_repository,
  source_root,
  academic_hours,
  published_at
)
values (
  '<Título académico>',
  '<slug-estable>',
  '<Descripción>',
  'draft',
  'free',
  'kagenomusuko-svg/diplomados',
  '<raiz-del-curso>',
  <horas-o-null>,
  null
)
returning id;
```

No copiar UUID de otro curso. Usar el UUID generado por la base.

## 6. Registro de módulos o sesiones

Cada sesión visible corresponde a una fila en `course_modules`.

Campos operativos relevantes:

- `course_id`
- `title`
- `description`, si aplica
- `position`
- `status`
- `slug`
- `source_path`

`source_path` debe apuntar al directorio de esa sesión dentro del repositorio de contenido.

La navegación de módulos usa `position`, no orden alfabético. Los `slug` deben ser únicos dentro del curso y estables después de publicar.

## 7. Lección requerida por módulo: contrato v1

La interfaz y el cálculo de progreso vigentes buscan, en cada módulo, una lección con:

- `slug = 'recorrido-completo'`
- `title = 'Recorrido de la sesión'` como convención actual
- `kind = 'supplemental'`
- `position = 999`
- `status = 'published'`
- `is_required = true`
- `source_path` apuntando al directorio completo de la sesión

Esta lección no representa una página Markdown adicional. Es el marcador operativo que se completa cuando el estudiante concluye el recorrido de la sesión.

Mientras la implementación v1 siga consultando explícitamente el slug `recorrido-completo`, todo módulo que deba contar para progreso debe tener exactamente uno.

Si en el futuro se desea otro modelo de progreso, modificar primero `src/lib/formation/server.ts` y las páginas de Formación; no introducir slugs alternativos silenciosamente.

## 8. Evaluación por módulo: contrato v1

Cuando una sesión tenga autoevaluación acreditable, registrar una fila en `assessments` con:

- `course_id`
- `module_id`
- `title`
- `slug = 'evaluacion'`
- `status = 'published'`
- `is_required = true` cuando forme parte de la acreditación
- `passing_score`
- `source_path` al Markdown de evaluación
- `definition` de tipo `multiple_choice`

La interfaz y el progreso actuales buscan explícitamente `slug = 'evaluacion'`.

La definición mínima tiene esta forma:

```json
{
  "type": "multiple_choice",
  "questions": [
    { "id": "q1" },
    { "id": "q2" },
    { "id": "q3" }
  ]
}
```

Los IDs deben corresponder a las preguntas reales del Markdown.

## 8 bis. Programas de estudio autónomo

Un programa sin autoevaluaciones que no acredita ni emite constancia se registra así:

- cada módulo tiene su lección `recorrido-completo` con `is_required = false`;
- no se crean filas en `assessments` ni en `private.assessment_answer_keys`.

Academia completa la sesión con el recorrido y, como ningún requisito acredita (§11), muestra «Estudio autónomo. No acredita competencias ni emite constancia» antes y después de la inscripción. Conviene repetir esa frase en `courses.description`, que también aparece en el catálogo.

Si después se aprueba una evaluación acreditable, basta con registrarla y cambiar `is_required`; no hay que tocar la plataforma.

## 9. Formato de evaluación en Markdown

El parser actual (`src/lib/content/assessment.ts`) espera preguntas con marcadores como:

```markdown
**Pregunta 1**

Texto de la pregunta.

a) Opción A  
b) Opción B  
c) Opción C  
d) Opción D  

**Respuesta correcta:** b

**Explicación:** Texto explicativo.
```

El patrón puede contener más o menos preguntas, pero los IDs de `definition.questions` deben coincidir (`q1`, `q2`, etc.).

La respuesta correcta y la explicación pueden permanecer en el archivo fuente como fuente de implementación. La página del estudiante no debe revelar la clave antes del intento.

## 10. Clave privada de respuestas

La calificación no depende de confiar en datos enviados por el navegador ni de exponer la clave en la interfaz.

`submit_assessment` obtiene la clave desde:

`private.assessment_answer_keys`

Para cada evaluación debe existir una fila con:

- `assessment_id`
- `answers` JSONB

Forma esperada:

```json
{
  "q1": { "correct": "b", "explanation": "..." },
  "q2": { "correct": "a", "explanation": "..." },
  "q3": { "correct": "d", "explanation": "..." }
}
```

Antes de publicar, verificar que todas las preguntas definidas tengan clave privada. Si falta una, `submit_assessment` rechazará la evaluación.

## 11. Acreditación

La función `private.recalculate_enrollment_accreditation` aplica la regla general vigente:

- cuenta todas las lecciones publicadas con `is_required = true`;
- cuenta todas las evaluaciones publicadas con `is_required = true`;
- acredita cuando todas las lecciones requeridas están completadas y todas las evaluaciones requeridas tienen al menos un intento aprobado;
- si no hay evaluaciones obligatorias, basta con completar todas las lecciones obligatorias;
- si no hay ningún requisito configurado, no acredita por accidente;
- una vez acreditado, `accredited_at` permanece estable;
- la acreditación emite el certificado mediante `private.issue_certificate`.

Por tanto, **la decisión de qué acredita un curso se expresa en `is_required` y en los registros publicados**, no en instrucciones narrativas dentro del Markdown.

## 12. Certificados

El certificado se emite desde Supabase cuando el enrollment acredita. La fila de `certificates` conserva la fotografía documental de la emisión, incluyendo:

- folio;
- token de verificación;
- estudiante;
- curso;
- inscripción;
- nombre del titular;
- título del curso;
- carga académica;
- fecha de emisión;
- estatus.

La página de certificado reconstruye el documento desde ese registro. No se almacena un PDF en Supabase y no existe una cola de envío por correo en la arquitectura vigente.

La verificación pública usa el token y `verify_certificate`.

### Importante sobre cursos no equivalentes a diplomados

El certificado toma la figura del comienzo de `courses.title`: «Curso en…», «Taller de…» o «Certificación en…». Cualquier otro título conserva la redacción «el Diplomado en» (`src/lib/certificates/denominacion.ts`). Si se incorpora una figura distinta —seminario, materia, etc.— añadirla ahí primero. No llamar “Diplomado” a otra figura sólo para evitar adaptar la interfaz.

## 13. Acceso

`courses.access_mode` define el modo general de acceso. Para modalidades que requieran concesión individual pueden intervenir `course_access_grants` y la lógica de `private.has_course_access`.

No asumir que todos los cursos futuros serán gratuitos. Antes de configurar un modo distinto, revisar la implementación vigente de acceso y los flujos de pago o concesión disponibles en ese momento.

## 14. Publicación segura

No crear directamente un curso completo como `published` sin validación. Secuencia recomendada:

1. Subir y revisar el contenido académico en GitHub.
2. Registrar `courses`, módulos, lecciones y evaluaciones en `draft` cuando sea posible.
3. Crear las claves privadas de respuesta.
4. Confirmar rutas `source_repository`, `source_root` y `source_path`.
5. Revisar las convenciones de presentación.
6. Verificar que cada módulo acreditable tenga `recorrido-completo` y, cuando aplique, `evaluacion`.
7. Probar lectura de presentación, recursos y evaluaciones.
8. Verificar navegación anterior/siguiente hasta la autoevaluación.
9. Confirmar la regla de acreditación esperada.
10. Publicar los registros.
11. Ejecutar una prueba funcional controlada de inscripción → progreso → evaluación → acreditación → certificado antes de considerar terminado el curso.

No crear certificados falsos o acreditaciones reales únicamente para probar diseño. Usar una estrategia de QA controlada que no contamine el registro académico de producción.

## 15. Curso de referencia

El primer curso implementado completamente es:

**Diplomado en autodeterminación causal**

Su estructura actual sirve como referencia de implementación, no como plantilla doctrinal ni como obligación de contenido para otros programas.

Un nuevo operador puede comparar:

- el árbol del curso en `kagenomusuko-svg/diplomados`;
- sus filas en `courses`, `course_modules`, `lessons` y `assessments`;
- las claves en `private.assessment_answer_keys`;
- las rutas y componentes de `src/app/formacion`;
- `src/lib/content/github.ts`;
- `src/lib/content/assessment.ts`;
- `src/lib/formation/server.ts`.

## 16. Qué debe hacer un asistente sin contexto previo

Antes de dar de alta un nuevo curso:

1. Leer `README.md`.
2. Leer este documento completo.
3. Leer `CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`.
4. Inspeccionar el contenido fuente del nuevo curso.
5. Inspeccionar el esquema y funciones actuales de Supabase antes de escribir.
6. Revisar el curso ya publicado como referencia estructural.
7. No inferir reglas académicas faltantes: pedir o localizar en la fuente qué recursos son obligatorios, criterio de aprobación, carga académica y figura del programa.
8. Hacer cambios mínimos en la plataforma: reutilizar la arquitectura existente cuando el nuevo curso encaje en ella.
9. Si el nuevo curso no encaja, documentar primero la diferencia y adaptar la arquitectura de forma explícita.

## Criterio de cierre

Un curso nuevo está realmente dado de alta cuando se cumplen simultáneamente cuatro capas:

1. **Fuente académica completa y publicada en GitHub.**
2. **Registro operativo coherente en Supabase.**
3. **Presentación y navegación correctas en Academia.**
4. **QA funcional del recorrido y, cuando aplique, de la acreditación y certificado.**

Si una de esas capas falta, el curso todavía no debe considerarse terminado.