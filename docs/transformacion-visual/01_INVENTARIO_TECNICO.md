# Fase 01 — Inventario técnico

Estado: **APROBADO** con el cierre de la fase 01 (2026-12-17). Fecha de levantamiento: 2026-12-16. Inventario del commit de partida; los cambios posteriores constan en los informes de cada fase.

## 1. Punto de partida

| Elemento | Valor |
| --- | --- |
| Repositorio | `kagenomusuko-svg/meriadock-academy` (privado; rama por defecto `main`) |
| Commit de partida | `c402d6091c8fe15d135f25f94808f2f98563f63a` — «Normaliza títulos de presentación del nuevo diplomado» (2026-09-18) |
| Correspondencia local/remoto | `main` local = `origin/main`; árbol de trabajo limpio antes de intervenir |
| Historial | 50 commits en `main` |
| Integración continua | No existe `.github/`; el repositorio no usa GitHub Actions. `ACTIONS-PROTOCOL-001` no resulta aplicable en esta fase; lo será si una fase posterior introduce workflows. |
| Protección de `main` | No verificable desde la sesión (la API respondió 403 a la consulta de protección). |

### Versiones efectivamente instaladas (resueltas por `npm install` el 2026-12-16)

| Paquete | Declarado en `package.json` | Instalado |
| --- | --- | --- |
| next | ^14.0.0 | 14.2.35 |
| react / react-dom | ^18.2.0 | 18.3.1 |
| tailwindcss | ^3.3.3 | 3.4.19 |
| @supabase/ssr | ^0.0.10 | 0.0.10 |
| @supabase/supabase-js | ^2.38.4 | 2.120.1 |
| lucide-react | ^0.294.0 | 0.294.0 |
| @fontsource/eb-garamond | ^5.2.6 | 5.x |
| typescript | ^5.1.6 | 5.9.3 |

### Línea base de compilación

- `npm ci`: **falla**. `package-lock.json` no contiene `@fontsource/eb-garamond`, `qrcode`, `@types/qrcode` y sus dependencias (defecto P-01).
- `npm install --package-lock=false` + `tsc --noEmit`: **sin errores**.
- `next build` con variables de Supabase ficticias: **exitoso**; 25 rutas (véase §3).
- `npm run lint`: no ejecutable de forma no interactiva; no existe configuración de ESLint (P-11).
- No existen pruebas automatizadas.

El árbol de trabajo quedó limpio tras estas comprobaciones; no se modificó el lockfile.

## 2. Fuentes consultadas

### Academia (`kagenomusuko-svg/meriadock-academy` @ `c402d60`)

Leídos íntegramente: `AGENTS.md`, `README.md`, `docs/ALTA_DE_NUEVOS_CURSOS.md`, `docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`, `package.json`, `next.config.js`, `tailwind.config.js`, `.env.example`, `.gitignore`, y todo el código de `src/` enumerado en §3 y §4.

### Ecosistema (`kagenomusuko-svg/ecosistema-meriadock` @ `a87ffe3`)

Leídos íntegramente: `AGENTS.md`, `README.md`, `PROCESO_INTEGRACION_ISLAS.md`. Se verificó la inexistencia de workflows en Academia; por ello `protocolos/ACTIONS-PROTOCOL-001.md` se identificó como no aplicable a esta fase y no se intervino ni interpretó ningún workflow.

Normas de Ecosistema que condicionan la transformación:

- EB Garamond global en encabezados, cuerpo, navegación, botones y formularios.
- Sello institucional nítido, circular, sin filtros, en encabezado y pie, enlazado a `https://www.meriadock.org.mx/home`.
- Paleta `#1E4C45` / `#D9D9D9` en los elementos de filiación (encabezado, pie, sello).
- Autonomía visual de la zona central de la isla.
- Regla transversal de fases: el lenguaje no promueve estado; la autoridad de transición es explícita.

### meriadock-site (`kagenomusuko-svg/meriadock-site` @ `12815be`, lectura)

Configuración de integración de Academia en `next.config.js`:

```js
{ source: '/academia',        destination: 'https://meriadock-academy-six.vercel.app/academia' },
{ source: '/academia/:path*', destination: 'https://meriadock-academy-six.vercel.app/academia/:path*' },
```

