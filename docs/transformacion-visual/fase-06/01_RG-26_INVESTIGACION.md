# Fase 06 — Investigación de RG-26 (apartado III)

- **Instrucción:** «Dictamen de dirección — Cierre de fase 05 y apertura de fase 06» (2026-12-18), apartado III.
- **Código investigado:** `main` en `c97f773` (árbol de aplicación de `5939001`). No se modificó ningún archivo de `src/`, ninguna prueba existente ni la configuración de Playwright.
- **Medios:**
  - `e2e/rg26-investigacion.spec.ts`, nueva y sólo instrumental; se activa con `RG26=1`;
  - Supabase simulado y servidor de producción local (`next start`), los mismos de la regresión.
- **Resultado:** RG-26 queda **caracterizado**, sin resolverse. Son dos incidencias con causas distintas. No se confirma ningún defecto funcional de Academia. Se identifica una **debilidad de diseño** en la redirección de Formación (B), cuya intervención requiere autorización (§6).

## 1. Incidencias

| Id | Prueba original | Proyecto | Síntoma registrado (informe 11, §7.1) |
| --- | --- | --- | --- |
| A | `fase04-portal.spec.ts:454` «edición sin filas afectadas: no se afirma el guardado» | WebKit iPhone 390 | El clic en «Guardar cambios» no produce el envío; el formulario queda abierto sin aviso |
| B | `fase05-formacion.spec.ts:581` «sin sesión: todas las rutas de Formación llevan al acceso» | WebKit iPad 1024 | La redirección al acceso no concluye; la página muestra el marco con el contenido vacío |

## 2. Método

**Reproducción.** La prueba instrumental repite los pasos y las exigencias de cada prueba original:
- A: alta, perfil, «Editar datos», respuesta `PATCH 204` con `Content-Range: */0`, «Guardar cambios» y aviso «No se encontró un perfil».
- B: `goto` a las cinco rutas de Formación sin sesión y `toHaveURL(/\/academia\/login/)`.

No añade reintentos, esperas, omisiones ni tiempos mayores; sólo registra.

**Datos de cada ejecución** (JSON con línea de tiempo en milisegundos):
- eventos de interacción recibidos por la página, registrados en fase de captura: `pointerdown/up`, `mousedown/up`, `click`, `submit` y `focusin`, con destino, coordenadas, `isTrusted` y elemento activo;
- desplazamiento de la página;
- presencia e hidratación de los controles: propiedades de React en el nodo y estado `disabled`;
- solicitudes, respuestas y fallos de red;
- navegaciones y cambios del historial;
- `<meta http-equiv="refresh">`;
- cookies de sesión (sólo nombres).

**Condiciones.** 30 repeticiones de cada escenario por condición:

| Condición | Descripción |
| --- | --- |
| Aislada | 1 trabajador |
| Paralela (dos veces) | 4 trabajadores ejecutando el mismo escenario a la vez: 4 WebKit simultáneos |
| Paralela con movimiento reducido | Como la paralela, con `prefers-reduced-motion: reduce` (experimento de causalidad de A) |
| Batería | Las 30 repeticiones de A y B junto con las tres especificaciones en que aparecieron las incidencias (`fase04-portal`, `fase05-formacion`, `o-03-04-acceso`), en los 11 proyectos y con 4 trabajadores |

**Resultado de la batería:** 824 aprobadas, 0 fallidas, 606 omitidas (13,3 min). Las omitidas corresponden a las repeticiones instrumentales fuera de su proyecto.

## 3. Incidencia A — perfil en WebKit iPhone 390

### 3.1. Resultados

