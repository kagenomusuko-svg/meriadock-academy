# Riesgos, decisiones pendientes y registro de transiciones

Estado: **EN_REVISION**.

## 1. Riesgos

| Id | Riesgo | Impacto | Mitigación |
| --- | --- | --- | --- |
| RG-01 | Capturas de referencia no recibidas | La matriz no está contrastada; los valores de §5 de la especificación son provisionales; la fidelidad no puede medirse | Suplemento documental de la fase 01 antes de autorizar la fase 02 |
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

## 2. Decisiones pendientes de la dirección

| Id | Decisión | Opciones | Propuesta del operador (no vinculante) | Bloquea |
| --- | --- | --- | --- | --- |
| D-00 | Entrega de las capturas de referencia | Adjuntarlas de nuevo en la siguiente instrucción | — | Cierre de la fase 01 |
| D-01 | Color del encabezado público flotante | (a) blanco con identidad verde; (b) verde flotante redondeado | (a), por fidelidad a la referencia; confirmar compatibilidad con la norma de Ecosistema | 02 |
| D-02 | Color del encabezado autenticado | Blanco o verde institucional | Según captura | 02 |
| D-03 | Custodia de las capturas de referencia y de las tomas de validación | (a) `docs/transformacion-visual/referencias/` en este repositorio privado; (b) fuera del repositorio | (b) para material de terceros; (a) sólo para tomas propias | Suplemento 01 |
| D-04 | Acceso y registro | (a) conservar el diálogo modal; (b) páginas completas en `/login` y `/register` | Según captura; ambas preservan los flujos | 03 |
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

## 3. Registro de transiciones

| Fecha | Fase | Estado anterior | Estado nuevo | Autoridad | Condición satisfecha | Productos que cambian de estatus | Productos abiertos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | 01 | (sin iniciar) | EN_REVISION | Autorización expresa de la dirección para ejecutar la fase 01 | Entrega documental publicada en `main` | Documentos de `docs/transformacion-visual/` como **propuesta en revisión** | Contraste con capturas (D-00); decisiones D-01 a D-15 |
| 2026-12-16 | 02–07 | — | BLOQUEADA | Instrucción de la dirección | — | — | — |

Siguiente autorizado: ninguno. La dirección revisará la fase 01 y decidirá expresamente sobre su cierre y sobre cualquier transición.
