# Mapa rector de intervención

Estado del documento: **APROBADO** con el cierre de la fase 01 (autorización de la dirección del 2026-12-17). Las decisiones D-00 a D-22 están incorporadas (`04_RIESGOS_Y_DECISIONES.md`, §2).

Commit de partida: `c402d6091c8fe15d135f25f94808f2f98563f63a` (`main`, «Normaliza títulos de presentación del nuevo diplomado»).

## 1. Principios de secuencia

1. Cada fase se ejecuta sólo tras autorización expresa de la dirección. Concluir el trabajo de una fase **no** la cierra: la deja EN_REVISION.
2. Las fases 03, 04 y 05 dependen del sistema visual de la fase 02. Ninguna pantalla se rediseña con estilos locales que después deban reconciliarse.
3. Toda fase de implementación (02–05) entrega, además del código, la evidencia de su propio protocolo de validación (`03_PROTOCOLO_DE_VALIDACION.md`) para las pantallas tocadas. La fase 06 es la validación integral, no la primera validación.
4. Ninguna fase de implementación modifica: esquema o datos de Supabase, RPC, políticas RLS, contenido académico de `kagenomusuko-svg/diplomados`, `next.config.js` (`basePath`), `src/middleware.ts`, `src/lib/supabase/*`, el descubrimiento/parseo de contenido (`src/lib/content/*`) ni la lógica de acreditación, salvo autorización expresa y registrada.
5. Si durante una fase aparece una necesidad funcional, se registra en `04_RIESGOS_Y_DECISIONES.md` y se difiere; no se implementa por arrastre.

## 2. Fases

### Fase 01 — Inventario técnico y especificación de correspondencia visual

- **Estado:** **CERRADA_POSITIVA** (2026-12-17, autorización expresa de la dirección).
- **Alcance:** lectura de repositorios y documentos; inventario de rutas, componentes, estilos, contratos y funciones; registro de capturas; matriz de correspondencia; separación de diferencias visuales y funcionales; archivos por fase; criterios de fidelidad; protocolo de validación; riesgos y decisiones.
- **Productos:** `README.md` y los documentos `00` a `04` de este directorio, y el enlace desde `AGENTS.md`.
- **Prohibido:** modificar interfaz operativa, componentes de producción, base de datos o contenidos académicos.
- **Criterios de revisión:**
  - el commit de partida coincide con `origin/main` en la fecha de la entrega;
  - toda ruta de `src/app` y todo componente de `src/components` aparece en el inventario;
  - cada elemento de referencia descrito por la dirección tiene correspondencia, diferencia y fase asignadas;
  - cada diferencia funcional está identificada como tal y excluida de la intervención visual;
  - los criterios de fidelidad son comprobables por un tercero;
  - el protocolo de regresión cubre autenticación, Formación, acreditación y certificados.
- **Dependencias:** recepción de las capturas de referencia (D-00). **Atendida el 2026-12-17**: 13 capturas de móvil examinadas en la revisión 2 de `02_CORRESPONDENCIA_VISUAL.md`.
- **Condición de cierre:** autorización expresa de la dirección. El contraste de la matriz con cada captura se completó en el suplemento del 2026-12-17; las pantallas sin captura quedan como composiciones derivadas (§1.4 y §5.4 de la especificación).

### Fase 02 — Sistema visual, componentes comunes y navegación

- **Estado:** **CERRADA_POSITIVA** (2026-12-17, autorización expresa de la dirección). Entrega e informe: `05_INFORME_FASE_02.md`.
- **Pendientes de validación conservados al cierre** (no ejecutados; no se presentan como verificaciones): pruebas en Firefox y WebKit, y pruebas contra un Supabase real o aislado. La validación contra el servidor simulado no equivale a una validación contra Supabase real.
- **Alcance autorizado:**
  1. resincronización independiente del lockfile;
  2. fichas cromáticas y tipográficas;
  3. espaciados, radios, sombras y retículas;
  4. componentes visuales reutilizables;
  5. encabezado público flotante;
  6. encabezado autenticado;
  7. menú hamburguesa y cajón de navegación (también en escritorio, D-02);
  8. avatar y navegación de cuenta;
  9. pie de página institucional;
  10. estados comunes de carga, vacío y error;
  11. adaptación a móvil, tableta y escritorio;
  12. sistema de pruebas visuales y funcionales (Playwright, `e2e/`).
- **Productos:** sistema visual en Tailwind/CSS; componentes comunes reutilizables; encabezados y pie conformes; hoja de especificación actualizada con valores definitivos.
- **Prohibido:** rediseñar todavía el contenido interno de las pantallas de las fases 03–05 más allá de lo necesario para que el nuevo marco no las rompa.
- **Criterios de revisión:** criterios F-ID, F-VIS, F-NAV, F-SYS y F-A11Y de `02_CORRESPONDENCIA_VISUAL.md`; protocolo de dispositivos para encabezado, menú y pie; regresiones R-AUTH-01 a R-AUTH-04, R-INT-01 a R-INT-03, R-INT-05 a R-INT-07 y R-CERT-03 (impresión del certificado sin encabezado ni pie).
- **Verificación exigida por la dirección:** compilación; TypeScript; instalación reproducible (`npm ci`); navegación pública y autenticada; menú y cierre de sesión; accesibilidad; ausencia de desbordamiento horizontal; enlaces institucionales; impresión de certificados sin marco del portal; comparación visual en los viewports establecidos; capturas propias de la implementación real en móvil, tableta y escritorio.
- **Dependencias:** satisfechas el 2026-12-17 (fase 01 cerrada; decisiones resueltas).
- **Condición de cierre:** autorización expresa de la dirección.

### Fase 03 — Portal público, autenticación y registro

