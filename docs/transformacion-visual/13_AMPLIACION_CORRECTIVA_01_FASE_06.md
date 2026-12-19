# Fase 06 — Ampliación correctiva 01

- **Instrucción:** «Dictamen de dirección — Fase 06 — Ampliación correctiva 01» (2026-12-18), apartados I a IX.
- **Estado de la entrega:** **EN_REVISION — Ampliación correctiva 01**, pendiente de dictamen expreso de la dirección. El operador no declara aprobada su propia entrega.
- **Publicación: ninguna.** Conforme al apartado I, los cambios se conservan en **commits locales de `main`, sin push**:
  - `origin/main` sigue en `08a96b1` (entrega de la fase 06), comprobado antes de intervenir y antes de cada commit;
  - la publicación de los commits funcionales queda condicionada a la resolución expresa de RG-27;
  - copia íntegra de los commits en un paquete de git entregado aparte (§9).
- **Rama:** sólo `main`. Sin ramas auxiliares ni temporales, sin pull requests, sin force push ni reescritura del historial.
- **Sin cambios en:** la configuración de Vercel, los dominios, las variables, las integraciones y los despliegues; Supabase (esquema, RLS, RPC, migraciones, datos); `src/middleware.ts`; los Markdown de origen; los repositorios de consulta (`ecosistema-meriadock`, `meriadock-site`, `diplomados`).
- **Fase 07:** BLOQUEADA. No se inició ninguna funcionalidad.

## 1. Commits de la ampliación (locales, sin push)

| Commit | Apartado | Contenido |
| --- | --- | --- |
| `0e78a65` | II, A-2 | Desplazamiento suave sólo en anclas de la misma página: `globals.css`, `layout.tsx`, `components/navigation/DesplazamientoDeAnclas.tsx` |
| `b8ff958` | II, B-1 | Comprobación de acceso en el servidor antes del streaming: `lib/acceso-de-servidor.ts`, layouts de `formacion`, `dashboard`, `profile`, `admin` y de la sesión; grupos de rutas `(catalogo)`, `(programa)` y `(sesion)`; `e2e/ac06-redirecciones.spec.ts`; `scripts/rg26-redireccion-webkit/` |
| `bc5c155` | III | V-01, V-02, V-03, V-04 y V-10: `Cards.tsx`, `Identity.tsx`, `app/not-found.tsx`, `(catalogo)/page.tsx`, `admin/users/page.tsx`, `MarkdownArticle.tsx` |
| `0f91009` | IV | Duración académica del certificado: `lib/certificados/duracion.ts`, las tres vistas, simulador de Supabase, `e2e/ac06-certificados.spec.ts`, clasificación de `f06-recorridos-diplomados.spec.ts` |
| `d8b5bed` | V | `lib/content/github.ts`; simulador de la API de GitHub (`e2e/api-github-simulada.cjs`), usado por `e2e/github-simulado.cjs` y `scripts/cotejo-de-fuentes.mjs` |
| `c64663c` | VI | Cabeceras de seguridad en `next.config.js`; `e2e/ac06-seguridad.spec.ts` |
| (este commit) | VII y IX | Este informe, los anexos `fase-06-ac01/01` a `07`, `capturas-fase-06-ac01/`, `scripts/comparacion-de-capturas.cjs`; README, mapa rector y registro de riesgos |

**Nota sobre la separación.** `src/app/formacion/(catalogo)/page.tsx` combina dos intervenciones:
- el traslado al grupo de rutas, en `b8ff958`, con el contenido original sin cambios;
- el ajuste de V-04, en `bc5c155`.

Cada commit puede revisarse por separado. La compilación, la comprobación de tipos y las pruebas de §8 se ejecutaron sobre el árbol final, no sobre cada commit intermedio.

## 2. RG-27: gobierno del despliegue (apartado I)

Detalle en el anexo 06, parte I.

**Mecanismo identificado (sólo lectura).**
- El proyecto `meriadock-academy` usa la integración de Git de Vercel.
- Cada push a `main` crea un despliegue de producción, incluso cuando el commit es sólo documental. Lo prueban los estados de commit «Vercel» de `b6dc056`, `a173b36`, `03ff6aa` y `08a96b1`.
- No hay `vercel.json` en el repositorio: el comportamiento es la configuración del proyecto en Vercel.

