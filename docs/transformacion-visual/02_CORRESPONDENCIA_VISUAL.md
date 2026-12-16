# Fase 01 — Correspondencia visual y especificación

Estado: **EN_REVISION**. Este documento no constituye especificación aprobada.

## 1. Registro de capturas de referencia

La dirección indicó que las capturas de la plataforma del Instituto Nacional de Formación Política se proporcionarían junto con las instrucciones y que constituyen la **autoridad visual primaria**.

**Resultado de la verificación (2026-12-16): no se recibió ninguna captura.** No había imágenes adjuntas a la instrucción ni en el entorno de trabajo ni en el repositorio. En consecuencia:

- no se ha examinado individualmente ninguna captura;
- no se ha extraído ninguna medida, proporción ni valor de la referencia;
- la plataforma de referencia **no** se reconstruyó de memoria ni se consultó por otros medios, para no sustituir la autoridad de las capturas por una interpretación del operador;
- la matriz de §2 se construyó sobre la descripción escrita de la dirección (instrucción, sección VI) y cada fila queda **pendiente de contraste**.

| Id | Captura | Pantalla de referencia | Viewport | Estado de sesión | Examinada | Filas de la matriz |
| --- | --- | --- | --- | --- | --- | --- |
| — | *(ninguna recibida)* | — | — | — | No | — |

### Procedimiento para completar el registro (suplemento de la fase 01)

1. Asignar a cada captura un identificador `CAP-NN` en el orden de entrega.
2. Registrar: pantalla que representa, anchura aproximada del viewport (móvil, tableta o escritorio), estado de sesión (pública o autenticada) y si es parcial o completa.
3. Examinar cada captura individualmente y anotar: composición (bloques y orden), retícula (columnas y proporciones), alturas relativas, radios, sombras, jerarquía tipográfica (antetítulo, título, descripción, cuerpo), iconografía, botones, estados.
4. Vincular cada captura con las filas `R-NN` de §2, o abrir filas nuevas si muestra pantallas no previstas.
5. Convertir las medidas en valores de las fichas de §5 (sustituyendo los valores provisionales) y en umbrales de los criterios F-VIS de §7.
6. Clasificar cada elemento como diferencia visual (§3) o funcional (§4).
7. Guardar las capturas según la decisión D-03. No incorporar al producto ningún recurso gráfico, logotipo, fotografía ni texto de la referencia.

## 2. Matriz de correspondencia

Columnas:

- **Referencia**: elemento o pantalla descrito por la dirección (fuente: instrucción, §VI; *no* verificado contra captura).
- **Academia**: ruta y componentes existentes.
- **Tipo**: V = diferencia estrictamente visual; F = diferencia funcional (fuera de la intervención visual); V+F = visual realizable con datos existentes y con una parte funcional excluida.
- **Fase**: fase en que se interviene.

