# Riesgos, decisiones pendientes y registro de transiciones

Estado: **EN_REVISION**.

## 1. Riesgos

| Id | Riesgo | Impacto | Mitigación |
| --- | --- | --- | --- |
| RG-01 | Las capturas recibidas (2026-12-17) son sólo de móvil y no cubren lectura, evaluación, listados de cursos y sesiones, portada ni certificado | Las composiciones de tableta, escritorio y de esas pantallas son derivadas, no reproducidas | Regla «similares, más grandes» (D-16, resuelta); §1.4 y §5.4 de la especificación |
| RG-02 | Tensión entre el encabezado público blanco de la referencia y la norma de Ecosistema (encabezado y pie con paleta institucional; `meriadock-site` usa banda verde) | Pérdida de filiación visual o incumplimiento de la referencia | D-01: encabezado blanco con sello, nombre institucional en `#1E4C45` y acentos verdes, o banda verde flotante redondeada |
| RG-03 | Cambiar las clases `.site-header` / `.site-footer` | El certificado imprimiría el marco del portal | Conservar las clases o actualizar el selector del certificado en la misma fase; R-CERT-03 |
| RG-04 | Reestructurar `layout.tsx` y el proveedor de autenticación | Pérdida del diálogo por `pathname`, del cierre con Escape o de la conmutación anónimo/autenticado | Cambios sólo de presentación; R-AUTH completas |
| RG-05 | Presión por llenar composiciones de la referencia con indicadores, calendarios o avisos | Datos inventados, contrario a la instrucción | §4 y §6 de la especificación; F-DATA |
| RG-06 | EB Garamond tiene altura de x reducida | Legibilidad deficiente en móvil e interfaz densa | Escala con cuerpo ≥ 17–18 px; validar en dispositivo real |
| RG-07 | Sin pruebas automatizadas ni ESLint | Regresiones silenciosas | D-13; protocolo manual mientras tanto |
| RG-08 | Lockfile desincronizado (P-01) | Despliegues no reproducibles; versiones distintas entre entornos | D-14 |
| RG-09 | QA sobre Supabase de producción | Contaminación del registro académico (inscripciones, intentos, certificados) | D-11 |
| RG-10 | Modificación inadvertida de la presentación académica (`prepareAcademicMarkdown`, descubridor) | Reaparición de andamiaje técnico ante el estudiante | Archivos protegidos; R-FORM-06 a R-FORM-09 |
| RG-11 | Trabajo concurrente de otros operadores en `main` | Conflictos o pérdida de cambios | Verificar `origin/main` antes de cada intervención; sin force push; fusionar, no reescribir |
| RG-12 | Interpretar la referencia como autorización de copia | Infracción de derechos de terceros | Implementación propia; F-ID-04 y F-ID-05 |
| RG-13 | Textos fijos «Diplomado» en Formación y certificado | Denominación incorrecta para otras figuras académicas | D-07; `ALTA_DE_NUEVOS_CURSOS.md` §12 |
| RG-14 | Variabilidad del árbol de contenidos (lecturas con o sin prefijo, sesiones sin evaluación) | Diseños que suponen una anatomía única | Probar con los tres cursos de `diplomados` |
| RG-15 | El entorno de ejecución podría impedir publicar en `main` | Imposibilidad de entregar según la política | Si ocurre, comunicarlo sin sustituir la estrategia de ramas |
| RG-16 | Las capturas contienen datos personales del titular (matrícula, CURP, teléfono, correo, fecha de nacimiento, domicilio) | Exposición de datos personales si se versionan o transcriben | No versionar las imágenes; registrar sólo huellas; «[dato personal]» en los documentos (D-03) |
| RG-17 | Las medidas se infieren de JPEG reescalados con una escala estimada (≈ 411 px CSS) | Error sistemático en las medidas absolutas | Tolerancias de ± 2 px en la extracción y de ± 4 px en la verificación; confirmar el viewport (D-16) |
| RG-18 | Trasladar el vocabulario de la referencia («matrícula», «postulación», «convocatoria», «participante») | Sugerir funciones inexistentes o una filiación ajena | F-ID-05; terminología propia (D-07) |
| RG-19 | Usar el verde semántico de logro junto al verde institucional | Estados confundibles con la identidad | D-21 |

## 2. Decisiones pendientes de la dirección