**Alternativas con `main` como única rama:**

| Id | Alternativa | Valoración |
| --- | --- | --- |
| A | Producción escalonada: sin asignación automática de los dominios de producción y promoción deliberada | **Recomendada** |
| B | Sin despliegues automáticos de `main` (`vercel.json`) y publicación por *deploy hook* o CLI | Adecuada, con custodia del *hook* |
| C | Paso de compilación ignorado según una marca | Frágil |
| D | Flujo manual de GitHub Actions con la CLI | Más infraestructura y un secreto |
| E | Rama de producción separada | Descartada: contradice «exclusivamente sobre la rama main» |
| F | Rewrite institucional fijado a un despliegue | Descartada: exige modificar `meriadock-site` |

**Conservación y promoción.** Con A, el despliegue vigente (`Dah4B3ippuxYvKgKM182DxEifP2G`) se mantiene hasta que se promueva expresamente un candidato verificado. El anexo describe:
- el orden de operaciones;
- las comprobaciones: ETag de `/academia` y hoja `f685ad8b5e511efd.css`;
- la advertencia D-11 sobre las variables de producción del candidato.

**Reversión.** *Instant Rollback* al despliegue anterior, o `git revert` en `main` sin reescritura del historial.

**Ninguna alternativa se aplicó.** Todas requieren autorización específica.

## 3. Resultados por apartado

### 3.1. RG-26 (apartado II)

Detalle en el anexo 01.

**A-2. Implementado.**
- El desplazamiento suave global desaparece.
- Un componente de cliente lo aplica sólo a los clics en anclas de la misma página.
- Con movimiento reducido, el salto es inmediato.
- A-1 no se aplicó.

**B-1. Implementado sin modificar `src/middleware.ts`.**
- Los layouts de servidor de `formacion`, `dashboard`, `profile` y `admin`, y el de la sesión, ejecutan antes de las fronteras de Suspense:
  - `getUser()`;
  - el estado de la cuenta (`get_my_account_status`);
  - en la sesión, la inscripción.
- La redirección sale como **HTTP 307 antes de transmitir** la página.
- Los `loading.tsx` bajan a las hojas mediante grupos de rutas.

**Por qué no hizo falta modificar el middleware.**
- El middleware ya llama a `getUser()` y renueva la sesión.
- Basta con que la decisión se tome por encima de la frontera de carga.
- El experimento de aislamiento mostró que redirigir desde el middleware no evitaría el residuo de WebKit: el 307 sin cuerpo dio más errores.
- La autorización excepcional para modificar el middleware no se ejerció.

**Garantías comprobadas** (`e2e/ac06-redirecciones.spec.ts`, 11 proyectos):
- **Una cookie no es una sesión.** La cookie basura y el refresco inválido redirigen al acceso.
- **O-03-04 se conserva.** Un fallo de Auth o de la consulta de la cuenta no redirige y muestra el aviso.
- **Sin bucles**, con el prefijo `/academia` en todos los `Location`.
- **Sin contenido protegido** en las respuestas no autorizadas.
- **Con y sin JavaScript.**

**Residuo.** Error interno de WebKit en navegaciones encadenadas inmediatamente después de una redirección:
- 0,07–0,4 % en estas condiciones;
- se reproduce con un servidor mínimo sin Next.js;
- registrado y sin absorber en las pruebas.

### 3.2. Correcciones visuales (apartado III)

Detalle en el anexo 02.

| Hallazgo | Corrección | Comprobación |
| --- | --- | --- |
| V-01 | La tarjeta de requisito se apila por debajo de 400 px, con título divisible | Sin desbordamiento ni elementos fuera de la vista desde 320 px |
| V-02 | «Academia Meriadock» completa en cabecera y cajón, hasta dos renglones; el subtítulo institucional se oculta por debajo de 400 px en la variante compacta; sello y nombre accesible completo intactos | TRU 87 → **0** |
| V-03 | Página 404 propia, en español, con el sistema visual, navegación de retorno y semántica accesible; HTTP 404 | TIP 11 → **0**; P16 11/11 |
| V-04 | Áreas activas de al menos 44 × 44 px en el catálogo y en la tabla de usuarios | OBJ 48 → **0** |
| V-10 | Corte de cadenas largas sin punto de corte (direcciones web, términos unidos por barras) en el estilo de lectura; las tablas conservan su contenedor con desplazamiento interno; Markdown intacto | Recorridos: 0 desbordamientos (§8) |

