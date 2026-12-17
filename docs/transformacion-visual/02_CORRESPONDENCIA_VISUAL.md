# Fase 01 — Correspondencia visual y especificación

Estado: **APROBADO** con el cierre de la fase 01 (2026-12-17). Las resoluciones D-00 a D-22 prevalecen sobre cualquier texto de este documento que las contradiga (`04_RIESGOS_Y_DECISIONES.md`, §2).

Revisión 3 (2026-12-17): incorpora las resoluciones de la dirección (terminología D-07, indicadores D-08, decisiones D-01 a D-22). Revisión 2 (2026-12-17): incorpora el examen individual de las 13 capturas entregadas por la dirección. La revisión 1 (2026-12-16) se redactó sin capturas.

## 1. Registro de capturas de referencia

### 1.1 Condiciones de las capturas

- **Cantidad:** 13 imágenes JPEG de 714 × 1599 px, entregadas el 2026-12-17.
- **Dispositivo:** teléfono Android con navegador Chrome, en orientación vertical. **No hay capturas de tableta ni de escritorio.**
- **Escala estimada:** ≈ 0,576 px CSS por píxel de imagen, lo que corresponde a un viewport de ≈ 411 px CSS. Es una inferencia: el margen lateral (≈ 24 px CSS) y la separación de la retícula (≈ 16 px CSS) coinciden con la escala de 4 px. **Todas las medidas en px CSS de este documento son estimaciones con ± 2 px**, salvo que se indique otra cosa.
- **Datos personales:** las capturas contienen datos personales del titular de la cuenta (matrícula, nombre, correo, CURP, teléfono, fecha de nacimiento, sexo, domicilio). **No se transcriben aquí** y se sustituyen por «[dato personal]». Las imágenes no se versionan en el repositorio (D-03). Su integridad se identifica por el prefijo de la huella SHA-256.
- **Material de terceros:** logotipos del INFP y de Morena, fotografías de personas, textos partidistas, iconos de redes sociales, reCAPTCHA y enlaces externos. Se registran para describir la composición y **quedan excluidos** de todo producto de Academia (F-ID-04 y F-ID-05).

### 1.2 Registro

| Id | Archivo de entrega (SHA-256, prefijo) | Pantalla | Estado de sesión | Cobertura |
| --- | --- | --- | --- | --- |
| CAP-01 | `1.jpg` (`296bfb411ee44ded`) | Ficha «Persona · Datos registrados» | Autenticada | Parcial (desplazada) |
| CAP-02 | `2.jpg` (`070baa70b7892046`) | Resumen académico | Autenticada | Parte superior |
| CAP-03 | `3.jpg` (`82aaa4c58a8df6eb`) | Genera tu matrícula: registro, paso 1 | Pública | Parte superior |
| CAP-04 | `4.jpg` (`23bbc06e005bdbbd`) | Mi perfil: credencial | Autenticada | Parte superior |
| CAP-05 | `5.jpg` (`7fcc49f413279500`) | Cajón de navegación abierto | Autenticada | Completa |
| CAP-06 | `6.jpg` (`eded4409909a043c`) | Acceso al portal | Pública | Parte superior |
| CAP-07 | `7.jpg` (`b47e50abf4f09fda`) | Recursos de sesión: cabecera | Autenticada | Parte superior |
| CAP-08 | `8.jpg` (`d89df1a4488d2e6e`) | Ficha de datos (continuación) y «Postulación · Datos del trámite» | Autenticada | Parcial |
| CAP-09 | `9.jpg` (`0ef788f19bbd9923`) | Seguimiento académico del curso: documentos y constancias | Autenticada | Completa |
| CAP-10 | `10.jpg` (`3b2d9767a0bee573`) | Mi perfil: código QR desplegado | Autenticada | Parcial |
| CAP-11 | `11.jpg` (`1bf287827d91df7e`) | Seguimiento académico del curso: avance y requisitos | Autenticada | Parcial |
| CAP-12 | `12.jpg` (`a02ef7f231f930d3`) | Recursos de sesión: información y estado vacío | Autenticada | Parcial |
| CAP-13 | `13.jpg` (`79cef8ce5251cd57`) | Pie de página público con encabezado flotante | Pública | Parcial |

### 1.3 Examen individual

**CAP-01 · Ficha de datos registrados.** Fondo gris muy claro (≈ `#F9FAFC`). Contenedor blanco con borde fino en guinda (≈ 1,5 px) y esquinas redondeadas. Dentro, con margen (≈ 22 px), lleva una banda de encabezado sólida guinda (≈ `#53181E`) **sin radio**, con ícono lineal, antetítulo «PERSONA» en mayúsculas espaciadas de tono claro y título «Datos registrados» blanco en negrita. Debajo hay pares etiqueta/valor en columna: la etiqueta en guinda oscuro seminegrita (≈ 14 px) y el valor en gris oscuro regular (≈ 15 px), con un filete gris fino bajo cada valor. El ritmo es muy amplio (≈ 110 px por par). Es una ficha de sólo lectura. Campos: matrícula, nombre completo, correo, CURP, teléfono, fecha de nacimiento, sexo [datos personales].

**CAP-02 · Resumen académico.**
- *Encabezado autenticado:* blanco, a todo el ancho, no flotante, con filete gris inferior; alto ≈ 73 px. A la izquierda, un botón hamburguesa cuadrado (≈ 40 px, radio ≈ 10 px, borde y sombra suaves) y el logotipo. A la derecha, un avatar circular (≈ 44 px) con la inicial en negrita, fondo crema (≈ `#F5E2C1`) y borde dorado.
- *Fondo:* cálido muy claro (≈ `#F5F4F0`); margen lateral ≈ 24 px.
- *Encabezado de página:* antetítulo institucional en mayúsculas espaciadas doradas (≈ 11 px, interletraje ≈ 0,2 em) y una línea de fecha con ícono de calendario en gris (≈ 13 px).
- *Gran tarjeta institucional:* degradado diagonal guinda (≈ `#591E20` abajo a la izquierda → `#73323A` arriba a la derecha), radio ≈ 16–20 px, relleno ≈ 24 px y un gran arco circular decorativo muy tenue. Contiene:
  - antetítulo dorado claro («PORTAL DE PARTICIPANTES»);
  - título «Resumen académico.» blanco en peso muy alto (≈ 28 px), con el punto final en dorado como acento;
  - línea «Participante: [dato personal]» y una descripción en blanco translúcido (≈ 16 px, interlineado ≈ 1,6);
  - dos acciones: un botón primario claro crema (≈ `#FFF9EF`, radio ≈ 12 px, ícono a la izquierda y flecha a la derecha, texto guinda) y un enlace secundario en crema con flecha diagonal.