- **Estado:** **CERRADA_POSITIVA** (2026-12-17, dictamen favorable de la dirección sobre `91cd3da`, instrucción «Cierre de la fase 03 y autorización de la fase 04»). Informes: [`06_INFORME_FASE_03.md`](./06_INFORME_FASE_03.md) y [`07_AMPLIACION_CORRECTIVA_01_FASE_03.md`](./07_AMPLIACION_CORRECTIVA_01_FASE_03.md). Se aprobaron la implementación visual, las correcciones de la ampliación correctiva 01 y las desviaciones visuales. **Se conservan expresamente los pendientes de validación con el servicio real** (D-AC01-01 a D-AC01-09): las pruebas aprobadas se ejecutaron contra el simulador y no acreditan por sí mismas la configuración efectiva de Supabase.
- **Alcance autorizado:**
  1. portada pública;
  2. página completa de inicio de sesión;
  3. página completa de registro;
  4. recuperación de contraseña;
  5. restablecimiento de contraseña;
  6. confirmaciones y avisos;
  7. pantallas de cuenta suspendida e inactiva;
  8. presentación pública de las rutas de verificación de certificados, sin modificar sus contratos.
- **Indicaciones de la autorización:**
  - el sistema visual de la fase 02 es la autoridad de implementación;
  - los campos del acceso usan preferentemente la composición de línea inferior de la referencia (CAP-06), con foco visible y tamaño táctil;
  - la portada se transforma con la paleta aprobada, sin inventar programas, convocatorias ni estadísticas;
  - antes de retirar `AuthModalProvider`, examinar todos sus consumidores;
  - revisar `usePortalSession.ts` (condiciones de carrera, respuestas obsoletas tras el cierre de sesión, errores, eventos de Supabase Auth);
  - corregir P-02 en un commit diferenciado y asociar etiquetas y campos;
  - procurar incorporar WebKit (iPhone, iPad) y Firefox a las pruebas.
- **Productos:** pantallas públicas conformes a la referencia; formularios espaciosos; botones primarios sólidos y secundarios delineados.
- **Prohibido:** cambiar las llamadas a Supabase Auth, los metadatos de registro (`first_name`, `last_name`), la actualización de `user_profiles` tras el registro, la lógica de redirección por estado de cuenta o el contrato de `verify_certificate`.
- **Criterios de revisión:** F-ID, F-VIS, F-FRM, F-NAV-02 y F-A11Y; regresiones R-AUTH completas y R-CERT-04/05.
- **Dependencias:** fase 02 cerrada; decisiones D-04, D-12 y D-15 (resueltas el 2026-12-17). Satisfechas el 2026-12-17.
- **Condición de cierre:** autorización expresa de la dirección.

### Fase 04 — Portal académico, resumen y perfil

- **Estado:** **CERRADA_POSITIVA** (2026-12-18, dictamen favorable de la dirección sobre `06ce5c2`, instrucción «Cierre de la fase 04 y autorización de la fase 05»). Informe: [`08_INFORME_FASE_04.md`](./08_INFORME_FASE_04.md). Se aprobaron el resumen académico, la composición de los cuatro indicadores, su agregación en el servidor, la distinción entre ausencia de registros y errores de consulta, la credencial institucional, la ficha de datos registrados, la edición comprobada del perfil, la actualización de la identidad del encabezado, la armonización de la administración, la corrección O-03-04 en las pantallas intervenidas, las redirecciones posteriores al registro y al restablecimiento y la separación de la configuración del servicio real. Se aceptaron las desviaciones de la §11 del informe. **Se conservan expresamente los pendientes de validación con el servicio real** (§12 del informe): las 1419 pruebas aprobadas corresponden al simulador y no acreditan por sí mismas la configuración efectiva de Supabase.
- **Ajustes visuales menores autorizados con el cierre** (commit diferenciado, durante la fase 05): (1) distribución interna de los indicadores móviles para evitar la fragmentación innecesaria de «Autoevaluaciones», considerando el mosaico del ícono encima del texto también a 412 px, con dos indicadores por fila y la escala tipográfica aprobada; (2) evitar el estiramiento innecesario de las tarjetas complementarias del resumen de escritorio cuando una columna tenga mucho menos contenido que otra, conservando la distribución en columnas. Sin otra transformación general del resumen ni del perfil.
- **Indicaciones de la autorización:**
  - el sistema visual de la fase 02 y las capturas de referencia conservan su autoridad; sin nueva propuesta estética ni dashboard administrativo convencional;
  - resumen académico conforme a CAP-02: antetítulo institucional, fecha, gran tarjeta con antetítulo «Portal académico», título «Resumen académico», identificación del estudiante, descripción y acciones hacia funciones existentes; cuatro indicadores de D-08 (2 × 2 en móvil y tableta, 4 en una fila en escritorio); tarjetas complementarias sólo con datos con fuente efectiva; un error de consulta no se presenta como cero ni como ausencia de registros;
  - indicadores con funciones de lectura y agregación en `src/lib/formation/server.ts`, sin consultas redundantes por programa, sin claves privilegiadas, sin migraciones, RPC nuevas ni cambios de esquema; trazabilidad documentada (fuente, criterio, consultas, duplicidades, errores, vacíos, paginación y límites);
  - perfil conforme a CAP-04, CAP-01 y CAP-08: credencial (sin matrícula, sin QR, sin mostrar el UUID como identificador), ficha «Datos registrados» y edición con el contrato vigente, comprobando el resultado;
  - administración según D-09: marco y componentes comunes sin transformación funcional; la ocultación de entradas no sustituye la autorización efectiva;
  - **ajuste de integración autorizado** (commit diferenciado): registro sin sesión → acceso con aviso; registro con sesión → resumen académico; con perfil no confirmado → resumen con aviso y acceso a «Mi perfil»; restablecimiento satisfactorio → confirmación y conclusión explícita de la sesión de recuperación con el cierre comprobado de la ampliación correctiva 01, sin afirmar un cierre remoto no confirmado; la evidencia de recuperación no se reutiliza y los cambios de sesión invalidan el estado obsoleto de la página.
