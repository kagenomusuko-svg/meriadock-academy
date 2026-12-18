# Riesgos, decisiones pendientes y registro de transiciones

Estado: **APROBADO** por la dirección el 2026-12-17 (cierre de la fase 01). Se actualiza en cada fase.

## 1. Riesgos

| Id | Riesgo | Impacto | Mitigación |
| --- | --- | --- | --- |
| RG-01 | Las capturas recibidas (2026-12-17) son sólo de móvil y no cubren lectura, evaluación, listados de cursos y sesiones, portada ni certificado | Las composiciones de tableta, escritorio y de esas pantallas son derivadas, no reproducidas | Regla «similares, más grandes» (D-16, resuelta); §1.4 y §5.4 de la especificación |
| RG-02 | Tensión entre el encabezado público blanco de la referencia y la norma de Ecosistema (encabezado y pie con paleta institucional; `meriadock-site` usa banda verde) | Pérdida de filiación visual o incumplimiento de la referencia | D-01: encabezado blanco con sello, nombre institucional en `#1E4C45` y acentos verdes, o banda verde flotante redondeada |
| RG-03 | Cambiar las clases `.site-header` / `.site-footer` | El certificado imprimiría el marco del portal | Conservar las clases o actualizar el selector del certificado en la misma fase; R-CERT-03 |
| RG-04 | Reestructurar `layout.tsx` y el proveedor de autenticación | Pérdida del diálogo por `pathname`, del cierre con Escape o de la conmutación anónimo/autenticado | Cambios sólo de presentación; R-AUTH completas |
| RG-05 | Presión por llenar composiciones de la referencia con indicadores, calendarios o avisos | Datos inventados, contrario a la instrucción | §4 y §6 de la especificación; F-DATA |
| RG-06 | EB Garamond tiene altura de x reducida | Legibilidad deficiente en móvil e interfaz densa | Escala con cuerpo ≥ 17–18 px; validar en dispositivo real |
| RG-07 | Sin pruebas automatizadas ni ESLint | Regresiones silenciosas | D-13: Playwright desde la fase 02 |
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
| RG-20 | **Hallazgo institucional (2026-12-17):** la redirección `/codigo-conducta` de `meriadock-site` apunta a un archivo de Drive (`1Y5Rs_k7…`) que responde 404; el pie del sitio principal, y Academia, usan otro archivo (`1iE31g4Y…`) que responde 200 | Enlace roto en el sitio principal; incertidumbre sobre la versión vigente del Código de Conducta | Intervención institucional independiente, reconocida por la dirección. No modificar `meriadock-site` durante la fase 03. No sustituir ni cambiar el destino documental de Academia hasta verificar cuál es la versión institucional vigente |

## 2. Decisiones de la dirección

Todas las decisiones quedaron resueltas por la dirección el **2026-12-17** (instrucción «Resolución de decisiones, cierre de la fase 01 y autorización de la fase 02»). Criterio rector ratificado: **máxima fidelidad a las capturas, con la identidad institucional de Meriadock y las funcionalidades reales de Academia.**

