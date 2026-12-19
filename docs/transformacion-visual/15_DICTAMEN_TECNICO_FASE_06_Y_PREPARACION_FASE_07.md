# Fase 06 — Dictamen técnico final y preparación de la fase 07

- **Fecha:** 2026-12-19.
- **Estado:** fase 06 **EN_REVISION**. Este documento es el dictamen **técnico** del equipo y se somete a la aprobación de la dirección. **No cierra la fase**: el cierre corresponde exclusivamente al dictamen expreso de la dirección. Fase 07 BLOQUEADA hasta ese dictamen. HC-01 sigue siendo el último hito obligatorio.
- **Base:** criterio original de cierre del mapa rector (fase 06), sin ampliaciones (D-35); evidencia de los informes 12, 13 y 14; consultas Q3 y Q4 ejecutadas por el operador externo (D-37).
- **Versión en producción:** `dpl_4iK8113W9fBN8Ufx3e1SA9EsAdHg` (`4561ec7`, AC01). La corrección de INC-01 está en `main`, sin promover (complementaria).

## 1. Resultados de Q3 y Q4 (operador externo, sólo lectura)

El operador ejecutó las consultas exactas del informe 14, §4.4, sobre Supabase de producción. No se modificó ningún dato, función, permiso, política ni configuración.

### 1.1. Q3: confirmación por correo

| Campo | Valor |
| --- | --- |
| Cuentas | 3 |
| Confirmadas | 3 |
| Altas en 180 días | 3 |
| Confirmadas en 180 días | 3 |
| Última confirmación | 2026-09-04 13:42 UTC |
| Último inicio de sesión con credenciales | 2026-12-18 19:52 UTC |

**Análisis.**
- Con `mailer_autoconfirm: false` (informe 14, §3.1), una cuenta sólo queda confirmada cuando se completa la confirmación. Las tres cuentas de producción, todas dadas de alta en los últimos 180 días, están confirmadas.
- La confirmación la completa íntegramente Auth: el alta no fija `emailRedirectTo` y la aplicación no canjea el enlace. Por eso esta evidencia no depende de la versión de Academia desplegada.
- **Alcance**, según el propio operador: acredita cuentas confirmadas, no una nueva prueba de entrega de correo de extremo a extremo.
- **Dato informativo.** El último inicio de sesión con credenciales que registra Auth es del 2026-12-18 19:52 UTC. `last_sign_in_at` no cambia cuando se usa una sesión ya abierta, así que es compatible con el acceso de la dirección (D-35). No altera la conclusión.

### 1.2. Q4: políticas RLS

**Lo que devolvió la consulta:**
- Las **27 tablas** del esquema público tienen `rls_activa = true` y `rls_forzada = false`.
- Las políticas existentes están destinadas al rol `authenticated`.

| Hallazgo | Valoración técnica |
| --- | --- |
| Registros académicos propios limitados mediante `auth.uid()` y `private.is_user_active()` | Correcto. Cada usuario sólo alcanza sus filas, y sólo con la cuenta activa |
| Acceso administrativo limitado mediante `private.has_permission()` y, cuando corresponde, `private.has_role()` | Correcto. Coherente con la denegación de la administración sin rol que las pruebas de la fase 04 cubrían en el simulador |
| `user_profiles`: `SELECT` y `UPDATE` propios, con `USING` y `WITH CHECK` en `UPDATE` | Correcto. El usuario no puede reasignar su fila a otro `user_id`. Es la condición para que la actualización del perfil devuelva un recuento de filas fiable (contrato `count: 'exact'` de la fase 03, AC01) |
| `enrollments` y `lesson_completions`: inserción directa impedida con `WITH CHECK false` | Correcto. Las escrituras sólo entran por las RPC `start_course` y `mark_lesson_complete`, exactamente el contrato que la transformación conservó |
| `prometeo_access`: lectura propia para usuarios activos, o con el permiso `prometeo.access.manage`, que también exige su administración | Correcto. Lo protege la misma base que la restricción D-24; la transformación no lo tocó |
| `reviewer_rights_reports` y `reviewer_submission_contacts`: RLS activa sin políticas | **Seguro**: sin políticas, PostgreSQL deniega todo acceso a `anon` y `authenticated`. Son tablas del subsistema de revisores, ajenas a Academia. Informativo; sin acción |
| `rls_forzada = false` en todas | Habitual en Supabase. Sólo exime al propietario de la tabla, del que dependen las funciones `security definer` (las RPC). No afecta a `anon` ni a `authenticated` |

**Combinación con la evidencia propia.** La denegación anónima (`42501`) en diez tablas (informe 14, §3.1) y la lectura de las políticas de `authenticated` cubren conjuntamente los dos roles que alcanzan PostgREST.

**Alcance**, según el propio operador: es inspección de políticas, no ejecución entre sesiones reales. Esa ejecución está en el simulador desde las fases 03 a 05.

## 2. Criterios originales de cierre de la fase 06