| Id | Referencia | Academia (ruta · componentes) | Situación actual | Tipo | Fase | Contraste con captura |
| --- | --- | --- | --- | --- | --- | --- |
| R-01 | Encabezado público flotante, blanco, redondeado, con sombra discreta | Todas las rutas públicas · `InstitutionalHeader` (estado anónimo), `layout.tsx` | Banda verde a todo lo ancho, `sticky`, sin radio ni separación del borde | V (D-01) | 02 | Pendiente |
| R-02 | Encabezado del portal autenticado: menú hamburguesa, identidad institucional y avatar | Rutas autenticadas · `InstitutionalHeader` (estado autenticado) | Banda verde con tres enlaces de texto y «Salir»; sin hamburguesa ni avatar | V+F (avatar con fotografía = F) | 02 | Pendiente |
| R-03 | Navegación del portal (menú desplegado o lateral) | `Sidebar` | Sólo administradores en `lg`; estudiantes sin menú lateral | V | 02 | Pendiente |
| R-04 | Separación entre portal público y portal autenticado | `layout.tsx` | Un solo marco para ambos | V | 02 | Pendiente |
| R-05 | Pie de página | `Footer` | Banda verde: sello, razón social, lema, aviso de privacidad, derechos | V | 02 | Pendiente |
| R-06 | Fondos claros en áreas operativas | Todas las autenticadas | Blanco en tablero y perfil; `#F6F8F7` en Formación | V | 02 | Pendiente |
| R-07 | Portada pública | `/` · `page.tsx` | Hero con degradado y tres tarjetas fuera de paleta | V | 03 | Pendiente |
| R-08 | Formulario de acceso espacioso | `/login` · `AuthModalProvider` (`LoginForm`) | Diálogo `max-w-md` | V (D-04) | 03 | Pendiente |
| R-09 | Formulario de registro espacioso | `/register` · `AuthModalProvider` (`RegisterForm`) | Diálogo `max-w-md`, dos columnas para nombre y apellido | V (D-04) | 03 | Pendiente |
| R-10 | Botones primarios sólidos y secundarios delineados | `globals.css` (`btn-primary`, `btn-secondary`), botones locales | Primario verde sólido; secundario gris delineado; variantes locales | V | 02 → 03–05 | Pendiente |
| R-11 | Recuperación y restablecimiento de contraseña *(no descrito expresamente; se incluye por pertenecer al flujo de autenticación)* | `/forgot-password`, `/reset-password` | Segundo encabezado con emoji | V | 03 | Pendiente |
| R-12 | Avisos de estado de cuenta *(no descrito expresamente)* | `/account-suspended`, `/account-inactive` | Segundo encabezado con emoji | V | 03 | Pendiente |
| R-13 | Pantalla de resumen académico | `/dashboard` · `dashboard/page.tsx` | Bienvenida, banda verde con 3 cifras, roles, módulos | V+F | 04 | Pendiente |
| R-14 | Gran tarjeta institucional con degradado tonal y elementos geométricos discretos | Resumen, curso · `dashboard/page.tsx`, `formacion/[courseSlug]/page.tsx` | Banda verde lisa (tablero, curso) | V | 04, 05 | Pendiente |
| R-15 | Cuadrícula de indicadores | Resumen · `dashboard/page.tsx` | 3 cifras: roles, ámbitos, estado | V+F (sólo indicadores con fuente real, §6) | 04 | Pendiente |
| R-16 | Tarjetas de información con iconografía | Resumen, catálogo · `dashboard/page.tsx`, `formacion/page.tsx` | Tarjetas con borde e ícono Lucide | V | 04, 05 | Pendiente |
| R-17 | Tarjeta de identificación institucional | `/profile` · `profile/page.tsx` | Columna gris con correo, UUID y fecha | V+F (matrícula, fotografía o código de credencial = F) | 04 | Pendiente |
| R-18 | Formulario espacioso de perfil | `/profile` | Formulario en columna comprimida (P-13) | V | 04 | Pendiente |
| R-19 | Jerarquía de antetítulos, títulos, descripciones y contenidos | Todas | Antetítulo en mayúsculas con espaciado ya usado en Formación; inconsistente en el resto | V | 02 → 03–05 | Pendiente |
| R-20 | Catálogo o listado de programas | `/formacion` · `formacion/page.tsx` | Tarjetas con cabecera verde y avance | V | 05 | Pendiente |
| R-21 | Página de programa o curso | `/formacion/[courseSlug]` | Tarjeta verde con avance; presentación en mosaico; sesiones en lista | V | 05 | Pendiente |
| R-22 | Organización visual de recursos de sesión | `/formacion/[courseSlug]/[moduleSlug]` · `ResourceTile` | Mosaicos por grupo con bandas de color fuera de paleta | V | 05 | Pendiente |
| R-23 | Lectura de recurso *(experiencia editorial requerida por la dirección, §VIII)* | `.../recurso/[resourceSlug]`, `.../presentacion/recurso/[resourceSlug]` · `MarkdownArticle` | Artículo en tarjeta, `max-w-3xl`, `leading-7` | V | 05 | Pendiente |
| R-24 | Evaluación | `.../evaluacion` · `AssessmentForm` | Preguntas en tarjetas, intentos, resultado | V | 05 | Pendiente |
| R-25 | Certificado y verificación | `/certificado/[token]`, `/verificar/[token]`, `/verificar-certificado/[token]` | Documento propio; dos verificaciones | V (D-10, D-12) | 03, 05 | Pendiente |
| R-26 | Navegación y adaptación a dispositivos móviles | Todas | Sin menú móvil; retículas Tailwind por breakpoint | V | 02 → 06 | Pendiente |
| R-27 | Administración *(no descrita en la referencia)* | `/admin/*` | Tablas y tarjetas administrativas | V (alcance D-09) | 04 | No aplica salvo D-09 |

