# Fase 07 — F07-01: Biblioteca integrada y lector de publicaciones

- **Fecha:** 2026-12-19.
- **Estado:** **EN_REVISION**. Entrega del equipo, pendiente de dictamen de la dirección. Concluir el trabajo no cierra la funcionalidad.
- **Autorización:** D-38 (apertura de la fase 07 con F07-01) y D-39 (decisiones de acceso y de lectura).
- **Commits:** `a17ffbf` (implementación) y el commit documental de esta entrega, en `main`. **No está en producción**: con `autoAssignCustomDomains: false`, el despliegue de Vercel queda sin asignar hasta su promoción deliberada.
- **Restricciones cumplidas:**
  - sin migraciones ni cambios en Supabase;
  - sin infraestructura nueva;
  - sin cambios en el repositorio `publicaciones` ni en el sitio institucional;
  - CSP sin cambios y en modo informativo;
  - sólo `main`.

## 1. Decisiones de la dirección (D-39)

| Decisión | Resolución |
| --- | --- |
| Acceso a la Biblioteca | **Sólo con sesión**, como Formación. Los PDF siguen siendo públicos en `www.meriadock.org.mx/publicaciones`, como hasta ahora: la Biblioteca no expone nada nuevo |
| Lectura | **Lector integrado** en la Academia, con su sistema visual, más enlace de descarga |

## 2. Inventario

| Elemento | Hallazgo | Consecuencia en el diseño |
| --- | --- | --- |
| Repositorio `kagenomusuko-svg/publicaciones` | **Privado**. Contiene una aplicación Next.js propia (`basePath: '/publicaciones'`) con catálogo y lector, desplegada en `publicaciones-sepia.vercel.app` y servida en `www.meriadock.org.mx/publicaciones` mediante reescritura del sitio institucional | Los archivos se sirven en el **mismo dominio** que la Academia: la CSP (`'self'`) no necesita orígenes nuevos |
| `catalogo.json` | 14 obras, generado por un flujo de trabajo a partir de los `publicacion.json`. Campos: `id`, `title`, `subtitle`, `volume`, `author`, `year`, `doi`, `description`, `cover`, `pdf`, `format`, `sortOrder` | Fuente de los metadatos (autorizada en D-38) |
| Rutas `cover` y `pdf` del catálogo | Son **rutas del repositorio, no las servidas**. 11 de 14 PDF no están bajo `public/`; las portadas tampoco; una portada (`areopago`) y dos PDF (`eris`, `esclavitud`) no existen en la ruta indicada | Tabla de correspondencia `id` → rutas servidas (`src/lib/biblioteca/ubicaciones.ts`), obtenida cotejando título y subtítulo con el catálogo de la aplicación de publicaciones |
| Archivos servidos | **42 de 42** responden: 14 portadas, 14 PDF y 14 páginas de lectura | Cotejo automático (`scripts/cotejo-biblioteca.mjs`) |
| Portadas | **2,6 a 2,9 MB** cada una (1023 × 1537 px). Un catálogo de 14 obras descargaría unos 38 MB | Se sirven reducidas con el optimizador de imágenes de la propia aplicación de publicaciones (`/publicaciones/_next/image`): unos **35 KB** a 384 px |
| PDF | De 6 MB aproximadamente (por ejemplo, *Caos*: 282 páginas). Vercel admite solicitudes por rangos. **No están linealizados** | Lectura por rangos (§4) |
| `README.md` de `publicaciones` | Afirma que el sitio institucional consume `catalogo.json`; el sitio usa en realidad una lista propia en `pages/home.jsx` | Observación editorial, sin acción (§7) |

## 3. Implementación