| # | Criterio del mapa rector | Evidencia | Valoración |
| --- | --- | --- | --- |
| 1 | Ejecución completa del protocolo sobre todas las pantallas; comparación final con capturas | Informes 12 y 13: once proyectos de Playwright, matriz por viewport y hojas comparativas | **Cumplido** |
| 2 | Verificación bajo `https://www.meriadock.org.mx/academia` | Informe 14, §1: 54/54 comprobaciones de páginas públicas en tres motores; 13 rutas protegidas con 307; 404 propio; cabeceras SEG-01; integración institucional | **Cumplido** |
| 3 | Informe de desviaciones residuales | Informes 12 y 13 y este documento (§3) | **Cumplido** |
| 4 | Criterios F-* y R-* aplicables; control de regresiones | Regresión completa: 3432 pruebas, **0 fallidas** (`f99ee24`) | **Cumplido** |
| 5 | RG-26 resuelto o suficientemente caracterizado | Resuelto en la AC01 (A-2 y B-1) y confirmado en producción | **Cumplido** |
| 6 | Comprobación de consumo de GitHub (RG-24), «sin credenciales de producción» según la autorización de apertura | Medido en simulación (informe 12); optimizado en la AC01 | **Cumplido como se autorizó** |
| 7 | Revisión del entorno de servicios reales sin operar contra producción ni crear infraestructura (D-11) | `fase-06/05_SERVICIOS_REALES.md` e informe 14; sin infraestructura nueva | **Cumplido** |
| 8a | **Autenticación real** | Acceso real de la dirección (D-35); rechazo de credenciales inválidas en la interfaz de producción; rutas protegidas; cookie arbitraria rechazada | **Comprobada** |
| 8b | **Confirmación por correo** | Configuración exigida y tres de tres cuentas confirmadas (Q3, §1.1) | **Comprobada**, con el alcance de §1.1 |
| 8c | **Recuperación de contraseña** | Solicitud aceptada; URL de retorno admitida; enlace real no válido rechazado; flujo completo en el simulador | **Resuelta por aceptación de la dirección (D-36)**, con su limitación registrada |
| 8d | **Políticas RLS** | Denegación anónima ejecutada en diez tablas; políticas de `authenticated` inspeccionadas (Q4, §1.2) | **Comprobadas**, con el alcance de §1.2 |
| 9 | Autorización expresa de la dirección | — | **Pendiente**: es el objeto de este documento |

**Conclusión técnica.** Todos los criterios originales de cierre de la fase 06 están cumplidos, comprobados o resueltos por decisión de la dirección. **No hay incidencias abiertas que requieran reversión ni que bloqueen el cierre.**

**Recomendación técnica: cerrar positivamente la fase 06 (CERRADA_POSITIVA)** sobre la versión en producción `4561ec7`, con el estado de `main` en `f99ee24` o posterior como base de la fase 07.

## 3. Desviaciones residuales y pendientes complementarios

Ninguno condiciona el cierre. Se trasladan como seguimiento, sin crear criterios nuevos.

| Id | Asunto | Situación | Cuándo |
| --- | --- | --- | --- |
| RG-31 / INC-01 | Distinción entre certificado inexistente y fallo de consulta | Corregido en `main` (`f99ee24`); promoción autorizada (D-34) | En la siguiente promoción, o en el componente 2 de HC-01 |
| CV-CERT-01 | Certificados reales: verificación, horas e impresión | Scripts preparados; necesita los resultados de Q1 y Q2 (informe 14, §3.2) | Cuando el operador los facilite |
| RG-24-R | Consumo de GitHub con el token real | Fuera del alcance autorizado de la fase 06 | Si la dirección lo pide, antes de HC-01 |
| RG-06 | Dispositivos físicos | Emulación ejecutada | Durante la fase 07 o en HC-01 |
| D-24 | Prometeo tras entrar y salir de Academia | Conservado por construcción: Supabase no se modificó | Comprobación humana opcional |
| 8c-L | Recuperación con enlace válido contra el servicio real | Limitación aceptada (D-36) | En el primer uso real, o con la siguiente cuenta que lo necesite |
| RG-30 | `autoAssignCustomDomains: false` | Medida temporal | HC-01 |

## 4. Preparación de la apertura de la fase 07

### 4.1. Reglas del mapa rector (sin cambios)

- La fase 07 **requiere autorización específica por cada funcionalidad**.
- Cada funcionalidad exige su propio **inventario**, **diseño de datos**, **autorización de migraciones** y **protocolo de validación**.
- Horizonte registrado (no autorizado):
  - biblioteca integrada;
  - lectores de libros y publicaciones;
  - cursos gratuitos y de pago;
  - accesos institucionales;
  - laboratorios de simulación;
  - Prometeo académico con ejecución protegida del lado servidor;
  - proyectos de investigación;
  - herramientas profesionales sujetas a autorización y licencia;
  - diferencias funcionales FD-01 a FD-16 (`02_CORRESPONDENCIA_VISUAL.md`, §4).