## 3. Diferencias estrictamente visuales

Intervenibles en las fases 02 a 05 sin cambiar datos ni funciones:

1. Encabezado público: de banda verde a encabezado flotante, redondeado y con sombra (sujeto a D-01).
2. Encabezado autenticado: incorporación de menú hamburguesa, bloque de identidad institucional y avatar por **iniciales** derivadas de `display_name`, `first_name`/`last_name` o del correo.
3. Menú de navegación del portal disponible para todo usuario autenticado; entradas de administración sólo con `system_admin` (mismo criterio de rol vigente).
4. Pie de página recompuesto conforme a la referencia, conservando sello, razón social, lema, aviso de privacidad y derechos.
5. Sustitución de colores fuera de paleta (azul, morado, cielo, ámbar, rosa y violeta) por variantes tonales del verde institucional, grises y plata; los semánticos se conservan sólo para estados.
6. Grandes tarjetas institucionales con degradado tonal de `#1E4C45` y geometría decorativa propia (formas simples dibujadas con CSS o SVG propio, sin recursos de terceros).
7. Cuadrícula de indicadores y tarjetas informativas con iconografía Lucide (ya instalada).
8. Formularios espaciosos: campos más altos, etiquetas jerarquizadas, agrupación en secciones.
9. Jerarquía tipográfica unificada en EB Garamond (escala de §5).
10. Retirada de los encabezados secundarios con emoji y unificación del marco.
11. Experiencia de lectura editorial: medida de línea, tamaño de cuerpo, interlineado, títulos y citas.
12. Mosaicos de recursos con iconografía discreta y paleta institucional; la distinción por tipo se conserva mediante ícono y etiqueta, no mediante colores ajenos.
13. Adaptación móvil: menú, apilado de retículas, áreas táctiles.

## 4. Diferencias funcionales identificadas

No forman parte de la intervención visual. Su eventual implementación corresponde a la fase 07 y requiere autorización específica. La lista se completará al contrastar las capturas.

| Id | Función que la referencia podría mostrar | Situación en Academia | Tratamiento en la transformación visual |
| --- | --- | --- | --- |
| FD-01 | Avatar con fotografía del usuario | `avatar_url` declarado en el tipo; sin carga ni almacenamiento; existencia de la columna no verificada en Supabase | Avatar por iniciales; sin campo de carga |
| FD-02 | Matrícula o número de estudiante en la credencial | No existe; el UUID no es una matrícula | La tarjeta muestra sólo datos existentes; sin número inventado |
| FD-03 | Código QR o verificación de credencial de estudiante | Sólo existe verificación de certificados | No se muestra |
| FD-04 | Calendario de sesiones o actividades con fechas | No hay fechas de sesión en el modelo | No se muestra |
| FD-05 | Convocatorias, avisos o noticias | No existen | No se muestra |
| FD-06 | Sesiones en vivo, videoconferencia o grabaciones | No existen | No se muestra |
| FD-07 | Calificaciones globales o promedios | Sólo intentos por evaluación (`score`, `passed`) | Sólo datos por evaluación ya disponibles |
| FD-08 | Notificaciones o mensajería | No existen | Sin campana ni contador |
| FD-09 | Constancias de participación distintas del certificado | Sólo certificado de acreditación | No se muestra |
| FD-10 | Búsqueda global | No existe | No se muestra |
| FD-11 | Cursos de pago, acceso institucional, biblioteca, laboratorios, Prometeo, investigación | Horizonte de la fase 07 | No se muestra |

