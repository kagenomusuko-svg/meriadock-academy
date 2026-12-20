# Fase 07 — Consultas Q5 a Q7 y promoción de F07-01 a F07-05

- **Fecha:** 2026-12-20.
- **Objeto:** reunir en una sola operación de sólo lectura las consultas pendientes de F07-02 (Q5), F07-04 (Q6) y F07-05 (Q7), y ordenar la promoción de los cinco incrementos aprobados.
- **Autorización:** D-49 (2026-12-20): Q5–Q7 estrictamente de sólo lectura y promoción conjunta de F07-01 a F07-05 tras examinar los resultados y resolver las incidencias. Sin modificaciones de Supabase, políticas, permisos, credenciales ni Prometeo; si alguna fuera indispensable, se presenta su justificación para valoración.
- **Estado de partida:** F07-01 a F07-05 **APROBADOS** (D-40, D-43, D-46, D-48), en `main` (`061dbc1`) y sin promover. Producción sirve la ampliación correctiva 01 de la fase 06 (informe 14).

## 1. Operación del operador: Q5 a Q7 (sólo lectura)

| Paso | Acción |
| --- | --- |
| 1 | En el editor SQL del proyecto de Supabase de producción, pegar y ejecutar íntegro [`consultas/Q5-Q7_solo_lectura.sql`](./consultas/Q5-Q7_solo_lectura.sql) |
| 2 | Devolver la tabla resultante completa (14 filas: «consulta» y «resultado»), copiada o exportada |

- Es **una sola sentencia `SELECT`**: no escribe nada. El editor muestra el resultado de la última sentencia, por eso las consultas de los informes 17, 19 y 20 se reunieron en una.
- Sólo lee catálogos de PostgreSQL y dos recuentos sin identificadores (Q6.4 y Q7.5). Q5.5 devuelve el catálogo de permisos, sin usuarios.
- **Comprobada por el equipo** en PostgreSQL 16, con tablas equivalentes, dentro de una transacción `READ ONLY`: 14 filas, sin errores ni escrituras. Que las tablas existen en producción se comprobó con la consulta anónima sin datos (`42501`).

## 2. Lo que hará el equipo con el resultado

| Resultado | Consecuencia |
| --- | --- |
| **Q5** confirma estados `active`/`revoked`, unicidad por persona y programa, el permiso `courses.access.manage` y políticas de lectura y escritura | Sin cambios |
| **Q5** muestra otros nombres de estado o de permiso | Ajuste en `src/lib/accesos/contrato.ts`, pruebas y nueva entrega para dictamen |
| **Q6** muestra el importe en unidades | Sin cambios |
| **Q6** muestra el importe en centavos | `UNIDAD_DEL_IMPORTE = 'centavos'` en `src/lib/costos.ts` |
| **Q7** muestra `user_id` como clave y escritura permitida con `prometeo.access.manage` | Sin cambios |
| **Q7** muestra un disparador que fija `granted_at` o `granted_by` | Academia deja de enviarlos |
| **Q5** o **Q7**: las políticas no permiten escribir | La administración informa el error y no escribe. Ampliar las políticas sería una migración: fuera de D-49; se presentaría su justificación concreta a la dirección (RG-33, RG-35) |

Cualquier ajuste se valida con las especificaciones del incremento y la regresión completa antes de promover.

## 3. Promoción

**Hecho relevante.** Un despliegue contiene todo `main`, y `main` ya contiene los cinco incrementos. La promoción O-2, autorizada sólo para F07-01, **ya no puede hacerse por separado**: promover cualquier despliegue actual lleva también F07-02 a F07-05. Por eso las tres consultas deben preceder a cualquier promoción.

**Secuencia (D-49):**
1. Q5 a Q7 (§1) y, si procede, los ajustes (§2), validados.
2. **Promoción conjunta** del despliegue del último commit de `main`, con F07-01 a F07-05 (autorizada por D-49; sustituye a O-2 y a las promociones pendientes). Incluye la corrección de INC-01 (`f99ee24`).
3. Comprobación en producción por el equipo, no destructiva y sin sesión, con `scripts/comprobacion-produccion-f07.mjs` (§4). Lo que exige sesión (lectura de un PDF, concesiones, acceso a Prometeo) necesita una cuenta real autorizada por la dirección (D-11).
4. O-1, después de la promoción: acceso efectivo del token de contenidos a `kagenomusuko-svg/publicaciones`. Sin acceso, la Biblioteca informa «No se pudo consultar la biblioteca» sin afectar a lo demás; ampliar el token no está autorizado.
5. HC-01 sigue siendo el último hito.

