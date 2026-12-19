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

**Comprobaciones que requieren sesión.** V-01 (resumen del programa), V-04 (catálogo y usuarios), V-10 (lecturas) y la ausencia de redirección con sesión válida no pueden verificarse de forma anónima. Se comprobaron con el simulador (informe 13) y se incluyen en el protocolo (§3, bloque E).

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

**Observación preexistente (RG-20).** `/codigo-conducta` del sitio institucional redirige a un archivo de Drive. Sin cambios: fuera del alcance.

## 3. Protocolo de comprobaciones no destructivas para la dirección

**Condiciones generales:**
- Lo ejecuta la dirección, o quien ella designe, en producción, con **cuentas reales ya existentes y autorizadas**:
  - **cuenta A:** estudiante con al menos una inscripción y, si existe, un certificado emitido;
  - **cuenta B:** otra cuenta sin rol de administración.
- Se usa una ventana privada del navegador.
- **No se pulsan** «Iniciar programa», «Marcar sesión como completada» ni «Enviar» en autoevaluaciones: son las únicas acciones que crean registros académicos.
- **No se versionan** capturas con datos personales (D-03). Se anota sólo Sí o No y, en su caso, el mensaje mostrado.

### Bloque A — Certificados y CV-CERT-01 (primero, por INC-01)

| # | Acción | Resultado esperado | Sí/No |
| --- | --- | --- | --- |
| A1 | Abrir el enlace o QR de un certificado real emitido: `/academia/verificar/<token>` | Datos del certificado: titular, programa, folio y fecha. **Si muestra «Certificado no válido», detenerse e informar (INC-01 bloqueante)** | |
| A2 | Abrir `/academia/verificar-certificado/<token>` y `/academia/certificado/<token>` | Ambas muestran el mismo certificado | |
| A3 | Duración en las tres vistas | Si el programa tiene duración: la misma cifra en las tres. Si no la tiene: ninguna de las tres menciona horas | |
| A4 | En el panel de Supabase, **sólo lectura**: comparar la duración registrada del programa (`courses`) con `certificates.academic_hours` del certificado | Coinciden con lo mostrado en A3 (CV-CERT-01) | |
| A5 | Vista previa de impresión del documento | Una hoja, con sello y firma | |

### Bloque B — Autenticación y sesión

| # | Acción | Resultado esperado | Sí/No |
| --- | --- | --- | --- |
| B1 | Iniciar sesión con la cuenta A | Llega al resumen académico | |
| B2 | Recargar la página y abrir Formación | La sesión se conserva; **sin redirección al acceso** (B-1 con sesión válida) | |
| B3 | Contraseña incorrecta (cuenta A) | Mensaje de error; sin sesión | |
| B4 | Con la sesión abierta en dos pestañas, cerrar sesión en una | La otra, al navegar, lleva al acceso | |
| B5 | Tras cerrar sesión, abrir `/academia/dashboard` | Acceso (307) | |
| B6 | Tras B1 a B5, abrir Prometeo como de costumbre | Acceso a Prometeo sin cambios (D-24) | |

### Bloque C — Recuperación de contraseña y confirmación por correo

| # | Acción | Resultado esperado | Sí/No |
| --- | --- | --- | --- |
| C1 | «Recuperar contraseña» con el correo de la cuenta A | Mensaje de envío; el correo llega con un enlace a `/academia/reset-password` | |
| C2 | Abrir el enlace | Formulario de nueva contraseña (no «Enlace no válido») | |
| C3 | *Opcional, sólo con una cuenta propia de la dirección:* fijar la nueva contraseña e iniciar sesión con ella | Acceso correcto | |
| C4 | Volver a abrir el mismo enlace | «Enlace no válido» | |
| C5 | **Confirmación de alta por correo** | Requiere crear una cuenta en producción. **Sólo si la dirección lo decide**, con una persona real que deba darse de alta (no cuentas ficticias, D-11). Si no, queda registrada como no comprobada | |

### Bloque D — Permisos (RLS) en lectura

| # | Acción | Resultado esperado | Sí/No |
| --- | --- | --- | --- |
| D1 | Cuenta A: «Mi perfil» | Sólo sus propios datos | |
| D2 | Cuenta A: «Mis programas» | Sólo sus inscripciones | |
| D3 | Cuenta A: abrir un programa en el que no está inscrita | Vuelve al programa con el aviso de inscripción; sin contenido de sesiones | |
| D4 | Cuenta B: abrir `/academia/admin` y `/academia/admin/users` | Aviso de falta de autorización; ningún dato de otras cuentas | |
| D5 | *Opcional:* cuenta A, «Editar datos» y guardar **sin cambiar nada** | «Datos guardados» (actualización de la propia fila) | |
| D6 | *Opcional, en el editor SQL del panel, sólo lectura:* `select tablename, policyname, cmd, roles from pg_policies where schemaname = 'public' order by 1, 2;` | Se conserva la lista como evidencia. No se modifica nada | |

### Bloque E — Formación con sesión y dispositivos reales

Se hace con la cuenta A, en un **iPhone con Safari** y en un **Android con Chrome** (RG-06).

| # | Acción | Resultado esperado | Sí/No |
| --- | --- | --- | --- |
| E1 | Formación: «Mis programas» y «Catálogo académico» | Títulos de programa cómodos de pulsar (V-04); sin desplazamiento horizontal | |
| E2 | Resumen de un programa | Las tarjetas de requisitos no se salen de la pantalla (V-01) | |
| E3 | Abrir una sesión y una lectura con direcciones web largas (p. ej. «Autodeterminación causal», sesión 3) | Sin desplazamiento horizontal; las direcciones se parten (V-10) | |
| E4 | Leer una sesión completa | Texto legible sin ampliar (RG-06) | |
| E5 | Con un administrador: «Usuarios» en escritorio | Botones de al menos 44 px (V-04) | |

**Entrega de resultados.** La tabla con Sí/No y, en cada No, la URL y el mensaje visible, sin datos personales.

## 4. Condiciones pendientes para el dictamen de cierre de la fase 06

| # | Condición | Estado | Cómo se satisface |
| --- | --- | --- | --- |
| 1 | Protocolo visual sobre todas las pantallas | Cumplida en el simulador. Páginas públicas cumplidas en producción (§1) | Bloque E para las pantallas con sesión |
| 2 | Regresión completa | **Cumplida**: 2293 aprobadas, 0 fallidas (informe 13, §4.1) | — |
| 3 | RG-26 | **Resuelto y confirmado en producción** (307 en las 13 rutas) | — |
| 4 | RG-24 medido | Cumplida en simulación. El mapa rector exige además la **medición con el token de producción** (RG-24-R1 a R4) | Autorizar esa medición, o que la dirección acepte expresamente la simulación con las mitigaciones publicadas |
| 5 | **Autenticación real, confirmación por correo, recuperación y RLS** | **NO CUMPLIDA** | Bloques B, C y D. C5 queda a decisión de la dirección |
| 6 | Sin cambios en Supabase ni en la fuente académica | Cumplida | — |
| — | CV-CERT-01 e INC-01 | Pendiente | Bloque A |
| — | Dispositivos reales (RG-06) | Pendiente | Bloque E |
| — | **Dictamen expreso de la dirección** | Pendiente | Tras los resultados del protocolo |

Con los bloques A a E sin incidencias, y con una decisión sobre la condición 4 y sobre C5, quedarían satisfechas todas las condiciones verificables del mapa rector. El dictamen corresponde exclusivamente a la dirección. La fase 07 sigue BLOQUEADA hasta su propio dictamen. HC-01 sigue siendo el último hito.