- **Alcance:** pantalla de resumen académico (actual `dashboard`) con gran tarjeta institucional, cuadrícula de indicadores y tarjetas informativas; perfil con tarjeta de identificación institucional y formulario; aplicación del sistema visual a administración.
- **Productos:** resumen y perfil conformes; indicadores calculados exclusivamente con datos existentes (véase §6 de `02_CORRESPONDENCIA_VISUAL.md`).
- **Prohibido:** indicadores, matrículas, calendarios o avisos sin fuente de datos real; cambios de permisos, roles o ámbitos.
- **Requisito obligatorio (O-03-04, ampliación correctiva 01 de la fase 03):** corregir en el resumen académico, el perfil y las páginas de administración el tratamiento de un `getUser` fallido o cancelado como «sin sesión» (`router.push('/login')`). Deben distinguirse la ausencia de sesión, el fallo de red y la cancelación de la solicitud al abandonar la página, con pruebas que lo demuestren (incluido WebKit).
- **Criterios de revisión:** F-VIS, F-DATA, F-FRM y F-A11Y; regresiones R-PORT y R-ADM.
- **Dependencias:** fase 02 cerrada; decisiones D-07, D-08, D-09 y D-22 (resueltas el 2026-12-17).
- **Condición de cierre:** autorización expresa de la dirección.

### Fase 05 — Formación, cursos, sesiones, recursos y evaluaciones

- **Estado:** **CERRADA_POSITIVA** (2026-12-18, dictamen positivo de la dirección sobre `b6dc056`, instrucción «Dictamen de dirección — Cierre de fase 05 y apertura de fase 06»). Informes: [`09_INFORME_FASE_05.md`](./09_INFORME_FASE_05.md), [`10_AMPLIACION_CORRECTIVA_01_FASE_05.md`](./10_AMPLIACION_CORRECTIVA_01_FASE_05.md) y [`11_AMPLIACION_CORRECTIVA_02_FASE_05.md`](./11_AMPLIACION_CORRECTIVA_02_FASE_05.md). Se aceptaron expresamente las soluciones de los apartados I a V del informe 11 y las decisiones editoriales E-1 a E-6. **Las incidencias del apartado VI (fallos intermitentes de WebKit) se trasladan formalmente a la fase 06 bajo RG-26.** Se conservan los pendientes de validación con el servicio real (informe 09, §15; informe 10, §6 y §12; informe 11, §9). El cierre de implementación no constituye autorización de puesta en producción.
- **Ampliación correctiva 01** (instrucción «Academia Meriadock — Fase 05 — Ampliación correctiva 01», 2026-12-18): dictamen favorable sobre la composición visual; desviaciones aceptadas (la organización por categorías, provisionalmente, sujeta al cotejo académico); sin rediseño general. Objeto:
  - AC05-01: estabilidad de la prueba del resumen con consultas lentas;
  - AC05-02: cotejo de los 3 diplomados y sus 48 sesiones;
  - AC05-03: identidad y títulos de las lecturas (corrección acotada autorizada de las funciones de títulos de `src/lib/content/github.ts` y `src/lib/formation/presentacion.ts`);
  - AC05-04: integridad del resultado de la autoevaluación (ruta y formulario, sin tocar `submit_assessment`, RPC, esquema, RLS ni criterios);
  - AC05-05: protección evaluativa y pendientes del servicio real.

  Informe: [`10_AMPLIACION_CORRECTIVA_01_FASE_05.md`](./10_AMPLIACION_CORRECTIVA_01_FASE_05.md), con la matriz de cotejo y capturas complementarias. No cierra la fase.
- **Ampliación correctiva 02** (instrucción «Dictamen de dirección — Fase 05 — Ampliación correctiva 02», 2026-12-18): dictamen favorable con observaciones sobre la ampliación correctiva 01; la fase permanece EN_REVISION. Objeto:
  - I: integridad de la retroalimentación parcial en el validador compartido (aciertos ≤ `correct_count`; errores ≤ `total_questions − correct_count`), sin tocar criterios, `submit_assessment`, RPC, esquema ni RLS, y sin recalcular la aprobación;
  - II: distinción visual y semántica entre el estado derivado del historial y el resultado del envío actual, conservando la actualización del historial y la prohibición de reenvíos automáticos;
  - III: ocultación, en la presentación de Academia, de las referencias técnicas internas del corpus y de los elementos exclusivamente de control editorial (E-1), con una regla general sin excepciones por archivo y conservación del contenido, referencias, notas, enlaces pertinentes y consignas; sin modificar los repositorios originales;
  - IV: criterios E-2 a E-6 autorizados y rectificación del inventario de E-6 (Disforia: 15 carpetas `Lecturas/` sin numerar; la sesión 10 contiene `06_Lecturas_de_relectura.md`);
  - V: riesgo de consumo de GitHub registrado como comprobación obligatoria de la fase 06, sin iniciarla ni optimizar la arquitectura;
  - VI: verificación y entrega.

  Informe: [`11_AMPLIACION_CORRECTIVA_02_FASE_05.md`](./11_AMPLIACION_CORRECTIVA_02_FASE_05.md), con la matriz de cotejo regenerada y capturas complementarias. No cierra la fase.
- **Indicaciones de la autorización:**
  - el sistema visual aprobado y las capturas originales conservan su autoridad; experiencia académica elegante, clara, continua y profesional, no de archivos Markdown ni de panel administrativo;
  - Formación: distinguir «Catálogo académico» y «Mis programas»; sólo información comprobada; denominación neutral «programa» cuando el tipo no conste; respetar `access_mode`, `course_access_grants` y `start_course`; sin cobros, precios, licencias ni autorizaciones nuevas; reutilizar las lecturas agrupadas de la fase 04 y documentar consultas, solicitudes, paginación y límites;
  - programa conforme a CAP-09 y CAP-11, con navegación interna por secciones de una misma página (D-20: Resumen, Presentación, Sesiones, Certificado), accesible con teclado; requisitos efectivos sin porcentajes ni requisitos inventados; distinguir recorrido completado, evaluación aprobada, sesión completada y programa acreditado;
  - sesión conforme a CAP-07 y CAP-12, con mosaicos de datos efectivos (programa, sesión N de M, recorrido, autoevaluación) y categorías vigentes de recursos sólo cuando existan; sin nombres técnicos ni rutas de GitHub; la descripción de la autoevaluación procede de la evaluación efectiva o es neutral;
  - lectura editorial (EB Garamond, 19–20 px, interlineado 1,6–1,7, 62–72 caracteres, superficie blanca), sin HTML inseguro ni esquemas ejecutables; ampliaciones del renderizador limitadas a la presentación y documentadas;
  - evaluaciones con calificación del lado servidor, sin exponer respuestas, claves ni explicaciones no revelables en propiedades, HTML, carga RSC o API; sin modificar `submit_assessment` ni introducir criterios;
  - certificados: sólo la interfaz que rodea el documento y su barra de acciones (D-10, D-12); se conservan impresión y guardado en PDF;
  - O-03-04 en todas las rutas de Formación, con la correspondencia entre las restricciones de publicación de los listados y del acceso directo por URL.
