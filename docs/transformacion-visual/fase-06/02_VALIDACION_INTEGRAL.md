# Fase 06 — Validación visual y funcional integral (apartado IV)

- **Instrucción:** apartado IV, «Validación visual y funcional integral».
- **Código validado:** `main` en `c0ba48a` (árbol de aplicación de `5939001`), compilación de producción local, Supabase simulado y Markdown ficticio. Los datos de cuentas, programas, calificaciones y certificados son ficticios (D-03, D-11).
- **Medio:** `e2e/f06-barrido-integral.spec.ts`. Se activa con `BARRIDO=1`; no forma parte de la regresión ordinaria.
- **Alcance:** 59 pantallas y estados × 11 proyectos = **649 mediciones**, más 10 recorridos con teclado × 11 = **110**, más la impresión del certificado × 11 = **11**.
- **Resultado:**
  - Sin infracciones de axe (WCAG 2.0/2.1 A y AA) en ninguna pantalla medida.
  - Sello, tipografía, enlaces, recursos externos e idioma conformes en todas las pantallas de la transformación.
  - **Tres hallazgos visuales** atribuibles a la interfaz transformada o a su marco (V-01 a V-03) y observaciones (V-04 a V-09).
  - Nada se corrigió: la fase 06 es de validación. Las correcciones requieren autorización (§5).

## 1. Método

En cada pantalla, tras la carga, la red en reposo, las fuentes y las transiciones concluidas, se mide en el propio navegador:

