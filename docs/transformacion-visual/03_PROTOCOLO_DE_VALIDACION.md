# Protocolo de validación

Estado: **APROBADO** con el cierre de la fase 01 (2026-12-17). Aplica a cada fase de implementación (02–05) para las pantallas que toque, y completo en la fase 06. Las pruebas se automatizan con Playwright desde la fase 02 (D-13).

Ninguna ejecución de este protocolo promueve una fase: produce evidencia para la revisión de la dirección.

## 1. Condiciones de prueba

### Entornos

| Entorno | Uso | Condición |
| --- | --- | --- |
| Local (`npm run dev`, `http://localhost:3000/academia`) | Desarrollo y pruebas visuales | Variables de `.env.example`; Supabase según D-11 |
| Previsualización del despliegue de Academia | Revisión de la dirección | Mismo `basePath` |
| Institucional (`https://www.meriadock.org.mx/academia`) | Fase 06 | A través del rewrite de `meriadock-site` |

### Cuentas de prueba (D-11)

D-11 (2026-12-17): se prefiere un entorno aislado de pruebas. No se contamina el proyecto Supabase de producción. Mientras no exista, se documentan sus requerimientos y se usan pruebas locales (servidor simulado de Supabase en `e2e/`) o cuentas autorizadas para comprobaciones no destructivas.

| Cuenta | Propósito |
| --- | --- |
| Anónima | Portal público, verificación de certificados |
| Estudiante sin inscripciones | Estados vacíos e indicadores en cero |
| Estudiante con inscripción en curso | Progreso parcial, recursos, evaluación |
| Estudiante acreditado con certificado | Certificado, verificación |
| Administrador (`system_admin`) | Navegación administrativa |
| Cuenta suspendida / inactiva | Avisos de estado |

Regla: **no crear acreditaciones ni certificados reales en producción para probar el diseño** (`docs/ALTA_DE_NUEVOS_CURSOS.md`, §14). Las cuentas con estados avanzados deben existir en un entorno de QA o haberse obtenido legítimamente.

### Herramienta

Chromium y Playwright están disponibles en el entorno de trabajo. Las pruebas visuales y de DOM se automatizan con Playwright en `e2e/` (D-13). Las comprobaciones que dependen de juicio visual las firma la dirección.

## 2. Protocolo de dispositivos

### Matriz de viewports

| Clase | Viewport (CSS px) | Perfil de referencia | Motor |
| --- | --- | --- | --- |
| Móvil pequeño | 320 × 640 | Límite inferior de reflujo | Chromium |
| Móvil | 360 × 800 | Android común | Chromium |
| Móvil | 390 × 844 | iPhone (emulación Playwright) | WebKit |
| Móvil de referencia | 412 × 915 | Viewport estimado de las capturas CAP-01 a CAP-13; comparación F-VIS | Chromium |
| Tableta vertical | 768 × 1024 | iPad (emulación) | WebKit |
| Tableta horizontal | 1024 × 768 | iPad horizontal | WebKit |
| Escritorio | 1280 × 800 | Portátil | Chromium y Firefox |
| Escritorio amplio | 1440 × 900 | Monitor | Chromium |
| Escritorio grande | 1920 × 1080 | Monitor | Chromium |

Las comparaciones F-VIS con las capturas se hacen a 412 × 915. En tableta (768 × 1024) y escritorio (1440 × 900) se compara contra la captura móvil equivalente aplicando la regla de ampliación de §5.4 de la especificación (F-VIS-05).

### Comprobaciones por viewport y pantalla

1. Sin desplazamiento horizontal (`document.documentElement.scrollWidth <= innerWidth`).
2. Encabezado: visible, sin solapamiento con el contenido; sello circular nítido; hamburguesa donde corresponda.
3. Menú: abre, cierra con botón, Escape y clic fuera; foco atrapado y devuelto; enlaces correctos según rol.
4. Retículas: número de columnas esperado según §5 de la especificación y la captura.
5. Texto: sin truncamientos que oculten información; cuerpo de lectura ≥ 18 px en móvil.
6. Áreas táctiles ≥ 44 × 44 px en móvil y tableta.
7. Formularios: el teclado virtual no oculta el campo activo (comprobación manual en dispositivo real al menos en la fase 06).
8. Diálogos: caben en la altura del viewport con desplazamiento interno; Escape cierra.
9. Pie: apilado legible; sello enlazado.
10. Orientación: rotación de tableta sin pérdida de estado.