- **Alcance:** catálogo, página de curso, página de sesión y organización visual de recursos, lectura de recursos con jerarquía editorial y anchura de lectura adecuada, evaluación, barra de acciones del certificado.
- **Productos:** pantallas de Formación conformes; experiencia de lectura editorial.
- **Prohibido:** reescribir los Markdown fuente; alterar `src/lib/content/github.ts`, `src/lib/content/assessment.ts`, los slugs operativos `recorrido-completo` y `evaluacion`, el cálculo de progreso o la calificación del lado servidor; modificar el documento del certificado salvo D-10.
- **Requisito obligatorio (O-03-04, ampliación correctiva 01 de la fase 03):** verificar y, en su caso, corregir en las pantallas de Formación el mismo defecto: distinguir la ausencia de sesión, el fallo de red y la cancelación de la solicitud al abandonar la página, sin redirigir al acceso por un fallo de red o una cancelación.
- **Criterios de revisión:** F-VIS, F-READ, F-ACA y F-DATA; convenciones de `docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md` §10; regresiones R-FORM y R-CERT.
- **Dependencias:** fase 02 cerrada; decisiones D-07, D-10, D-15 y D-20 (resueltas el 2026-12-17).
- **Condición de cierre:** autorización expresa de la dirección.

### Fase 06 — Validación integral y control de regresiones

- **Estado:** **CERRADA_POSITIVA** (2026-12-19, D-38: la dirección aprueba el dictamen técnico final, `15_DICTAMEN_TECNICO_FASE_06_Y_PREPARACION_FASE_07.md`). Versión en producción `4561ec7`; base de la fase 07, `main` en `2b1edb6`. Los pendientes complementarios (documento 15, §3) no condicionaban el cierre y se conservan como seguimiento.
- **Estado anterior (2026-12-19, antes del dictamen):** **EN_REVISION — Ampliación correctiva 01**.
  - **Publicación autorizada con condición (D-23):** alternativa A de RG-27 y push de los siete commits a `origin/main`, previa comprobación de que el push no actualiza automáticamente la producción.
  - **Push no ejecutado.** La separación no pudo verificarse: no hay acceso a Vercel desde la sesión. Los commits siguen locales y en el paquete de git. La configuración de Vercel que requiere autorización está en `13_AMPLIACION_CORRECTIVA_01_FASE_06.md`, §12.2.
  - **Restricciones vigentes (D-24 a D-28):**
    - el proyecto de Supabase se conserva íntegro, incluidos la autenticación, los usuarios, los permisos y el acceso a Prometeo;
    - sin cambios en la base de datos, RLS, funciones, credenciales ni configuración de autenticación de producción;
    - sin infraestructura adicional de Supabase;
    - CSP en modo informativo;
    - sin promoción del nuevo despliegue.
  - **Condición 5.** La de autenticación real, correo, recuperación y RLS sigue **sin cumplir**. Con D-26, tampoco puede cumplirse mediante un entorno aislado mientras siga vigente.
  - **Intervención externa en Vercel (D-29, 2026-12-19):** `autoAssignCustomDomains: false` en el proyecto `prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv`, aplicado por un operador externo autorizado.
    - Estado: **ejecutada, pendiente de acreditación efectiva**. La consulta del proyecto no expone el valor.
    - Producción sigue en `dpl_Dah4B3ippuxYvKgKM182DxEifP2G`.
    - **El push sigue sin ejecutarse** hasta acreditar C-RG27-01 y el alcance sobre `meriadock-academy-six.vercel.app` (`fase-06-ac01/06_SEGURIDAD_Y_DESPLIEGUE.md`, §5.1).
  - **Publicación (D-32, 2026-12-19):** los commits de la AC01 están en `origin/main` (`32e3133`). Vercel creó `E6Y46k8wH1tFVgKdbwKVvK2KGjNJ` sin asignarlo, y producción sigue en `dpl_Dah4B3…`, verificada. La AC01 queda **publicada en el repositorio, no en producción**: falta la promoción deliberada.
  - **Promoción (D-33, 2026-12-19):** la AC01 está **en producción** (`dpl_4iK8113W…`, `4561ec7`) y verificada sin incidencias que requieran reversión. Condiciones pendientes del dictamen y protocolo de la dirección en `14_VERIFICACION_POSTPROMOCION_Y_PROTOCOLO_DE_DIRECCION.md`.
  - **Acceso real (D-35, 2026-12-19):** la dirección comprobó personalmente el inicio de sesión con su cuenta; queda acreditada la autenticación real. Pendientes clasificadas contra este criterio de cierre, sin ampliarlo (informe 14, §4). **Indispensables restantes:** confirmación por correo y RLS, mediante las consultas de sólo lectura Q3 y Q4 del operador; la recuperación con enlace válido, que requiere decisión de la dirección (comprobación con buzón o resolución por aceptación). Lo demás es complementario.
  - **Recuperación (D-36, 2026-12-19):** resuelta por aceptación de la dirección, con la limitación registrada. Para el cierre sólo faltan Q3 y Q4 y el dictamen expreso.
  - **Q3 y Q4 (D-37, 2026-12-19):** confirmación por correo y RLS comprobadas. **Dictamen técnico final:** todos los criterios originales de cierre cumplidos, comprobados o resueltos; recomendación **CERRADA_POSITIVA**, sujeta al dictamen expreso de la dirección (`15_DICTAMEN_TECNICO_FASE_06_Y_PREPARACION_FASE_07.md`).
