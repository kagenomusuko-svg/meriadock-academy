# Fase 06 · AC01 — Anexo 05: estudio de arquitectura editorial (apartado V)

**Naturaleza.** Estudio para una futura sincronización versionada entre GitHub y Academia. **No se implementó infraestructura adicional.** No se usó el token de producción. No se hicieron mediciones reales. Las cifras proceden de:
- la copia local de sólo lectura de `kagenomusuko-svg/diplomados` (`a2bf09f`, 2026-09-20);
- las mediciones simuladas del anexo 04 de la fase 06 y del anexo 04 de esta ampliación.

## 1. Modelo vigente

**Fuente y lectura.**
- Cada curso registra en Supabase `source_repository` y cada sesión `source_path` (`docs/ALTA_DE_NUEVOS_CURSOS.md`).
- Academia lee el repositorio privado en tiempo de ejecución, desde el servidor, con la API de contenidos de GitHub y el token `GITHUB_CONTENT_TOKEN`.
- **Versión leída:** `DIPLOMADOS_CONTENT_REF`, o `main` si no se define (`src/lib/content/github.ts`). En la práctica, la versión publicada es siempre el último commit de `main` del repositorio de contenidos.
- **Identidad editorial:** ruta del archivo, orden derivado de los prefijos numéricos, y título tomado del primer encabezado del Markdown. Esta ampliación no la modifica.

**Caché tras esta ampliación (anexo 04):**
- listados de carpeta: revalidación cada 300 s;
- contenido de los archivos: por SHA de blob, con caché permanente;
- deduplicación de solicitudes simultáneas;
- lectura paralela limitada a 6.

**Corpus actual:**

| Diplomado | Carpetas | Markdown |
| --- | --- | --- |
| Autodeterminación causal | 32 | 202 |
| Disforia de la identidad | 33 | 188 |
| Disociación del ego | 32 | 183 |
| **Total** (más `README.md`) | **97** | **574** (4,1 MB) |

**Historia del repositorio de contenidos:** 50 commits.

## 2. Crecimiento del catálogo

**Antes de esta ampliación.** Con revalidación de 300 s sobre todas las entradas, el coste crecía con el número de **archivos** usados: ≈ 7900 solicitudes por hora para los tres diplomados en uso continuo (anexo 04 de la fase 06).

**Con la caché por blob.** El coste en régimen estable crece con el número de **carpetas** consultadas: ≤ 97 × 12 ≈ 1160 por hora para el corpus actual, en el peor caso. A eso se suman las lecturas de los archivos que cambien, una vez por cambio.

**Escalas estimadas:**

| Escala del catálogo | Carpetas (≈ 32 por diplomado) | Listados por hora, peor caso |
| --- | --- | --- |
| 3 diplomados (actual) | 97 | ≈ 1160 |
| 10 diplomados | ≈ 320 | ≈ 3840 |
| 15 diplomados | ≈ 480 | ≈ 5760 (excede 5000/h de un token personal) |

La tabla supone uso continuo de todas las sesiones. Un uso real concentrado en pocas sesiones cuesta menos.

**Conclusión.** El modelo vigente optimizado basta para el catálogo actual y para un crecimiento moderado. Más allá de ≈ 12 diplomados en uso simultáneo, o con un token personal, hace falta:
- una versión fijada (§4, opción B), cuyos listados también son inmutables y no se revalidan; o
- dejar de leer GitHub en tiempo de ejecución (opciones C y D).

## 3. Requisitos de una sincronización versionada

| Requisito | Criterio |
| --- | --- |
| Almacenamiento privado | El Markdown de las evaluaciones contiene las respuestas esperadas. Ningún contenido puede quedar en `public/`, en fragmentos de JavaScript del navegador ni en un almacenamiento de lectura anónima. AGENTS.md: las claves pertenecen a `private.assessment_answer_keys` |
| Actualizaciones | Publicación deliberada de una versión editorial identificada, no de cada commit. Separación entre «escrito en el repositorio» y «publicado en Academia» |
| Control de acceso | Sólo el servidor de Academia lee el contenido. Las cuentas acceden según su inscripción, comprobada como hoy (RLS y RPC sin cambios) |
| Integridad | Cada versión identificada por el SHA del commit; cada archivo por su SHA de blob, o un resumen SHA-256 en un manifiesto. Detección de archivos alterados o ausentes |
| Costes | Solicitudes a GitHub, almacenamiento, minutos de integración continua y gestión de secretos |
| Reversibilidad | Volver a la versión editorial anterior sin reescribir el historial ni redesplegar la aplicación, si es posible |
| Identidad editorial | Rutas, orden y títulos derivados del repositorio, sin cambios. El cotejo de fuentes (`scripts/cotejo-de-fuentes.mjs`) debe seguir dando el mismo resultado para la misma versión |
| Separación de cuentas | Ninguna caché compartida puede contener datos de una cuenta. El contenido es igual para todos; el acceso se decide aparte |

## 4. Alternativas

### A. Modelo vigente optimizado (implementado localmente en esta ampliación)

Lectura en tiempo de ejecución de `main` con la caché por blob, sin infraestructura nueva.
- **Ventajas:** sin cambios de operación; cambios editoriales visibles en ≤ 300 s.
- **Límites:**
  - cada commit en `main` del repositorio de contenidos se publica en Academia, aunque sea un borrador;
  - no hay versión editorial identificada ni reversión, salvo revertir en el repositorio de contenidos;
  - la disponibilidad depende de la API de GitHub.

