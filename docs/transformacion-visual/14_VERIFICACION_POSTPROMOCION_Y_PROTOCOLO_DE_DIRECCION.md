# Fase 06 — Verificación posterior a la promoción de la AC01 y protocolo de comprobaciones de la dirección

- **Promoción (D-33, 2026-12-19):** ejecutada por el operador externo con autorización de la dirección. Los dominios productivos apuntan a `dpl_4iK8113W9fBN8Ufx3e1SA9EsAdHg`, del commit `4561ec7`.
- **Estado:** fase 06 **EN_REVISION**, sin dictamen de cierre. Fase 07 BLOQUEADA. HC-01 sigue siendo el último hito obligatorio.
- **Método de esta verificación:** anónimo y de sólo lectura, sobre `https://www.meriadock.org.mx`.
  - Sin iniciar sesión, sin enviar formularios y sin crear registros (D-11, D-24, D-25).
  - Supabase, Prometeo y el sitio institucional no se modificaron.

## 1. Resultados de la verificación posterior a la promoción

| Verificación | Resultado |
| --- | --- |
| Versión servida | La hoja de estilos es `49b3b56e5ace2eb4.css`, la misma que la de la compilación local validada en el informe 13. ETag nuevo de `/academia` |
| **Redirección 307 (B-1)** | 13 rutas protegidas sin sesión → **307** a `/academia/login`: Formación (catálogo, programa, sesión, evaluación, lectura, presentación), resumen, perfil y administración con sus 4 subpáginas |
| Redirección: sin bucles | Un solo salto hasta el acceso (200) |
| Redirección: cookie inválida | Una cookie de sesión inválida también lleva al acceso: no se toma por sesión |
| Redirección: cuerpo de la respuesta | El cuerpo del 307 sólo contiene el marco público (pie institucional), sin contenido protegido |
| **Cabeceras (SEG-01)** | Presentes: `Content-Security-Policy-Report-Only` (**modo informativo**, D-27), `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`; HSTS de la plataforma. La CSP incluye el proyecto de Supabase de producción |
| **Página 404 (V-03)** | HTTP 404. «Error 404 · Página no encontrada», `lang="es"`, navegación de retorno con «Ir a la portada» e «Ir a Formación» |
| **Correcciones visuales y regresiones, páginas públicas** | 9 páginas × 6 combinaciones (Chromium 320, 360 y 1440; Firefox 412; WebKit 390 y 1024): **54/54** |
| — Detalle | Estado esperado; sin desplazamiento horizontal (V-01, V-10); «Academia Meriadock» completa en el encabezado (V-02); ningún objetivo táctil menor de 44 × 44 px (V-04); sello y EB Garamond cargados; sin desplazamiento suave global (A-2); **0 infracciones de CSP**; 0 fallos de navegación |
| Avisos de WebKit | Señala que la CSP en modo informativo no tiene `report-to`. Es un aviso esperable de la decisión D-27, no un fallo |
| **Certificados** | Las tres vistas con un token inexistente responden sin fallo de página y sin «120 horas»: `/verificar` → «Certificado no válido», `/verificar-certificado` → «Certificado no verificable», `/certificado` → «No se pudo consultar el certificado». Ver INC-01 |
| **Integración institucional** | `/` → `/home` (200); `/ac_seal.png` (200); el sello de Academia enlaza con `https://www.meriadock.org.mx/home` con su nombre accesible completo. El sitio institucional no recibe las cabeceras de Academia |

**Comprobaciones que requieren sesión.** V-01 (resumen del programa), V-04 (catálogo y usuarios), V-10 (lecturas) y la ausencia de redirección con sesión válida no pueden verificarse de forma anónima. Se comprobaron con el simulador (informe 13); en producción requieren una sesión (§3.3).

## 2. Incidencias

**Ninguna incidencia requiere reversión.**

**INC-01 — `verify_certificate` responde con error ante un token inexistente.**
- **Hecho.** Con un token inexistente, incluso con formato UUID válido, la función del servicio real devuelve un **error**, no un resultado vacío.
- **Cómo lo muestra cada vista:**
  - `/certificado` lo presenta correctamente como fallo de consulta, conforme a O-03-04;
  - las dos vistas de verificación lo presentan como certificado no válido o no verificable.