### Evidencia

Para cada pantalla × viewport: toma a `deviceScaleFactor` 1 para medición y a 2 para revisión de la dirección; resultado de los scripts F-ID, F-NAV y desbordamiento; lista de desviaciones. Las tomas de validación no se versionan en el repositorio salvo decisión D-03.

## 3. Pruebas de regresión

Cada prueba indica su resultado esperado con el comportamiento vigente en el commit de partida. Una diferencia sólo es aceptable si una fase autorizada la previó expresamente.

### Autenticación (R-AUTH)

| Id | Prueba | Resultado esperado |
| --- | --- | --- |
| R-AUTH-01 | Anónimo en `/`; pulsar «Iniciar sesión» en el encabezado | Se abre el formulario de acceso |
| R-AUTH-02 | Acceso con credenciales válidas | Redirección a `/dashboard`; el encabezado pasa al estado autenticado sin recarga |
| R-AUTH-03 | Acceso con credenciales inválidas | Mensaje de error de Supabase; sin redirección |
| R-AUTH-04 | «Salir» | `signOut`; regreso a `/`; encabezado en estado anónimo |
| R-AUTH-05 | Visitar directamente `/academia/login` y `/academia/register` | Se abre el formulario correspondiente |
| R-AUTH-06 | Escape o clic fuera en `/login` o `/register` | Cierre y regreso a `/` |
| R-AUTH-07 | Registro con contraseñas distintas / menores de 6 caracteres | Mensajes de validación vigentes; sin llamada a Supabase |
| R-AUTH-08 | Registro válido (en entorno de QA) | `signUp` con `first_name` y `last_name`; actualización de `user_profiles`; cambio a acceso con aviso de cuenta creada |
| R-AUTH-09 | Enlace «Recupérala aquí» | Llega a `/academia/forgot-password` (hoy probablemente falla, P-02; documentar el resultado real antes de cambiarlo) |
| R-AUTH-10 | Solicitud de recuperación | `resetPasswordForEmail` con `redirectTo` = `NEXT_PUBLIC_SITE_URL/reset-password` |
| R-AUTH-11 | Restablecimiento desde el correo | `updateUser`; flujo vigente de redirección |
| R-AUTH-12 | Usuario autenticado visita `/` | Redirección a `/dashboard` |
| R-AUTH-13 | Cuenta `suspended` / `inactive` entra al tablero | Redirección al aviso correspondiente; «Salir» operativo |
| R-AUTH-14 | Recarga en una ruta autenticada | Sesión conservada (middleware) |

### Portal académico (R-PORT)

| Id | Prueba | Resultado esperado |
| --- | --- | --- |
| R-PORT-01 | Anónimo visita `/dashboard` o `/profile` | Redirección a `/login` |
| R-PORT-02 | Tablero de estudiante | Nombre mostrado (`display_name` → `first_name` → correo); roles reales; módulo Formación sólo con rol `estudiante` |
| R-PORT-03 | Tablero de administrador | Accesos de administración visibles |
| R-PORT-04 | Indicadores | Coinciden con consultas directas (F-DATA-01); cero en cuenta sin inscripciones |
| R-PORT-05 | Perfil: edición y guardado | `user_profiles` actualizado; mensaje de éxito; valores persistentes tras recarga |
| R-PORT-06 | Perfil: error simulado | Mensaje de error visible |

### Administración (R-ADM)

| Id | Prueba | Resultado esperado |
| --- | --- | --- |
| R-ADM-01 | No administrador visita `/admin`, `/admin/users`, `/admin/roles`, `/admin/scopes` | Redirección vigente a `/dashboard` |
| R-ADM-01b | No administrador visita `/admin/audit` | Comportamiento vigente: sin redirección; sólo su propia auditoría (`actor_id`) |
| R-ADM-02 | Administrador: usuarios, roles, ámbitos, auditoría | Listados cargan; asignación y revocación de rol y cambio de estado operan como antes |