| Archivo | Contenido |
| --- | --- |
| `src/app/biblioteca/layout.tsx` | Comprobación de acceso de servidor común al portal, adelantada fuera de los límites de carga (RG-26 B). Sin sesión, la respuesta es un 307 a `/login` antes de transmitir contenido |
| `src/app/biblioteca/(catalogo)/page.tsx` | Catálogo: tarjeta de identidad, recuento y tarjetas de obra (portada, volumen, título, subtítulo, autoría y año, «Ver ficha») |
| `src/app/biblioteca/[obra]/(ficha)/page.tsx` | Ficha: portada, datos de edición, formato, DOI (enlace a `doi.org`, sólo si es válido), descripción, «Leer en la Academia» y «Descargar PDF» |
| `src/app/biblioteca/[obra]/leer/page.tsx` | Lectura con el lector integrado |
| `src/app/biblioteca/error.tsx` y los `loading.tsx` | Estados de error inesperado y de carga |
| `src/lib/biblioteca/catalogo.ts` | Interpretación pura del catálogo: valida `id` y título, descarta repetidos, valida el DOI, ordena como el flujo de trabajo de publicaciones y resuelve las URL servidas |
| `src/lib/biblioteca/servidor.ts` | Lectura de `catalogo.json` con la API de contenidos de GitHub y el token de contenidos existente; revalidación cada 300 s |
| `src/lib/biblioteca/ubicaciones.ts` | Tabla `id` → portada y PDF servidos |
| `src/components/biblioteca/LectorPdf.tsx` | Lector (§4) |
| `src/components/biblioteca/Biblioteca.tsx` | Portada, fallo de consulta y lectura no disponible |
| `src/components/navigation/items.ts` | Entrada «Biblioteca» en la navegación del portal y marco autenticado para `/biblioteca` |
| `src/app/globals.css` | Reglas mínimas de la capa de texto de pdf.js, limitadas al lector |
| `package.json` | `pdfjs-dist` 4.10.38 (Apache-2.0), versión exacta; la misma que usa la aplicación de publicaciones |
| `scripts/cotejo-biblioteca.mjs` | Cotejo de catálogo, tabla y archivos servidos |

**Estados (O-03-04):**
- Un error al consultar el catálogo se presenta como «No se pudo consultar la biblioteca», con reintento; nunca como biblioteca vacía.
- Una obra inexistente se presenta como «Obra no encontrada».
- Una obra del catálogo sin ubicación servida tiene ficha, pero no lectura ni descarga.
- Un PDF que no carga se informa en el lector con reintento y descarga.

**Configuración** (sólo servidor; los valores por omisión son los de producción):
- `PUBLICACIONES_REPOSITORIO`: `kagenomusuko-svg/publicaciones`.
- `PUBLICACIONES_ORIGEN`: vacío, es decir, el mismo dominio.

Las pruebas usan un repositorio y un origen simulados.

## 4. Lector integrado

- **pdf.js, compilación «legacy»:** compatible con Safari anterior a 17.4. El worker se empaqueta como fragmento propio (`worker-src 'self'`).
- **Sin evaluación de código** (`isEvalSupported: false`), acorde con la CSP sin `unsafe-eval`.
- **Sólo por rangos** (`disableStream`, `disableAutoFetch`): se piden las partes del archivo necesarias para las páginas que se leen.
- **Dibujo diferido:** sólo se dibujan las páginas cercanas a la vista; las lejanas liberan su lienzo.
- **Capa de texto:** el texto se puede seleccionar y lo leen los lectores de pantalla. El lienzo está oculto a la accesibilidad. Cada página es una región «Página n de N».
- **Controles** (barra fija bajo el encabezado, objetivos de 44 px):
  - reducir, ampliar (50 % a 300 %) y ajustar al ancho;
  - página actual y total;
  - ir a una página;
  - descargar.
- **Ancho de lectura:** como máximo 860 px al 100 %, para que en escritorio la página no resulte desproporcionada.

## 5. Verificación

### 5.1. Pruebas automáticas

`e2e/f07-biblioteca.spec.ts`, en los once proyectos:
- **Catálogo e interpretación:** entradas no válidas y repetidas descartadas, orden, DOI, URL servidas y tabla de ubicaciones.
- **Acceso:** 307 sin sesión en las tres rutas.
- **Pantallas:** catálogo, ficha y obra sin ubicación o inexistente.
- **Lector:** primera página con texto, recuento, ampliación, ir a la página 10 y descarga; fallo de PDF con reintento y descarga; segunda obra.
- **En cada pantalla:**
  - sin desbordamiento horizontal;
  - sin objetivos táctiles de menos de 44 × 44 px;
  - análisis axe (WCAG 2.1 A y AA) sin infracciones.

El catálogo de prueba está en `e2e/publicaciones-simuladas/catalogo.json`. El PDF de 12 páginas y la portada se generan en memoria (`e2e/publicaciones-simuladas.mjs`): no se versionan binarios.

**Resultados:**
- F07-01, marco autenticado y accesibilidad: **275/275** en los once proyectos.
- Regresión completa: §5.3.

### 5.2. Con datos reales (local, sólo lectura)

- **Montaje:**
  - una compilación local con el `catalogo.json` real (descargado con las credenciales de la sesión del equipo y servido desde un archivo local);
  - los archivos reales de `www.meriadock.org.mx/publicaciones`;
  - un proxy local que reproduce la reescritura del sitio, para que Academia y publicaciones compartan dominio como en producción.