| Id | Decisión | Resolución | Fase de aplicación |
| --- | --- | --- | --- |
| D-00 | Capturas de referencia | Ratificadas como autoridad visual primaria (CAP-01 a CAP-13) | — |
| D-01 | Encabezado público | **Opción A.** Blanco, flotante, redondeado, sombra discreta, con el sello oficial, la denominación institucional en verde y EB Garamond. Es una autorización expresa para esta composición; no modifica otras islas ni las normas generales del Ecosistema | 02 |
| D-02 | Encabezado autenticado | Blanco a todo el ancho, filete inferior, hamburguesa, identidad institucional y avatar. **El patrón de navegación de la referencia (hamburguesa y cajón) se conserva también en escritorio** | 02 |
| D-03 | Custodia de capturas | Referencias fuera del repositorio. No se versionan capturas con datos personales ni material gráfico de terceros. Las capturas propias de validación se pueden incorporar si están libres de datos personales, credenciales, secretos y datos académicos reales | 02 en adelante |
| D-04 | Acceso y registro | **Opción B: páginas completas** con fondo oscuro de geometría tonal, tarjeta blanca y formularios espaciosos. Se conservan el acceso por correo y contraseña y los contratos de autenticación. Sin matrícula, sin reconocimiento de INE y sin CAPTCHA | 03 |
| D-05 | Componentes comunes | `src/components/ui/` y `src/components/navigation/`, sin duplicaciones ni abstracciones innecesarias | 02 |
| D-06 | `Header.tsx` | Retirar el componente residual y sus importaciones, tras comprobar que no cumple ninguna función. Consolidar la navegación en el componente que usa el layout | 02 |
| D-07 | Terminología | «Resumen académico» (antes Dashboard), «Formación» (área académica), «Mis programas» (programas inscritos), «Catálogo académico» (oferta disponible), «Mi perfil». Distinguir cursos, diplomados y otras figuras según la información real; no llamar diplomado a todo programa. Separar catálogo y programas inscritos con los registros y permisos existentes, sin cambios de esquema. Sin «matrícula» ni «convocatoria» mientras no exista esa funcionalidad | 02 (navegación), 04, 05 |
| D-08 | Indicadores del resumen | 1. Programas inscritos · 2. **Sesiones completadas** · 3. Autoevaluaciones aprobadas · 4. Certificados emitidos. «Sesiones acreditadas» sólo si existe una distinción operativa que lo justifique (hoy no existe: la acreditación es por inscripción). Se autorizan, en su fase, consultas de lectura y funciones de agregación en `src/lib/formation/server.ts`, evitando consultas redundantes por programa. Sin cambios de esquema, de RLS ni de funciones de acreditación | 04 |
| D-09 | Administración | **Opción A.** Marco institucional, navegación y sistema visual común, sin transformación funcional ni rediseño integral | 04 |
| D-10 | Certificados | Se conserva el documento vigente. Se puede armonizar la interfaz que lo rodea, pero no el diseño documental, la emisión, el QR ni la verificación. Su rediseño requiere una autorización independiente | 05 |
| D-11 | Entorno de QA | Preferencia por un entorno aislado. No contaminar Supabase de producción. Si no hay entorno de pruebas, documentar sus requerimientos y usar pruebas locales o cuentas autorizadas para comprobaciones no destructivas. Sin infraestructura de pago ni cambios en proyectos de producción sin autorización | 02 en adelante |
| D-12 | Rutas de verificación | Se conservan ambas; no romper enlaces ni QR de certificados emitidos | 03 |
| D-13 | Pruebas automatizadas | Playwright y el directorio `e2e/` **desde la fase 02**, con ampliación progresiva en cada fase. La fase 06 es la validación integral, no la primera comprobación | 02 en adelante |
| D-14 | Lockfile | Resincronización en un commit separado, previo a las modificaciones visuales. Sin actualizar deliberadamente el stack ni añadir dependencias ajenas. Documentar los cambios de versiones resueltas y comprobar `npm ci` | 02 |
| D-15 | Defectos P-02 y P-03 | Corregirlos en las fases 03 y 05, respectivamente, en commits diferenciados, previa comprobación de que existen. Sin cambiar contratos de autenticación, evaluación ni acreditación | 03, 05 |
| D-16 | Tableta y escritorio | Ratificado: la composición móvil es la autoridad; se amplían tamaños y espacios; los cuatro indicadores van en una fila en escritorio; datos y requisitos en dos columnas cuando corresponda; columnas del pie lado a lado. **No sustituir por un dashboard convencional de escritorio** | 02–05 |
| D-17 | Tipografía | Peso 800 de EB Garamond para los títulos principales, previa comprobación de su disponibilidad en la dependencia instalada. El resto de pesos, según la especificación | 02 |
| D-18 | Correspondencia cromática | Aprobada la tabla de §5.1 de `02_CORRESPONDENCIA_VISUAL.md`, con sus variantes tonales. Plata en lugar de dorado sobre fondos oscuros; verdes de acento con contraste suficiente sobre blanco; ni plata ni verde decorativo claro como texto ilegible | 02 |
| D-19 | Pie de página | Aprobado. Sólo enlaces, canales y datos reales de Meriadock, con el destino de cada enlace verificado. Sin ubicaciones, redes ni contactos ficticios. Composición de la referencia en verde y plata | 02 |
| D-20 | Pestañas del seguimiento académico | **Opción A.** Secciones de una misma página con anclas o estado de cliente; sin rutas innecesarias | 05 |
| D-21 | Estados | **Opción A.** Estados operativos neutros; el verde semántico de éxito se reserva para logros alcanzados; los estados se distinguen por texto e ícono, no sólo por color | 02 en adelante |
| D-22 | Perfil institucional | Credencial visual, ficha de datos registrados, botón «Editar datos», formulario de edición existente y correo de acceso dentro de la credencial. El correo y los datos personales sólo se muestran a su titular y a quien tenga autorización efectiva. Sello oficial. Sin matrícula ni identificador académico inexistente | 04 |