### 4.2. Condiciones que se mantienen durante la fase 07

- **Supabase:**
  - se conservan los usuarios, la autenticación, los permisos y el acceso a Prometeo;
  - toda migración requiere autorización específica y la ejecuta el operador externo (el equipo no tiene acceso de escritura);
  - el equipo entrega el SQL, su reversión y su prueba en el simulador.
- **Despliegue:** mientras siga `autoAssignCustomDomains: false`, cada entrega de la fase 07 llega a producción sólo por promoción deliberada del operador, previa autorización. Esto permite trabajar en `main` sin afectar al servicio.
- **Otras condiciones:** CSP en modo informativo; sitio institucional sin cambios; sólo `main`; sin infraestructura nueva sin autorización.
- **Batería de regresión:** la línea base es la de la fase 06 (3432 pruebas, 0 fallidas). Cada funcionalidad añade sus pruebas y no puede reducir las existentes.
- **HC-01** sigue siendo el último hito. Su componente 1, la aprobación de la versión definitiva, se refiere a la versión que resulte de la fase 07.

### 4.3. Procedimiento propuesto por funcionalidad (F07-NN)

1. **Autorización de apertura** de la funcionalidad, con su alcance.
2. **Inventario y diseño de datos.**
   - Sin migraciones: se entregan junto con la implementación, para no detener el trabajo.
   - Con migraciones: se entregan antes, con el SQL y su reversión, para autorizarlas.
3. **Implementación** en `main`, con pruebas en el simulador y en los once proyectos.
4. **Protocolo de validación** y regresión completa. Entrega EN_REVISION.
5. **Promoción deliberada** autorizada y verificación en producción. Dictamen de la funcionalidad.

### 4.4. Candidatas y preparación técnica

| Candidata | Lo que ya existe | ¿Migraciones? | Dependencias | Preparación |
| --- | --- | --- | --- | --- |
| **Biblioteca integrada y lector de publicaciones** | Repositorio `publicaciones` con `catalogo.json` generado automáticamente: **14 publicaciones** con título, autor, año, DOI, descripción, portada y PDF. El sitio institucional ya lo consume en su carrusel | **No** para el catálogo, las fichas y la lectura | Decidir el origen de los PDF (la ruta del catálogo no los sirve en `www.meriadock.org.mx`), el acceso (público o con sesión) y la lectura integrada o la descarga | **Alta** |
| Accesos institucionales | `course_access_grants` y `access_mode` (`free`, `paid`, `restricted`); políticas con `has_permission()` (Q4) | Probablemente no; se confirmará en el inventario | Definir quién concede los accesos y la interfaz de administración | Media |
| Cursos gratuitos y de pago | `access_mode` ya distingue `free` y `paid` | Sí (pagos y comprobantes) | Proveedor de pagos, contrato y régimen fiscal: infraestructura nueva | Baja |
| Prometeo académico | `prometeo_access` y su permiso | Sí | Ejecución protegida del lado servidor: infraestructura nueva | Baja |
| Proyectos de investigación | Tablas del subsistema de revisores, fuera de Academia | Sí | Modelo de datos propio | Baja |
| Laboratorios y herramientas profesionales | — | Sí | Infraestructura y licencias | Baja |
| FD-04, FD-05 y FD-11 (agenda, convocatorias, preguntas frecuentes) | — | FD-04 y FD-05 sí; FD-11 no | Contenido real | Media o baja |

### 4.5. Propuesta de primera funcionalidad

**F07-01 — Biblioteca integrada y lector de publicaciones (primer incremento).**

- **Alcance:**
  - catálogo de publicaciones dentro de Academia;
  - ficha de cada obra (portada, autoría, año, DOI, descripción);
  - lectura del PDF definitivo.
- **Fuente:** el `catalogo.json` del repositorio `publicaciones`, en sólo lectura, el mismo contrato que ya usa el sitio institucional.
- **Motivo:** es la candidata que permite iniciar antes los trabajos funcionales sin tocar Supabase.
  - El contenido y su catálogo ya existen y se mantienen solos.
  - No requiere migraciones.
  - No requiere infraestructura nueva.
  - Reutiliza el sistema visual de las fases 02 a 05.
- **Excluido de este incremento:**
  - progreso de lectura, marcadores y préstamos, que sí requerirían migraciones;
  - cualquier cambio en `publicaciones` o en el sitio institucional.

### 4.6. Decisiones que se solicitan a la dirección

1. **Dictamen de la fase 06:** aprobar o rechazar la recomendación técnica de §2 (CERRADA_POSITIVA).
2. **Apertura de la fase 07** con autorización específica de la primera funcionalidad: F07-01 (§4.5) u otra de §4.4.
3. **Para F07-01:**
   - acceso público o sólo con sesión;
   - lectura integrada en Academia o enlace de descarga;
   - origen autorizado de los PDF (el inventario de F07-01 identifica dónde se sirven hoy y si la CSP necesita un origen adicional en modo informativo).