### 3.3. Certificados (apartado IV)

Detalle en el anexo 03.

**Criterio único** (`lib/certificados/duracion.ts`): una duración entera y positiva muestra la cifra. Si falta, es nula, cero, negativa, fraccionaria o no numérica, se **omite la mención completa** en las tres vistas:
- documento;
- verificación general;
- verificación mediante token.

**Lo que cambia y lo que se conserva.**
- Desaparece la sustitución por 120 horas.
- Se conservan la identidad D-10, la impresión, la firma y la verificación.
- La emisión en Supabase no cambia.

**Pruebas.** 9 casos de duración más la impresión, en los 11 proyectos.

**Pendiente.** Queda registrada la condición de validación real **CV-CERT-01**.

**Efecto a conocer antes de publicar.** Los certificados reales emitidos sin duración dejarán de decir «120 horas».

### 3.4. RG-24 (apartado V)

Detalle en los anexos 04 y 05.

**Cambios en `lib/content/github.ts`:**
- deduplicación de peticiones en curso;
- concurrencia limitada a 6;
- Markdown leído por blob (SHA del listado padre) con caché por contenido;
- listados revalidados cada 300 s;
- descubrimiento de recursos en paralelo, conservando el orden.

**Sin cambios** en el modelo de permisos, la autenticación de los repositorios y la identidad editorial.

**Separación entre cuentas.**
- Las cachés sólo guardan contenido editorial del repositorio, el mismo para todas las cuentas.
- Las decisiones de acceso (inscripción, publicación) se toman antes y por petición.
- Ninguna información privada de una cuenta entra en una caché compartida.

**Medición simulada, con 150 ms de latencia** (anexo 04):

| Medida | Antes | Después |
| --- | --- | --- |
| Solicitudes totales | 257 | **95** |
| Página de sesión en frío | 2652 ms | **1220 ms** |
| Página del programa | 2620 ms | **1030 ms** |
| 4 cuentas simultáneas | 50 solicitudes | **13** |
| 8 cuentas simultáneas | 89 solicitudes | **12** |

**Cotejo de fuentes.** Resultado idéntico, 0 incidencias.

**Estudio de arquitectura editorial (anexo 05).**
- Recomienda mantener A, el modelo vigente optimizado.
- Recomienda preparar B, una versión editorial fijada por commit, sin infraestructura nueva.

**No se usó el token de producción** ni se midió contra GitHub real.

### 3.5. SEG-01 (apartado VI)

Detalle en el anexo 06, parte II.

**Cabeceras locales en `next.config.js`:**
- `Content-Security-Policy-Report-Only`;
- `X-Frame-Options: SAMEORIGIN`;
- `X-Content-Type-Options: nosniff`;
- `Referrer-Policy: strict-origin-when-cross-origin`;
- `Permissions-Policy`.

**HSTS** sigue a cargo de la plataforma. Academia no la emite, para no duplicarla.

**Reparto de responsabilidades** entre Academia, el sitio institucional y la plataforma: documentado en el anexo.

**Compatibilidad comprobada en los 11 proyectos.** No hubo ninguna infracción de la CSP en:
- páginas públicas;
- certificados e impresión;
- recuperación de contraseña;
- sesión y Formación.

Se comprobó antes que el evento `securitypolicyviolation` se dispara en modo de informe en los tres motores.

**Sin cambios** en `meriadock-site` ni en la configuración de producción.

### 3.6. Servicios reales (apartado VII)

Sólo documentación (anexo 07):
- matriz DR-01 a DR-08: recurso, finalidad, responsable, permisos mínimos, verificación, secretos, costo y retirada;
- protocolo de reproducción sólo estructural;
- inventario de las pruebas reales pendientes por cada uno de los 12 puntos.