## 3. Registro de transiciones

| Fecha | Fase | Estado anterior | Estado nuevo | Autoridad | Condición satisfecha | Productos que cambian de estatus | Productos abiertos |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-16 | 01 | (sin iniciar) | EN_REVISION | Autorización expresa de la dirección para ejecutar la fase 01 | Entrega documental publicada en `main` | Documentos de `docs/transformacion-visual/` como **propuesta en revisión** | Contraste con capturas (D-00); decisiones D-01 a D-15 |
| 2026-12-16 | 02–07 | — | BLOQUEADA | Instrucción de la dirección | — | — | — |
| 2026-12-17 | 01 | EN_REVISION | EN_REVISION (sin cambio) | — | Suplemento documental: recepción y examen de las capturas CAP-01 a CAP-13 | Matriz y especificación revisadas, **todavía como propuesta en revisión** | Decisiones D-01 a D-22 (salvo D-00); capturas de tableta y escritorio (D-16) |
| 2026-12-17 | 01 | EN_REVISION | EN_REVISION (sin cambio) | Decisión de la dirección | D-16 resuelta: tableta y escritorio «similares, sólo que más grandes» | §5.4 de la especificación pasa a recoger la regla decidida | Decisiones D-01 a D-15 y D-17 a D-22 |
| 2026-12-17 | 01 | EN_REVISION | EN_REVISION (sin cambio) | Decisión de la dirección | Aprobado el apartado 3 de la regla de §5.4: tarjetas lado a lado en escritorio (indicadores en una fila; datos del perfil y requisitos en dos columnas; pie en columnas) | Regla de ampliación de tableta y escritorio completa | Decisiones D-01 a D-15 y D-17 a D-22 |
| 2026-12-17 | 01 | EN_REVISION | **CERRADA_POSITIVA** | Autorización expresa de la dirección (instrucción del 2026-12-17, sobre el commit `288ee78`) | Entrega y suplemento revisados; decisiones D-00 a D-22 resueltas e incorporadas a los documentos | Mapa rector, inventario, correspondencia y especificación visual, protocolo y registro de decisiones pasan a **especificación aprobada** | Ninguno de la fase 01 |
| 2026-12-17 | 02 | BLOQUEADA | **AUTORIZADA** (en ejecución) | Autorización expresa de la dirección (misma instrucción) | Fase 01 cerrada | — | Alcance de la fase 02 (`00_MAPA_RECTOR.md`) |
| 2026-12-17 | 03–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-17 | 02 | AUTORIZADA | **EN_REVISION** | Entrega del operador (no promueve la fase) | Implementación publicada en `main` (`e87b228`) e informe `05_INFORME_FASE_02.md` | — | Revisión y decisión de la dirección sobre el cierre; pendientes del informe, §7 |
| 2026-12-17 | 02 | EN_REVISION | **CERRADA_POSITIVA** | Dictamen favorable de la dirección (autorización expresa) | Implementación, informe y capturas revisados; desviaciones aceptadas | Sistema visual, componentes, navegación, pie y pruebas pasan a **autoridad de implementación** | Pendientes de validación, no ejecutados: Firefox, WebKit, Supabase real o aislado |
| 2026-12-17 | 03 | BLOQUEADA | **AUTORIZADA** (en ejecución) | Autorización expresa de la dirección (misma instrucción) | Fase 02 cerrada | — | Alcance de la fase 03 (`00_MAPA_RECTOR.md`) |
| 2026-12-17 | 04–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-17 | 03 | AUTORIZADA | **EN_REVISION** | Entrega del operador (no promueve la fase) | Implementación publicada en `main` e informe `06_INFORME_FASE_03.md` con capturas | — | Revisión y decisión de la dirección sobre el cierre; desviaciones (§5) y validación pendiente (§6) del informe |
| 2026-12-17 | 04–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-17 | 03 | EN_REVISION | **EN_REVISION — Ampliación correctiva 01** | Revisión de la dirección sobre `7237600` («Revisión de la fase 03 — Ampliación correctiva 01») | Revisión visual favorable; desviaciones de la §5 aceptadas; correcciones autorizadas, sólo las enumeradas | — (la fase no cambia de estatus) | Correcciones de cierre de sesión, alta y perfil, recuperación de contraseña y contacto; O-03-04 trasladada como requisito obligatorio a las fases 04 y 05; validación con el servicio real como condición de cierre de la fase 06 |
| 2026-12-17 | 03 | EN_REVISION — Ampliación correctiva 01 | EN_REVISION — Ampliación correctiva 01 (sin cambio) | Entrega del operador (no promueve la fase) | Correcciones publicadas en `main` e informe `07_AMPLIACION_CORRECTIVA_01_FASE_03.md` | — | Revisión y decisión de la dirección sobre el cierre; dependencias del servicio real (§5 del informe 07) |
| 2026-12-17 | 04–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-17 | 03 | EN_REVISION — Ampliación correctiva 01 | **CERRADA_POSITIVA** | Dictamen favorable de la dirección (autorización expresa, instrucción «Cierre de la fase 03 y autorización de la fase 04», sobre `91cd3da`) | Implementación visual y correcciones de la ampliación correctiva 01 revisadas; desviaciones visuales aceptadas | Pantallas públicas y de autenticación, tratamiento del cierre de sesión, del alta, del perfil y del enlace de recuperación, formularios POST y contacto centralizado pasan a **autoridad de implementación** | Pendientes de validación con el servicio real (D-AC01-01 a D-AC01-09), trasladados a la fase 06; O-03-04 en las fases 04 y 05 |
| 2026-12-17 | 04 | BLOQUEADA | **AUTORIZADA** (en ejecución) | Autorización expresa de la dirección (misma instrucción) | Fase 03 cerrada | — | Alcance de la fase 04 (`00_MAPA_RECTOR.md`), O-03-04 y ajuste de integración de las redirecciones |
| 2026-12-17 | 05–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-17 | 04 | AUTORIZADA | **EN_REVISION** | Entrega del operador (no promueve la fase) | Redirecciones, corrección O-03-04 e implementación publicadas en `main` en commits diferenciados; informe `08_INFORME_FASE_04.md` con capturas | — | Revisión y decisión de la dirección sobre el cierre; desviaciones (§11) y pendientes (§12) del informe; validación con el servicio real (fase 06) |
| 2026-12-17 | 05–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-18 | 04 | EN_REVISION | **CERRADA_POSITIVA** | Dictamen favorable de la dirección (autorización expresa, instrucción «Cierre de la fase 04 y autorización de la fase 05», sobre `06ce5c2`) | Implementación, informe, código de agregación, tratamiento del acceso y capturas revisados; desviaciones de la §11 aceptadas | Resumen académico, indicadores y su agregación, perfil, administración, O-03-04 en las pantallas intervenidas, redirecciones y configuración separada del servicio real pasan a **autoridad de implementación** | Pendientes de validación con el servicio real (§12 del informe 08), trasladados a la fase 06; dos ajustes visuales menores autorizados (commit diferenciado); O-03-04 en Formación (fase 05) |
| 2026-12-18 | 05 | BLOQUEADA | **AUTORIZADA** (en ejecución) | Autorización expresa de la dirección (misma instrucción) | Fase 04 cerrada | — | Alcance de la fase 05 (`00_MAPA_RECTOR.md`) y O-03-04 en Formación |
| 2026-12-18 | 06–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |
| 2026-12-18 | 05 | AUTORIZADA | **EN_REVISION** | Entrega del operador (no promueve la fase) | O-03-04 en Formación e implementación publicadas en `main` en commits diferenciados; informe `09_INFORME_FASE_05.md` con capturas | — | Revisión y decisión de la dirección sobre el cierre; desviaciones (§13) y pendientes de validación con el servicio real (§15) del informe |
| 2026-12-18 | 06–07 | BLOQUEADA | BLOQUEADA (sin cambio) | — | — | — | — |

Ninguna fase en ejecución. La fase 05 está EN_REVISION, a dictamen de la dirección. Las fases 06 y 07 permanecen BLOQUEADAS y requieren autorización expresa.
