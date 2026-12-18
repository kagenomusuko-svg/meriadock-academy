# Fase 06 · AC01 — Anexo 02: comparación visual (apartado III)

**Alcance.** Reapertura técnica limitada de componentes de las fases 02, 04 y 05 para V-01, V-02, V-03, V-04 y V-10. Los cierres históricos de esas fases se conservan: este anexo no los modifica.

**Evidencia gráfica.**
- Hojas «antes / después» en [`../capturas-fase-06-ac01/`](../capturas-fase-06-ac01/), generadas con `scripts/comparacion-de-capturas.cjs`.
- Comparan el barrido integral de la fase 06 (`08a96b1`) con el de esta ampliación.
- **Sólo contienen datos ficticios del simulador.** No hay capturas de contenido académico real (V-10 se documenta con mediciones, no con imágenes) ni datos personales (D-03).

## 1. Intervenciones

| Id | Hallazgo (fase 06) | Intervención | Archivo |
| --- | --- | --- | --- |
| V-01 | Las tarjetas de requisitos del panel «Resumen» del programa rebasaban 14 px a 320 px (desplazamiento horizontal) | Por debajo de 400 px el mosaico del icono pasa encima del texto, el relleno baja de 20 a 16 px, y el título puede partirse con guion («Autoevaluaciones»). Desde 400 px, la composición anterior | `src/components/ui/Cards.tsx` (`RequirementCard`) |
| V-02 | La denominación se recortaba con puntos suspensivos («Academia Meria…») en el encabezado y el cajón a 320–390 px | `truncate` retirado: **«Academia Meriadock» completa**, en dos renglones si hace falta. En el encabezado, por debajo de 400 px se oculta sólo el subtítulo institucional («Centro Multidisciplinario Meriadock»); donde se muestra, puede partirse en renglones. Se conservan el sello, el enlace a `https://www.meriadock.org.mx/home` y la identificación accesible completa (`aria-label`: «Academia Meriadock, Centro Multidisciplinario Meriadock: ir al sitio principal») | `src/components/ui/Identity.tsx` |
| V-03 | Página 404 predeterminada de Next.js, en inglés, sin región `main` | `src/app/not-found.tsx`: «Error 404 · Página no encontrada», en español, con el sistema visual (tarjeta institucional, EB Garamond, paleta). Una sola región `main` y un h1. `nav` «Navegación de retorno» con «Ir a la portada» y «Ir a Formación». Título del documento «Página no encontrada · Academia Meriadock». Estado HTTP 404 | Nuevo |
| V-04 | Títulos de programa del catálogo de 30–34 px de alto; botones con el nombre en la tabla de usuarios de 36 px de ancho | Área activa mínima de 44 × 44 px (`inline-flex min-h-[44px] min-w-[44px]`) | `src/app/formacion/(catalogo)/page.tsx`, `src/app/admin/users/page.tsx` |
| V-10 | Desbordamiento horizontal de 3 recursos reales a 360 y 390 px | Regla general del estilo de lectura: `overflow-wrap: break-word` en el artículo. Una cadena sin punto de corte sólo se parte si no cabe en el renglón. Las tablas conservan su contenedor con desplazamiento interno (`overflow-x-auto`, ya existente). **Los Markdown de origen no se modificaron** | `src/components/formation/MarkdownArticle.tsx` |

**Causa precisada de V-10.** Examinados los tres recursos, la causa no son las tablas, que ya tenían contenedor desplazable, sino cadenas largas sin punto de corte:

| Recurso | Cadena causante |
| --- | --- |
| Autodeterminación causal, sesión 3, lectura de Locke | Dirección web visible de 114 caracteres (Wikisource) |
| Autodeterminación causal, sesión 5, lectura de Rousseau | Direcciones web de 81–88 caracteres |
| Disociación del ego, sesión 10, actividad 1 | Secuencia de cuatro términos unidos por barras, de 60 caracteres |

La regla general resuelve las tres sin tocar el contenido.

## 2. Resultados del barrido integral (770 pruebas, 11 proyectos, 70 pantallas, datos ficticios)

**Resultado.** 759 aprobadas y 11 fallidas.

**Las 11 fallidas son de C04-certificado**, una por proyecto, por la tipografía propia del documento del certificado (V-06, DOC):
- es la identidad gráfica que la dirección ordenó conservar (D-10; apartado IV: «Conservar la identidad gráfica»);
- la aserción del barrido no se modificó.

Las 24 fallidas anteriores por V-01 (2) y V-03 (11) desaparecen.

**Códigos de la matriz de cumplimiento** (`matriz-barrido`, pantallas × proyectos):