## 4. Preparación de la promoción (sin depender de Q5–Q7)

- **Despliegue de `c932c1b`:** compilado sin errores (estado de Vercel «Deployment has completed»; despliegue de GitHub `8701025884`, entorno Production) y sin asignar a los dominios, como exige RG-30. Si Q5–Q7 exigen ajustes, se promueve el despliegue del commit que los incorpore.
- **Comprobación preparada:** `scripts/comprobacion-produccion-f07.mjs`, anónima y sólo con GET: redirección al acceso de la Biblioteca, de `/admin/accesos` y de `/admin/prometeo`; las 14 preguntas frecuentes, con la de programas con costo; páginas públicas y CSP informativa sin cambios.

| Ejecución | Resultado |
| --- | --- |
| Simulador, `main` | **10/10** |
| Producción, línea base antes de promover (2026-12-20) | **5/10**: las cinco comprobaciones nuevas responden 404, como corresponde a la versión vigente; las cinco sin cambio, conformes |

Tras la promoción se espera 10/10.

## 5. Resultados de Q5 a Q7 y cotejo (2026-12-20)

El operador ejecutó la consulta sobre el proyecto de producción: 14 apartados, sin errores y sin modificaciones.

| Apartado | Resultado | Cotejo con §2 |
| --- | --- | --- |
| Q5.1–Q5.2 | `status`: `active`, `suspended`, `revoked`, `expired` (por omisión `active`). `source_type` **obligatorio y sin valor por omisión**: `free`, `payment`, `admin`, `institutional`. Unicidad `(user_id, course_id, source_type, source_reference)` con `NULLS NOT DISTINCT` | **Incompatible:** la inserción no enviaba `source_type` y habría fallado |
| Q5.3, Q5.5 | Escritura y lectura completa con **`formation.manage_access`**; lectura propia con la cuenta activa. Existen `formation.manage_access` y `prometeo.access.manage`; no existe `courses.access.manage` | **Incompatible:** la administración exigía `courses.access.manage` y nadie habría podido abrirla |
| Q5.4 | `has_course_access`: concesión `active` sin vencer, de cualquier origen. `start_course` crea concesiones `free` para los programas gratuitos y exige concesión efectiva para `paid` y `restricted` | Compatible. Revocar una concesión `free` bloquearía el programa gratuito: la administración no debe tocarlas |
| Q6.1–Q6.3 | `price_amount numeric(10,2)`, `currency text`, sin comentarios | Compatible: importe en unidades con dos decimales. Sin ajuste |
| Q6.4 | 3 programas `free` publicados; ningún programa con costo ni restringido | Compatible. En producción, el catálogo mostrará «Gratuito», y la administración de F07-02, «No hay programas que requieran autorización» |
| Q7.1–Q7.4 | Clave primaria `user_id`; `enabled` (por omisión `true`) y `granted_at` (por omisión `now()`); `granted_by` con clave foránea a `users`; **sin disparadores**; escritura con `prometeo.access.manage`, lectura propia o con el permiso | Compatible. Sin ajuste |
| Q7.5 | 2 accesos habilitados | Informativo. La administración de F07-05 los mostrará sin modificarlos |

**Ajuste de F07-02 (`7fa7e32`), sin cambios en Supabase:**
- permiso `formation.manage_access`;
- las concesiones de la administración se crean con `source_type = 'admin'` y sin `source_reference`. Es el origen que corresponde a una concesión individual hecha por la administración (D-42). La página lista y modifica sólo esas, de modo que una concesión `free` de `start_course` nunca se revoca desde ella;
- estados `suspended` («Suspendida») y `expired` («Vencida»);
- en la página del programa decide una concesión vigente si la hay, como `has_course_access`;
- simulador con las restricciones reales (origen obligatorio, estados, unicidad) y pruebas del contrato.

**F07-01 y F07-03** no dependen de Q5–Q7. **F07-04** y **F07-05**: sólo cambian los comentarios del contrato.

**Validación del ajuste:**
- F07-02, F07-04, F07-05 y Formación en los once proyectos: 549 aprobadas. Una falló al navegar, con «WebKit encountered an internal error» (RG-26), y aisló 5/5.
- Regresión completa sobre `7fa7e32`: **3850 pruebas, 2733 aprobadas, 0 fallidas, 1117 omitidas** (34,1 min).