**No se creó ningún proyecto, servicio ni credencial,** ni se operó sobre Supabase real.

## 4. Verificación (apartado VIII)

### 4.1. Pruebas ordinarias

| Verificación | Resultado |
| --- | --- |
| `tsc --noEmit` | Sin errores |
| Compilación de producción (árbol final) | Correcta |
| `ac06-redirecciones` (11 proyectos) | 121/121 |
| Navegación cancelada, rediseñada (§4.3), 10 repeticiones × 11 proyectos | 110/110 |
| `ac06-certificados` (11 proyectos) | 110/110 |
| `ac06-seguridad` (11 proyectos) | 110/110 |
| Especificaciones de acceso existentes, en escritorio-1440 y WebKit iPhone 390 | 265 aprobadas, 1 omitida justificada, 0 fallidas |
| `fase05-formacion.spec.ts:252` en WebKit iPhone 390 (la fallida de la fase 06), 30 repeticiones | 30/30 |
| **Regresión completa, 11 proyectos** | **3410 pruebas: 2293 aprobadas, 0 fallidas, 1117 omitidas**; 28,0 min (detalle a continuación) |

**Regresión completa.**
- `npx playwright test`, 11 proyectos, 4 procesos, `retries: 0`.
- Compilación de producción nueva del árbol final; simulador de Supabase y de fuentes ordinarios.
- Ejecución del 2026-12-18, de 22:59 a 23:27 UTC.

| Clase | Pruebas | Detalle |
| --- | --- | --- |
| **Aprobadas** | **2293** | Incluye las 341 nuevas de la ampliación (`ac06-redirecciones` 121, `ac06-certificados` 110, `ac06-seguridad` 110) |
| **Fallidas** | **0** | — |
| **Omitidas** | **1117** | El mismo número que en la fase 06 (informe 12, §2): especificaciones opcionales que sólo corren con su variable (capturas, `BARRIDO=1`, `CONSUMO=1`, `RG26=1`) y `fase04-portal.spec.ts:249` en los 6 proyectos de menos de 1024 px |
| **No ejecutadas** | — | `e2e/servicio-real/` (sin entorno aislado ni autorización). `f06-recorridos-diplomados.spec.ts` sin `RECORRIDOS=1` no genera pruebas; se ejecutó aparte (§4.2) |
| **Intermitentes** | **0** en esta ejecución | `fase05-formacion.spec.ts:252` en WebKit iPhone 390, la fallida de la fase 06, pasó |

**Comparación con la fase 06:** de 3069 pruebas, 1951 aprobadas y 1 fallida intermitente, a **3410, 2293 aprobadas y 0 fallidas**. Una ejecución sin fallos no elimina el residuo del motor WebKit (§3.1), cuya frecuencia medida es baja.

### 4.2. Baterías activadas mediante variables específicas

| Batería | Variable | Resultado |
| --- | --- | --- |
| RG-26 instrumentada, A: normal y reducido, aislada y concurrente | `RG26=1` | 180/180 en seis condiciones; 0 px de desplazamiento durante la presión |
| RG-26 instrumentada, B | `RG26=1` | Aislada 29/30 y aislada reducida 29/30 (residuo de WebKit, §3.1); paralela, paralela 2.ª, paralela reducida y batería 30/30 |
| RG-26, batería completa | `RG26=1` | 824 aprobadas, 0 fallidas, 606 omitidas (escenarios fuera de su proyecto) |
| Barrido visual integral, 770 pruebas | `BARRIDO=1` | 759 aprobadas, 11 fallidas: C04, la tipografía propia del certificado, conservada por D-10 |
| Recorridos de los tres diplomados, 9 pruebas (escritorio-1440, Chromium 360, WebKit iPhone 390), 48 sesiones reales | `RECORRIDOS=1` | **9/9** (fase 06: 5 aprobadas y 4 fallidas por V-10). 1500 visitas a recursos sin incidencias: ningún desbordamiento horizontal, título, alerta ni valor crudo. 0 marcas de respuesta esperada en las respuestas al navegador. Verificación del certificado ficticio, sin duración registrada: «sin mención de horas» en los 9. Repetición tras la corrección de la clasificación (§4.3) |
| Consumo de GitHub, comparativo | `CONSUMO=1` | Aprobada; cifras en §3.4 |

