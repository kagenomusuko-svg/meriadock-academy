# Fase 06 · AC01 — Anexo 04: comparación de rendimiento (apartado V, RG-24)

**Condiciones.**
- Mismas que en el anexo 04 de la fase 06: simulador de la API de GitHub sobre la copia local de `kagenomusuko-svg/diplomados` (`a2bf09f`), latencia simulada de **150 ms** por solicitud, escritorio-1440, caché de datos vacía al arrancar.
- Especificación `e2e/f06-consumo-github.spec.ts` (`CONSUMO=1`), sin cambios.
- **No se usó el token de producción ni se midió contra GitHub.** Los tiempos son del servidor local.

## 1. Intervención en `src/lib/content/github.ts`

| Técnica | Detalle | Efecto esperado |
| --- | --- | --- |
| Deduplicación en curso | Un mapa de solicitudes en vuelo por URL: las peticiones simultáneas idénticas (varias personas abriendo la misma sesión) comparten una sola consulta | Evita la estampida al comenzar una clase |
| Concurrencia limitada | El descubrimiento de una sesión lista sus subcarpetas y lee los títulos en paralelo, con un máximo de 6 en curso, conservando el orden | Latencia en frío independiente del número de archivos, hasta ese límite |
| Reutilización de metadatos | `readMarkdown` localiza el archivo en el listado de su carpeta (el mismo que usa el descubrimiento, ya en caché) y lee el **blob por su SHA** | La página de un recurso no consulta GitHub si la sesión ya se abrió |
| Invalidación y revalidación | Listados: revalidación cada 300 s, como antes. Blobs: caché permanente (`force-cache`), porque un SHA de git identifica un contenido inmutable. Un archivo modificado cambia de SHA en el listado revalidado y se lee de nuevo | Tras 300 s sólo se vuelven a pedir los listados; los cambios editoriales siguen visibles en ≤ 300 s |
| Respaldo | Si un listado no trae el SHA, se lee por la API de contenidos como antes | Compatibilidad |

**Sin cambios:**
- el token (`GITHUB_CONTENT_TOKEN`), los permisos y el repositorio;
- la versión leída (`DIPLOMADOS_CONTENT_REF` o `main`);
- la identidad editorial: rutas, orden, títulos y clasificación.
- **Cotejo de fuentes** (48 sesiones, 548 recursos): resultado **idéntico** al anterior y 0 incidencias.

## 2. Separación entre cuentas

**Qué guardan las cachés.** Ambas cachés (la de datos de Next.js y el mapa en curso) contienen **sólo** respuestas de la API de GitHub para un repositorio, una ruta o un SHA:
- la clave es la URL, que no contiene datos de la persona;
- el contenido es el mismo para todas las cuentas.

**Dónde se decide el acceso.** La decisión de acceso (sesión, estado de la cuenta, inscripción y publicación) se toma antes, con Supabase, por solicitud y sin caché compartida. Las cachés por solicitud son `cache` de React: `comprobarAccesoDeServidor` y `cargarSesion` viven sólo durante una solicitud.

**Qué no puede ocurrir.** Ninguna respuesta de Supabase ni dato de una cuenta entra en una caché compartida. Una persona sin inscripción no obtiene el contenido por haberlo leído otra antes: la página se deniega antes de leer GitHub (anexo 01, B-1).

## 3. Resultados

**Totales.**
- Solicitudes al simulador (`GITHUB_SIMULADO_REGISTRO`): antes 257, todas de contenidos; ahora **95**, 19 de contenidos o listados y 76 de blobs. Todas respondieron 200.
- Etapas «repetida», «caliente» y «revalidación, 2.ª pasada»: 0 solicitudes antes y ahora.
- Cotejo fuera de Next.js, sin caché: 1182 → 1750 solicitudes, porque cada lectura de Markdown consulta el listado de su carpeta. Dentro de Next.js esos listados están ya en caché (etapas de recurso: 0 solicitudes).

### 3.1. Por etapa