| Código | Criterio | Medición |
| --- | --- | --- |
| DESB | Sin desbordamiento horizontal (F-VIS) | `scrollWidth − clientWidth` del documento |
| FV | Sin elementos fuera de la vista | Elementos visibles que rebasan el ancho sin un ancestro que los recorte |
| TIP | F-ID-01: EB Garamond en todo texto visible | Familia computada de cada elemento con texto propio |
| SEL | F-ID-02: sello en encabezado y pie | `src` oficial, enlace a `https://www.meriadock.org.mx/home`, imagen cargada |
| COL | F-ID-03: colores dentro de la paleta | Censo de colores computados (texto, fondo y bordes) frente a la paleta de identidad (`tailwind.config.js`) y las familias neutras y semánticas |
| EXT | F-ID-04: sin recursos de terceros | Solicitudes del navegador a hosts distintos del local y del sello |
| ENL | F-NAV-02: enlaces bajo `/academia` | Enlaces internos fuera de la base y enlaces ajenos. Se registran aparte los del pie institucional y los externos del contenido académico, que se abren en pestaña nueva |
| CRU | F-DATA-03: sin valores crudos | `undefined`, `null`, `NaN`, `[object …]`, `Invalid Date`, plantillas sin resolver |
| AXE | F-A11Y-01 | axe-core, etiquetas `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, sobre la página completa |
| OBJ | F-A11Y-03 y protocolo §2, comprobación 6: objetivos ≥ 44 × 44 px (exigible en móvil y tableta) | Controles visibles; se exceptúan los enlaces dentro de una frase (WCAG 2.5.8) |
| SUP | Sin superposiciones | Intersección entre controles de la capa superior |
| TRU | Sin truncamientos que oculten información (protocolo, §2, comprobación 5) | Elementos con texto recortado por desbordamiento |
| NIV | Jerarquía de encabezados | Saltos de nivel (p. ej. h1 → h3) |
| H1 | Un único h1 visible | — |

Además:
- **Idioma.** Se registran el idioma del documento (`lang`), los errores de la consola y la captura de página completa.
- **Teclado** (F-A11Y-02), hasta que el foco vuelve a un elemento ya visitado. Se comprueba que cada parada tiene indicador visible (contorno ≥ 2 px o sombra) y queda dentro de la vista, y que se alcanzan el encabezado, el contenido y el pie.
- **Impresión del certificado** (R-CERT-03):
  - en todos los proyectos, se emula `print` y se comprueba que el encabezado y el pie del portal y las acciones quedan ocultos, que la hoja mide 816 px de ancho y como máximo 1056 px de alto, y que ningún elemento sale de ella;
  - en Chromium se genera además un PDF y se comprueba que tiene una sola página de 612 × 792 pt (carta).

**Estados cubiertos.**
- Vacíos: sin inscripciones, programa sin sesiones, certificado sin emitir.
- Restringidos: programa restringido, administración sin permiso, sesión no publicada, programa inexistente.
- De carga: resumen y Formación con respuestas lentas.
- De error: consulta de inscripciones, del perfil y del estado de la cuenta; fuente académica no disponible; acceso incorrecto; validación del registro.
- Abiertos: cajón y menú de cuenta.
- La retroalimentación de una autoevaluación enviada.

## 2. Ejecución

| Ejecución | Resultado |
| --- | --- |
| Barrido completo, 11 proyectos (770 pruebas) | 735 aprobadas, 35 fallidas (11,2 min) |
| Pantalla E05 rehecha | Las 11 fallidas de E05 se debían a una preparación incorrecta de la propia prueba: la cuenta usada no hace fallar la consulta del perfil. Con la preparación de la captura 10 de la fase 04 (respuesta 500 simulada), 11 de 11 aprobadas |

Las 24 fallidas restantes corresponden a los hallazgos V-01 (2), V-03 (11) y V-06 (11). Las mediciones de todas las pantallas se conservaron: las aserciones son *soft*.

## 3. Matriz de cumplimiento

«✓»: sin incidencias en ningún criterio. Los códigos remiten a §1 y los hallazgos, a §4.

| Pantalla | movil-320 | movil-360 | movil-412 | tableta-768 | escritorio-1024 | escritorio-1440 | escritorio-1920 | webkit-iphone-390 | webkit-ipad-768 | webkit-ipad-1024 | firefox-1280 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C01-resumen-programa-acreditado | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| C02-programa-acreditado | DESB FV TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| C03-programa-acreditado-certificados | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| C04-certificado | DOC | DOC | DOC | DOC | DOC | DOC | DOC | DOC | DOC | DOC | DOC |
| D01-resumen-administracion-aviso-de-alta | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| D02-administracion-panel | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| D03-administracion-usuarios | OBJ TRU | OBJ TRU | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ |
| D04-administracion-roles | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| D05-administracion-alcances | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| D06-administracion-auditoria | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E01-resumen-error-de-consulta | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E02-formacion-error-de-consulta | OBJ TRU | OBJ TRU | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ |
| E03-sesion-error-de-inscripcion | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E04-programa-acceso-no-comprobado | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E05-perfil-error-de-consulta | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E06-resumen-en-carga | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| E07-formacion-en-carga | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | OBJ | OBJ | OBJ | OBJ |
| F01-resumen-avance-parcial | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F02-formacion-catalogo-y-mis-programas | OBJ TRU | OBJ TRU | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ |
| F03-programa-resumen | DESB FV TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F04-programa-presentacion | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F05-programa-sesiones | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F06-programa-certificado-vacio | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F07-sesion | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F08-contenido | NIV TRU | NIV TRU | NIV | NIV | NIV | NIV | NIV | NIV | NIV | NIV | NIV |
| F09-lectura-externa | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F10-lectura-propia | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F11-actividad | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F12-herramienta-trabajo-privado | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F13-presentacion-recurso | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F14-autoevaluacion | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F15-sesion-no-publicada | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| F16-programa-inexistente | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| G01-autoevaluacion-retroalimentacion | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| G02-sesion-fuente-no-disponible | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P01-portada | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P02-portada-cajon-abierto | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | TRU | ✓ | ✓ | ✓ |
| P03-acceso | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P04-acceso-error | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | COL | ✓ |
| P05-acceso-cuenta-creada | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P06-registro | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P07-registro-validacion | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P08-recuperacion | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P09-restablecer-enlace-no-valido | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P10-cuenta-suspendida | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P11-cuenta-inactiva | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P12-verificar-vigente | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P13-verificar-revocado | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P14-verificar-no-valido | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P15-verificar-certificado | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| P16-ruta-inexistente | TIP | TIP | TIP | TIP | TIP | TIP | TIP | TIP | TIP | TIP | TIP |
| Q01-resumen-sin-inscripciones | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Q02-resumen-menu-de-cuenta | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Q03-perfil | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Q04-formacion-sin-inscripciones | OBJ TRU | OBJ TRU | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ | OBJ |
| Q05-programa-sin-inscripcion | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Q06-programa-restringido | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Q07-programa-sin-sesiones | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Q08-administracion-no-autorizada | TRU | TRU | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

**Criterios sin incidencias en ninguna de las 649 mediciones:**
- **AXE:** 0 infracciones.
- **EXT:** 0 recursos de terceros.
- **ENL:** 0 enlaces ajenos o fuera de `/academia`.
- **CRU:** 0 valores crudos.
- **SEL:** sello correcto en encabezado y pie, y doble con el cajón abierto (el cajón muestra su propio sello).
- **SUP:** 0 superposiciones.
- **Idioma:** `lang="es"` en las 649.

**Teclado:** 110 recorridos. Ninguna parada sin indicador visible y ninguna fuera de la vista. Encabezado, contenido y pie alcanzables en todas las pantallas con marco.

**Impresión:** 11 de 11. En los 7 proyectos de Chromium, PDF de una página carta (612 × 792 pt).

## 4. Hallazgos y observaciones

| Id | Código | Pantallas y proyectos | Descripción | Origen | Clasificación |
| --- | --- | --- | --- | --- | --- |
| **V-01** | DESB, FV | Programa, panel «Resumen» (F03, C02), Chromium 320 | Las tarjetas de requisitos («Recorrido de las sesiones», «Autoevaluaciones», «Sesiones completadas», «Acreditación del programa») rebasan 14 px el ancho de la vista (45–334 px en 320): hay desplazamiento horizontal | Fase 05 (panel de seguimiento) | **Defecto visual**: incumple F-VIS y el protocolo (sin desplazamiento horizontal desde 320 px) |
| **V-02** | TRU | Marco autenticado y cajón en Chromium 320 y 360 (y el cajón en WebKit 390): 87 de 649 mediciones | El nombre se recorta con puntos suspensivos: «Academia Meria…» (320) y «Centro Multidisciplinario Meri…» (360) | Fase 02 (marco), clase `truncate` | **Desviación del protocolo** (§2, comprobación 5: «sin truncamientos que oculten información»). El sello y el enlace se conservan. Requiere decisión de la dirección (aceptar el recorte o rediseñar el encabezado estrecho) |
| **V-03** | TIP | Ruta inexistente (P16), 11 proyectos | Se muestra la página 404 predeterminada de Next.js: «404 · This page could not be found.» en inglés, tipografía del sistema y sin región `main`, dentro del marco del portal | No existe `src/app/not-found.tsx` | **Defecto visual y de contenido**: incumple F-ID-01 e interfaz en español |
| V-04 | OBJ | Catálogo de Formación (F02, Q04, E02; E07 en WebKit y Firefox); administración de usuarios (D03) | (a) Los enlaces del título del programa en las tarjetas del catálogo miden 30–34 px de alto. (b) Los botones con el nombre de la persona en la tabla de usuarios miden 44 px de alto, pero su ancho depende del nombre (36 px en un nombre de 5 letras) | Fases 04 y 05 | **Desviación del protocolo** en móvil y tableta (§2, comprobación 6: áreas ≥ 44 × 44 px); en escritorio el protocolo no lo exige. Cumple el mínimo de WCAG 2.2 (24 px) |
| V-05 | NIV | Contenido ficticio F08, 11 proyectos | Salto h1 → h3 en el Markdown simulado | Contenido de prueba, no la interfaz | Observación; el contenido real se revisa en los recorridos (`03_RECORRIDOS_DIPLOMADOS.md`) |
| V-06 | DOC | Certificado (C04), 11 proyectos | El documento del certificado usa «Times New Roman» en su encabezado y una paleta propia (`#1F7A4F`, `#111`, `#444`…). Además muestra `academic_hours \|\| 120` horas cuando la carga no está registrada | Documento preservado desde `277034b` (2026-09-08); fuera del alcance de la transformación (informe 09, §1; D-10) | Observación. La cifra sustitutiva de 120 horas se trata en `03_RECORRIDOS_DIPLOMADOS.md` |
| V-07 | COL | Acceso con error (P04), WebKit iPad 1024, una vez | Un color de transición (`#1D4A44`) en el botón bajo el puntero | Estado transitorio de *hover* | Sin efecto; no se reprodujo |
| V-08 | — | Estados de carga (E06, E07) | El estado de carga (`loading.tsx`) se muestra sin región `main` ni h1; el texto «Cargando…» está en un `role="status"` | Fases 04 y 05 | Observación de accesibilidad (puntos de referencia durante la carga) |
| V-09 | — | Varias pantallas | Mensajes de consola «Failed to fetch RSC payload … Falling back to browser navigation» | Precargas de Next.js canceladas al navegar la prueba | Sin efecto funcional |