Regla: si una captura muestra un bloque sostenido por una de estas funciones, la fase de implementación reproduce la composición circundante y **omite el bloque** o lo sustituye por contenido real existente; nunca por datos ilustrativos.

## 5. Especificación visual provisional

Los valores marcados como *provisionales* deberán calibrarse con las capturas. Los marcados como *fijos* derivan de la identidad institucional y no dependen de la referencia.

### Color

| Ficha | Valor | Uso | Carácter |
| --- | --- | --- | --- |
| `verde-900` | `#1E4C45` | Identidad, botones primarios, tarjetas institucionales, encabezados de sección | Fijo |
| `verde-950` | `#173C37` | Estado hover/activo del primario; extremo de degradado | Ya en uso; provisional |
| `verde-700` | `#1E6B60` | Antetítulos, enlaces | Ya en uso; provisional |
| `verde-400` | `#7BA69E` | Bordes hover, elementos decorativos (no texto) | Ya en uso; provisional |
| `verde-200` | `#BFD3CE` | Bordes suaves | Ya en uso; provisional |
| `verde-100` | `#E7F0EE` | Fondos de ícono, pastillas | Ya en uso; provisional |
| `verde-50` | `#F6F8F7` | Fondo de áreas operativas | Ya en uso; provisional |
| `plata` | `#D9D9D9` | Texto sobre verde, filetes, separadores | Fijo |
| Blanco y grises (`slate`) | Escala de Tailwind | Superficies, texto secundario, bordes | Provisional |
| Semánticos | Esmeralda (logro), ámbar (aviso), rojo (error) | Sólo estados operativos | Fijo en función; tono provisional |

Contrastes verificados (WCAG 2.x): plata sobre `#1E4C45` 6,84:1; blanco sobre `#1E4C45` 9,66:1; `#1E4C45` sobre `#F6F8F7` 9,05:1; `#1E6B60` sobre blanco 6,31:1. **Plata sobre blanco (1,41:1) y `#7BA69E` sobre blanco (2,70:1) no son admisibles para texto.**

Excluidos como identidad: guinda y dorado de la referencia, y cualquier color ajeno a la tabla.

### Tipografía

Familia única: EB Garamond (400, 500, 600 y 700 ya cargados), con los *fallbacks* de Ecosistema. Por su altura de x reducida, el cuerpo de lectura no debe bajar de 18 px.

| Nivel | Tamaño / interlineado (escritorio) | Móvil | Peso | Carácter |
| --- | --- | --- | --- | --- |
| Display (tarjeta institucional) | 44/52 | 32/40 | 600 | Provisional |
| Título de página (h1) | 36/44 | 28/36 | 600 | Provisional |
| Título de sección (h2) | 26/34 | 22/30 | 600 | Provisional |
| Título de tarjeta (h3) | 20/28 | 19/26 | 600 | Provisional |
| Antetítulo | 13–14, mayúsculas, espaciado 0,14–0,18 em | igual | 600 | Provisional (patrón ya usado en Formación) |
| Cuerpo de interfaz | 17/28 | 17/28 | 400 | Provisional |
| Cuerpo de lectura | 19–20/32–34 | 18/30 | 400 | Provisional |
| Texto auxiliar | 15/22 | 15/22 | 400–500 | Provisional |
| Cifra de indicador | 36/40 | 30/36 | 600 | Provisional |

### Retícula, espaciado, radios y sombras