**Observación.** Las dos administraciones buscan a las personas en `users`, con las políticas vigentes, como `/admin/users` desde la fase 04. Una cuenta con el permiso de la función pero sin lectura de `users` vería la lista y no podría buscar. Q5–Q7 no lo cubren, y no impide la promoción.

**Determinación:** con el ajuste de F07-02, los cinco incrementos son compatibles con las estructuras existentes. No hace falta ninguna modificación de Supabase, políticas, permisos, credenciales ni Prometeo.

## 6. Promoción conjunta preparada (D-49)

| Elemento | Valor |
| --- | --- |
| Commit que se promueve | `e7e5c60` (aplicación idéntica a `7fa7e32`, el commit de la regresión; lo posterior es sólo documentación) |
| Despliegue | `meriadock-academy-p71ky74dz-hilario-olveras-projects.vercel.app` (despliegue de GitHub `8701801741`, Production, «Deployment has completed») |
| Contenido | F07-01 a F07-05, el ajuste de Q5 y la corrección de INC-01 (`f99ee24`) |
| Producción antes de promover | La versión de D-33 (`4561ec7`; `dpl_4iK8113W9fBN8Ufx3e1SA9EsAdHg`, según el informe 14). Comprobación: 5/10, como en la línea base |

**Operación del operador:**
1. En el proyecto de Vercel de Academia, confirmar que los dominios productivos apuntan aún al despliegue vigente y anotar su identificador. Es el destino de una eventual reversión.
2. Promover a producción el despliegue indicado arriba, el de `e7e5c60`. Sólo esa acción. Sin cambios de variables, dominios ni `autoAssignCustomDomains` (sigue en `false` hasta HC-01).
3. Comunicar la hora y el identificador `dpl_…` promovido.

**Después, el equipo:**
1. Ejecuta `node scripts/comprobacion-produccion-f07.mjs`, que debe dar 10/10.
2. Hace O-1: el acceso efectivo del token de contenidos a `publicaciones`.
3. Registra el resultado.

Si alguna comprobación falla de un modo que afecte al servicio, se propone la reversión al despliegue anotado en el paso 1. HC-01 sigue siendo el último hito.

## 7. Promoción ejecutada y comprobación posterior (D-50)

**Promoción.** El operador la ejecutó el 2026-12-20 a las 09:12:24 UTC:
- commit `e7e5c60`, despliegue `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`;
- se conserva para una eventual reversión `dpl_4iK8113W9fBN8Ufx3e1SA9EsAdHg`;
- dominios verificados por el operador: `meriadock-academy-six.vercel.app`, `academia.meriadock.org.mx` y `www.academia.meriadock.org.mx`;
- sin otros cambios.

### 7.1. Comprobación del equipo (2026-12-20, anónima y sólo con lectura)

La comprobación se hizo a través de `www.meriadock.org.mx/academia`. Los tres dominios citados no son accesibles desde el entorno del equipo.

| Comprobación | Resultado |
| --- | --- |
| `scripts/comprobacion-produccion-f07.mjs` | **10/10** (línea base antes de promover: 5/10) |
| Preguntas frecuentes en producción, a 320, 390 y 1440 px | 14 preguntas; axe (WCAG 2.1 A y AA) sin violaciones; sin desbordamiento horizontal |
| INC-01 (`/verificar` y `/verificar-certificado` con un código inexistente) | «No válido» y «no corresponde a un certificado verificable», no un fallo de consulta. Igual que en `main` |
| Cabeceras | CSP en modo informativo, HSTS, `nosniff`, `SAMEORIGIN`, `Referrer-Policy` y `Permissions-Policy`, sin cambios |
| Sitio institucional y Prometeo | `/home` 200; `/tecnologia/Prometeo` 200. Sin cambios |

No se detectó ninguna incidencia que aconseje la reversión.

### 7.2. O-1: acceso efectivo del token de contenidos

- **Repositorio:** `kagenomusuko-svg/publicaciones` es **privado**, así que la Biblioteca sólo funciona si `GITHUB_CONTENT_TOKEN` tiene lectura sobre él.
- **Por qué el equipo no puede cerrarla solo:** el único lector del catálogo es la Biblioteca, que exige sesión. No hay cuenta de verificación técnica (D-36), y D-11 impide crear cuentas ficticias. La comprobación desde el entorno del equipo no vale: su red añade credenciales propias de GitHub.
- **Una de estas dos observaciones la cierra:**
  1. **Operador, sólo lectura:** en GitHub, confirmar si el token configurado como `GITHUB_CONTENT_TOKEN` en Vercel tiene lectura de contenidos sobre `kagenomusuko-svg/publicaciones`. Es decir, si figura entre los repositorios de un token de grano fino, o si es un token clásico con `repo`.
  2. **Cualquier cuenta real existente:** abrir `https://www.meriadock.org.mx/academia/biblioteca` con sesión y decir si aparece el catálogo, o «No se pudo consultar la biblioteca».