## 5. Intervenciones que requieren autorización

Ninguna aplicada.

| Hallazgo | Intervención posible | Alcance |
| --- | --- | --- |
| V-01 | Permitir que las tarjetas de requisitos se ajusten a 320 px (ancho mínimo cero del contenido o columna única con menos relleno) | `src/app/formacion/[courseSlug]/page.tsx` (sistema visual de Formación) |
| V-02 | Decisión de la dirección: aceptar el recorte del nombre en < 390 px o rediseñar el encabezado estrecho (nombre en dos líneas, nombre abreviado sin puntos suspensivos o subtítulo oculto) | Marco (fase 02) |
| V-03 | Página `not-found.tsx` propia, en español y con el sistema visual | Nueva página |
| V-04 | Ampliar el área activa de los títulos del catálogo (tarjeta completa o relleno vertical) y dar un ancho mínimo a los botones de la tabla de usuarios | Catálogo y administración |

## 6. Evidencia gráfica

- **Hojas por pantalla** (versionadas): `docs/transformacion-visual/capturas-fase-06/`, 59 imágenes JPEG. Cada una reúne las 11 capturas de página completa de una pantalla, en orden de ancho. Las páginas más altas que la hoja se recortan por abajo.
- Las capturas individuales de página completa (649), las mediciones en JSON y los PDF de impresión se generan con:

  ```bash
  BARRIDO=1 BARRIDO_DIR=<dir> npx playwright test e2e/f06-barrido-integral.spec.ts
  ```

  Las hojas se componen con:

  ```bash
  node scripts/hojas-de-capturas.cjs <dir> <destino>
  ```

  No se versionan por su volumen.