- *Cuadrícula de indicadores:* 2 × 2, separación ≈ 16 px. Tarjetas blancas con borde muy tenue y radio ≈ 12–16 px. Cada una lleva un mosaico de ícono (≈ 30 px, radio ≈ 10 px) con fondo tintado distinto (rosado, crema, azul grisáceo, verde grisáceo), la cifra en negrita (≈ 24 px), una etiqueta seminegrita (≈ 15 px) y una subetiqueta gris (≈ 13 px).
- *Sección «Agenda de sesiones»:* tarjeta blanca con antetítulo dorado, título «Sesión en curso» y un botón circular de ícono a la derecha. Contiene un elemento de agenda con la fecha grande en negrita, insignia verde «EN CURSO» y nombre del curso.

**CAP-03 · Registro (paso 1).**
- *Encabezado visual:* imagen fotográfica a todo el ancho con logotipo partidista y personas (**excluido**), seguida de una banda guinda con título en mayúsculas y aviso de gratuidad y privacidad.
- *Título de página:* grande (≈ 30 px) que combina peso regular y negrita («Genera tu **Matrícula**»).
- *Regreso:* botón delineado en píldora «← Volver al portal».
- *Tarjeta del formulario:* blanca, radio ≈ 16 px, sombra suave. Dentro, un paso numerado centrado en guinda seminegrita («PASO 1. — …»), descripción gris centrada y opciones como tarjetas delineadas con mosaico de ícono guinda sólido, título y subtítulo.
- *Función mostrada:* registro asistido por lectura de la credencial INE (FD-12).

**CAP-04 · Mi perfil: credencial.**
- *Encabezado de página:* antetítulo dorado «IDENTIDAD INSTITUCIONAL», título «Mi perfil.» en guinda muy oscuro (≈ `#3A0A12`) con punto dorado (≈ 28 px, peso muy alto) y descripción gris azulada (≈ `#606873`, ≈ 15 px).
- *Credencial:* tarjeta con degradado guinda, radio ≈ 16–20 px y círculos concéntricos decorativos a la derecha. Contiene:
  - el logotipo en una caja crema redondeada (**excluido**) y, a la derecha, el antetítulo «PORTAL DE FORMACIÓN»;
  - avatar cuadrado redondeado translúcido con la inicial;
  - antetítulo dorado «NOMBRE COMPLETO» y el nombre en blanco, mayúsculas y negrita, con dos pequeñas estrellas doradas decorativas;
  - una caja interior translúcida con borde tenue, «MATRÍCULA INSTITUCIONAL», el valor y un botón para copiar (cuadrado crema);
  - un filete y una fila final con ícono de edificio, nombre de la institución y subtítulo.
- *Tarjeta «Identificación digital · Código QR de identificación»:* mosaico de ícono crema, selector de curso y botón primario guinda «Ver QR».

**CAP-05 · Cajón de navegación.**
- *Panel:* blanco desde la izquierda (≈ 72 % del ancho) sobre un velo gris translúcido que cubre el resto.
- *Contenido superior:* logotipo (**excluido**).
- *Entradas:* ícono lineal guinda y texto (≈ 16 px), alto ≈ 48 px: Inicio, Mi perfil, Calendario, Agenda diaria, Convocatorias, Cursos. La entrada activa es una barra guinda sólida con radio ≈ 8 px, texto e ícono blancos.
- *Pie del cajón:* filete y botón ancho «CERRAR SESIÓN» guinda claro (≈ `#833332`), mayúsculas, ícono de salida, alto ≈ 48 px.

**CAP-06 · Acceso al portal.**
- *Fondo:* guinda muy oscuro (≈ `#320816`) con grandes formas diagonales.
- *Encabezado público flotante:* tarjeta blanca separada ≈ 20 px de los bordes, alto ≈ 65 px, radio ≈ 8 px, sombra discreta, logotipos a la izquierda (**excluidos**) y hamburguesa delineada a la derecha.
- *Tarjeta de acceso:* blanca, radio ≈ 14 px, superpuesta al fondo, con antetítulo dorado centrado «PORTAL DE MATRÍCULA», título centrado «Acceso al portal» (≈ 28 px, peso muy alto, guinda oscuro) y descripción gris centrada.
- *Campos:* etiqueta guinda seminegrita, campo con ícono a la izquierda y subrayado. El fondo azul claro es el autocompletado del navegador, **no un estilo de la referencia**.
- *Elementos funcionales:* reCAPTCHA (FD-14) y casilla «Recuérdame» (FD-15).
- *Botones:* un primario guinda sólido a todo el ancho (radio ≈ 8–10 px, alto ≈ 44 px, flecha a la derecha) y dos secundarios delineados en guinda a todo el ancho («Registrar o recuperar tu cuenta», «Olvidé mi contraseña…»).

**CAP-07 · Recursos de sesión: cabecera.**
- *Tarjeta guinda casi a sangre:* margen ≈ 10 px y radio inferior ≈ 16 px. Arriba, el botón «← Volver a sesiones» crema a todo el ancho.
- *Encabezado:* antetítulo dorado con ícono «RECURSOS DE SESIÓN», título blanco en negrita (≈ 24 px) y descripción en blanco translúcido.
- *Lista de mosaicos de dato:* fondo claro translúcido sobre guinda (≈ `#E2D8D9`), radio ≈ 12 px, alto ≈ 54 px y separación ≈ 12 px. Cada mosaico lleva un ícono lineal guinda, una etiqueta en mayúsculas pequeña gris azulada y el valor en negrita. Datos: curso, número de sesión, inicio, fin y estatus. La referencia muestra valores crudos («Sin definir», «En_curso») que **no deben reproducirse** como defecto.