Patrón conforme a `PROCESO_INTEGRACION_ISLAS.md` (rewrite de raíz y árbol). Enlaces a `/academia` en `components/Header.jsx` (menú escritorio y móvil), `pages/home.jsx` (carrusel, imagen `Slider Academia.png`) y `pages/ejes/educacion-formacion.jsx`. La transformación de Academia no exige modificar `meriadock-site`.

### diplomados (`kagenomusuko-svg/diplomados` @ `a2bf09f`, lectura)

Tres cursos con raíz propia: `autodeterminacion-causal`, `disforia-de-la-identidad`, `disociacion-del-ego`; cada uno con `Presentacion_Diplomado/` y 16 directorios `Sesion_NN_*`. Variaciones observadas que la presentación debe soportar sin reescribir fuentes:

- lecturas en `06_Lecturas/` (con prefijo) o en `Lecturas/` (sin prefijo, orden 999);
- sesiones con o sin `02_Conceptos_clave.md`;
- al menos una sesión inicial (`disociacion-del-ego/Sesion_01_*`) sin `Evaluacion.md` en el árbol fuente.

## 3. Inventario de rutas (`basePath: /academia`)

Leyenda de render: **E** estática prerenderizada con lógica cliente; **D** dinámica en servidor.

| Ruta | Archivo | Render | Protección | Datos y contratos | Estado visual actual |
| --- | --- | --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | E (cliente) | Pública; si hay sesión, `router.push('/dashboard')` | `auth.getUser` | Hero con degradado verde→gris; tres tarjetas en azul, verde y morado (fuera de paleta). |
| `/login` | `src/app/login/page.tsx` | E | Pública | Devuelve `null`; `AuthModalProvider` abre el diálogo de acceso por `pathname` | Diálogo modal sobre página vacía. |
| `/register` | `src/app/register/page.tsx` | E | Pública | Igual; abre el diálogo de registro | Igual. |
| `/forgot-password` | `src/app/forgot-password/page.tsx` | E | Pública | `auth.resetPasswordForEmail` con `redirectTo = getSiteUrl()/reset-password` | Encabezado propio con emoji 🎓 bajo el encabezado institucional. |
| `/reset-password` | `src/app/reset-password/page.tsx` | E | Requiere sesión de recuperación | `auth.getUser`, `auth.updateUser` | Igual. |
| `/account-suspended` | `src/app/account-suspended/page.tsx` | E | Tras redirección del dashboard | `auth.signOut` | Encabezado propio con 🎓 y borde rojo. |
| `/account-inactive` | `src/app/account-inactive/page.tsx` | E | Igual | `auth.signOut` | Encabezado propio con 🎓. |
| `/dashboard` | `src/app/dashboard/page.tsx` | E (cliente) | Sin sesión → `/login`; estado `suspended`/`inactive` → aviso | `get_my_account_status`, `user_profiles`, `get_my_roles` | Bienvenida, banda verde con 3 cifras (roles, ámbitos, estado en inglés), tarjetas de roles, panel admin o «Mi Academia». |
| `/profile` | `src/app/profile/page.tsx` | E (cliente) | Sin sesión → `/login` | `user_profiles` (lectura y actualización), `get_my_roles` | Columna de cuenta (correo, UUID, fecha) y formulario. Contenedor `max-w-2xl` con retícula de 3 columnas (comprimida). |
| `/admin` | `src/app/admin/page.tsx` | E (cliente) | `can_do` | `users`, `roles`, `scopes`, `audit_logs` | Panel con cifras y enlaces. |
| `/admin/users` | `src/app/admin/users/page.tsx` | E (cliente) | `can_do` | `users`, `roles`, `role_assignments`, `admin_assign_role`, `admin_revoke_role`, `admin_update_user_status` | Tabla administrativa. |
| `/admin/roles` | `src/app/admin/roles/page.tsx` | E (cliente) | `can_do` | `roles`, `role_assignments` | Tabla. |
| `/admin/scopes` | `src/app/admin/scopes/page.tsx` | E (cliente) | `can_do` | `scopes` | Tabla. |
| `/admin/audit` | `src/app/admin/audit/page.tsx` | E (cliente) | `can_do` | `audit_logs` | Tabla. |
| `/formacion` | `src/app/formacion/page.tsx` | D | Sin sesión → `/` | `courses` publicados, `enrollments`, `getCourseProgress` | «Mis diplomados»; tarjetas con cabecera verde, descripción y barra de avance. Lista todos los cursos publicados, no sólo los inscritos. |
| `/formacion/[courseSlug]` | `src/app/formacion/[courseSlug]/page.tsx` | D | Sin sesión → `/` | `getCourseBySlug`, módulos, inscripción, progreso, `certificates`, descubrimiento de `Presentacion_Diplomado` | Gran tarjeta verde con avance; aviso de inicio; tarjeta de certificado; mosaico de presentación; lista de sesiones. |
| `/formacion/[courseSlug]/[moduleSlug]` | `.../[moduleSlug]/page.tsx` | D | Requiere inscripción | `course_modules`, `lessons` (`recorrido-completo`), `lesson_completions`, `assessments` (`evaluacion`), `assessment_attempts`, descubrimiento de recursos | Encabezado de sesión con pastillas de estado; mosaicos por grupo (Contenido, Lecturas, Actividades, Trabajo privado); evaluación; cierre; navegación entre sesiones. |
| `/formacion/[courseSlug]/[moduleSlug]/recurso/[resourceSlug]` | `.../recurso/[resourceSlug]/page.tsx` | D | Requiere inscripción | `readMarkdown`, `prepareAcademicMarkdown` | Tarjeta blanca con artículo `max-w-3xl`; anterior/siguiente hasta la autoevaluación. |
| `/formacion/[courseSlug]/[moduleSlug]/evaluacion` | `.../evaluacion/page.tsx` | D | Requiere inscripción | `assessments`, `assessment_attempts`, `certificates`, `parseAssessmentMarkdown` | Encabezado, intentos recientes, formulario, regreso al último recurso. |
| `/formacion/[courseSlug]/presentacion/recurso/[resourceSlug]` | `.../presentacion/recurso/[resourceSlug]/page.tsx` | D | Requiere sesión (no inscripción) | `readMarkdown` | Artículo y navegación anterior/siguiente. |
| `/certificado/[token]` | `src/app/certificado/[token]/page.tsx` | D | Pública por token | `verify_certificate`, QR local | Documento carta; oculta `.site-header` y `.site-footer` en pantalla e impresión. |
| `/verificar-certificado/[token]` | `src/app/verificar-certificado/[token]/page.tsx` | D | Pública | `verify_certificate` | Tarjeta de verificación. **Destino del QR** (`src/lib/certificates/url.ts`). |
| `/verificar/[token]` | `src/app/verificar/[token]/page.tsx` | D | Pública | `verify_certificate` | Tarjeta de verificación más completa (metadatos, `noindex`). Destino de `src/lib/certificates/config.ts`, función no utilizada por las páginas (P-04). |
| `/api/formation/assessment` | `src/app/api/formation/assessment/route.ts` | D | Sesión | `assessments`, `courses`, `submit_assessment`; explicación sólo si la respuesta es correcta | — |
| (middleware) | `src/middleware.ts` | — | Todas salvo estáticos | Refresca la sesión Supabase (`auth.getUser`) | — |