- **Estado anterior (entrega de la AC01, 2026-12-18):** **EN_REVISION — Ampliación correctiva 01** (2026-12-18; entrega del operador en `13_AMPLIACION_CORRECTIVA_01_FASE_06.md`, pendiente de dictamen expreso). Los commits funcionales de la ampliación son locales y **no se publicaron**: su publicación queda condicionada a la resolución expresa de RG-27. La condición obligatoria de autenticación real, correo, recuperación y RLS sigue **sin cumplir**. Fase 07 BLOQUEADA.
- **Ampliación correctiva 01** (instrucción «Dictamen de dirección — Fase 06 — Ampliación correctiva 01», 2026-12-18): se acepta la documentación hasta `08a96b1`; la fase permanece EN_REVISION, sin autorización de cierre ni de apertura pública. Objeto: I, RG-27 (identificación del mecanismo GitHub↔Vercel, alternativas con `main` como única rama, conservación de la versión desplegada, promoción deliberada y reversión, sin modificar Vercel ni publicar commits que alcancen producción); II, RG-26 (A-2: desplazamiento suave sólo donde sea pertinente, conservando el movimiento reducido; B-1: redirecciones de acceso antes de transmitir contenido protegido, con autorización excepcional y delimitada sobre `src/middleware.ts` y los mecanismos de carga, conservando O-03-04, autenticación, RLS y RPC); III, correcciones visuales V-01 a V-04 y V-10 (reapertura técnica limitada de componentes de las fases 02, 04 y 05, preservando sus cierres); IV, certificados (V-06 y V-11: criterio único de duración sin cifra sustitutiva, identidad gráfica D-10 conservada, sin alterar la emisión); V, RG-24 (optimización local delimitada en `src/lib/content/github.ts`, sin cambiar permisos, autenticación de repositorios ni identidad editorial, sin caché compartida de información privada; estudio de arquitectura editorial; sin infraestructura nueva ni token de producción); VI, SEG-01 (cabeceras de seguridad locales en `next.config.js`, CSP en modo de informe, sin modificar `meriadock-site` ni la producción); VII, preparación documental de servicios reales; VIII, verificación con baterías separadas; IX, informe 13 y anexos.
- **Estado anterior:** **EN_REVISION** (2026-12-18; entrega del operador en `12_INFORME_FASE_06.md`, pendiente de dictamen expreso). La condición obligatoria de cierre sobre autenticación real, confirmación por correo, recuperación de contraseña y RLS **no está cumplida**: depende de un entorno aislado de Supabase (DR-01 a DR-08, `fase-06/05_SERVICIOS_REALES.md`). RG-26 caracterizado (A y B, debilidad de diseño en B); RG-24 medido en simulación. Autorizada el 2026-12-18 por la instrucción «Dictamen de dirección — Cierre de fase 05 y apertura de fase 06». Objeto de la autorización: inventario consolidado previo; investigación obligatoria de RG-26 (instrumentación y ampliación de pruebas autorizadas; prohibidos los reintentos automáticos, las omisiones, la reducción de exigencias y las ampliaciones arbitrarias de tiempos de espera; un defecto funcional se documenta y requiere autorización para intervenir en su fase); validación visual y funcional integral en los once proyectos; recorridos académicos de los tres diplomados; comprobación obligatoria de consumo de GitHub (RG-24) sin credenciales de producción ni optimizaciones de arquitectura; revisión del entorno de servicios reales (D-11) sin operar contra producción ni crear infraestructura; regresión completa e informe `12_INFORME_FASE_06.md` con valoración de la preparación operativa. Entrega como EN_REVISION.
- **RG-26 (trasladado de la fase 05):** deberá quedar resuelto o suficientemente caracterizado para dictamen expreso de la dirección antes del cierre de la fase.
- **Alcance:** ejecución completa del protocolo sobre todas las pantallas; comparación final con capturas; verificación bajo `https://www.meriadock.org.mx/academia` (rewrite de `meriadock-site`); informe de desviaciones residuales.
- **Productos:** informe de validación con evidencia (capturas por viewport, resultados de pruebas, desviaciones aceptadas o pendientes).
- **Prohibido:** corregir en esta fase defectos de diseño mayores sin reabrir la fase de origen con autorización.
- **Criterios de revisión:** todos los criterios F-* y R-* aplicables.
- **Dependencias:** fases 02–05 cerradas (cumplida el 2026-12-18); decisión D-11 (resuelta el 2026-12-17: preferencia por entorno aislado; sin contaminar producción).
- **Preparación previa a `e2e/servicio-real.spec.ts` (instrucción del 2026-12-17, §IX):** configuración de pruebas independiente de la del simulador; verificar expresamente que el proyecto no es el de producción, que los enlaces de recuperación de un solo uso no se reutilizan entre los once proyectos de Playwright, que los perfiles persistentes de navegador no se comparten concurrentemente y que no se exponen credenciales, cookies ni tokens en informes o capturas. La activación de una variable de entorno no garantiza por sí sola el aislamiento. Sin ejecución contra producción ni infraestructura adicional sin autorización.
- **Comprobación obligatoria de consumo de la API de GitHub (ampliación correctiva 02 de la fase 05, §6 de su informe):** medir las solicitudes y la cuota con el token de producción con caché fría, con caché caliente, en navegación ordinaria (catálogo, programa, sesión, lectura y autoevaluación) y con concurrencia. Antecedente: en el cotejo de 48 sesiones las solicitudes simuladas pasaron de 994 a 1182 (+19 %) por la lectura del Markdown para presentar títulos académicos (ampliación correctiva 01). Cualquier optimización de arquitectura requiere autorización.
- **Pendientes de validación con el servicio real (ampliación correctiva 01 de la fase 03, §5 de su informe):** autenticación real, confirmación por correo, recuperación de contraseña (enlace real, evento `PASSWORD_RECOVERY`, reclamación `amr`), políticas RLS de `user_profiles` y conteo de filas de PostgREST en la actualización del perfil.
- **Condición de cierre:** autorización expresa de la dirección. **No podrá cerrarse positivamente** sin resolver o comprobar expresamente la autenticación real, la confirmación por correo, la recuperación de contraseña y las políticas RLS.

### Fase 07 — Ampliación funcional posterior