| Código | Significado | Fase 06 | AC01 |
| --- | --- | --- | --- |
| TRU | Denominación recortada (V-02) | 87 | **0** |
| OBJ | Área activa menor de 44 × 44 px (V-04) | 48 | **0** |
| DESB | Desbordamiento del documento (V-01) | 2 | **0** |
| FV | Elemento fuera de la vista (V-01) | 2 | **0** |
| TIP | Tipografía ajena (V-03) | 11 | **0** |
| COL | Color fuera de paleta (V-07, transitorio) | 1 | 0 |
| DOC | Tipografía y paleta propias del documento del certificado (V-06, D-10) | 11 | 11 (conservado) |
| NIV | Salto de nivel de encabezado en el Markdown **ficticio** de F08 (V-05) | 11 | 11 (contenido de prueba) |

**Por hallazgo:**

| Hallazgo | Comprobación del barrido | Resultado |
| --- | --- | --- |
| V-01 | C02 y F03 a 320 px | Sin desplazamiento horizontal ni elementos fuera de la vista |
| V-02 | 70 pantallas, 11 proyectos | Ninguna denominación recortada. «Academia Meriadock» completa en el encabezado y en el cajón; sello y enlace verificados (código SEL: 0) |
| V-03 | P16 | Tipografía y paleta del sistema, h1 único, región `main`, en los 11 proyectos |
| V-04 | Pantallas con controles | Ningún objetivo menor de 44 × 44 px en ningún proyecto |

**Hojas comparativas:**

| Hoja | Muestra |
| --- | --- |
| `V-01-C02-programa-acreditado-movil-320.jpg` | Panel del programa a 320 px |
| `V-02-P02-portada-cajon-abierto-movil-320.jpg` | Cajón a 320 px: denominación completa en dos renglones |
| `V-02-Q01-resumen-sin-inscripciones-movil-360.jpg` | Encabezado autenticado a 360 px: denominación completa y subtítulo oculto |
| `V-02-C01-resumen-programa-acreditado-webkit-iphone-390.jpg` | Ídem en WebKit 390 |
| `V-03-P16-ruta-inexistente-movil-360.jpg` | Página no encontrada, antes y después, a 360 px |
| `V-03-P16-ruta-inexistente-escritorio-1440.jpg` | Ídem a 1440 px |
| `V-04-F02-formacion-catalogo-y-mis-programas-movil-360.jpg` | Catálogo a 360 px |
| `V-04-D03-administracion-usuarios-escritorio-1440.jpg` | Tabla de usuarios a 1440 px |

**Ajuste posterior al barrido.** La primera versión de la página 404 rotulaba el botón «Ir a la portada de Academia». A 360 px ocupaba dos renglones y el texto quedaba pegado al borde superior del botón. Se acortó a «Ir a la portada»: la página ya nombra «Academia Meriadock» en su descripción. P16 se volvió a barrer en los 11 proyectos tras la recompilación: 11/11, sin códigos.

## 3. Recorridos de los tres diplomados (V-10)

**Condiciones.** `RECORRIDOS=1`, 9 pruebas: 3 diplomados × escritorio-1440, Chromium 360 y WebKit iPhone 390; 48 sesiones y todos los recursos reales, con el contenido real leído desde la copia local de sólo lectura.

| | Fase 06 | AC01 |
| --- | --- | --- |
| Resultado | 5 aprobadas, 4 fallidas (V-10: Locke y Rousseau a 360 y 390; disociación, sesión 10, a 360 y 390) | **9 aprobadas, 0 fallidas** |
| Desbordamiento horizontal | 3 recursos a 360 y 390 px | **0** en todos los recursos y proyectos |
| Marcas de respuesta esperada en las respuestas al navegador | 0 | 0 |

**Verificación pública del certificado de los recorridos.**
- Los certificados ficticios de los recorridos no tienen duración registrada.
- Antes, `/verificar` mostraba «Carga académica … horas» sin cifra (V-11). Ahora omite la fila (anexo 03).
- La clasificación del JSON de evidencia se corrigió para distinguir tres estados: con cifra, fila sin cifra y sin mención. Antes, la ausencia de la fila se habría rotulado «con cifra». Los recorridos se repitieron con esa corrección: 9/9 aprobados, 1500 visitas a recursos sin incidencias (ningún desbordamiento), 0 marcas de respuesta esperada, y la verificación clasificada «sin mención de horas» en los 9 (informe 13, §4.2).

## 4. Lo que no se modificó

- Ningún Markdown de origen.
- El documento del certificado (D-10).
- La composición general de las fases 02, 04 y 05 por encima de los puntos de corte intervenidos (≥ 400 px en V-01 y V-02).
- La lógica de las pantallas.