## 4. Inventario de componentes

| Componente | Uso efectivo | Observaciones para la transformación |
| --- | --- | --- |
| `src/app/layout.tsx` | Raíz | `AuthModalProvider` → `InstitutionalHeader` → contenido → `Footer`. Carga EB Garamond 400/500/600/700 desde `@fontsource`. `body` blanco. |
| `InstitutionalHeader.tsx` | **Encabezado efectivo** de todas las páginas | Cliente. Fondo `#1E4C45` (clase `.site-header`), `sticky`, retícula 3 columnas `max-w-[1100px]`. Sello 48 px circular enlazado a `/home`. Autenticado: Dashboard · Formación · Perfil · Salir. Anónimo: Iniciar sesión · Registrarse (abren el modal). Sin menú móvil: en pantallas estrechas los enlaces se comprimen. |
| `Header.tsx` | Importado por `dashboard`, `profile` y las cinco páginas de `admin` | **No es el encabezado efectivo**: devuelve `null`. |
| `Footer.tsx` | Raíz | Fondo verde (`.site-footer`), sello 96 px circular enlazado a `/home`, nombre, razón social, lema, Aviso de Privacidad, derechos. |
| `AuthModalProvider.tsx` | Raíz; contexto `useAuthModal` | Diálogo `max-w-md`; formularios de acceso y registro; abre por `pathname` `/login` o `/register`; Escape o clic fuera cierra y, desde esas rutas, regresa a `/`. Tras acceso: `/dashboard`. Tras registro: cambia a acceso con aviso. |
| `Sidebar.tsx` | `dashboard`, `profile`, `admin/*` | Sólo se muestra a `system_admin` y sólo desde `lg`. Gris claro; elemento activo verde. |
| `Loading.tsx` | Páginas cliente | Spinner a pantalla completa. |
| `EmptyState.tsx` | `admin/audit`, `admin/scopes` | Estado vacío genérico. |
| `ErrorAlert.tsx` | Sin uso detectado | — |
| `formation/ResourceTile.tsx` | Curso, sesión | Mosaico con banda de color por tipo: cielo, ámbar, rosa, violeta, esmeralda, verde azulado (fuera de paleta salvo el último). |
| `formation/MarkdownArticle.tsx` | Recursos, presentación | Renderizador propio (encabezados 1–4, párrafos, listas, citas, separadores, negritas, cursivas, código, enlaces). Artículo `max-w-3xl`, `leading-7`. |
| `formation/AssessmentForm.tsx` | Evaluación | `fetch('/academia/api/formation/assessment')` con prefijo fijo; retroalimentación por pregunta; resultado. |
| `formation/StartCourseButton.tsx` | Curso | RPC `start_course`. |
| `formation/CompleteSessionButton.tsx` | Sesión | RPC `mark_lesson_complete`. |
| `formation/PrintCertificateButton.tsx` | Certificado | `window.print()`. |
| `certificates/CertificateDocument.tsx` (+ `.module.css`), `certificates/PrintCertificateButton.tsx`, `lib/certificates/template.ts` | Sin uso detectado por páginas | Implementaciones paralelas o residuales (P-04). |