### 4.3. Incidencias de la verificación, sin omisiones

**1. Primera regresión interrumpida.**
- La primera ejecución de la regresión completa de esta ampliación quedó interrumpida por un reinicio del contenedor de trabajo.
- Antes del reinicio había registrado una fallida en la prueba nueva «navegación cancelada» (`ac06-redirecciones`, movil-412): `page.goto: net::ERR_ABORTED`.
- Su registro no se conservó: la nueva ejecución escribió en el mismo archivo.

**2. Causa de esa fallida: el diseño de la prueba, no la aplicación.**
- La versión original iniciaba la navegación protegida y la sustituía «de inmediato» por otra.
- El orden entre ambas no estaba determinado. Chromium abortó una vez la segunda, que es la que la prueba esperaba completa.

**3. Rediseño de la prueba.**
- La respuesta de la primera navegación se retiene 1,5 s, de modo que está con certeza en curso cuando empieza la segunda.
- La aserción no se relajó: la página debe seguir en Formación, con su encabezado, pasado el plazo de la respuesta retenida.
- No hay reintentos.
- Resultado: 110/110 (10 repeticiones en cada proyecto).
- La regresión de §4.1 es una ejecución nueva y completa sobre la compilación del árbol final.

**4. Error de clasificación en la evidencia de los recorridos.**
- La clasificación del JSON de evidencia rotulaba «con cifra» la ausencia de la fila de horas.
- Se corrigió a tres estados: con cifra, fila sin cifra y sin mención.
- Los recorridos se repitieron con la clasificación corregida: 9/9, con la verificación rotulada «sin mención de horas» en los 9.

## 5. Hallazgos y riesgos tras la ampliación

| Id | Estado tras la AC01 (local) |
| --- | --- |
| RG-26 A | Resuelto con A-2 |
| RG-26 B | Resuelta la debilidad de diseño con B-1; residuo del motor WebKit registrado. En producción sigue respondiendo 200 hasta la publicación |
| V-01, V-02, V-03, V-04, V-10 | Corregidos |
| V-06, V-11 | Corregidos: criterio único. CV-CERT-01 pendiente del servicio real |
| V-05 | Sin cambio: salto de nivel en el Markdown **ficticio** de las pruebas |
| RG-24 | Mitigado en simulación; mediciones reales RG-24-R1 a R4 pendientes de autorización |
| RG-27 | Mecanismo identificado y alternativas propuestas; **sin resolver**, decisión de la dirección |
| RG-28 (SEG-01) | Cabeceras locales; CSP en modo de informe. Paso a modo aplicado pendiente de decisión |
| RG-29 | Los hallazgos de la fase 06 quedan corregidos localmente; sin publicar |
| Lugar de emisión | `issued_place || 'Guanajuato'` y «Guanajuato {año}» fijo en el documento: sustituciones análogas a la de las horas, **no** modificadas por estar fuera del alcance. Se registran para decisión |

## 6. Condiciones para un dictamen positivo de la fase 06

| # | Condición | Estado |
| --- | --- | --- |
| 1 | Protocolo sobre todas las pantallas, con matriz y evidencia | Cumplida con el simulador; hallazgos corregidos localmente |
| 2 | Regresión completa documentada por clase | **Cumplida**: 2293 aprobadas, 0 fallidas, 1117 omitidas justificadas (§4.1) |
| 3 | RG-26 resuelto o suficientemente caracterizado | **Resuelto localmente** (A-2 y B-1); residuo del motor caracterizado |
| 4 | RG-24 medido con estimación fundamentada | Cumplida en simulación, antes y después; mediciones reales pendientes |
| 5 | **Autenticación real, confirmación por correo, recuperación de contraseña y RLS** | **NO CUMPLIDA.** Sin entorno aislado (DR-01 a DR-08, anexo 07) |
| 6 | Sin cambios en Supabase, archivos protegidos ni fuente académica | Cumplida. El middleware no se modificó |