| Elemento | Valor provisional |
| --- | --- |
| Contenedor | 1100–1200 px máximo (hoy 1100 px en encabezado y pie, 1152 px en Formación) |
| Breakpoints | `sm` 640, `md` 768, `lg` 1024, `xl` 1280 (Tailwind por defecto) |
| Escala de espaciado | Múltiplos de 4 px; separación entre secciones 40–64 px |
| Radio de encabezado flotante | 16–24 px, o píldora; según captura |
| Radio de tarjetas | 16–24 px |
| Radio de botones y campos | 10–12 px; según captura |
| Sombra de encabezado flotante | Discreta, p. ej. `0 8px 24px rgba(16, 40, 36, .08)` |
| Sombra de tarjeta | `0 1px 2px` en reposo; `0 8px 24px` en hover |
| Medida de línea de lectura | 62–72 caracteres (≈ 38–42 rem a 18–20 px) |
| Área táctil mínima | 44 × 44 px |

### Componentes comunes previstos (fase 02)

Encabezado público flotante · encabezado de portal (hamburguesa, identidad, avatar) · cajón de navegación · pie · tarjeta institucional (degradado + geometría) · tarjeta informativa con ícono · indicador (cifra + etiqueta + ícono) · encabezado de página (antetítulo, título, descripción, acciones) · botón primario sólido · botón secundario delineado · campo de formulario con etiqueta, ayuda y error · pastilla de estado · aviso (información, logro, advertencia, error) · estado vacío · estado de carga.

## 6. Indicadores con fuente real disponible

Únicos indicadores admisibles en el resumen académico sin nuevas funciones de datos. Todos son de lectura y se apoyan en tablas que la interfaz ya consulta.

| Indicador | Fuente | Observación |
| --- | --- | --- |
| Programas en curso | `enrollments` del usuario con estado no acreditado | Requiere consulta de lectura nueva en el resumen (D-08) |
| Programas acreditados | `enrollments.status = 'accredited'` o `accredited_at` | Igual |
| Avance por programa (sesiones acreditadas / total, %) | `getCourseProgress(courseId)` | Ya existe; el porcentaje es real |
| Certificados emitidos | `certificates` del usuario | Igual que el curso |
| Evaluaciones aprobadas | `assessment_attempts.passed = true` | Igual que la sesión |
| Roles y ámbitos | `get_my_roles` | Ya mostrado |
| Estado de cuenta | `get_my_account_status` | Ya mostrado; traducir el valor |
| Programas publicados disponibles | `courses.status = 'published'` | Ya consultado en el catálogo |

Sin fuente: fechas de próximas sesiones, horas cursadas, calificación promedio, ranking, asistencia, matrícula. No deben mostrarse.

## 7. Criterios verificables de fidelidad

Cada criterio indica cómo se verifica. «Captura» significa la captura de referencia registrada en §1; «toma» significa la captura de Academia producida en la validación.

### Identidad (F-ID)

- **F-ID-01** — Todo elemento con texto visible tiene `font-family` computada que comienza por `"EB Garamond"`. *Verificación:* recorrido del DOM con Playwright en cada ruta; 0 excepciones (salvo el documento del certificado si D-10 lo excluye).
- **F-ID-02** — El sello del encabezado y del pie es exactamente `https://www.meriadock.org.mx/ac_seal.png`, tiene `border-radius: 50%`, `filter: none`, `opacity: 1`, y su ancla apunta exactamente a `https://www.meriadock.org.mx/home`. *Verificación:* script DOM; 100 %.
- **F-ID-03** — Todo color computado (texto, fondo, borde, sombra) pertenece a las fichas de §5 o a los semánticos. *Verificación:* inventario de colores computados por ruta; 0 colores no registrados; 0 guinda o dorado.
- **F-ID-04** — Ningún recurso cargado procede de la plataforma de referencia ni de terceros fuera de lo ya utilizado (Supabase, GitHub API del lado servidor, `www.meriadock.org.mx`). *Verificación:* registro de red de Playwright.
- **F-ID-05** — Ningún texto, logotipo, fotografía o contenido político de la referencia aparece en Academia. *Verificación:* revisión textual de la toma frente a la captura.