## 5. Estilos

- **Tailwind** (`tailwind.config.js`): colores `institutional.dark #1E4C45` e `institutional.light #D9D9D9`; las familias `sans`, `serif` y `mono` se redirigen a EB Garamond. Sin escala tipográfica, radios ni sombras propios.
- **Global** (`src/app/globals.css`): variables `--meriadock-bg`, `--meriadock-silver`, `--content-bg`, `--content-text`, `--meriadock-font`; reinicio de márgenes; `body` en EB Garamond; `.site-header` y `.site-footer` verdes con texto plata; componentes `btn-primary`, `btn-secondary`, `btn-danger`, `input-field`, `label-field`.
- **Valores locales dispersos**: `#F6F8F7` (fondo de Formación), `#1E6B60`, `#7BA69E`, `#C9DBD7`, `#E7EFED`, `#D9E5E2`, `#E7F0EE`, `#BFD3CE`, `#173d37`, `#173C37`, `#F3F8F7`, `#F8FBFA` (variantes tonales del verde, admisibles pero no sistematizadas), y la paleta `slate` de Tailwind.
- **Fuera de paleta**: `blue-*`, `green-*` y `purple-*` en la portada; `sky`, `amber`, `rose` y `violet` en los mosaicos; violeta en el aviso de trabajo privado. Rojo, ámbar y esmeralda también se usan como colores semánticos (error, aviso, logro), uso admisible.
- **Certificado**: verde distinto `#1f7a4f`, Times New Roman en el encabezado del documento y `drop-shadow` sobre el sello (véase D-10).

## 6. Contratos y funciones que deben preservarse

### Supabase

- **Autenticación:** `signInWithPassword`, `signUp` (metadatos `first_name`, `last_name`), `resetPasswordForEmail`, `updateUser`, `signOut`, `getUser`, `onAuthStateChange`; refresco de cookies en el middleware.
- **Autorización y cuenta:** RPC `can_do`, `can_do_in_scope`, `get_my_roles`, `get_my_account_status`, `admin_assign_role`, `admin_revoke_role`, `admin_update_user_status`.
- **Formación:** tablas `courses`, `course_modules`, `lessons`, `lesson_completions`, `assessments`, `assessment_attempts`, `enrollments`, `certificates`; RPC `start_course`, `mark_lesson_complete`, `submit_assessment`, `verify_certificate`. Claves de respuesta en `private.assessment_answer_keys`, nunca expuestas al navegador.
- **Perfil:** `user_profiles` (`first_name`, `last_name`, `display_name`, `phone`, `official_position`; el tipo declara `avatar_url`, que ninguna pantalla usa).

### Contenido