**Conclusión del operador.** La condición 5 sigue sin cumplirse. **La fase 06 continúa sin reunir las condiciones para un dictamen positivo.** Además, los cambios de esta ampliación no están publicados, por RG-27.

## 7. Cumplimiento de las restricciones

- **Sin push:** `origin/main` = `08a96b1`; los 7 commits de la ampliación sólo existen localmente y en el paquete de §9.
- **Ninguna operación** sobre Vercel, el dominio, `meriadock-site` ni Supabase real. Las consultas a GitHub y al dominio fueron de sólo lectura.
- **No se usaron credenciales de producción.**
- **Ningún Markdown de origen modificado.** Ningún contenido doctrinal, argumental, pedagógico ni evaluativo modificado.
- **Sin migraciones; sin cambios en RLS, RPC ni criterios de autenticación.**
- **Confidencialidad:**
  - no se versionó contenido académico real, reactivo, clave ni captura de contenido real;
  - las hojas de `capturas-fase-06-ac01/` usan datos ficticios;
  - los JSON de recorridos y consumo, con recuentos, quedan fuera del repositorio.
- **Evidencia histórica intacta:** informes 09 a 12 y carpetas de capturas anteriores sin cambios. El README, el mapa rector y el registro de riesgos se actualizaron añadiendo, sin borrar el historial.
- **Pruebas sin ajustes de conveniencia:**
  - no se añadieron reintentos ni omisiones;
  - las exigencias existentes se conservan;
  - el único rediseño de prueba (§4.3) corrige una carrera de la propia prueba y conserva su aserción.

## 8. Anexos

| Anexo | Contenido |
| --- | --- |
| [`fase-06-ac01/01_RESOLUCION_RG-26.md`](./fase-06-ac01/01_RESOLUCION_RG-26.md) | A-2 y B-1: diseño, verificación, mediciones instrumentadas, experimento de aislamiento de WebKit |
| [`fase-06-ac01/02_COMPARACION_VISUAL.md`](./fase-06-ac01/02_COMPARACION_VISUAL.md) | V-01 a V-04 y V-10: barrido, matriz y hojas comparativas ([`capturas-fase-06-ac01/`](./capturas-fase-06-ac01/)) |
| [`fase-06-ac01/03_INTEGRIDAD_DOCUMENTAL_CERTIFICADOS.md`](./fase-06-ac01/03_INTEGRIDAD_DOCUMENTAL_CERTIFICADOS.md) | Criterio de la duración académica, pruebas y CV-CERT-01 |
| [`fase-06-ac01/04_COMPARACION_DE_RENDIMIENTO.md`](./fase-06-ac01/04_COMPARACION_DE_RENDIMIENTO.md) | RG-24: antes y después en simulación |
| [`fase-06-ac01/05_ARQUITECTURA_EDITORIAL.md`](./fase-06-ac01/05_ARQUITECTURA_EDITORIAL.md) | Estudio de arquitectura editorial |
| [`fase-06-ac01/06_SEGURIDAD_Y_DESPLIEGUE.md`](./fase-06-ac01/06_SEGURIDAD_Y_DESPLIEGUE.md) | RG-27 (mecanismo, alternativas, promoción, reversión) y SEG-01 |
| [`fase-06-ac01/07_PREPARACION_SERVICIOS_REALES.md`](./fase-06-ac01/07_PREPARACION_SERVICIOS_REALES.md) | DR-01 a DR-08, protocolo estructural y pruebas reales pendientes |

## 9. Conservación de los commits locales

- Los commits existen sólo en el clon de trabajo. El entorno de trabajo es efímero: si se recupera, **los commits locales pueden perderse**.
- Por eso se entrega un **paquete de git** (`git bundle`) con el intervalo `08a96b1..main`.
- Para incorporarlo, sin push, en un clon de `main` situado en `08a96b1`:
  - `git bundle verify <paquete>`;
  - `git pull <paquete> main`, que avanza `main` sin fusión.
- La publicación sigue condicionada a RG-27.

## 10. Decisiones que se someten a la dirección

