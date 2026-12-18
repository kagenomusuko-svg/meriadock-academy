# Fase 06 — Servicios reales y entorno de validación (apartado VII)

- **Instrucción:** apartado VII, «Servicios reales y entorno de validación».
- **Resultado:** el protocolo con servicios reales **no se ejecutó**. No existe un entorno aislado de Supabase autorizado (D-11) y no hay forma de crearlo desde este repositorio sin intervención de la dirección (§2).
- **Lo comprobado sin ese entorno:**
  - las salvaguardas de aislamiento (§3);
  - la integración bajo `/academia` y el rewrite institucional, sólo con lectura (§4).
- No se ejecutó ninguna operación contra producción, no se creó infraestructura y no se modificó ninguna configuración externa.

## 1. Protocolo exigido y estado

| # | Comprobación (apartado VII) | Automatización existente | Ejecutable aquí | Estado |
| --- | --- | --- | --- | --- |
| 1 | Registro y confirmación por correo | Ninguna en `e2e/servicio-real/`; simulador: `fase03-flujos`, `fase04-integracion` | No (sin proyecto ni buzón) | **Pendiente** (D-AC01-01, D-AC01-08) |
| 2 | Inicio y cierre de sesión | Simulador: `ampliacion-correctiva-01`, `marco-*` | No | **Pendiente** (códigos reales de `/logout`, cookies reales, middleware) |
| 3 | Recuperación de contraseña | **Sí:** `servicio-real.spec.ts` (enlace válido con `amr = recovery`; enlace usado o vencido) | No | **Pendiente** (D-AC01-05 a 07 y 09) |
| 4 | Persistencia de sesión | Simulador: `ampliacion-correctiva-01` (vencimiento y renovación) | No | **Pendiente** |
| 5 | Actualización del perfil | Simulador: `fase04-portal` (`Content-Range`, filas afectadas) | No | **Pendiente** (D-AC01-02 a 04) |
| 6 | Políticas RLS | Ninguna | No | **Pendiente**: `user_profiles`, `enrollments`, `lesson_completions`, `assessment_attempts`, `certificates`, `courses`, `course_modules`, `lessons`, `assessments` y `role_assignments`, con filas no publicadas y de otra persona |
| 7 | Contratos efectivos de RPC | Simulador con contratos documentados (`docs/ALTA_DE_NUEVOS_CURSOS.md` §§7–13) | No | **Pendiente**: `start_course`, `mark_lesson_complete`, `submit_assessment`, `verify_certificate`, `get_my_account_status`, `get_my_roles`, `can_do`, `can_do_in_scope` y las tres de administración |
| 8 | Integridad de la calificación | Simulador: `ac05-correctiva*` (respuestas alteradas, validador de retroalimentación parcial) | No | **Pendiente** (atomicidad y numeración del intento; `score` y `feedback` reales) |
| 9 | Protección de las respuestas esperadas | Simulador y recorridos de la fase 06: ninguna marca de clave en respuestas al navegador | No | **Pendiente**: `private.assessment_answer_keys` inaccesible a `anon` y `authenticated`; `definition` sin claves |
| 10 | Persistencia del avance | Simulador y recorridos de la fase 06 | No | **Pendiente** |
| 11 | Acreditación | Simulador (`recalculate_enrollment_accreditation` equivalente) | No | **Pendiente** |
| 12 | Certificados | Simulador; `marco-publico` (verificación) | No | **Pendiente**: emisión por `private.issue_certificate`, QR y `verify_certificate` |

La suite real (`e2e/servicio-real/servicio-real.spec.ts`) sólo automatiza el punto 3. Los puntos 1, 2 y 4 a 12 requerirían pruebas nuevas contra el servicio real. No se escribieron: no pueden ejecutarse ni verificarse en este entorno, y su forma depende del esquema real (§2).

## 2. Dependencias exactas que requieren intervención de la dirección