- **Origen.** Es **preexistente**: el código de esa consulta es idéntico en `08a96b1` y la AC01 no lo tocó. Revertir no lo corrige.
- **Lo que no puede determinarse desde fuera.** Si el error afecta también a los **certificados reales**. En ese caso, los códigos QR emitidos no verificarían.
- **Siguiente paso.** Es la **primera comprobación del protocolo** (bloque A). Si un certificado real falla, la incidencia pasa a ser bloqueante. Su corrección requiere revisar la función en Supabase, que hoy no está autorizada (D-25).
- **Actualización (2026-12-19).** Diagnosticada y corregida en la presentación: ver §3.1. El error es la excepción intencionada `P0001` («no existe»).

**Observación preexistente (RG-20).** `/codigo-conducta` del sitio institucional redirige a un archivo de Drive. Sin cambios: fuera del alcance.

## 3. Comprobaciones de servicios reales: ejecución por el equipo técnico

*Este apartado sustituye, el 2026-12-19, al protocolo delegado en la dirección de la versión anterior de este informe. La dirección no ejecuta comprobaciones técnicas. El equipo ejecuta todas las que puede y, para el resto, solicita al operador externo consultas concretas de sólo lectura.*

**Acceso usado.** Se permitió en la red de la sesión el host del proyecto de Supabase. Las consultas usan la clave publicable, que es pública y viaja en el paquete del navegador. **Todas son anónimas y de sólo lectura.**

### 3.1. Ejecutadas por el equipo (2026-12-19)

| Comprobación | Resultado |
| --- | --- |
| **INC-01: origen** | `verify_certificate` con un token inexistente (con formato UUID y sin él) → HTTP 400, `P0001` «Certificate not found or invalid verification token». La función existe, el rol anónimo puede ejecutarla, y la excepción es la forma intencionada de decir «no existe». **Los certificados reales deberían verificarse**; se confirmará con tokens reales (§3.2) |
| **INC-01: corrección** | `f99ee24`. Las tres vistas distinguen ahora «no existe» (`P0001`) de «no se pudo consultar» (cualquier otro error, con reintento). El documento responde 404 ante un token inexistente. El simulador reproduce el contrato real |
| INC-01: pruebas | `e2e/inc01-verificacion.spec.ts` y las especificaciones de certificados, en 11 proyectos: 517/517. Regresión completa: **3432 pruebas, 2315 aprobadas, 0 fallidas**, 1117 omitidas justificadas |
| INC-01: publicación | Publicada en `main` y desplegada sin asignar (`3Bn3Z3fym57qmYn9sq5pAAxb1ZY4`). **Para entrar en servicio necesita promoción** |
| Configuración de Auth | Alta por correo habilitada; **confirmación por correo exigida** (`mailer_autoconfirm: false`); único proveedor activo, correo |
| Acceso con credenciales inválidas | Rechazado por el servicio (`invalid_credentials`). En la interfaz de producción (Chromium y WebKit), «El correo o la contraseña no son correctos», sin sesión |
| Recuperación de contraseña | La interfaz de producción envía la solicitud y Auth la acepta, incluida la URL de retorno configurada (`/recover` → 200). El mensaje no revela si la cuenta existe. Se usó una dirección sin cuenta: no se envió correo |
| **RLS, rol anónimo** | Lectura denegada (`42501`) en `user_profiles`, `enrollments`, `certificates`, `assessment_attempts`, `lesson_completions`, `course_access_grants`, `courses`, `assessments`, `lessons` y `course_modules`. Las claves de respuesta no están expuestas en el esquema público |
| CSP con llamadas reales a Supabase | 0 infracciones |

### 3.2. Consultas de sólo lectura solicitadas al operador externo

Ninguna modifica datos. Los tokens de verificación no son datos personales: figuran impresos en cada certificado.

```sql
-- Q1. INC-01 y CV-CERT-01: definición de las funciones de verificación y de emisión.
select pg_get_functiondef('public.verify_certificate(text)'::regprocedure);
select pg_get_functiondef('private.issue_certificate(uuid)'::regprocedure);

-- Q2. CV-CERT-01: duración registrada del programa frente a la copiada en el certificado.
select c.verification_token, c.status, c.academic_hours as horas_certificado,
       co.slug, co.academic_hours as horas_programa
from public.certificates c
join public.enrollments e on e.id = c.enrollment_id
join public.courses co on co.id = e.course_id
order by c.issued_at desc
limit 10;
```