1. **RG-27.** Elegir la alternativa (A recomendada) y autorizar su aplicación en Vercel.
2. **Publicación.** Autorizar el push de los commits locales una vez aplicado el ajuste, y la verificación y promoción del candidato.
3. **Entorno aislado de Supabase.** Autorizar y proveer DR-01 a DR-08 para la condición 5.
4. **RG-24.** Autorizar las mediciones reales RG-24-R1 a R4 y decidir sobre la alternativa B del anexo 05.
5. **SEG-01.** Decidir el paso de la CSP a modo aplicado, tras observar los informes en producción.
6. **Certificados.**
   - Conocer el efecto sobre los certificados emitidos sin duración.
   - Decidir sobre las sustituciones del lugar de emisión («Guanajuato»).

## 11. Estado de las fases

| Fase | Estado |
| --- | --- |
| 01–05 | CERRADA_POSITIVA |
| **06** | **EN_REVISION — Ampliación correctiva 01**, pendiente de dictamen expreso. La condición 5 no está cumplida; los cambios no están publicados (RG-27) |
| 07 | BLOQUEADA |

Ninguna fase autoriza por sí misma la puesta en producción.

## 12. Adenda (2026-12-19): determinaciones de la dirección y comprobación previa a la publicación

**Determinaciones de la dirección** (registradas como D-23 a D-28 en `04_RIESGOS_Y_DECISIONES.md`, §2):
- **D-23.** Se autoriza la alternativa A de RG-27 y la publicación de los siete commits en `origin/main`, **previa comprobación de que el push no actualizará automáticamente la versión productiva de Academia**. Si el operador no puede garantizar esa separación, debe detenerse antes del push e informar qué configuración de Vercel requiere autorización.
- **D-24.** Se conserva íntegramente el proyecto actual de Supabase: autenticación, usuarios, permisos y acceso a Prometeo.
- **D-25.** No se modifican la base de datos, las políticas RLS, las funciones, las credenciales ni la configuración de autenticación de producción.
- **D-26.** No se crea infraestructura adicional de Supabase por el momento.
- **D-27.** La CSP se mantiene en modo informativo (`Content-Security-Policy-Report-Only`).
- **D-28.** No se promueve todavía el nuevo despliegue a producción. La fase 06 sigue EN_REVISION y la fase 07, BLOQUEADA.

### 12.1. Comprobación previa al push

Todas las consultas fueron de sólo lectura.

| Comprobación | Resultado |
| --- | --- |
| `origin/main` | `08a96b1`, sin cambios. `main` local en `a17a9e9`, 7 commits por delante, árbol limpio |
| Producción en `www.meriadock.org.mx/academia` | ETag `"b7db7eb9049b1650ff479b32a19dab23"`, hoja `f685ad8b5e511efd.css`, `/academia/formacion` sin sesión → **200**. Sigue sirviendo `08a96b1` (despliegue `Dah4B3ippuxYvKgKM182DxEifP2G`) |
| `vercel.json` en el repositorio | No existe: el comportamiento lo decide la configuración del proyecto en Vercel |
| Configuración del proyecto en Vercel | **No verificable desde esta sesión.** `vercel.com` no está entre los hosts permitidos (tampoco se pudo leer su documentación), no hay token de Vercel, y la API de despliegues de GitHub rechaza la consulta (HTTP 403) |
| Indicio de que la alternativa A ya está aplicada | Ninguno. El último push documentado (`08a96b1`) generó un despliegue que llegó a producción |

**Resultado: no puede garantizarse la separación entre la publicación en GitHub y la actualización de producción. El push no se ejecutó.** Conforme a D-23, los siete commits siguen sólo en `main` local y en el paquete de git entregado.

### 12.2. Configuración de Vercel que requiere autorización y comprobación

El operador no tiene acceso al panel y no modificó nada en Vercel.

1. **Ajuste de la alternativa A.**
   - Proyecto `meriadock-academy`, equipo `hilario-olveras-projects`.
   - Hay que desactivar la asignación automática de los dominios de producción a los nuevos despliegues de producción.
   - Según el conocimiento previo del operador, **no verificado en esta sesión**, el ajuste se llama «Auto-assign Custom Production Domains» y está en la configuración del entorno de producción. **Hay que confirmar el nombre, la ubicación y si el plan del proyecto lo permite**: la documentación de Vercel no fue accesible desde esta sesión.