**CAP-08 · Ficha de datos (continuación) y postulación.** Continúa la ficha de CAP-01 con entidad, municipio y código postal [datos personales]. Debajo, una segunda tarjeta idéntica en estructura, «POSTULACIÓN · Datos del trámite», con fecha de postulación, estado de la postulación y resultado de validación (FD-02).

**CAP-09 · Seguimiento académico del curso: documentos.**
- *Tarjeta guinda:* enlace dorado «← Volver a mis cursos», antetítulo dorado «SEGUIMIENTO ACADÉMICO DEL CURSO», título del curso en blanco y negrita (≈ 24 px) y la línea «Inscripción: [fecha]».
- *Estado y navegación:* píldora de estado «activo» con ícono de verificación (fondo verde muy claro y texto verde) y un grupo de botones-pestaña delineados translúcidos con ícono (Resumen, Sesiones, Mis documentos recibidos, Recursos de la sesión). La pestaña activa va en crema sólido.
- *Contenido:* tarjeta blanca «Documentos y constancias» con descripción y estado vacío dentro de una caja de borde discontinuo y fondo gris muy claro.

**CAP-10 · Mi perfil: código QR.** Continuación de CAP-04. El QR personal de identificación aparece en guinda, con patrones de posición redondeados, dentro de una caja blanca con borde (FD-03).

**CAP-11 · Seguimiento académico del curso: avance y requisitos.** Tarjeta blanca con antetítulo dorado «SEGUIMIENTO ACADÉMICO», título «Avance del curso» y descripción. Lista de tarjetas de requisito con fondo tintado suave (crema o gris azulado), borde tenue y radio ≈ 12–16 px, cada una con mosaico de ícono, antetítulo dorado, estado en negrita y explicación gris:
- «En plataforma · No requerido»;
- «Trabajo final · No requerido»;
- «Asistencia · Sin sesiones registradas», con barra de progreso y nota «Mínimo para acreditar»;
- «Acreditación pendiente», con ícono de reloj de arena.

**CAP-12 · Recursos de sesión: información y estado vacío.** Mosaicos de dato de CAP-07. Debajo, una tarjeta blanca con aviso destacado (fondo crema, borde dorado tenue, antetítulo dorado con ícono) que contiene el enlace de videoconferencia (FD-06). Al final, un estado vacío centrado con ícono de carpeta y el texto «Esta sesión todavía no tiene recursos publicados».

**CAP-13 · Pie público.**
- *Encabezado flotante:* el de CAP-06 permanece fijo al desplazar.
- *Pie:* guinda sólido (≈ `#53181E`) con filete dorado superior. Contiene:
  - una caja blanca con logotipos (**excluida**);
  - un párrafo institucional (≈ 16 px, interlineado ≈ 1,6);
  - una fila de botones circulares translúcidos con iconos de redes sociales;
  - los encabezados de columna «ACCESOS RÁPIDOS» y «CONTACTO Y SOPORTE» en dorado, mayúsculas y seminegrita;
  - enlaces en blanco, y correo y ubicación con ícono lineal;
  - un filete y el copyright centrado.

### 1.4 Pantallas o estados sin captura

No hay referencia directa para:

- composiciones de **tableta y escritorio** de todas las pantallas (D-16);
- portada pública completa (sólo se ven el encabezado y el pie);
- formulario de registro con campos (sólo se ve la elección del paso 1);
- recuperación y restablecimiento de contraseña (sólo se ve el botón);
- listado «Mis cursos» (sólo un fragmento tras el velo de CAP-05: tarjeta con porcentaje y botón «Buscar sesiones»);
- listado de sesiones de un curso;
- lectura de un recurso con contenido;
- evaluación;
- certificado o constancia emitida;
- pantallas de administración.

Estas pantallas se derivan del sistema visual extraído de las capturas, aplicando la jerarquía y los componentes observados, y se señalan en la matriz como «sin captura».

## 2. Matriz de correspondencia

Tipo: **V** = diferencia estrictamente visual; **F** = diferencia funcional (fuera de la intervención visual); **V+F** = composición reproducible con datos existentes, con bloques funcionales excluidos.