| Condición | n | Aprobadas | Fallidas | Clic en el borde inferior | Presión `pointerdown`→`pointerup`, ms (mediana / p95 / máx.) | Desplazamiento durante la presión, px (mediana / máx.) | `submit` | `PATCH` emitido | `/auth/v1/user` distinto de 200 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aislada | 30 | 30 | 0 | 15 | 2 / 6 / 7 | 0 / 0 | 30 | 30 | 0 |
| Paralela | 30 | 27 | **3** | 16 | 6 / 14 / 16 | 0 / **61** | 27 | 27 | 0 |
| Paralela (2.ª) | 30 | 28 | **2** | 11 | 6 / 20 / 37 | 0 / **153** | 28 | 28 | 0 |
| Paralela con movimiento reducido | 30 | 30 | 0 | 28 | 7 / 24 / 34 | 0 / 0 | 30 | 30 | 0 |
| Batería | 30 | 30 | 0 | 15 | 8 / 19 / 19 | 0 / 0 | 30 | 30 | 0 |

### 3.2. Evidencias por aspecto exigido

- **Hidratación y disponibilidad de los controles.**
  - En las 150 ejecuciones, «Guardar cambios» estaba hidratado y **habilitado** antes de la pulsación.
  - Margen entre hidratación y pulsación: mínimo 223 ms (aislada) y 521 ms (paralela); mediana entre 434 y 1588 ms.
  - «Editar datos» estaba hidratado antes de su clic en todas las ejecuciones.
- **Estado de autenticación.**
  - La cookie `sb-127-auth-token` estuvo presente en las 150 ejecuciones.
  - `/auth/v1/user` respondió 200 en todas.
  - No hubo redirección ni cierre de sesión.
- **Solicitudes y respuestas de red.**
  - Toda ejecución con `submit` emitió el `PATCH` a `user_profiles` y recibió la respuesta simulada `204` con `*/0`; la aplicación mostró entonces el aviso esperado.
  - En las 5 fallidas no hubo `submit` ni `PATCH`. La aplicación nunca recibió la orden de guardar.
- **Recepción efectiva de los eventos.** Hay dos modos de pulsación:
  - *Centro*: un solo desplazamiento y clic a media pantalla (y ≈ 422). Se aprobó siempre.
  - *Borde*: desplazamiento suave escalonado (991 → 1023 → 1494 → 1532 px) y clic con el botón en el borde inferior de la vista (y ≈ 813–820).

  En las 5 fallidas, todas en modo borde, ocurrió lo mismo:
  1. `pointerdown` y `mousedown` llegaron a «Guardar cambios» y el foco pasó al botón.
  2. Mientras el botón estaba presionado, la página siguió desplazándose 31 a 153 px (de 1533–1539 a 1564–1690).
  3. `pointerup` cayó en «Cancelar», en el contenedor de ambos botones o en el contenedor general.
  4. El navegador entregó el `click` al ancestro común (`div` «Guardar cambios Cancelar»), sin `submit`.

  Ejemplo (paralela):

  ```
  scroll 991 @727 · 1023 @948 · 1494 @1069 · 1532 @1314
  pointerdown @1454 y=819 scrollY=1533 → span «Guardar cambios»
  scroll @1462 scrollY=1594
  pointerup @1468 y=819 scrollY=1594 → button «Cancelar»
  click @1469 → div «Guardar cambios Cancelar»
  ```

- **Tiempos de navegación.** No aplica; no hay redirección.

### 3.3. Causa

1. `src/app/globals.css` declara `html { scroll-behavior: smooth; }`. La regla es anterior a la transformación (commit `5d5bd91`) y se anula con `prefers-reduced-motion: reduce`.
2. Cuando Playwright desplaza un elemento a la vista para pulsarlo, el desplazamiento se anima.
3. Con varios WebKit compitiendo por la CPU, la animación aún no ha terminado al despachar la pulsación, y la página se mueve entre `pointerdown` y `pointerup`.

**Experimento de causalidad.** Con `prefers-reduced-motion: reduce`, en la misma condición de carga:
- el desplazamiento es instantáneo (991 → 1532 px);
- el botón se pulsa en el borde (28 de 30);
- no hay movimiento durante la presión;
- 30 de 30 aprobadas.

### 3.4. Clasificación

- **No es un defecto funcional del perfil.**
  - La lógica de guardado, la comprobación de filas afectadas y el aviso funcionan en todas las ejecuciones en que el navegador emite `submit`.
  - El clic partido es el comportamiento normal de un navegador cuando el puntero se libera sobre otro elemento.