- **Si falta el acceso:** la Biblioteca informa el error y el resto de Academia no se afecta. Ampliar el token no está autorizado. Se presentaría la justificación a la dirección.

### 7.3. O-1: resultado y diagnóstico (2026-12-20)

**Comprobación de la dirección, con su cuenta habitual:**
- inicio de sesión correcto;
- página de la Biblioteca accesible;
- catálogo: **«No se pudo consultar la biblioteca»**;
- acceso a Prometeo correcto.

**Causas descartadas por el equipo, con evidencia:**

| Posible causa | Evidencia | Resultado |
| --- | --- | --- |
| `catalogo.json` mayor de 1 MB (la API de contenidos lo devuelve sin contenido base64) | 11 067 bytes, `encoding: base64` | Descartada |
| JSON no válido, o un cambio de formato que `interpretarCatalogo` rechace | Archivo sin cambios desde el 2026-10-29. El código de producción, con el archivo real, devuelve **14 obras** | Descartada |
| Error fijado en la compilación | Las tres páginas de la Biblioteca son `force-dynamic` | Descartada |
| Diferencia con la lectura de Formación | Misma API, mismas cabeceras y el mismo `GITHUB_CONTENT_TOKEN`. `diplomados` y `publicaciones` son privados y del mismo propietario | Descartada |
| Catálogo servido públicamente (alternativa sin credencial) | `www.meriadock.org.mx/publicaciones/catalogo.json` responde 404 | No existe |

**Causa pendiente de confirmar:** la respuesta de GitHub a la petición de producción. El servidor la registra en una línea: `[biblioteca] No se pudo leer el catálogo de publicaciones (NNN).`

| Código | Causa | Intervención mínima |
| --- | --- | --- |
| **404** | El token no alcanza `publicaciones`, por ejemplo un token de grano fino limitado a `diplomados`. También puede ser que `PUBLICACIONES_REPOSITORIO` esté definida con otro valor | Añadir `kagenomusuko-svg/publicaciones` al token existente, con **Contents: Read-only**. Sin cambio de valor, de variables ni redespliegue: la Biblioteca lo toma en la siguiente petición (§7.4). **Es un cambio de permisos de una credencial y requiere autorización.** En el segundo caso, retirar o corregir esa variable |
| **401** | Token no válido o caducado. Formación también fallaría | Renovar el token (requiere autorización) |
| **403** con límite de solicitudes | Límite temporal | Ninguna: la lectura se reintenta y queda en caché 300 s |
| Sin código («no se pudo leer o no es válido») | Fallo de red o respuesta inesperada | Nueva investigación con el mensaje |

**Lo que se pide al operador (sólo lectura):**
1. En los registros de ejecución de Vercel del proyecto, la línea `[biblioteca]` de la hora de la comprobación de la dirección, con su código.
2. Si en el entorno de producción existe la variable `PUBLICACIONES_REPOSITORIO`. Basta el nombre, sin su valor.
3. Si el token configurado es de grano fino y qué repositorios alcanza.

Si la dirección confirma que Formación muestra sus programas con su cuenta, queda probado que el token es válido.

### 7.4. O-1: evidencia del operador, causa confirmada e intervención propuesta (2026-12-20)

**Evidencia del operador.** Sólo lectura, sin cambios en credenciales ni en la configuración.
- Registros de ejecución del despliegue `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`: cuatro líneas entre las 17:56:56 y las 17:57:02 UTC, todas `[biblioteca] No se pudo leer el catálogo de publicaciones (404).`
- `GITHUB_CONTENT_TOKEN` existe en producción y en *preview*. `PUBLICACIONES_REPOSITORIO` **no existe**.
- El tipo de token y sus repositorios (petición 3) no se han informado.

**Evidencia de la dirección.** Formación muestra los programas y conserva el progreso de las inscripciones. La Biblioteca sigue fallando tras reintentar.