| Id | Referencia (capturas) | Academia (ruta · componentes) | Composición objetivo con datos de Academia | Tipo | Fase |
| --- | --- | --- | --- | --- | --- |
| R-01 | Encabezado público flotante (CAP-06, CAP-13) | Rutas públicas · `InstitutionalHeader` | Tarjeta blanca flotante con margen, radio y sombra; a la izquierda, sello circular enlazado a `/home` y nombre institucional; a la derecha, hamburguesa en móvil y acciones «Iniciar sesión»/«Registrarse» en tableta y escritorio | V (D-01) | 02 |
| R-02 | Encabezado autenticado (CAP-02, 04, 07, 09–12) | Rutas autenticadas · `InstitutionalHeader` | Barra blanca a todo el ancho con filete inferior; hamburguesa cuadrada; sello y nombre; avatar circular con iniciales | V+F (fotografía: FD-01) | 02 |
| R-03 | Cajón de navegación (CAP-05) | `Sidebar` (se retira) → cajón | Panel izquierdo con velo, en todos los tamaños (D-02); entradas Resumen académico, Mi perfil, Formación (D-07); administración sólo con `system_admin`; entrada activa sólida verde; «Cerrar sesión» al pie | V+F (Calendario, Agenda diaria y Convocatorias: FD-04, FD-05) | 02 |
| R-04 | Separación público/autenticado (CAP-06 y CAP-13 frente a CAP-02) | `layout.tsx` | Dos marcos: público (encabezado flotante, fondo con identidad) y autenticado (barra blanca, fondo claro) | V | 02 |
| R-05 | Pie de página (CAP-13) | `Footer` | Pie verde sólido con filete plata. Contenido: sello enlazado; párrafo institucional real; columna «Accesos rápidos» con los enlaces reales de `meriadock-site` (Inicio, Transparencia, Aviso de Privacidad, Código de Conducta, Queremos escucharte); columna «Contacto» con `contacto@meriadock.org.mx` y el canal YouTube `@CentroMeriadock`, tomados del pie de la matriz; copyright | V (D-19) | 02 |
| R-06 | Fondo claro de áreas operativas (CAP-02, 04, 09, 11) | Rutas autenticadas | Fondo claro neutro con matiz verde | V | 02 |
| R-07 | Portada pública (sin captura de cuerpo) | `/` · `page.tsx` | Marco público, encabezado de página y tarjetas derivadas del sistema; sin fotografías ni contenido de terceros | V (derivada) | 03 |
| R-08 | Acceso al portal (CAP-06) | `/login` · `AuthModalProvider` | Fondo de identidad con formas geométricas propias; tarjeta centrada con antetítulo, título y descripción centrados; campos con ícono; primario sólido a todo el ancho; secundarios delineados «Crear cuenta» y «Recuperar contraseña» | V+F (matrícula como identificador, reCAPTCHA y «Recuérdame»: FD-13 a FD-15) (D-04) | 03 |
| R-09 | Registro (CAP-03) | `/register` · `AuthModalProvider` | Encabezado de página con título de dos pesos, botón delineado de regreso y tarjeta de formulario; campos vigentes (nombre, apellido, correo, contraseña, confirmación) | V+F (registro por INE y pasos automático/manual: FD-12) (D-04) | 03 |
| R-10 | Botones (CAP-02, 03, 04, 06, 09) | `globals.css`, botones locales | Primario sólido; primario claro sobre superficie de identidad; secundario delineado; enlace con flecha; botón-pestaña delineado translúcido; botón de ícono cuadrado y circular | V | 02 |
| R-11 | Recuperación de contraseña (sin captura) | `/forgot-password`, `/reset-password` | Composición de R-08 | V (derivada) | 03 |
| R-12 | Avisos de estado de cuenta (sin captura) | `/account-suspended`, `/account-inactive` | Composición de R-08 con aviso semántico | V (derivada) | 03 |
| R-13 | Resumen académico (CAP-02) | `/dashboard` (denominación visible «Resumen académico», D-07) | Antetítulo institucional («ACADEMIA MERIADOCK»); fecha actual; gran tarjeta con antetítulo, «Resumen académico.», nombre del participante, descripción, primario claro «Mis programas» y enlace secundario «Mi perfil»; cuadrícula de indicadores (§6) | V+F | 04 |
| R-14 | Gran tarjeta institucional (CAP-02, 04, 07, 09) | `dashboard`, `profile`, `formacion/[courseSlug]`, `[moduleSlug]` | Degradado diagonal de verde institucional, radio grande, geometría propia (arco o círculos concéntricos tenues), antetítulo plata, título blanco con punto de acento | V | 02 (componente) → 04, 05 |
| R-15 | Cuadrícula de indicadores 2 × 2 (CAP-02) | `dashboard` | Cuatro indicadores con fuente real (§6) | V+F (sesiones por venir, postulaciones: FD-04, FD-02) | 04 |
| R-16 | Agenda de sesiones (CAP-02) | — | No se reproduce. Alternativa admisible en la fase 04 con las lecturas autorizadas por D-08: tarjeta «Continuar recorrido» con la siguiente sesión no completada de un programa en curso (dato real) | F (FD-04) | 04 |
| R-17 | Credencial institucional (CAP-04) | `/profile` | Tarjeta de identidad verde con sello circular (no logotipo de terceros), avatar con iniciales, «NOMBRE COMPLETO» y nombre, caja interior con el **correo de acceso** (D-22), visible sólo para su titular o para quien tenga autorización efectiva; sin matrícula ni identificador académico inexistente, fila final «Centro Multidisciplinario Meriadock · Academia Meriadock» | V+F (matrícula y botón de copiar: FD-02) (D-22) | 04 |
| R-18 | Ficha «Datos registrados» (CAP-01, CAP-08) | `/profile` | Ficha con banda sólida verde, antetítulo y título; pares etiqueta/valor con filete, con los datos reales de `user_profiles` y de la cuenta; edición mediante el formulario vigente | V+F (CURP, fecha de nacimiento, sexo, domicilio y postulación: FD-02, FD-16) (D-22) | 04 |
| R-19 | Código QR de identificación (CAP-04, CAP-10) | — | No se reproduce | F (FD-03) | — |
| R-20 | Jerarquía de antetítulo, título con punto de acento, descripción y fecha (todas) | Todas | Patrón común de encabezado de página | V | 02 → 03–05 |
| R-21 | «Mis cursos» (fragmento en CAP-05) | `/formacion` | «Mis programas» (inscritos) y «Catálogo académico» (oferta publicada) separados con registros existentes (D-07); tarjetas con barra de avance real; sin búsqueda de sesiones | V (derivada parcial) | 05 |
| R-22 | Seguimiento académico del curso (CAP-09) | `/formacion/[courseSlug]` | Tarjeta de identidad con «← Mis programas», antetítulo, título del curso, «Inscripción: [`enrollments.started_at`]», píldora de estado de la inscripción, botones-pestaña Resumen · Presentación · Sesiones · Certificado; estado vacío con borde discontinuo cuando no hay certificado | V (D-20) | 05 |
| R-23 | Avance y requisitos (CAP-11) | `/formacion/[courseSlug]` | Tarjetas de requisito reales: recorrido de sesiones (X de N completadas), autoevaluaciones aprobadas (X de N) y acreditación (pendiente o acreditado, con certificado) | V+F (asistencia, trabajo final y avance en plataforma como requisitos distintos: FD-07) | 05 |
| R-24 | Recursos de sesión: cabecera y mosaicos de dato (CAP-07, CAP-12) | `/formacion/[courseSlug]/[moduleSlug]` | Tarjeta de identidad con «← Volver al programa», antetítulo «SESIÓN N», título de la sesión; mosaicos con datos reales: programa, sesión N de M, recorrido (completado o pendiente), autoevaluación (aprobada o pendiente, con criterio real) | V+F (fechas de inicio y fin, estatus de agenda: FD-04) | 05 |
| R-25 | Aviso destacado (CAP-12) | Sesión, recurso | Componente de aviso; uso real: «Trabajo privado» y errores de contenido | V+F (enlace de videoconferencia: FD-06) | 02 → 05 |
| R-26 | Estado vacío (CAP-09, CAP-12) | `EmptyState`, sesión, curso | Ícono, texto centrado, caja con borde discontinuo | V | 02 → 05 |
| R-27 | Organización de recursos de sesión (sin captura con recursos) | `[moduleSlug]` · `ResourceTile` | Grupos vigentes (Contenido, Lecturas, Actividades, Trabajo privado, Evaluación) con tarjetas derivadas de los mosaicos de dato y del indicador | V (derivada) | 05 |
| R-28 | Lectura de recurso (sin captura) | `.../recurso/...`, `.../presentacion/recurso/...` · `MarkdownArticle` | Composición editorial (§5.4) dentro del marco autenticado | V (derivada) | 05 |
| R-29 | Evaluación (sin captura) | `.../evaluacion` · `AssessmentForm` | Opciones como tarjetas delineadas seleccionables (patrón de CAP-03), resultado con aviso semántico | V (derivada) | 05 |
| R-30 | Certificado y verificación (sin captura) | `/certificado/[token]`, `/verificar*/[token]` | Verificación: tarjeta pública derivada de R-08; se conservan ambas rutas (D-12). Certificado: se conserva el documento vigente (diseño, emisión, QR y verificación); sólo se armoniza la interfaz que lo rodea (D-10) | V (D-10, D-12) | 03, 05 |
| R-31 | Adaptación a dispositivos (todas) | Todas | Valores de §5 a 411 px; tableta y escritorio con la regla «similares, más grandes» de §5.4 | V | 02 → 06 |
| R-32 | Administración (sin captura) | `/admin/*` | Sistema visual sobre las tablas existentes | V (D-09) | 04 |