- **Estado:** **CERRADA_POSITIVA** (2026-12-20, D-51, decisión B), con F07-01 a F07-05 en producción (D-50). Abierta el 2026-12-19 (D-38). Las candidatas no abiertas salen del programa de transformación.
- **F07-01:** **APROBADA** (2026-12-19, D-40; informe `16_F07-01_BIBLIOTECA_Y_LECTOR.md`). Decisiones D-39: sólo con sesión y lector integrado. En `main`, sin promover; pendientes, sin bloquear el desarrollo (D-41), la comprobación O-1 del token de contenidos (RG-32), la promoción O-2 (autorizada antes de O-1) y la comprobación funcional en producción. Alcance: catálogo, ficha y lectura del PDF definitivo a partir de `catalogo.json` de `kagenomusuko-svg/publicaciones`, en sólo lectura. Sin migraciones ni infraestructura nueva, y sin cambios en `publicaciones` ni en el sitio institucional. Fuera de alcance: progreso de lectura, marcadores y préstamos.
- **F07-02:** **APROBADA** (2026-12-19, D-43; informe `17_F07-02_ACCESOS_A_PROGRAMAS.md`). Accesos institucionales, primer incremento (D-41, D-42): concesiones individuales por persona y programa sobre `course_access_grants`, sin migraciones. En `main`, sin promover; pendientes la consulta de sólo lectura Q5 (RG-33), el ajuste del contrato si procede, la promoción y la comprobación en producción.
- **F07-03:** **APROBADA** (2026-12-20, D-46; informe `18_F07-03_PREGUNTAS_FRECUENTES.md`). Preguntas frecuentes (FD-11), página pública con contenido verificable (D-44). En `main`, sin promover. Dos respuestas dependen de F07-01 y F07-02: se promueve con ellos o después.
- **F07-04:** **APROBADA** (2026-12-20, D-46; informe `19_F07-04_CURSOS_GRATUITOS_Y_DE_PAGO.md`). Cursos gratuitos y de pago sin cobro en línea (D-45): modalidades, costo registrado e inscripción por correo, con acceso mediante concesión de F07-02. Sin migraciones. En `main`, sin promover; pendientes la consulta de sólo lectura Q6 (RG-34), el ajuste de la unidad si procede, la promoción con F07-02 o después y la comprobación en producción.
- **F07-05:** **APROBADA** (2026-12-20, D-48; informe `20_F07-05_PROMETEO_ACADEMICO.md`). Prometeo académico, acceso y administración (D-47): el resumen muestra el acceso propio y enlaza con la isla `/tecnologia/Prometeo`, que ya ejecuta el motor del lado servidor; `/admin/prometeo` habilita y retira el acceso sobre `prometeo_access`. Sin migraciones ni cambios en Prometeo. En `main`, sin promover; pendientes la consulta de sólo lectura Q7 (RG-35), el ajuste del contrato si procede, la promoción y la comprobación en producción.
- **Consultas y promoción (2026-12-20):** Q5 a Q7 reunidas en una sola consulta de sólo lectura y secuencia de promoción en `21_F07_CONSULTAS_Q5-Q7_Y_PROMOCION.md`. `main` contiene los cinco incrementos: promoción conjunta **autorizada por D-49** tras examinar Q5–Q7 y resolver las incidencias; O-1 después de la promoción. Q5–Q7 recibidos y cotejados (documento 21, §5): F07-02 ajustado (`7fa7e32`), regresión completa sin fallos, los cinco incrementos compatibles. Promoción conjunta **ejecutada** el 2026-12-20 a las 09:12:24 UTC (D-50; `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`, de `e7e5c60`): F07-01 a F07-05 **en producción**. Comprobación posterior 10/10, sin regresiones (documento 21, §7). Pendiente O-1 (§7.2). HC-01 sigue siendo el último hito.
- **Condiciones vigentes:** las del documento 15, §4.2.
- **Horizonte registrado (no autorizado; fuera del programa desde D-51):** biblioteca integrada; lectores de libros y publicaciones; cursos gratuitos y de pago; accesos institucionales; laboratorios de simulación; Prometeo académico con ejecución protegida del lado servidor (sin descarga del motor ni ejecución fuera de la infraestructura autorizada); proyectos de investigación individuales y colectivos; herramientas profesionales sujetas a autorización y licencia; diferencias funcionales identificadas en la fase 01.
- **Regla:** cada funcionalidad exigirá su propio inventario, diseño de datos, autorización de migraciones y protocolo de validación.
- **Preparación (2026-12-19):** procedimiento por funcionalidad, candidatas y propuesta de primera funcionalidad (F07-01, biblioteca integrada y lector de publicaciones, sin migraciones) en `15_DICTAMEN_TECNICO_FASE_06_Y_PREPARACION_FASE_07.md`, §4. Sin autorización todavía.

### Candidatos de desarrollo posterior (fuera del mapa rector actual)

- **Entorno didáctico de Prometeo en Academia** (registrado el 2026-12-20, D-52): ejercicios prácticos de metrología causal dentro de Academia. **No iniciado.** No interfiere con el cierre de HC-01. Exigirá autorización específica, su propio inventario y su diseño. Tendrá en cuenta que el motor de Prometeo se ejecuta protegido en su propia isla (informe 20, §2) y el plan rector de Prometeo.

### Hito final HC-01 — Restitución de la configuración original de Vercel

- **Naturaleza:** **último hito obligatorio** del programa de transformación (determinación de la dirección del 2026-12-19, D-30). El programa no puede darse por concluido sin él.
- **Estado:** **CUMPLIDO** (2026-12-21, dictamen favorable D-55). **El programa de transformación queda cerrado.** Preparado en `22_HC-01_PREPARACION.md`; decisiones A a D aprobadas (D-51); acta `23_HC-01_ACTA_DE_CIERRE.md`.
  - Componente 1: **cumplido** (D-54). La versión definitiva es `e7e5c60`; O-1 no la bloquea.
  - Componente 2: acreditado por D-50.
  - Componente 3: **cumplido** (equipo y operador; cinco alias conciliados).
  - O-1: **abierta, en seguimiento posterior; no bloquea (D-54)**. Causa confirmada: el token no alcanza `publicaciones` (404). La ampliación está autorizada por D-53 y sin ejecutar (documento 21, §7.4 y §7.5).
  - Componente 4: **cumplido** (2026-12-21, 16:02:48 UTC; D-54).
  - Componente 5: **cumplido** funcionalmente; dominios 4/4 asignados solos a `dpl_2DP7TPGACeBQsqA99dbH3B5Wonkq`.
  - Componente 6: acta definitiva con dictamen favorable (D-55).
  - Siguiente etapa: deliberación **abierta** (`24_DELIBERACION_SIGUIENTE_ETAPA.md`), sin implementación autorizada.