**Uso de los resultados:**
- Con los tokens de Q2, el equipo comprueba automáticamente en producción las tres vistas de cada certificado: verificación, coherencia de horas e impresión. Eso cierra CV-CERT-01 e INC-01.
- Q1 confirma si la emisión copia `courses.academic_hours`.
- El formato de los tokens reales confirma si la comprobación de formato de `/verificar` (32 caracteres hexadecimales) es correcta.

### 3.3. Requieren una sesión autenticada (impedimento técnico)

**Comprobaciones afectadas:**
- persistencia de la sesión y cookies bajo `www.meriadock.org.mx`;
- B-1 con sesión válida, sin redirección;
- RLS por usuario: sólo sus filas en perfil, inscripciones y certificados; administración denegada sin rol;
- Formación con sesión en emulación móvil (V-01, V-04, V-10);
- cierre de sesión;
- medición real de RG-24: lecturas de contenido con sesión, más la consulta de `GET /rate_limit` del token de contenidos por el operador antes y después.

**Lo que falta:** una cuenta con la que iniciar sesión. Ninguna consulta anónima la sustituye. Requiere una **decisión de la dirección** (D-11 prohíbe usuarios ficticios en producción):
- **Cuenta de verificación técnica.**
  - La crea el operador, con el correo confirmado y sin roles, identificada como tal.
  - Para Formación, debe estar inscrita en un programa publicado. Esa inscripción es un registro académico y requiere autorización específica.
  - El equipo no pulsa «Iniciar programa», «Marcar sesión» ni «Enviar».
  - Al terminar, el operador la bloquea o la elimina.
- **Entrega del acceso.** Un enlace de acceso de un solo uso generado por el operador para esa cuenta (caduca en minutos). Así no se transmite ninguna contraseña permanente.

### 3.4. Requieren necesariamente intervención humana

| Comprobación | Motivo | Quién |
| --- | --- | --- |
| Llegada real del correo de recuperación y del de confirmación de alta | Exige un buzón. Lo demás del flujo (enlace válido, `PASSWORD_RECOVERY`, enlace reutilizado) lo ejecuta el equipo con un enlace de recuperación generado por el operador para la cuenta de verificación | Operador, con el buzón de la cuenta de verificación |
| Prometeo tras iniciar y cerrar sesión en Academia (D-24) | El equipo no tiene acceso a Prometeo ni conoce su mecanismo de acceso | Operador o usuario habitual de Prometeo |
| Dispositivos físicos (RG-06) | La emulación ya se ejecutó. La legibilidad en un iPhone y un Android reales exige el dispositivo | Cualquier persona con el dispositivo, unos minutos |

## 4. Condiciones pendientes para el dictamen de cierre de la fase 06

| # | Condición | Estado | Cómo se satisface |
| --- | --- | --- | --- |
| 1 | Protocolo visual sobre todas las pantallas | Cumplida en el simulador. Páginas públicas cumplidas en producción (§1) | Pantallas con sesión (§3.3) |
| 2 | Regresión completa | **Cumplida**: 2293 aprobadas, 0 fallidas (informe 13, §4.1) | — |
| 3 | RG-26 | **Resuelto y confirmado en producción** (307 en las 13 rutas) | — |
| 4 | RG-24 medido | Cumplida en simulación. El mapa rector exige además la **medición con el token de producción** (RG-24-R1 a R4) | Autorizar esa medición, o que la dirección acepte expresamente la simulación con las mitigaciones publicadas |
| 5 | **Autenticación real, confirmación por correo, recuperación y RLS** | **NO CUMPLIDA**: parcial. Configuración de Auth, rechazo de credenciales, solicitud de recuperación y RLS anónima comprobados (§3.1) | Sesión autenticada (§3.3) y llegada de correos (§3.4) |
| 6 | Sin cambios en Supabase ni en la fuente académica | Cumplida | — |
| — | CV-CERT-01 e INC-01 | INC-01 diagnosticado y corregido (`f99ee24`, sin promover). CV-CERT-01 pendiente | Consultas Q1 y Q2 (§3.2) y promoción de la corrección |
| — | Dispositivos reales (RG-06) | Pendiente | §3.4 |
| — | **Dictamen expreso de la dirección** | Pendiente | Tras los resultados del protocolo |

Con §3.2 a §3.4 sin incidencias, y con una decisión sobre la condición 4, quedarían satisfechas todas las condiciones verificables del mapa rector. El dictamen corresponde exclusivamente a la dirección. La fase 07 sigue BLOQUEADA hasta su propio dictamen. HC-01 sigue siendo el último hito.