## 3. Diferencias estrictamente visuales

Intervenibles en las fases 02 a 05 sin cambiar datos ni funciones:

1. **Encabezado público** flotante (CAP-06): tarjeta blanca con margen ≈ 20 px, radio ≈ 8 px y sombra discreta.
2. **Encabezado autenticado** (CAP-02): barra blanca con filete, hamburguesa cuadrada de 40 px y avatar circular de 44 px con iniciales.
3. **Cajón lateral** (CAP-05) para todo usuario autenticado, con entrada activa sólida y «Cerrar sesión» al pie.
4. **Pie** de identidad sólido con filete de acento, columnas de enlaces y contacto, y copyright (CAP-13).
5. **Gran tarjeta institucional** con degradado diagonal y geometría circular tenue (CAP-02, 04, 07, 09).
6. **Patrón de encabezado de página**: antetítulo de acento en mayúsculas espaciadas, título de peso alto con punto de acento y descripción gris (CAP-02, CAP-04).
7. **Cuadrícula de indicadores 2 × 2** con mosaico de ícono tintado (CAP-02).
8. **Mosaicos de dato** sobre superficie de identidad (CAP-07).
9. **Ficha de datos** con banda sólida y pares etiqueta/valor con filete (CAP-01).
10. **Tarjetas de requisito** con fondo tintado y mosaico de ícono (CAP-11).
11. **Botones-pestaña** delineados translúcidos sobre superficie de identidad, con la activa sólida clara (CAP-09).
12. **Formularios**: etiqueta en color de identidad seminegrita, campo con ícono, primario a todo el ancho y secundarios delineados a todo el ancho (CAP-06).
13. **Fondo de acceso** de identidad oscura con formas diagonales propias (CAP-06).
14. **Avisos destacados y estados vacíos** (CAP-09, CAP-12).
15. **Sustitución cromática completa** según §5.1. Se suprimen el guinda, el dorado y el crema, y los colores ajenos de la implementación actual (azul, morado, cielo, ámbar, rosa, violeta).

## 4. Diferencias funcionales identificadas

Ninguna se implementa en la transformación visual. Todas quedan registradas para la fase 07, que requiere autorización específica.

| Id | Función de la referencia | Capturas | Situación en Academia | Tratamiento |
| --- | --- | --- | --- | --- |
| FD-01 | Avatar (sólo inicial en la referencia; fotografía no observada) | CAP-02, CAP-04 | `avatar_url` en el tipo; sin carga | Avatar por iniciales (no es diferencia funcional si se usan iniciales) |
| FD-02 | Matrícula institucional, botón para copiarla, postulaciones y expediente del trámite | CAP-01, 02, 04, 06, 08 | No existen | Omitir |
| FD-03 | Código QR personal de identificación por curso | CAP-04, CAP-10 | Sólo QR de certificado | Omitir |
| FD-04 | Agenda, calendario, sesiones con fecha y hora, estatus de sesión, «sesiones por venir» | CAP-02, 05, 07, 12 | El modelo no tiene fechas de sesión | Omitir |
| FD-05 | Convocatorias | CAP-05, CAP-06, CAP-13 | No existen | Omitir |
| FD-06 | Enlace de videoconferencia por sesión | CAP-12 | No existe | Omitir |
| FD-07 | Requisitos de acreditación por asistencia, trabajo final y porcentaje en plataforma | CAP-11 | La acreditación se basa en recorridos y evaluaciones requeridas | Mostrar sólo los requisitos reales |
| FD-08 | Documentos y constancias recibidos distintos del certificado | CAP-02, CAP-09 | Sólo el certificado de acreditación | Mostrar sólo el certificado |
| FD-09 | Búsqueda de sesiones | CAP-05 (fragmento) | No existe | Omitir |
| FD-10 | Redes sociales del INFP | CAP-13 | — | Sustituir por el canal real de Meriadock (D-19) |
| FD-11 | Preguntas frecuentes | CAP-13 | No existe en Academia | Omitir salvo página real |
| FD-12 | Registro asistido por lectura de credencial INE y elección automático/manual | CAP-03 | Registro manual por correo | Omitir |
| FD-13 | Acceso con matrícula | CAP-06 | Acceso con correo electrónico | Conservar el correo |
| FD-14 | reCAPTCHA | CAP-06 | No existe | Omitir |
| FD-15 | «Recuérdame» | CAP-06 | Supabase conserva la sesión por defecto | Omitir |
| FD-16 | CURP, fecha de nacimiento, sexo, entidad, municipio, código postal | CAP-01, CAP-08 | No existen en `user_profiles` | Omitir; no recopilar datos personales sensibles por arrastre |

Regla: cuando un bloque de la referencia depende de estas funciones, la fase de implementación reproduce la composición circundante y omite el bloque, o lo sustituye por un dato real existente (§6). Nunca se usan datos ilustrativos.