| Etapa | Solicitudes antes | Solicitudes ahora | Tiempo antes | Tiempo ahora |
| --- | --- | --- | --- | --- |
| Preparación (alta, catálogo, programa e inscripción) | 13 | 13 | 5,4 s | 3,5 s |
| Fría: sesiones 1–3 del diplomado 1 | 41 | 41 | 30,6 s | 25,2 s |
| Repetida: mismo usuario | 0 | 0 | 24,8 s | 23,1 s |
| Caliente: otro usuario | 0 | 0 | 24,7 s | 22,9 s |
| **Simultánea: 4 usuarios** | **50** | **13** | 13,5 s | 8,7 s |
| **Simultánea: 8 usuarios** | **89** | **12** | 15,0 s | 11,1 s |
| **Revalidación: 1.ª pasada tras 300 s** | **54** | **6** | 26,4 s | 25,0 s |
| Revalidación: 2.ª pasada | 0 | 0 | 26,6 s | 25,1 s |

### 3.2. Por tipo de página (mediana / máximo, ms)

| Escenario | Página | Antes | Ahora |
| --- | --- | --- | --- |
| Preparación | Programa (13 solicitudes) | 2620 | **1030** |
| Fría | Sesión (≈ 12,7 solicitudes) | 2652 / 2680 | **1220 / 1224** |
| Fría | Recurso (0 solicitudes) | 636 / 683 | 604 / 624 |
| Fría | Autoevaluación (1 solicitud) | 763 / 786 | 718 / 722 |
| Caliente | Sesión | 696 / 706 | 636 / 637 |
| 4 usuarios | Sesión | 2864 / 2874 | **1398 / 1402** |
| 4 usuarios | Recurso | 966 / 1041 | 630 / 762 |
| 8 usuarios | Sesión | 3041 / 3078 | **1650 / 1658** |
| 8 usuarios | Recurso | 1182 / 1464 | 933 / 987 |
| Revalidación (1.ª) | Sesión | 698 / 710 | 680 / 682 |

**Lectura de los resultados:**
1. **En frío**, la primera apertura de una sesión pide lo mismo (≈ 13 solicitudes), pero en paralelo: la latencia baja un 54 %, de 2,65 s a 1,22 s. Con latencia real de GitHub, la ganancia crece con el número de archivos.
2. **Con usuarios simultáneos**, la consulta se comparte: 4 y 8 usuarios cuestan lo mismo que uno (13 y 12 solicitudes, frente a 50 y 89).
3. **La revalidación** sólo vuelve a pedir los listados: 6 solicitudes frente a 54, un 89 % menos. Los blobs no caducan.
4. **La navegación ordinaria** (repetida, caliente, recursos) seguía en 0 solicitudes y sigue igual. Los tiempos de esas páginas (≈ 0,6 s) son los de Supabase simulado y del renderizado, no de GitHub.

## 4. Estimación de consumo por hora

Uso continuo de todas las sesiones de los tres diplomados.

| Situación | Antes | Ahora |
| --- | --- | --- |
| Régimen estable, por revalidación | ≈ 7900/h (todas las entradas, cada 300 s) | ≤ 97 carpetas × 12 ≈ **1160/h** (sólo listados) |
| Estampida (N personas abren la misma sesión a la vez) | ≈ N × 13 | ≈ 13 |
| Cambio editorial de un archivo | 1 lectura por revalidación | 1 lectura del blob nuevo, una vez |

**Comparación con los límites de GitHub:**
- Con un token personal (5000/h), el régimen estable estimado queda por debajo del límite.
- Con 15 diplomados o más en uso continuo volvería a acercarse (anexo 05, §2).
- Estas cifras son estimaciones sobre el simulador. RG-24-R1 a R4 (mediciones reales) siguen pendientes de autorización.

## 5. Riesgos residuales

- **El mapa en curso es del proceso.** En Vercel cada instancia de función tiene el suyo: la deduplicación es por instancia. La caché de datos de Next.js sí es compartida entre instancias en Vercel. Debe comprobarse con la medición real (RG-24-R3).
- **Blobs en caché permanente.** Crecen con cada versión de cada archivo leído, no con el tiempo. Para el corpus actual (4,1 MB) es despreciable.
- **Fallo de GitHub.** Si GitHub falla durante la revalidación de un listado, Next.js sirve el valor anterior hasta la siguiente revalidación, como antes. Un error en un blob nuevo se presenta como «fuente no disponible», igual que antes (`fallo-github` en las pruebas).