- Lo provoca la combinación de dos factores:
  - el desplazamiento suave global, preexistente;
  - el modo en que la herramienta de pruebas pulsa bajo saturación de CPU.

  En un dispositivo real, una persona no inicia una pulsación mientras la página se desplaza sola. Este entorno, sin dispositivo real (RG-06), no permite comprobarlo directamente.
- **Observación de experiencia.** El desplazamiento suave global también se aplica a desplazamientos programáticos, como el foco en errores o los saltos de ancla. Se respeta la preferencia de movimiento reducido.

## 4. Incidencia B — Formación sin sesión en WebKit iPad 1024

### 4.1. Resultados

| Condición | n | Aprobadas | Fallidas | Carga del documento, ms (mediana / p95 / máx.) | Carga → URL de acceso, ms (mediana / p95 / máx.) |
| --- | --- | --- | --- | --- | --- |
| Aislada | 30 | 28 | **2** | 129 / 157 / 194 | 162 / 222 / 251 |
| Paralela | 30 | 30 | 0 | 333 / 485 / 721 | 406 / 614 / 743 |
| Batería | 30 | 30 | 0 | 362 / 574 / 694 | 436 / 717 / 1043 |

Tiempos por ruta, sobre las cinco rutas de cada ejecución. Ningún tiempo de redirección se acerca al límite de 5 s de la aserción.

### 4.2. Mecanismo vigente de la redirección

Las rutas de Formación con `loading.tsx` redirigen así a una persona sin sesión:

1. El servidor responde **200** y transmite el marco con el estado de carga.
2. `comprobarAccesoAFormacion()` (`src/lib/formation/acceso.ts`) llama a `redirect('/login')` dentro del flujo transmitido.
3. Next.js inserta `<meta id="__next-page-redirect" http-equiv="refresh" content="1;url=/academia/login">` y la instrucción `NEXT_REDIRECT`.
4. En el navegador, el enrutador de Next.js pide `/login?_rsc`, cancela la carga del fragmento de la página de acceso y hace una **navegación de documento completa** a `/academia/login`.

`src/middleware.ts` sólo consulta `getUser` y no redirige. La redirección depende, por tanto, del JavaScript del cliente o, sin él, del `meta refresh` (1 s).

### 4.3. Evidencias por aspecto exigido

- **Estado de autenticación.** Ninguna cookie de sesión en los 91 registros de B (escenario anónimo). El servidor decide correctamente en todas: emite la redirección.
- **Hidratación.** El enrutador se hidrata y reemplaza el historial (`replaceState`) antes de redirigir en 90 de los 91 registros de B (incluido el de una ejecución preliminar de puesta a punto).
- **Red y navegación.** Las 2 fallidas (aislada) terminan en **«WebKit encountered an internal error»**, de dos formas:
  1. El documento `/academia/login` se cargó y la URL ya coincidía con la esperada. La aserción pasó y la prueba ejecutó el siguiente `goto` mientras el enrutador de la página de acceso seguía inicializándose (`replaceState` a 314 ms, `goto` a 307 ms). WebKit abortó la nueva navegación con error interno.
  2. En la cuarta ruta (`…/sesion-1/evaluacion`), la navegación de documento a `/academia/login` **falló dentro de WebKit** 55 ms después de iniciarse. La página quedó en el marco con el estado de carga, que es el síntoma original. El `meta refresh` no la rescató.
- **Experimento del respaldo** (`meta refresh`):
  - Sin JavaScript, la redirección por `meta refresh` concluye en ≈ 1,9 s en Chromium y en WebKit.
  - Con JavaScript, si se aborta la primera navegación de documento a `/login`, Chromium muestra su página de error y WebKit queda detenido: el `goto` siguiente agotó 30 s.
