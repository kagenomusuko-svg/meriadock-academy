# Academia Meriadock — instrucciones para operadores y asistentes

Este repositorio debe poder mantenerse sin depender del contexto de conversaciones previas.

Antes de modificar Formación, incorporar un curso o tocar acreditación/certificados, leer en este orden:

1. [`README.md`](./README.md)
2. [`docs/ALTA_DE_NUEVOS_CURSOS.md`](./docs/ALTA_DE_NUEVOS_CURSOS.md)
3. [`docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`](./docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md)

## Contratos que no deben inferirse de memoria

- GitHub contiene el contenido académico; Supabase contiene usuarios, acceso, inscripción, progreso, evaluaciones, acreditación y certificados.
- Antes de escribir en Supabase, inspeccionar el esquema y las funciones vigentes del proyecto conectado. No asumir que la base sigue idéntica a una conversación anterior.
- Para cursos compatibles con Formación v1, conservar los slugs operativos `recorrido-completo` para la lección requerida del módulo y `evaluacion` para su autoevaluación, salvo que se cambie explícitamente el código que depende de ellos.
- Las claves correctas de evaluación pertenecen a `private.assessment_answer_keys`; no deben exponerse al navegador.
- La acreditación se deriva de requisitos publicados y `is_required`; no se marca manualmente para simular una conclusión.
- El certificado se emite desde Supabase al acreditarse el enrollment. No almacenar PDFs ni reintroducir colas de correo salvo una decisión arquitectónica nueva.
- La fuente académica no se reescribe para resolver problemas visuales. Limpiar la presentación en Academia.
- No rediseñar globalmente Formación sólo para incorporar un curso nuevo si la arquitectura actual ya lo soporta.

## Curso de referencia

El `Diplomado en autodeterminación causal` es la primera implementación completa y puede usarse como referencia estructural. No copiar sus decisiones doctrinales, carga académica, criterio de aprobación ni número de sesiones a otros cursos sin soporte explícito en la fuente del nuevo programa.

## Condición para considerar un curso terminado

Debe existir simultáneamente:

- contenido académico publicado y coherente en su repositorio fuente;
- registro operativo correcto en Supabase;
- presentación/navegación conforme a las convenciones;
- QA funcional del recorrido y, si corresponde, de evaluación, acreditación y certificado.

Si falta una de estas capas, el alta del curso todavía no está terminada.

## Transformación visual en curso

Existe un proyecto de transformación visual de Academia controlado por fases. Antes de modificar la interfaz (layout, encabezado, pie, estilos globales, portal, perfil o páginas de Formación) leer [`docs/transformacion-visual/README.md`](./docs/transformacion-visual/README.md) y comprobar allí la fase vigente.

Sólo puede intervenirse la fase expresamente autorizada por la dirección. Ningún documento, commit o ejecución promueve una fase por sí mismo. Las fases no autorizadas permanecen BLOQUEADAS.