| Id | Decisión | Opciones | Propuesta del operador (no vinculante) | Bloquea |
| --- | --- | --- | --- | --- |
| D-00 | Entrega de las capturas de referencia | — | **Atendida el 2026-12-17**: 13 capturas de móvil registradas como CAP-01 a CAP-13 | — |
| D-01 | Color del encabezado público flotante | (a) blanco con identidad verde; (b) verde flotante redondeado | (a): CAP-06 y CAP-13 muestran una tarjeta blanca. Hay que confirmar que es compatible con la norma de Ecosistema; la filiación se conserva con el sello, el nombre en `#1E4C45` y el pie verde | 02 |
| D-02 | Color del encabezado autenticado | Blanco o verde institucional | Blanco a todo el ancho con filete inferior (CAP-02) | 02 |
| D-03 | Custodia de las capturas de referencia y de las tomas de validación | (a) `docs/transformacion-visual/referencias/` en este repositorio privado; (b) fuera del repositorio | (b) para las capturas, porque contienen datos personales y material de terceros; en el repositorio sólo constan sus huellas. (a) sólo para tomas propias sin datos personales | 02 |
| D-04 | Acceso y registro | (a) conservar el diálogo modal; (b) páginas completas en `/login` y `/register` | (b): CAP-06 muestra una página completa con fondo de identidad. Los botones del encabezado navegarían a esas rutas, que conservan las mismas llamadas a Supabase Auth y el regreso a `/` | 03 |
| D-05 | Ubicación de los componentes comunes | `src/components/ui/` y `src/components/navigation/` u otra | La indicada | 02 |
| D-06 | `Header.tsx` | (a) retirar e importar el nuevo encabezado desde el layout; (b) reutilizar el nombre | (a) | 02 |
| D-07 | Terminología visible | «Dashboard» → «Resumen académico»; «Mis diplomados» → «Mis programas»; tratamiento de cursos no inscritos en el catálogo | Según dirección | 04, 05 |
| D-08 | Indicadores del resumen | Lista de §6 de la especificación; permiso para añadir funciones de **lectura** en `src/lib/formation/server.ts` | Autorizar lecturas sin cambios de esquema | 04 |
| D-09 | Alcance sobre administración | (a) sólo marco y sistema visual; (b) rediseño completo | (a) | 04 |
| D-10 | Certificado | (a) excluir el documento de la transformación; (b) armonizar paleta, tipografía y sello sin filtro | (a) en esta etapa; (b) como decisión documental separada | 05 |
| D-11 | Entorno de QA | Proyecto Supabase de pruebas o cuentas de prueba controladas | Proyecto de pruebas | 06 (y QA de 03–05) |
| D-12 | Rutas de verificación duplicadas | Mantener ambas; consolidar | Mantener ambas durante la transformación (los QR emitidos dependen de `/verificar-certificado`) | 03 |
| D-13 | Pruebas automatizadas | Incorporar Playwright y un directorio `e2e/` | Incorporar en la fase 06 o antes como herramienta de la fase 02 | 06 |
| D-14 | Lockfile | Resincronizar `package-lock.json` | Resincronizar en un commit separado, previo a la fase 02 | 02 |
| D-15 | Corrección de defectos preexistentes P-02 y P-03 | Corregir en su fase o diferir | Corregir en 03 y 05 respectivamente, con commit separado | 03, 05 |
| D-16 | Tableta y escritorio sin captura | (a) entregar capturas de escritorio y tableta; (b) composiciones derivadas | **Resuelta por la dirección el 2026-12-17:** no hay capturas; las versiones de tableta y escritorio serán *similares a las de móvil, sólo que más grandes*. Regla concreta en §5.4 de la especificación. El apartado 3 (tarjetas lado a lado en escritorio) fue aprobado por la dirección el mismo día | — |
| D-17 | Peso 800 de EB Garamond para reproducir los títulos de peso muy alto | Cargar `@fontsource/eb-garamond/800.css` o limitar a 700 | Cargar 800 sólo para títulos | 02 |
| D-18 | Correspondencia cromática de §5.1 | Aprobar o ajustar, incluidos los tonos nuevos `verde-800` `#2A5E55` y `verde-975` `#0F2A26` | Aprobar | 02 |
| D-19 | Contenido del pie | Enlaces y contacto reales tomados del pie de `meriadock-site` (Inicio, Transparencia, Aviso de Privacidad, Código de Conducta, Queremos escucharte, `contacto@meriadock.org.mx`, YouTube `@CentroMeriadock`) y párrafo institucional; sin ubicación ni otras redes salvo confirmación | Aprobar | 02 |
| D-20 | Pestañas del seguimiento del curso (CAP-09) | (a) secciones de la misma página con anclas o estado de cliente; (b) rutas nuevas | (a): sin rutas nuevas | 05 |
| D-21 | Estados (activo, en curso, acreditado) | (a) píldora neutra con ícono y esmeralda sólo para logro; (b) esmeralda para todo estado positivo | (a) | 02 |
| D-22 | Composición del perfil | Credencial (CAP-04), ficha de sólo lectura (CAP-01) y formulario de edición vigente; dato de la caja interior de la credencial (correo de acceso o fecha de alta) | Credencial, ficha y botón «Editar datos» que muestra el formulario vigente; caja interior con el correo de acceso | 04 |

## 3. Registro de transiciones

| Fecha | Fase | Estado anterior | Estado nuevo | Autoridad | Condición satisfecha | Productos que cambian de estatus | Productos abiertos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | 01 | (sin iniciar) | EN_REVISION | Autorización expresa de la dirección para ejecutar la fase 01 | Entrega documental publicada en `main` | Documentos de `docs/transformacion-visual/` como **propuesta en revisión** | Contraste con capturas (D-00); decisiones D-01 a D-15 |
| 2026-12-16 | 02–07 | — | BLOQUEADA | Instrucción de la dirección | — | — | — |
| 2026-12-17 | 01 | EN_REVISION | EN_REVISION (sin cambio) | — | Suplemento documental: recepción y examen de las capturas CAP-01 a CAP-13 | Matriz y especificación revisadas, **todavía como propuesta en revisión** | Decisiones D-01 a D-22 (salvo D-00); capturas de tableta y escritorio (D-16) |
| 2026-12-17 | 01 | EN_REVISION | EN_REVISION (sin cambio) | Decisión de la dirección | D-16 resuelta: tableta y escritorio «similares, sólo que más grandes» | §5.4 de la especificación pasa a recoger la regla decidida | Decisiones D-01 a D-15 y D-17 a D-22 |
| 2026-12-17 | 01 | EN_REVISION | EN_REVISION (sin cambio) | Decisión de la dirección | Aprobado el apartado 3 de la regla de §5.4: tarjetas lado a lado en escritorio (indicadores en una fila; datos del perfil y requisitos en dos columnas; pie en columnas) | Regla de ampliación de tableta y escritorio completa | Decisiones D-01 a D-15 y D-17 a D-22 |

Siguiente autorizado: ninguno. La dirección revisará la fase 01 y decidirá expresamente sobre su cierre y sobre cualquier transición.