## 5. Especificación visual

Los valores *medidos* son estimaciones extraídas de las capturas (± 2 px CSS; colores muestreados de JPEG, ± 6 por canal). Los valores *Meriadock* fueron aprobados por la dirección (D-18).

### 5.1 Correspondencia cromática

| Función en la referencia | Medido | Meriadock (aprobado, D-18) |
| --- | --- | --- |
| Superficie de identidad sólida (bandas, botón primario, entrada activa del cajón, pie) | `#53181E` | `verde-900` `#1E4C45` |
| Degradado de la gran tarjeta (abajo-izquierda → arriba-derecha) | `#591E20` → `#73323A` | `#173C37` → `#2A5E55` (nuevo `verde-800`, provisional) |
| Fondo oscuro de acceso con diagonales | `#320816` | `#0F2A26` (nuevo `verde-975`, provisional) con diagonales en `#173C37` y `#1E4C45` |
| Títulos sobre fondo claro | ≈ `#3A0A12` | `verde-950` `#173C37` o `verde-900` |
| Etiquetas de ficha y de formulario | ≈ `#3A0A12` | `verde-900` |
| Acento dorado sobre fondo claro (antetítulos, punto final, íconos de acento) | ≈ `#9A7445`–`#BF9352` | `verde-700` `#1E6B60` para texto; `verde-400` `#7BA69E` sólo decorativo (punto, geometría) |
| Acento dorado sobre identidad (antetítulos en tarjeta, encabezados del pie, filete del pie) | ≈ `#D4AF83`–`#DABF8A` | `plata` `#D9D9D9` |
| Crema (botón primario claro, pestaña activa, botón copiar) | `#FFF9EF` | blanco `#FFFFFF` con texto `verde-900` |
| Fondo del avatar | `#F5E2C1`, borde dorado | `verde-100` `#E7F0EE`, borde `verde-200` `#BFD3CE`, inicial `verde-900` |
| Mosaicos de dato sobre identidad | `#E2D8D9` | blanco al 86 % sobre `verde-900` (≈ `#E0E6E5`) |
| Fondo de área operativa | `#F5F4F0` (cálido) | `verde-50` `#F6F8F7` |
| Fondo de ficha o tarjeta secundaria | `#F9FAFC` | `#F8FAF9` (gris verdoso, provisional) |
| Mosaicos de ícono de indicadores (cuatro tintes) | rosado, crema, azul grisáceo, verde grisáceo | Cuatro tonos de la familia verde y gris: `verde-100`, `#EEF1F0`, `#E3ECEA`, plata al 40 % |
| Texto secundario | ≈ `#606873` | `slate-500`/`slate-600` |
| Botón «Cerrar sesión» | `#833332` | Delineado `verde-900` (o sólido `verde-900`) |
| Insignias «activo» y «en curso» | verde muy claro, texto verde | Esmeralda semántica sólo para logro; estado de inscripción en píldora neutra con ícono (D-21) |

Contrastes verificados (WCAG 2.x): plata sobre `#1E4C45` 6,84:1; blanco sobre `#1E4C45` 9,66:1; `#1E4C45` sobre `#F6F8F7` 9,05:1; `#1E6B60` sobre blanco 6,31:1. **No admisibles para texto:** plata sobre blanco (1,41:1) y `#7BA69E` sobre blanco (2,70:1).

### 5.2 Tipografía

La referencia usa una sans geométrica con pesos muy altos (≈ 800) en los títulos. Se sustituye por **EB Garamond** conservando la jerarquía: mismo orden de pesos, mismas proporciones relativas y tamaños compensados para su altura de x menor. EB Garamond dispone de peso 800; su carga (`@fontsource/eb-garamond/800.css`) fue aprobada por D-17 para los títulos principales, previa comprobación de su disponibilidad en la dependencia instalada.

| Nivel | Medido en la referencia (móvil) | EB Garamond móvil | EB Garamond escritorio (derivado, D-16) |
| --- | --- | --- | --- |
| Título de página o de gran tarjeta | ≈ 28 px, peso ≈ 800 | 32/38, 700–800 | 44/52 |
| Título de curso o sesión en tarjeta | ≈ 24 px, 800 | 28/34, 700 | 36/44 |
| Título de sección o tarjeta | ≈ 20 px, 700 | 23/30, 700 | 26/34 |
| Antetítulo | ≈ 11 px, mayúsculas, interletraje ≈ 0,2 em, 700 | 13/18, mayúsculas, 0,16 em, 600–700 | 13–14 |
| Cifra de indicador | ≈ 24 px, 800 | 30/34, 700 | 36/40 |
| Etiqueta de indicador o tarjeta | ≈ 15 px, 600 | 17/22, 600 | 18/24 |
| Cuerpo de interfaz | ≈ 16 px, 400, interlineado ≈ 1,6 | 18/28 | 18/28 |
| Texto auxiliar o subetiqueta | ≈ 13 px | 15/20 | 15/22 |
| Etiqueta de campo o de ficha | ≈ 14 px, 600 | 16/22, 600 | 16/22 |
| Valor de campo o de ficha | ≈ 15 px, 400 | 18/26 | 18/26 |
| Cuerpo de lectura | — (sin captura) | 19/31 | 20/34 |

Patrón de título con acento: el punto final del título se dibuja en el color de acento decorativo (CAP-02, CAP-04). Es un recurso tipográfico genérico, no un elemento gráfico de terceros.

### 5.3 Medidas de composición (móvil, ≈ 411 px)