- **Fundamento:**
  - La desactivación de la asignación automática de dominios productivos (`autoAssignCustomDomains: false`, D-29) es una **medida temporal de control** durante la transformación.
  - No es una modificación permanente del modelo operativo.
- **Componentes, en este orden:**
  1. Aprobación de la versión definitiva de Academia.
  2. Promoción deliberada del despliegue aprobado.
  3. Verificación del funcionamiento de Academia y de su integración institucional (rewrite de `www.meriadock.org.mx/academia`).
  4. Restitución de la asignación automática de dominios productivos mediante `autoAssignCustomDomains: true`.
  5. Verificación de la configuración restituida.
  6. Acta documental de cierre.
- **Dependencias:**
  - aprobación de la versión definitiva (fase 06 cerrada positivamente y, en su caso, las ampliaciones que la dirección autorice);
  - acceso de quien administra el proyecto en Vercel.
- **Verificación de la restitución.** Es necesaria porque la consulta del proyecto no expone el valor del ajuste. Se acredita:
  - leyendo el valor persistido en el panel o en una lectura de la API que lo devuelva;
  - y comprobando que el siguiente despliegue productivo se asigna automáticamente a los dominios.
- **Productos:**
  - acta de cierre con el despliegue promovido;
  - las huellas de producción antes y después;
  - el valor restituido y su verificación;
  - el estado final de los dominios.

## 3. Archivos previstos por fase

Leyenda: **M** = modificación prevista; **N** = archivo nuevo previsto; **L** = sólo lectura/reutilización, no debe modificarse; **R** = retiro o sustitución aprobada.

### Fase 02

| Archivo | Acción | Motivo |
| --- | --- | --- |
| `tailwind.config.js` | M | Fichas de color (variantes tonales de `#1E4C45`, plata, grises), escala tipográfica, radios, sombras. |
| `src/app/globals.css` | M | Variables CSS, capas de componentes (`btn-*`, `input-field`, `label-field`, tarjetas), fondo claro operativo. Conservar las clases `.site-header` y `.site-footer` (dependencia del certificado). |
| `src/app/layout.tsx` | M | Separar marco público y marco autenticado sin romper `AuthModalProvider`. |
| `src/components/InstitutionalHeader.tsx` | R | Consolidado en `src/components/navigation/SiteHeader.tsx` (D-05): encabezado público flotante y encabezado autenticado con hamburguesa y avatar. |
| `src/components/Footer.tsx` | R | Consolidado en `src/components/navigation/SiteFooter.tsx` (D-05): pie conforme a la referencia; sello circular enlazado a `/home`. |
| `src/components/Sidebar.tsx` | R | Sustituido por el cajón de navegación (D-02: patrón de la referencia también en escritorio). Sus entradas de administración pasan al cajón con el mismo criterio de rol. |
| `src/components/Header.tsx` | R | Componente residual que devuelve `null`; retiro aprobado (D-06). |
| `src/app/dashboard/page.tsx`, `src/app/profile/page.tsx`, `src/app/admin/**/page.tsx` | M mínima | Sólo retirar las importaciones y usos de `Header` y `Sidebar` (ajuste imprescindible); su contenido es de la fase 04. |
| `package-lock.json` | M | Resincronización en commit separado (D-14). |
| `package.json`, `package-lock.json` | M | Playwright para pruebas (D-13). |
| `playwright.config.ts`, `e2e/*` | N | Pruebas funcionales y visuales (D-13). |
| `src/components/Loading.tsx`, `EmptyState.tsx`, `ErrorAlert.tsx` | M | Reexportan los estados comunes de `src/components/ui/States.tsx`. |
| `src/lib/institucional.ts` | N | Datos y enlaces institucionales reales del marco (D-19). |
| `src/app/sistema-visual/*` | N | Catálogo interno de componentes; 404 salvo `ACADEMIA_SISTEMA_VISUAL=1`. |
| `.gitignore` | M | Resultados de pruebas. |
| `src/components/ui/*` | N | Componentes comunes de §5.5 de la especificación (D-05). |
| `src/components/navigation/*` | N | Encabezados, cajón, menú de cuenta con avatar por iniciales, pie y sesión del marco. |

### Fase 03

| Archivo | Acción | Motivo |
| --- | --- | --- |
| `src/app/page.tsx` | M | Portada pública. Retirar acentos azul, verde y morado fuera de paleta. |
| `src/components/AuthModalProvider.tsx` | M o R | Los formularios pasan a páginas completas (D-04). Conservar `signInWithPassword`, `signUp`, metadatos y actualización de `user_profiles`. Retirar el diálogo sólo tras comprobar que las páginas sustituyen todas sus funciones y consumidores. |
| `src/app/login/page.tsx`, `src/app/register/page.tsx` | M | Páginas completas (D-04, opción B). Hoy devuelven `null` y el proveedor abre el modal por `pathname`. |
| `src/app/forgot-password/page.tsx`, `src/app/reset-password/page.tsx` | M | Eliminar el encabezado propio con emoji 🎓 duplicado bajo el encabezado institucional. |
| `src/app/account-suspended/page.tsx`, `src/app/account-inactive/page.tsx` | M | Mismo caso. |
| `src/app/verificar/[token]/page.tsx`, `src/app/verificar-certificado/[token]/page.tsx` | M (sólo presentación) | Páginas públicas de verificación. Decisión D-12 sobre la duplicidad de rutas. |

### Fase 04

| Archivo | Acción | Motivo |
| --- | --- | --- |
| `src/app/dashboard/page.tsx` | M | Resumen académico: tarjeta institucional, indicadores reales, tarjetas informativas. |
| `src/app/profile/page.tsx` | M | Tarjeta de identificación institucional y formulario espacioso. |
| `src/app/admin/page.tsx`, `src/app/admin/{users,roles,scopes,audit}/page.tsx` | M (sistema visual) | Aplicación del sistema; sin cambio de permisos. Alcance según D-09. |
| `src/lib/formation/server.ts` | M acotada | Consultas de lectura y agregación para los indicadores (D-08); sin tocar progreso ni acreditación. |
| `src/lib/authorization.ts`, `src/types/index.ts` | L | Roles, estado de cuenta y perfil. |