| Id | Dependencia | Por qué | Quién la resuelve |
| --- | --- | --- | --- |
| DR-01 | **Proyecto de Supabase no productivo** (D-11), con autorización expresa | Sin él no hay autenticación, correo, RLS ni RPC reales | Dirección (alta del proyecto) |
| DR-02 | **Esquema del proyecto de producción, sin datos**: tablas de `public` y `private`, políticas RLS, funciones, disparadores y concesiones | El repositorio no contiene migraciones (`supabase/` no existe). Un entorno aislado sólo es equivalente si reproduce el esquema vigente; `ALTA_DE_NUEVOS_CURSOS.md` §4 lo declara «autoridad operativa» | Dirección o quien administre el proyecto (exportación del esquema, p. ej. `supabase db dump --schema-only`) |
| DR-03 | Configuración de Auth del proyecto de prueba equivalente a producción: «Confirm email», URL del sitio y de redirección bajo `/academia`, plantillas de correo y política de contraseñas | Puntos 1 y 3 | Dirección |
| DR-04 | Buzón de prueba y cuentas ficticias creadas para ese fin | Los enlaces de confirmación y recuperación se copian a mano (`servicio-real.spec.ts`) | Dirección |
| DR-05 | Instancia de Academia compilada contra el proyecto de prueba (`E2E_BASE_URL`) | La salvaguarda comprueba el código servido (§3) | Operación, una vez existan DR-01 y DR-03 |
| DR-06 | Acceso de red del entorno de ejecución al host del proyecto de prueba (`<ref>.supabase.co`) | La red de este entorno no lo permite | Dirección (configuración del entorno) |
| DR-07 | Registro de prueba de cursos, sesiones, evaluaciones y **claves ficticias** en el proyecto de prueba | Las claves reales no deben salir de producción | Dirección (autoriza el registro de prueba) |
| DR-08 | Referencia del proyecto de producción (`E2E_REF_PRODUCCION`) | Necesaria para que la salvaguarda impida apuntar a producción | Dirección (dato no secreto) |

Cuando estén DR-01 a DR-08, el protocolo puede ejecutarse con `playwright.servicio-real.config.ts`: un proyecto, un trabajador, sin trazas ni capturas y con resultados revisados.

## 3. Salvaguardas de aislamiento (comprobadas sin el servicio real)

Las salvaguardas (`e2e/servicio-real/aislamiento.ts`) se invocaron directamente desde Node, apuntando al simulador local. La configuración real no se ejecutó.

| Caso | Resultado |
| --- | --- |
| Sin `E2E_SERVICIO_REAL=1` | Detenida |
| Sin `E2E_REF_PRODUCCION` | Detenida |
| La URL de Supabase no corresponde a la referencia de prueba | Detenida |
| Referencia de prueba igual a la de producción | Detenida |
| Instancia que no se compiló contra el proyecto indicado | Detenida |
| Perfil de navegador dentro del repositorio | Detenida |
| Perfil de navegador en uso por otra instancia (`SingletonLock`) | Detenida |
| Resultado que contiene un JWT | Detenido el cierre: «Resultados con datos sensibles» |
| Todas las condiciones cumplidas (simulador) | Admitida |

**Limitaciones de la revisión:**
- La detección de una instancia compilada contra producción busca `<ref>.supabase` en los fragmentos de JavaScript servidos. No se pudo ejercitar sin un proyecto real; se revisó en el código.
- La suite usa una sola cuenta del buzón por enlace: los enlaces de un solo uso se registran por huella y no se reutilizan.
- Ninguna credencial pasa por el repositorio: las variables se leen del entorno y `.env.example` sólo contiene marcadores.

## 4. Integración bajo `/academia` y rewrite institucional

**Rewrite.** Copia local de sólo lectura de `meriadock-site`, `12815be`, archivo `next.config.js`:
- `/academia` y `/academia/:path*` → `https://meriadock-academy-six.vercel.app/academia…`;
- Academia se sirve con `basePath: '/academia'`, así que las rutas coinciden sin reescritura adicional.

**Consultas anónimas de sólo lectura** (GET de páginas públicas, 2026-12-18, sin iniciar sesión ni enviar formularios):

| Ruta | Estado | `x-matched-path` | Caché | Observación |
| --- | --- | --- | --- | --- |
| `/academia` | 200 | `/` | `HIT` | Portada transformada (D-OP-01) |
| `/academia/login` | 200 | `/login` | `PRERENDER` | — |
| `/academia/formacion` (sin sesión) | **200** | `/formacion` | `MISS`, `private, no-store` | Redirección posterior a la transmisión; confirma en producción la debilidad de RG-26 B |
| `/academia/dashboard` (sin sesión) | **200** | `/dashboard` | `MISS`, `private, no-store` | Ídem |

**Continuidad con el sitio institucional:**
- La portada institucional (`/home`) y el eje «Educación y formación» enlazan a `/academia` (dos enlaces cada uno).
- El encabezado institucional incluye «Academia».
- El sello `ac_seal.png` servido coincide byte a byte con la copia local.
- La portada de Academia enlaza tres veces a `https://www.meriadock.org.mx/home`.

**Cabeceras de seguridad.** Las respuestas de Academia bajo el dominio institucional sólo incluyen `strict-transport-security`. No incluyen `content-security-policy`, `x-frame-options` (ni `frame-ancestors`), `referrer-policy`, `x-content-type-options` ni `permissions-policy`. Es una observación de preparación operativa, no un requisito de la transformación visual. Su configuración corresponde al sitio institucional o al despliegue y requiere autorización.

**Cookies.** Con el rewrite, las cookies de sesión de Supabase (`sb-<ref>-auth-token`) se emiten en `www.meriadock.org.mx`, compartido con el resto del sitio institucional. Su alcance (`path`, `SameSite`, `Secure`) sólo puede verificarse con una sesión real (punto 2).