2. **Alcance sobre el destino del rewrite.**
   - El sitio institucional reescribe hacia `meriadock-academy-six.vercel.app`.
   - Hay que confirmar que ese dominio tampoco se reasigna con el ajuste.
   - Si el ajuste sólo cubre los dominios personalizados, **la alternativa A no basta**. Habría que elegir entre dos opciones, ambas con autorización expresa:
     - la alternativa B: `vercel.json` con `{"git":{"deploymentEnabled":{"main":false}}}`, un cambio en el repositorio;
     - un dominio asignado manualmente como destino del rewrite, lo que exigiría modificar `meriadock-site`, hoy excluido.
3. **Evidencia que permite al operador proceder**, a elegir una:
   - **(a)** confirmación de quien administra el proyecto, con una captura del ajuste y la lista de dominios asignados al despliegue vigente `Dah4B3ippuxYvKgKM182DxEifP2G`;
   - **(b)** autorización para que esta sesión consulte Vercel en sólo lectura, con el host `api.vercel.com` y un token de lectura del proyecto, guardado como secreto del entorno y nunca en el repositorio.
4. **Plan de reversión disponible.**
   - Si tras el push la producción cambiara (ETag, hoja de estilos o `/academia/formacion` sin sesión → 307), habría que hacer de inmediato *Instant Rollback* a `Dah4B3ippuxYvKgKM182DxEifP2G`.
   - Lo ejecuta quien administra el proyecto: el operador no tiene acceso.

### 12.3. Procedimiento de publicación, una vez acreditado el ajuste

1. Comprobar de nuevo que `origin/main` está en `08a96b1` y registrar las tres huellas de producción de §12.1.
2. Hacer `git push origin main`, un avance rápido sin force push.
3. Esperar el estado «Vercel» de `a17a9e9`.
4. Comprobar que las tres huellas **no cambian**:
   - si no cambian, la publicación queda hecha **sin promoción** (D-28);
   - si cambian, se informa de inmediato y se pide la reversión de §12.2, punto 4.

### 12.4. Consecuencias registradas

- **Condición 5 del dictamen.** D-26 deja sin provisión DR-01 a DR-08 (anexo 07). Mientras D-26 esté vigente, la condición 5 (autenticación real, correo, recuperación y RLS) no puede cumplirse con un entorno aislado. La fase 06 no puede recibir dictamen positivo hasta que la dirección decida cómo satisfacerla.
  - D-11 prevé, a falta de entorno de pruebas, comprobaciones no destructivas con cuentas autorizadas.
  - En producción, esas comprobaciones requerirían una autorización específica compatible con D-24 y D-25.
- **D-24 y D-25.** Ninguno de los siete commits modifica Supabase:
  - B-1 usa las mismas llamadas que ya hacía la aplicación (`getUser`, `get_my_account_status`, la inscripción);
  - los certificados sólo cambian su presentación.
  - La gestión de las cookies de sesión no cambia: `src/middleware.ts` sigue intacto.
  - El operador no conoce los mecanismos de acceso a Prometeo. Sólo puede afirmar que estos commits no tocan Supabase ni la gestión de la sesión. Una comprobación de Prometeo tras la publicación correspondería a quien lo administra.
- **D-27.** `next.config.js` ya emite la CSP sólo en modo de informe; no requiere cambios.

### 12.5. Actualización posterior (2026-12-19): intervención externa en Vercel

- La dirección hizo aplicar `autoAssignCustomDomains: false` al proyecto mediante un operador externo autorizado (D-29). Detalle en `fase-06-ac01/06_SEGURIDAD_Y_DESPLIEGUE.md`, §5.1.
- **Estado: ejecutada, pendiente de acreditación efectiva**: la consulta del proyecto no expone el valor.
- La producción conserva sus huellas.
- **El push sigue sin ejecutarse.** Falta la comprobación C-RG27-01: lectura del valor persistido por quien ya tiene acceso, sin accesos nuevos para esta sesión. Falta también resolver el alcance sobre `meriadock-academy-six.vercel.app`.
- La restitución del ajuste queda como hito final obligatorio HC-01 (D-30).