### Correspondencia visual (F-VIS)

- **F-VIS-01** — Para cada captura, la toma de la pantalla equivalente en el mismo viewport conserva el mismo orden de bloques, el mismo número de columnas y la misma jerarquía (antetítulo → título → descripción → contenido). *Verificación:* comparación lado a lado; lista de comprobación firmada por la dirección.
- **F-VIS-02** — Proporciones de bloques principales (anchura relativa de columnas, altura relativa de tarjetas institucionales) dentro de ±10 % de las medidas tomadas en la captura. *Verificación:* medición sobre tomas a igual anchura.
- **F-VIS-03** — Encabezado flotante: separación respecto del borde, radio, altura y sombra dentro de ±4 px (a escala) de lo medido en la captura. *Verificación:* `getBoundingClientRect` y estilos computados.
- **F-VIS-04** — Las diferencias restantes respecto de cada captura están registradas como diferencia funcional (§4) o como desviación aceptada por la dirección.

### Navegación (F-NAV)

- **F-NAV-01** — Por debajo del breakpoint fijado según la captura, el menú se ofrece mediante botón hamburguesa con `aria-expanded`, foco atrapado en el cajón abierto, cierre con Escape y devolución del foco al botón.
- **F-NAV-02** — Todos los enlaces internos resuelven bajo `/academia` sin 404 (incluido el de recuperación de contraseña, P-02); el sello sale a `/home`.
- **F-NAV-03** — Las entradas de administración aparecen sólo para usuarios con `system_admin`.

### Sistema (F-SYS)

- **F-SYS-01** — Ningún color hexadecimal literal nuevo fuera de `tailwind.config.js` y `globals.css`. *Verificación:* `grep` sobre los archivos modificados.
- **F-SYS-02** — Botones primarios sólidos y secundarios delineados implementados una sola vez y reutilizados.

### Formularios (F-FRM)

- **F-FRM-01** — Cada campo tiene `label` asociado, altura táctil ≥ 44 px, estado de foco visible, error junto al campo.
- **F-FRM-02** — Se conservan `autocomplete`, `required`, `type` y la validación vigente (contraseñas coincidentes, mínimo de 6 caracteres).

### Datos (F-DATA)

- **F-DATA-01** — Cada cifra, porcentaje o fecha visible se corresponde con una consulta documentada en §6. *Verificación:* tabla de trazabilidad por pantalla.
- **F-DATA-02** — Con una cuenta sin inscripciones, el resumen muestra ceros o estados vacíos, nunca cifras de ejemplo.
- **F-DATA-03** — Ningún texto de relleno, nombre de ejemplo ni identificador ficticio.

### Lectura y Formación (F-READ, F-ACA)

- **F-READ-01** — Cuerpo de lectura ≥ 18 px, interlineado 1,6–1,75, medida de 62–72 caracteres en escritorio, sin desplazamiento horizontal a 320 px.
- **F-READ-02** — Jerarquía de títulos del Markdown preservada (h1–h4) con espaciado diferenciado; citas, listas y separadores legibles.
- **F-ACA-01** — Se cumple íntegramente la lista de control de `docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`, §10.
- **F-ACA-02** — La distinción entre contenido, lectura, actividad, trabajo privado y evaluación sigue siendo perceptible sin depender sólo del color.

### Accesibilidad (F-A11Y)

- **F-A11Y-01** — Contraste ≥ 4,5:1 para texto normal y ≥ 3:1 para texto grande y componentes.
- **F-A11Y-02** — Toda la navegación es operable con teclado, con foco visible.
- **F-A11Y-03** — Áreas táctiles ≥ 44 × 44 px en móvil.