| Comprobación | Resultado |
| --- | --- |
| Catálogo real | 14 obras; 14 de 14 portadas reducidas cargadas en escritorio |
| *Caos* (282 páginas, 6 MB) | Primera página lista en unos 1,3 s, en escritorio y en móvil. La capa de texto de la página 3 contiene el aviso legal real |
| CSP | **0 avisos** con el mismo dominio. Con orígenes distintos aparecen avisos de `connect-src` (sólo en modo informativo), por eso producción debe usar el mismo dominio, que es la configuración por omisión |
| Rangos | La solicitud completa inicial se cancela y se usan sólo rangos (206). Para abrir *Caos* se transfirieron unos 5,1 MB de 6 MB: el PDF no está linealizado y las primeras páginas requieren dos bloques de unos 2,3 MB (§7) |
| Cotejo en producción (`scripts/cotejo-biblioteca.mjs`) | **Sin incidencias**: 14 obras, 14 ubicaciones; portada, portada reducida y PDF responden en las 14 |
| Fallo real de la fuente | Con un token sin acceso válido, GitHub respondió 401 y la Biblioteca mostró «No se pudo consultar la biblioteca», con reintento (comportamiento previsto) |

### 5.3. Regresión completa

Ejecutada sobre `a17ffbf` en los once proyectos: **3564 pruebas, 2447 aprobadas, 0 fallidas, 1117 omitidas** (omisiones justificadas por proyecto, como en las fases anteriores; 30,1 min).

### 5.4. Capturas

En `capturas-f07-01/`, con datos simulados, a 390 y 1440 px:
- catálogo;
- ficha;
- ficha sin lectura;
- lector;
- fallo del lector;
- obra inexistente.

No contienen datos personales ni gráficos de terceros (D-03).

## 6. Operaciones del operador externo

| # | Operación | Tipo | Motivo |
| --- | --- | --- | --- |
| O-1 | **Comprobar si el token de contenidos de producción (`GITHUB_CONTENT_TOKEN`) puede leer el repositorio privado `kagenomusuko-svg/publicaciones`** (permiso de lectura de contenidos) | Sólo lectura | La Biblioteca lee `catalogo.json` con ese token. Si no tiene acceso, la Biblioteca muestra «No se pudo consultar la biblioteca» (sin romper nada más). **Ampliar el token a ese repositorio sería un cambio de permisos de una credencial y requiere autorización específica de la dirección** |
| O-2 | Promoción deliberada del despliegue de F07-01, tras el dictamen | Promoción | Incluye también la corrección de INC-01 (`f99ee24`), ya autorizada (D-34) |

Tras O-2, el equipo verifica en producción:
- 307 sin sesión;
- catálogo de 14 obras;
- ficha;
- lector con rangos y sin avisos de CSP;
- el cotejo.

## 7. Observaciones (sin acción en F07-01)

1. **Rutas del catálogo.**
   - **Situación:** las rutas de `catalogo.json` no coinciden con las servidas, así que una obra nueva necesita una línea en la tabla de ubicaciones de la Academia. El cotejo lo detecta, y mientras tanto la obra aparece con ficha y sin lectura.
   - **Corrección de fondo:** que los manifiestos de `publicaciones` declaren las rutas servidas. Requiere autorización sobre ese repositorio.
2. **PDF no linealizados.** Linealizar u optimizar los PDF en `publicaciones` reduciría lo que se descarga al abrir una obra (§5.2). Fuera de alcance.
3. **Discrepancias editoriales** entre `catalogo.json` y el catálogo de la aplicación de publicaciones:
   - por ejemplo, *Caos* aparece como «Tratado ontológico» en uno y como «Libro independiente» en el otro;
   - el DOI del volumen V sólo figura en uno.
   - La Biblioteca muestra `catalogo.json`, la fuente autorizada.
4. **Afirmación inexacta en el `README.md` de `publicaciones`:** dice que el sitio institucional consume `catalogo.json`, pero el sitio usa una lista propia.
5. **Barra del lector en móvil:** ocupa dos líneas a 390 px. Es funcional, y se puede compactar si la dirección lo pide.

## 8. Fuera de alcance (no implementado)

- Progreso de lectura, marcadores y préstamos (requerirían migraciones).
- Búsqueda dentro del texto.
- Cambios en `publicaciones` o en el sitio institucional.