### B. Versión editorial fijada por commit (recomendada como siguiente paso)

`DIPLOMADOS_CONTENT_REF` toma el SHA de un commit revisado del repositorio de contenidos, en lugar de `main`.
- **Funcionamiento:**
  - publicar = cambiar el SHA (variable del entorno o, mejor, un registro de «versión editorial vigente» leído por el servidor);
  - con un SHA fijo, listados y archivos son inmutables y pueden guardarse sin revalidación;
  - el coste en régimen estable tiende a 0 y sólo hay lecturas al publicar una versión.
- **Integridad:** el SHA del commit identifica todo el árbol.
- **Reversibilidad:** restaurar el SHA anterior.
- **Coste:** ninguno adicional.
- **Requisitos:**
  - una decisión de operación (quién fija la versión y cómo);
  - si se usa la variable de entorno, un redespliegue por publicación, ligado a RG-27;
  - con un registro en Supabase haría falta una tabla nueva: es una migración y requiere autorización.
- **Riesgo:** la caché permanente por SHA no debe aplicarse a `main` ni a ramas, cuyo contenido cambia.

### C. Instantánea en la compilación

La compilación copia el contenido de la versión fijada dentro del despliegue, fuera de `public/`, accesible sólo al servidor.
- **Ventajas:** sin solicitudes a GitHub en ejecución; cada despliegue es una versión editorial completa; la reversión es la del despliegue (RG-27).
- **Límites:**
  - cada cambio editorial exige compilar y desplegar;
  - el contenido evaluativo queda en los artefactos del despliegue: hay que verificar que nunca llega a los fragmentos del navegador;
  - el token se usa en la compilación.

### D. Sincronización a un almacenamiento privado

Una tarea de integración continua (por ejemplo, al etiquetar una versión en el repositorio de contenidos) copia los archivos a un almacenamiento privado (Supabase Storage sin acceso anónimo o una tabla bajo `private`), con un manifiesto (versión, SHA de cada archivo).
- **Ventajas:** independencia de GitHub en ejecución; versiones conservadas para la reversión.
- **Límites:**
  - infraestructura nueva: secretos en GitHub (una clave con permisos de escritura), migración o configuración de almacenamiento y políticas;
  - otra superficie que proteger;
  - una copia más del contenido evaluativo.

### E. Revalidación por evento

Un webhook de GitHub, en cada `push`, invalida la caché de Academia mediante una ruta firmada y `revalidateTag`.
- **Ventajas:** reduce el desfase sin bajar el intervalo de 300 s.
- **Límites:**
  - no aporta versión editorial ni reversión;
  - añade un secreto de webhook y una ruta pública firmada.
- **Uso:** sólo como complemento de A.

## 5. Comparación

| Criterio | A | B | C | D | E (+A) |
| --- | --- | --- | --- | --- | --- |
| Crecimiento del catálogo | Proporcional a carpetas | ≈ 0 estable | 0 en ejecución | 0 a GitHub | Como A |
| Almacenamiento privado | GitHub (privado) | GitHub | Artefacto del despliegue | Almacenamiento propio | GitHub |
| Publicación deliberada | No | **Sí** | Sí (con despliegue) | Sí | No |
| Integridad verificable | Por blob | **Por commit** | Por commit | Manifiesto | Por blob |
| Reversibilidad | Revertir contenidos | **Restaurar SHA** | Revertir despliegue | Cambiar puntero | Revertir contenidos |
| Infraestructura nueva | Ninguna | Ninguna (o una tabla) | Paso de compilación | Tarea, secretos, almacenamiento | Webhook y secreto |
| Dependencia de GitHub en ejecución | Sí | Sí (sólo al publicar) | No | No | Sí |
| Riesgo de exposición evaluativa | Bajo (servidor) | Bajo | Medio (artefactos) | Medio (otra copia) | Bajo |

## 6. Recomendación

1. **Mantener A** (implementado localmente) mientras el catálogo sea el actual.
2. **Preparar B** como siguiente paso, cuando la dirección lo autorice:
   - definir quién publica una versión editorial y cómo se registra;
   - fijar `DIPLOMADOS_CONTENT_REF` al SHA revisado en un entorno no productivo;
   - comprobar con el cotejo de fuentes que el resultado coincide con la versión anterior;
   - documentar la reversión.
   B no requiere servicios nuevos. Si el registro de la versión se guarda en Supabase, necesitará una migración autorizada.
3. **Reservar C o D** para cuando la disponibilidad de GitHub, la cuota o el tamaño del catálogo lo exijan. Ambas necesitan:
   - autorización de infraestructura;
   - un análisis específico de exposición del contenido evaluativo.

## 7. Verificaciones necesarias antes de cualquier adopción

- Cotejo de fuentes con la versión fijada: 48 sesiones, 0 incidencias.
- Recorridos de los diplomados (anexo 03 de la fase 06) contra la versión fijada.
- Medición de consumo con el token real, sólo con autorización específica.
- Verificación de que ninguna respuesta al navegador contiene marcas de respuesta esperada (como en los recorridos de la fase 06).
- Prueba de reversión: publicar la versión N + 1 y restaurar la N, con el cotejo de ambas.