| Elemento | Medido | Valor de implementación |
| --- | --- | --- |
| Margen lateral de página | ≈ 24 px | `px-6` |
| Separación de retícula de tarjetas | ≈ 16 px | `gap-4` |
| Encabezado autenticado | alto ≈ 73 px; filete inferior | `h-[72px]` + `border-b` |
| Botón hamburguesa | ≈ 40 × 40 px, radio ≈ 10 px, borde y sombra suaves | 44 × 44 px (mínimo táctil), radio 12 px |
| Avatar | ≈ 44 px, borde ≈ 2 px | 44 px, borde 2 px |
| Encabezado público flotante | margen ≈ 20 px, alto ≈ 65 px, radio ≈ 8 px, sombra discreta | `mx-5 mt-5`, `h-16`, `rounded-lg`, sombra suave |
| Gran tarjeta institucional | radio ≈ 16–20 px; relleno ≈ 24 px | `rounded-[20px]`, `p-6` |
| Tarjeta de indicador | radio ≈ 12–16 px; relleno ≈ 16 px | `rounded-2xl`, `p-4` |
| Mosaico de ícono | ≈ 30 px, radio ≈ 10 px | 36 px, `rounded-[10px]` |
| Mosaico de dato | alto ≈ 54 px, radio ≈ 12 px, separación ≈ 12 px | `min-h-[56px]`, `rounded-xl`, `gap-3` |
| Tarjeta de acceso | radio ≈ 14 px; relleno ≈ 20 px | `rounded-2xl`, `p-6` |
| Botón primario o secundario a todo el ancho | alto ≈ 41–44 px, radio ≈ 8–10 px | 48 px, `rounded-[10px]` |
| Campo de formulario | alto ≈ 33 px (por debajo del mínimo táctil) | 48 px (F-A11Y-03 prevalece) |
| Cajón lateral | ≈ 72 % del ancho; entrada ≈ 48 px de alto, radio ≈ 8 px | `w-[72vw] max-w-[320px]`, entradas `h-12 rounded-lg` |
| Par etiqueta/valor de ficha | ≈ 110 px por par, filete inferior | `py-5` por par |

### 5.4 Composiciones derivadas sin captura

- **Tableta y escritorio** (D-16, resuelta por la dirección el 2026-12-17: *«similares, sólo que más grandes»*). Regla de ampliación:
  1. **Lo que no cambia en ningún tamaño:** los componentes, el orden de los bloques, la jerarquía (antetítulo → título con acento → descripción → contenido), los colores, los radios, el cajón con botón hamburguesa (también en escritorio, como en CAP-05), el encabezado público flotante y el encabezado autenticado blanco.
  2. **Lo que crece:** la tipografía sube según las columnas de §5.2 y el espaciado sube un paso.

     | Tamaño | Contenedor | Margen lateral | Separación entre tarjetas | Relleno de la gran tarjeta |
     | --- | --- | --- | --- | --- |
     | Móvil (< 640 px) | Igual que las capturas | 24 px | 16 px | 24 px |
     | Tableta (640–1023 px) | Máximo 720 px, centrado | 32 px | 20 px | 32 px |
     | Escritorio (≥ 1024 px) | Máximo 1120 px, centrado | 40 px | 24 px | 40 px |

  3. **Tarjetas lado a lado (aprobado por la dirección el 2026-12-17):** sólo donde una tarjeta de una columna quedaría demasiado ancha en escritorio, las tarjetas existentes se colocan lado a lado, sin añadir ni quitar ninguna:
     - indicadores: 2 × 2 en móvil y tableta; 4 en una fila en escritorio;
     - mosaicos de dato, pares de la ficha de datos y tarjetas de requisito: 2 columnas en escritorio;
     - columnas del pie: lado a lado desde tableta.
  4. **Lo que no se ensancha:** el formulario de acceso y registro (tarjeta de hasta 480 px, centrada) y la columna de lectura (680–720 px). Un formulario o un texto a todo el ancho de un monitor sería ilegible.
  5. **Encabezados en escritorio:** conservan su composición. El encabezado flotante mantiene su margen respecto de los bordes, limitado al contenedor de 1120 px.
- **Lectura de recursos:** marco autenticado; tarjeta de identidad compacta con la sesión y el título del recurso; artículo sobre superficie blanca con medida de 62–72 caracteres, cuerpo 19–20 px e interlineado 1,6–1,7; títulos con la jerarquía de §5.2; citas con filete verde; navegación anterior/siguiente como tarjetas delineadas a todo el ancho en móvil.
- **Evaluación:** cada pregunta en tarjeta blanca; las opciones como tarjetas delineadas seleccionables (patrón de CAP-03) con área táctil completa; el envío con botón primario a todo el ancho; el resultado como aviso semántico.

### 5.5 Componentes comunes extraídos

Los componentes comunes extraídos de las capturas son:

| Componente | Capturas |
| --- | --- |
| Encabezado público flotante | CAP-06 |
| Encabezado autenticado con hamburguesa y avatar | CAP-02 |
| Cajón lateral | CAP-05 |
| Pie | CAP-13 |
| Encabezado de página (antetítulo, título con acento, descripción, fecha) | CAP-02, CAP-04 |
| Gran tarjeta de identidad con geometría | CAP-02, CAP-04, CAP-07, CAP-09 |
| Indicador | CAP-02 |
| Mosaico de dato | CAP-07 |
| Ficha con banda y pares etiqueta/valor | CAP-01 |
| Tarjeta de requisito | CAP-11 |
| Botón-pestaña | CAP-09 |
| Botones: primario, primario claro, delineado, enlace con flecha y de ícono | CAP-02, CAP-06 |
| Campo con ícono | CAP-06 |
| Tarjeta de opción seleccionable | CAP-03 |
| Píldora de estado | CAP-09 |
| Aviso destacado | CAP-12 |
| Estado vacío | CAP-09, CAP-12 |

## 6. Indicadores con fuente real disponible

Correspondencia de los cuatro indicadores de CAP-02:

| Posición en CAP-02 | Indicador de la referencia | Sustituto en Academia | Fuente |
| --- | --- | --- | --- |
| 1 | Cursos vinculados · inscripciones registradas | **Programas inscritos** | `enrollments` del usuario |
| 2 | Sesiones por venir (FD-04) | **Sesiones completadas** (recorrido registrado y autoevaluación aprobada; en todos los programas). No se denominan «acreditadas»: la acreditación es por inscripción (D-08) | Agregación de `lesson_completions` y `assessment_attempts` por módulo |
| 3 | Postulaciones (FD-02) | **Autoevaluaciones aprobadas** | `assessment_attempts.passed = true` (distintas por evaluación) |
| 4 | Documentos disponibles | **Certificados emitidos** | `certificates` del usuario con `status = 'issued'` |