**Ruta y referencia de la petición, comprobadas por el equipo.**
- Sin `PUBLICACIONES_REPOSITORIO`, el código (`src/lib/biblioteca/servidor.ts`) usa el valor por omisión. La petición de producción es, por tanto, `GET https://api.github.com/repos/kagenomusuko-svg/publicaciones/contents/catalogo.json?ref=main`.
- Lleva las mismas cabeceras que Formación: `Authorization: Bearer` con `GITHUB_CONTENT_TOKEN`, `Accept: application/vnd.github+json` y `X-GitHub-Api-Version: 2022-11-28`.
- Con el acceso de GitHub de la sesión del equipo, que no es el token de producción:
  - el repositorio `kagenomusuko-svg/publicaciones` existe, es privado, su propietario es una cuenta de usuario y su rama por omisión es `main`;
  - la rama `main` existe;
  - `catalogo.json` está en la raíz de `main`: 11 067 bytes, base64, blob `75e2fed`, último cambio `c8ff3ab` del 2026-10-29.
- **La ruta, el repositorio y la referencia son correctos:** un 404 no puede venir de ellos.

**Cotejo y causa.**

| Hipótesis | Evidencia | Resultado |
| --- | --- | --- |
| `PUBLICACIONES_REPOSITORIO` con otro valor | La variable no existe; se usa el valor por omisión, que es correcto | Descartada |
| Ruta, rama o archivo inexistentes | Repositorio, rama `main` y `catalogo.json` comprobados | Descartada |
| Token no válido o caducado | GitHub respondería 401, y Formación, que usa el mismo token, funciona | Descartada |
| Límite de solicitudes | GitHub respondería 403 o 429, no 404 | Descartada |
| Error fijado en caché | La caché de datos de Next.js sólo guarda respuestas 200 (`patch-fetch.js`): cada visita repite la petición, y los cuatro registros en seis segundos lo confirman | Descartada |
| **El token no alcanza `publicaciones`** | GitHub responde 404, no 403, a un repositorio privado que la credencial no puede ver. El mismo token lee `diplomados`, del mismo propietario | **Confirmada** |

**Intervención mínima propuesta (requiere autorización de la dirección).** Lo hace el operador, sobre el token existente:
1. En GitHub, en la cuenta propietaria del token: *Settings › Developer settings › Personal access tokens › Fine-grained tokens* › el token configurado como `GITHUB_CONTENT_TOKEN` › *Edit*.
2. En *Repository access* (*Only select repositories*), **añadir sólo `kagenomusuko-svg/publicaciones`**, conservando `diplomados` y los demás repositorios ya seleccionados.
3. En *Repository permissions*, **Contents: Read-only**. Si ya figura así para `diplomados`, no se cambia nada: el permiso se aplica a todos los repositorios seleccionados. *Metadata: Read-only* es automático. No se añade ningún otro permiso.
4. Guardar (*Update*).

Este cambio:
- **no regenera** el token y no cambia su valor, su caducidad ni las variables de Vercel;
- no requiere redespliegue;
- no altera Formación, Supabase ni Prometeo, ni escribe en `publicaciones`.

Efecto: inmediato, en la siguiente visita a la Biblioteca. Desde entonces el catálogo queda en caché 300 s.

**Si el token no es de grano fino.** Esto no está confirmado, porque no se informó la petición 3; el operador lo ve en el primer paso, sin modificar nada.
- Un token clásico no se limita por repositorio.
- En ese caso, el 404 indica que la cuenta propietaria del token no tiene acceso a `publicaciones`.
- La intervención sería otra: dar a esa cuenta acceso de lectura al repositorio. **No se ejecuta sin una nueva valoración de la dirección.**

**Comprobación posterior.**
1. La dirección abre la Biblioteca con su cuenta: deben verse las 14 obras, y una ficha con su lector.
2. El operador confirma que no hay nuevas líneas `[biblioteca]` en los registros.
3. La dirección confirma que Formación sigue mostrando sus programas.
4. El equipo repite `scripts/comprobacion-produccion-f07.mjs`: 10/10.

**Reversión.** Quitar `publicaciones` de la lista de repositorios del token. La Biblioteca vuelve al estado actual, controlado y sin efecto en el resto.

### 7.5. Autorización de la intervención (D-53, 2026-12-20)

La dirección autoriza la intervención propuesta en §7.4, y sólo esa: añadir `kagenomusuko-svg/publicaciones` al token existente, con *Contents: Read-only*. La ejecuta el operador externo y comunica:
1. el tipo de token observado en el primer paso;
2. la lista de repositorios y de permisos antes y después del cambio. Basta con los nombres, nunca con el valor del token;
3. la hora del cambio en UTC.

Si el token es clásico, el operador se detiene sin modificar nada y lo comunica, porque la alternativa no está autorizada. Tras el cambio se hace la comprobación posterior de §7.4. Resultado: pendiente.