- Lectura del lado servidor desde GitHub con `GITHUB_CONTENT_TOKEN` y `DIPLOMADOS_CONTENT_REF`; caché `revalidate: 300`.
- Descubrimiento por prefijos numéricos; clasificación por nombre (`Lectura`, `Actividad`, `Herramienta`, `Evaluacion`).
- Títulos semánticos: bloques, actividades y lecturas (externas «obra · autor»; propias, sólo el título conceptual).
- Limpieza de presentación en `prepareAcademicMarkdown` (encabezado de sesión, prefijos de bloque y actividad, metadatos de lectura).
- Slugs operativos `recorrido-completo` y `evaluacion`.

### Integración

- `basePath: '/academia'`; URL pública `https://www.meriadock.org.mx/academia` mediante rewrite de `meriadock-site`.
- Enlaces del sello con URL absoluta `https://www.meriadock.org.mx/home`.
- `getSiteUrl()` y `NEXT_PUBLIC_SITE_URL` para redirecciones de Auth.

### Dependencias implícitas que una transformación puede romper

1. `certificado/[token]` oculta `.site-header` y `.site-footer`: si el nuevo encabezado o pie cambian de clase, el certificado imprimirá el marco del portal.
2. `AuthModalProvider` decide abrir el diálogo por `pathname === '/login' | '/register'`; varias páginas redirigen a `/login` para pedir sesión.
3. `AssessmentForm` usa la ruta absoluta `/academia/api/...`.
4. `InstitutionalHeader` usa `onAuthStateChange` para alternar el estado anónimo o autenticado sin recarga.
5. El orden de navegación de recursos depende de `discoverResources`, no del marcado.

## 7. Defectos y particularidades preexistentes

Se registran para no confundirlos con regresiones. **Ninguno se corrigió en la fase 01.**

| Id | Hallazgo | Evidencia | Fase sugerida |
| --- | --- | --- | --- |
| P-01 | `package-lock.json` desincronizado; `npm ci` falla | Faltan `@fontsource/eb-garamond`, `qrcode`, `@types/qrcode`, `dijkstrajs`, `pngjs`, `yargs` | D-14 |
| P-02 | Enlace «Recupérala aquí» con `<a href="/forgot-password">`: un `<a>` simple no recibe el `basePath`; bajo el dominio institucional apuntaría a `/forgot-password` fuera de `/academia` | `src/components/AuthModalProvider.tsx` | 03 (con autorización; verificar antes en producción) |
| P-03 | Subtítulo fijo «5 reactivos · mínimo 3 correctos» en el mosaico de evaluación, independiente de `passing_score` y del número real de preguntas | `src/app/formacion/[courseSlug]/[moduleSlug]/page.tsx` | 05 (con autorización) |
| P-04 | Dos rutas públicas de verificación (`/verificar` y `/verificar-certificado`); el QR usa la segunda; `CertificateDocument`, `template.ts` y `certificates/PrintCertificateButton` sin uso por páginas | `src/lib/certificates/url.ts`, `config.ts` | D-12 |
| P-05 | `Header.tsx` devuelve `null` pero se importa en siete páginas | — | 02 (D-06) |
| P-06 | Páginas de recuperación y de estado de cuenta dibujan un segundo encabezado con emoji 🎓 | — | 03 |
| P-07 | El tablero muestra el estado de cuenta en inglés (`active`) | `dashboard/page.tsx` | 04 |
| P-08 | «Mis diplomados» lista todos los cursos publicados, inscritos o no; los textos asumen la figura «Diplomado» (véase `ALTA_DE_NUEVOS_CURSOS.md` §12) | `formacion/page.tsx`, `[courseSlug]/page.tsx` | 05 (D-07) |
| P-09 | Encabezado sin menú móvil; los enlaces autenticados se comprimen en anchuras pequeñas | `InstitutionalHeader.tsx` | 02 |
| P-10 | `Sidebar` sólo para `system_admin` y sólo en `lg`; los estudiantes no tienen navegación lateral | `Sidebar.tsx` | 02 |
| P-11 | Sin configuración de ESLint ni pruebas automatizadas | — | 06 (D-13) |
| P-12 | Redirección sin sesión inconsistente: las páginas cliente envían a `/login`; las de Formación, a `/` | — | Sin cambio salvo autorización |
| P-13 | `profile` usa `max-w-2xl` con una retícula de 3 columnas en `lg`, lo que comprime el formulario | `profile/page.tsx` | 04 |