- Todas las capturas contienen sólo datos y contenido ficticios del simulador. No incluyen contenido académico real ni claves evaluativas.

## 7. Correspondencia con las referencias aprobadas y continuidad institucional

- **Referencias.** El juicio de correspondencia visual con CAP-01 a CAP-13 corresponde a la dirección (protocolo, §1). Las hojas de §6 son la evidencia por pantalla y dispositivo para ese juicio. Las mediciones automáticas confirman la identidad aprobada (D-18):
  - paleta, salvo el documento preservado del certificado;
  - EB Garamond, salvo V-03 y el certificado;
  - sello y enlaces.
- **Continuidad institucional.** Consulta anónima de sólo lectura del dominio institucional, 2026-12-18:
  - la portada institucional y el eje «Educación y formación» enlazan a `/academia`;
  - el encabezado institucional incluye «Academia»;
  - el sello coincide byte a byte;
  - el sitio institucional y Academia comparten `#1E4C45`, `#D9D9D9` y EB Garamond (el sitio la carga de Google Fonts; Academia, de `@fontsource`);
  - el pie de Academia enlaza a `/home`, `/transparencia`, `/aviso-de-privacidad` y `/queremos-escucharte` del sitio institucional, y a su canal y documento externos.

  Detalle en `05_SERVICIOS_REALES.md`, §4.