### Fase 05

| Archivo | Acción | Motivo |
| --- | --- | --- |
| `src/app/formacion/page.tsx` | M | Catálogo/mis programas. |
| `src/app/formacion/[courseSlug]/page.tsx` | M | Página de curso: tarjeta institucional, avance, presentación, sesiones. |
| `src/app/formacion/[courseSlug]/[moduleSlug]/page.tsx` | M | Organización visual de recursos de sesión. Retirar el subtítulo fijo «5 reactivos · mínimo 3 correctos» (defecto P-03) sólo con autorización. |
| `src/app/formacion/[courseSlug]/[moduleSlug]/recurso/[resourceSlug]/page.tsx` | M (sólo marcado) | Lectura editorial. Conservar `prepareAcademicMarkdown` y la navegación anterior/siguiente hasta la autoevaluación. |
| `src/app/formacion/[courseSlug]/presentacion/recurso/[resourceSlug]/page.tsx` | M (sólo marcado) | Igual criterio. |
| `src/app/formacion/[courseSlug]/[moduleSlug]/evaluacion/page.tsx` | M (sólo marcado) | Evaluación. |
| `src/components/formation/ResourceTile.tsx` | M | Iconografía y colores dentro de paleta (hoy cielo, ámbar, rosa, violeta). |
| `src/components/formation/MarkdownArticle.tsx` | M (sólo clases) | Jerarquía editorial, medida de línea, interlineado. Sin cambiar el parseo. |
| `src/components/formation/AssessmentForm.tsx` | M (sólo presentación) | Conservar el `fetch` a `/academia/api/formation/assessment` y el contrato de respuesta. |
| `src/components/formation/StartCourseButton.tsx`, `CompleteSessionButton.tsx`, `PrintCertificateButton.tsx` | M (sólo presentación) | Conservar las RPC `start_course` y `mark_lesson_complete`. |
| `src/app/certificado/[token]/page.tsx` | M acotada | Sólo la barra de acciones, salvo D-10. |
| `src/lib/content/*`, `src/app/api/formation/assessment/route.ts` | L | Contratos de contenido y calificación. |

### Fase 06

| Archivo | Acción | Motivo |
| --- | --- | --- |
| `e2e/*` | M | Ampliación de las pruebas creadas desde la fase 02 (D-13). |
| `docs/transformacion-visual/*` | M | Informe de validación y actualización de estado. |
| **Ampliación correctiva 01** | | |
| `src/lib/acceso-de-servidor.ts`, `src/lib/formation/acceso.ts`, `src/lib/formation/contexto.tsx`, `src/app/{formacion,dashboard,profile,admin}/layout.tsx`, `src/app/formacion/[courseSlug]/[moduleSlug]/layout.tsx`, grupos `(catalogo)`, `(programa)` y `(sesion)` y sus `loading.tsx`, `src/app/dashboard/page.tsx` | N/M | B-1 (RG-26) |
| `src/app/globals.css`, `src/app/layout.tsx`, `src/components/navigation/DesplazamientoDeAnclas.tsx` | M/N | A-2 (RG-26) |
| `src/components/ui/Cards.tsx`, `src/components/ui/Identity.tsx`, `src/app/not-found.tsx`, `src/app/formacion/(catalogo)/page.tsx`, `src/app/admin/users/page.tsx`, `src/components/formation/MarkdownArticle.tsx` | M/N | V-01 a V-04 y V-10 |
| `src/lib/certificados/duracion.ts`, `src/app/certificado/[token]/page.tsx`, `src/app/verificar/[token]/page.tsx`, `src/app/verificar-certificado/[token]/page.tsx` | N/M | V-06 y V-11 |
| `src/lib/content/github.ts`, `e2e/api-github-simulada.cjs`, `e2e/github-simulado.cjs`, `scripts/cotejo-de-fuentes.mjs` | M/N | RG-24 |
| `next.config.js` | M | SEG-01 |
| `e2e/ac06-*.spec.ts`, `e2e/mock-supabase.mjs`, `e2e/f06-recorridos-diplomados.spec.ts`, `scripts/rg26-redireccion-webkit/`, `scripts/comparacion-de-capturas.cjs` | N/M | Verificación |

### Archivos que ninguna fase visual debe modificar sin autorización expresa

`next.config.js`, `src/middleware.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/content/github.ts`, `src/lib/content/assessment.ts`, `src/app/api/formation/assessment/route.ts`, `src/lib/certificates/*`, `src/components/certificates/*`, `public/firma.svg`, `.env.example`, y cualquier objeto de Supabase.

Autorizaciones expresas concedidas hasta ahora sobre esta lista (ampliación correctiva 01 de la fase 05; la ampliación correctiva 02 no modificó ninguno de estos archivos): en `src/lib/content/github.ts`, sólo las funciones de extracción de títulos (no la autenticación de GitHub, el descubrimiento ni los repositorios de origen); en `src/app/api/formation/assessment/route.ts`, sólo la comprobación del resultado y la clasificación de los fallos (sin cambiar la llamada a `submit_assessment`, la lista blanca ni la regla de las explicaciones).

Autorizaciones excepcionales de la ampliación correctiva 01 de la fase 06: `src/middleware.ts` y los mecanismos de carga, sólo para resolver las redirecciones de acceso antes de transmitir contenido (B-1; el middleware **no** se modificó, anexo `fase-06-ac01/01_RESOLUCION_RG-26.md`); `src/lib/content/github.ts`, sólo para deduplicación, concurrencia limitada, reutilización de metadatos e invalidación (RG-24), sin cambiar permisos, autenticación de repositorios ni identidad editorial; `next.config.js`, sólo lo estrictamente necesario para las cabeceras de seguridad (SEG-01). `src/lib/certificates/*` y `src/components/certificates/*` no se modificaron; el criterio de duración vive en `src/lib/certificados/duracion.ts` y lo usan las tres vistas del certificado (apartado IV).