- **Carga concurrente y diferencias entre condiciones.**
  - Los fallos se observaron sólo aislados (2/30), con navegaciones más rápidas (mediana de 129 ms por documento).
  - En paralelo y en la batería (0/60), las navegaciones son 2,5–3 veces más lentas y no se superponen.
  - El fallo original se dio en una batería completa de 2266 pruebas, con otra distribución de carga.
  - Es una carrera de temporización entre navegaciones de documento consecutivas, no un efecto de la saturación.

### 4.4. Clasificación

- **No se confirma un defecto funcional de Academia.**
  - El servidor deniega el acceso y redirige correctamente en el 100 % de las ejecuciones.
  - El fallo es un error interno del motor (WebKit de Playwright en Linux) al iniciar o abortar una navegación de documento.
  - No se observó en Chromium ni en Firefox.
- **Debilidad de diseño (registrable).** La redirección de una persona anónima ocurre *después* de transmitir la página (200 + `redirect()` en el flujo). Por eso depende de que el cliente complete una segunda navegación de documento. Si esa navegación falla, la persona queda ante un marco con estado de carga, sin contenido ni mensaje. En un servicio real, la causa podría ser la red móvil, una extensión o un error del navegador.
- El contenido protegido **no** se expone en ningún caso: el flujo transmitido sólo contiene el marco y el estado de carga.

## 5. Conclusión

| Id | Causa | ¿Defecto funcional? | ¿Afecta a personas? | Estado |
| --- | --- | --- | --- | --- |
| A | Desplazamiento suave global y pulsación automatizada durante la animación, bajo saturación de CPU | No | No demostrado; sólo en la automatización | **Caracterizado** |
| B | Error interno de WebKit en navegaciones de documento encadenadas; la redirección posterior a la transmisión depende del cliente | No (la decisión de acceso es correcta) | Posible en condiciones adversas: pantalla de carga sin salida | **Caracterizado**, con una debilidad de diseño |

Las pruebas originales **no se modificaron**: no se amplió ningún tiempo ni se añadió reintento u omisión. La prueba instrumental queda en el repositorio, desactivada por defecto, para repetir la caracterización.

## 6. Opciones que requieren autorización de la dirección

Ninguna se ha aplicado.

| Opción | Alcance | Efecto esperado | Riesgo |
| --- | --- | --- | --- |
| A-1 | Entorno de pruebas: `reducedMotion: 'reduce'` en los proyectos de Playwright | Elimina el clic partido (30/30 en la condición que fallaba) | Las pruebas dejan de ejercitar el desplazamiento suave; no cambia la aplicación |
| A-2 | Sistema visual: limitar `scroll-behavior: smooth` a los saltos de ancla, en lugar de todo `html` | Elimina la causa también para desplazamientos programáticos | Cambio visual menor, fuera de la fase 06 (validación) |
| B-1 | Redirigir a las personas anónimas **antes** de transmitir la página: en `src/middleware.ts` (protegido) o sin `loading.tsx` en las rutas protegidas | Respuesta 307 directa, sin depender del cliente ni del `meta refresh` | Toca `middleware` (requiere autorización expresa) o cambia el estado de carga de Formación |
| B-2 | Prueba: esperar a que la página de acceso termine de cargar antes de la siguiente ruta | Evita la forma 1 de B | No atiende la forma 2 ni la debilidad de diseño; por sí sola sería una adaptación de la prueba |

Para el dictamen se recomienda considerar B-1 como intervención funcional de una fase posterior y A-1 o A-2 como decisión de entorno o de sistema visual.

## 7. Reproducción

Los resultados en JSON no se versionan: contienen sólo datos ficticios, pero son voluminosos.

```bash
RG26=1 RG26_REPETICIONES=30 RG26_DIR=<dir> npx playwright test e2e/rg26-investigacion.spec.ts --project=webkit-iphone-390 --project=webkit-ipad-1024 --workers=4 --trace off
```

- `--workers=1` corresponde a la condición aislada.
- `RG26_MOVIMIENTO_REDUCIDO=1` corresponde al experimento de causalidad de A.
- Para la condición de batería, se añaden `e2e/fase04-portal.spec.ts e2e/fase05-formacion.spec.ts e2e/o-03-04-acceso.spec.ts` sin `--project`.