Otros datos reales admisibles: programas acreditados (`enrollments.accredited_at`), avance por programa, roles y ámbitos (`get_my_roles`), estado de cuenta (`get_my_account_status`, traducido), fecha de inscripción (`enrollments.started_at`), fecha actual del sistema.

Sin fuente, y por tanto prohibidos: fechas de próximas sesiones, horas cursadas, calificación promedio, asistencia, matrícula, postulaciones.

Las consultas de los indicadores 1 a 4 son lecturas o agregaciones en `src/lib/formation/server.ts`, autorizadas en la fase 04 (D-08), evitando consultas redundantes por programa.

## 7. Criterios verificables de fidelidad

«Captura» es la captura registrada en §1. «Toma» es la imagen de Academia producida en la validación, **a 412 × 915 px CSS** para compararla con las capturas.

### Identidad (F-ID)

- **F-ID-01** — Todo elemento con texto visible tiene `font-family` computada que comienza por `"EB Garamond"`. *Verificación:* recorrido del DOM con Playwright en cada ruta, con 0 excepciones (el documento del certificado conserva su diseño vigente, D-10).
- **F-ID-02** — El sello del encabezado y del pie cumple todo lo siguiente. *Verificación:* script DOM, 100 %.
  - es exactamente `https://www.meriadock.org.mx/ac_seal.png`;
  - tiene `border-radius: 50%`, `filter: none` y `opacity: 1`;
  - su ancla apunta exactamente a `https://www.meriadock.org.mx/home`.
- **F-ID-03** — Todo color computado pertenece a la tabla de §5.1 (columna Meriadock) o a los semánticos, sin guinda, dorado ni crema. *Verificación:* inventario de colores computados por ruta; 0 colores no registrados.
- **F-ID-04** — Ningún recurso cargado procede de la referencia ni de terceros nuevos. *Verificación:* registro de red.
- **F-ID-05** — Ningún logotipo, fotografía, texto partidista, ícono de red social de la referencia ni denominación de la referencia («matrícula», «postulación», «convocatoria») aparece en Academia. *Verificación:* revisión textual.

### Correspondencia visual (F-VIS)

- **F-VIS-01** — Para cada captura con equivalente en Academia (R-01 a R-05, R-08, R-09, R-13 a R-15, R-17, R-18, R-20, R-22 a R-26), la toma conserva: el orden de bloques, el número de columnas, la jerarquía (antetítulo → título → descripción → contenido) y la posición relativa de las acciones. *Verificación:* comparación lado a lado y lista de comprobación firmada por la dirección.
- **F-VIS-02** — Las medidas de §5.3 se cumplen dentro de ± 4 px, salvo donde §5.3 fija un mínimo superior por accesibilidad. *Verificación:* `getBoundingClientRect` y estilos computados a 412 px.
- **F-VIS-03** — Las proporciones de los bloques principales, como la altura relativa de la gran tarjeta institucional respecto del viewport y la anchura de las columnas de indicadores, quedan dentro de ± 10 %. La medición se hace sobre tomas de 412 px de ancho.
- **F-VIS-04** — Cada diferencia restante respecto de cada captura está registrada en §4 (funcional) o como desviación aceptada por la dirección.
- **F-VIS-05** — A 768 × 1024 y a 1440 × 900, cada pantalla conserva los componentes, el orden de bloques y la jerarquía de su captura móvil. Los contenedores, márgenes y columnas cumplen la regla de §5.4 (± 4 px), y el formulario de acceso y la columna de lectura no superan sus anchuras máximas.

### Navegación (F-NAV)

- **F-NAV-01** — El menú se ofrece mediante un botón hamburguesa y cumple lo siguiente:
  - el botón tiene `aria-expanded`;
  - el cajón abierto atrapa el foco;
  - se cierra con Escape y con el velo;
  - devuelve el foco al botón al cerrarse;
  - la entrada activa se distingue por fondo sólido y por `aria-current`.
- **F-NAV-02** — Todos los enlaces internos resuelven bajo `/academia` sin 404 (incluido P-02), y el sello sale a `/home`.
- **F-NAV-03** — Las entradas de administración aparecen sólo para usuarios con `system_admin`.

### Sistema (F-SYS)

- **F-SYS-01** — No hay colores hexadecimales literales nuevos fuera de `tailwind.config.js` y `globals.css`.
- **F-SYS-02** — Cada componente de §5.5 se implementa una sola vez y se reutiliza.

### Formularios (F-FRM)

- **F-FRM-01** — Cada campo cumple lo siguiente:
  - tiene `label` asociado;
  - mide al menos 48 px de alto;
  - el foco es visible;
  - el error aparece junto al campo.
- **F-FRM-02** — Se conservan `autocomplete`, `required`, `type` y la validación vigente (contraseñas coincidentes, mínimo de 6 caracteres).

### Datos (F-DATA)

- **F-DATA-01** — Cada cifra, porcentaje o fecha visible corresponde a una fuente de §6. *Verificación:* tabla de trazabilidad por pantalla.
- **F-DATA-02** — Con una cuenta sin inscripciones, el resumen muestra ceros o estados vacíos.
- **F-DATA-03** — No aparece ningún texto de relleno, nombre de ejemplo, identificador ficticio ni valor crudo de base de datos (como `En_curso` o `active`).

### Lectura y Formación (F-READ, F-ACA)

- **F-READ-01** — El cuerpo de lectura cumple: 19–20 px; interlineado 1,6–1,7; medida de 62–72 caracteres en escritorio; sin desplazamiento horizontal a 320 px.
- **F-READ-02** — La jerarquía h1–h4 del Markdown se preserva con espaciado diferenciado.
- **F-ACA-01** — Se cumple íntegramente la lista de `docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`, §10.
- **F-ACA-02** — Los tipos de recurso (contenido, lectura, actividad, trabajo privado, evaluación) se distinguen por ícono y etiqueta, no sólo por color.

### Accesibilidad (F-A11Y)

- **F-A11Y-01** — El contraste es ≥ 4,5:1 en texto normal y ≥ 3:1 en texto grande y componentes.
- **F-A11Y-02** — Toda la navegación se puede usar con teclado y el foco es visible.
- **F-A11Y-03** — Las áreas táctiles miden al menos 44 × 44 px. Prevalece sobre las medidas de la referencia que sean menores.