### Formación (R-FORM)

| Id | Prueba | Resultado esperado |
| --- | --- | --- |
| R-FORM-01 | Anónimo visita `/formacion/...` | Redirección a `/` |
| R-FORM-02 | Catálogo | Cursos publicados; avance real por curso; acreditados señalados |
| R-FORM-03 | Curso sin inscripción | Aviso y botón de inicio; sesiones deshabilitadas; presentación accesible |
| R-FORM-04 | «Comenzar» (en QA) | RPC `start_course`; sesiones habilitadas tras refresco |
| R-FORM-05 | Sesión sin inscripción (URL directa) | Redirección a la página del curso |
| R-FORM-06 | Recursos de la sesión | Agrupados como hoy; títulos semánticos (lista de §10 de las convenciones) |
| R-FORM-07 | Navegación anterior/siguiente | Recorre todos los recursos en el orden de `discoverResources`; el último conduce a «Autoevaluación de la sesión»; la evaluación regresa al último recurso |
| R-FORM-08 | Lectura de recurso | Sin encabezado `Sesión N · …`; sin prefijos `Bloque N`/`Actividad N`; sin metadatos de lectura; aviso de trabajo privado en su caso |
| R-FORM-09 | Presentación del curso | Navegación anterior/siguiente entre recursos de presentación |
| R-FORM-10 | Evaluación: envío | `POST /academia/api/formation/assessment`; resultado y retroalimentación; explicación sólo en respuestas correctas; clave nunca presente en el HTML (inspección del código fuente servido) |
| R-FORM-11 | Evaluación: intentos | Lista de intentos recientes con puntaje y aprobado |
| R-FORM-12 | Cierre de sesión académica | RPC `mark_lesson_complete`; estado «Recorrido completado» |
| R-FORM-13 | Progreso | Sesión completada sólo con recorrido registrado y evaluación aprobada; porcentaje = sesiones completadas / total |
| R-FORM-14 | Error de contenido (token o ruta inválidos en QA) | Mensaje de error del contenido, sin caída de la página |
| R-FORM-15 | Fuente académica | `git diff` vacío en `kagenomusuko-svg/diplomados` atribuible a la transformación |

### Certificados (R-CERT)

| Id | Prueba | Resultado esperado |
| --- | --- | --- |
| R-CERT-01 | Curso acreditado | Tarjeta de certificado con folio y enlace; revocado se señala |
| R-CERT-02 | `/certificado/[token]` | Documento carta con QR local |
| R-CERT-03 | Impresión / PDF del certificado | Sin encabezado ni pie del portal; una sola página carta |
| R-CERT-04 | QR del certificado | Apunta a `/academia/verificar-certificado/[token]` y la página valida |
| R-CERT-05 | `/verificar/[token]` con token válido, inválido y mal formado | Comportamiento vigente de cada caso |

### Integración y plataforma (R-INT)

| Id | Prueba | Resultado esperado |
| --- | --- | --- |
| R-INT-01 | `next build` | Exitoso, mismas rutas que la línea base (§3 del inventario) |
| R-INT-02 | `tsc --noEmit` | Sin errores |
| R-INT-03 | Recursos `_next`, fuentes e imágenes bajo `/academia` | Sin 404 |
| R-INT-04 | Recarga directa en subrutas bajo el dominio institucional | Sin 404/5xx |
| R-INT-05 | Sello de encabezado y pie | Navega a `https://www.meriadock.org.mx/home` |
| R-INT-06 | Archivos protegidos | `git diff` vacío en los archivos de la lista final de `00_MAPA_RECTOR.md` §3 salvo autorización |
| R-INT-07 | Supabase | Ninguna migración ni cambio de esquema atribuible a la transformación |

## 4. Informe de validación

Cada fase entrega un informe con: commit evaluado; entorno; cuentas utilizadas; tabla de resultados de las pruebas aplicables (aprobado, fallido, no ejecutado y motivo); tomas por viewport; desviaciones respecto de las capturas con propuesta de tratamiento; defectos preexistentes observados sin corregir. Un resultado «no ejecutado» nunca se reporta como aprobado.
