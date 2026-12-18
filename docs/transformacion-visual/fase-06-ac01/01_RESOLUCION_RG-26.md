# Fase 06 · AC01 — Anexo 01: resolución de RG-26 (apartado II)

**Antecedente.** La investigación de la fase 06 (`fase-06/01_RG-26_INVESTIGACION.md`) caracterizó dos incidencias:
- **A:** clic partido en «Guardar cambios» por el desplazamiento suave global;
- **B:** redirección de Formación posterior a la transmisión de la página.

La dirección autorizó **A-2** y **B-1**, y descartó A-1 como sustitución general.

## 1. A-2: desplazamiento suave limitado a los saltos de ancla

### 1.1. Cambio

| Archivo | Cambio |
| --- | --- |
| `src/app/globals.css` | Se retira `html { scroll-behavior: smooth; }`. El bloque `prefers-reduced-motion: reduce` fija `scroll-behavior: auto !important` |
| `src/components/navigation/DesplazamientoDeAnclas.tsx` (nuevo, cliente) | Escucha en fase de captura los clics en enlaces `#ancla` de la misma página con destino existente. Activa el desplazamiento suave **sólo para ese salto** y lo restablece al terminar (`scrollend`, o 1200 ms). Con `prefers-reduced-motion: reduce` no interviene |
| `src/app/layout.tsx` | Monta el componente una vez, en el marco raíz |

**Efecto:**
- Los desplazamientos programáticos asociados al enfoque y a la activación de controles vuelven a ser inmediatos: `focus()`, `scrollIntoView` de los navegadores y de la automatización, y la restauración del desplazamiento.
- Los saltos de ancla que pulsa una persona (índices, «Ir al contenido») conservan la animación.
- Con movimiento reducido, ningún desplazamiento se anima.
- No se adoptó A-1: los proyectos de Playwright no fijan `reducedMotion`.

### 1.2. Resultados instrumentados (`RG26=1`, 30 repeticiones, WebKit iPhone 390)

| Condición | n | Aprobadas | Fallidas | Clic en el borde inferior | Presión ms (med / p95 / máx.) | Desplazamiento durante la presión px (med / máx.) | `submit` | `PATCH` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aislada | 30 | 30 | 0 | 13 | 2 / 5 / 5 | 0 / 0 | 30 | 30 |
| Aislada, movimiento reducido | 30 | 30 | 0 | 30 | 2 / 4 / 4 | 0 / 0 | 30 | 30 |
| Paralela | 30 | 30 | 0 | 13 | 7 / 17 / 23 | 0 / 0 | 30 | 30 |
| Paralela (2.ª) | 30 | 30 | 0 | 17 | 6 / 20 / 20 | 0 / 0 | 30 | 30 |
| Paralela, movimiento reducido | 30 | 30 | 0 | 28 | 8 / 25 / 28 | 0 / 0 | 30 | 30 |
| Batería | 30 | 30 | 0 | 14 | 8 / 29 / 30 | 0 / 0 | 30 | 30 |

**Comparación con la fase 06, condiciones que fallaban:**

| Condición | Antes | Ahora |
| --- | --- | --- |
| Paralela | 27/30, desplazamiento máximo durante la presión de 61 px | **30/30, 0 px** |
| Paralela (2.ª) | 28/30, desplazamiento máximo de 153 px | **30/30, 0 px** |

El clic en el borde inferior, que es el escenario de riesgo, se dio en 13 a 30 ejecuciones por condición, y nunca se partió.

## 2. B-1: redirecciones de acceso antes de transmitir la página

### 2.1. Diseño

**Antes.**
- `comprobarAccesoAFormacion()` se ejecutaba en cada página, **por debajo** de los límites de `loading.tsx`.
- El servidor respondía 200, transmitía el marco con el estado de carga y emitía `redirect()` dentro del flujo.
- El cliente completaba la redirección: con JavaScript, el enrutador; sin él, `meta refresh` de 1 s.

**Ahora.**
- La comprobación se ejecuta en *layouts* de servidor **por encima** de los límites de carga.
- Si redirige, Next.js lo hace al generar la envoltura: **respuesta HTTP 307** con `Location`, antes de transmitir nada de la página.

| Archivo | Papel |
| --- | --- |
| `src/lib/acceso-de-servidor.ts` (nuevo) | `comprobarAccesoDeServidor()`, envuelta en `cache` de React (una ejecución por solicitud), con la misma lógica que existía: `getUser()`; sin usuario y con error transitorio (`esFalloTransitorio`, O-03-04) → `fallo-sesion`, sin redirigir; sin usuario → `/login`; `get_my_account_status` con error → `fallo-cuenta`; `suspended` → `/account-suspended`; `inactive` → `/account-inactive` |
| `src/lib/formation/acceso.ts` | Reexporta la función común con el nombre anterior. Las páginas de Formación no cambian su llamada |
| `src/app/formacion/layout.tsx`, `dashboard/layout.tsx`, `profile/layout.tsx`, `admin/layout.tsx` (nuevos) | `adelantarComprobacionDeAcceso()`: ejecuta la comprobación (y su redirección) antes de la transmisión. Las páginas reutilizan el resultado en caché |
| `src/app/formacion/[courseSlug]/[moduleSlug]/layout.tsx` (nuevo) | Adelanta `cargarSesion()`, también en caché por solicitud. La comprobación de **inscripción** (aviso `?aviso=inscripcion`) se resuelve igualmente como 307 |
| `src/lib/formation/contexto.tsx` | `cargarSesion = cache(cargarSesionSinCache)` |
| `src/app/dashboard/page.tsx` | Usa la función común. Los mensajes de `fallo-sesion` y `fallo-cuenta` son los de antes |
| Grupos de rutas `(catalogo)`, `(programa)`, `(sesion)` y `loading.tsx` en los segmentos hoja | Los estados de carga pasan a los segmentos hoja, por debajo de los *layouts* que comprueban el acceso. Las URL no cambian (los grupos no forman parte de la ruta) |

**`src/middleware.ts` no se modificó, aunque estaba autorizado.** Justificación:
1. Ya valida la sesión con `supabase.auth.getUser()` (no sólo la existencia de la cookie) y la renueva.
2. Redirigir allí duplicaría la decisión de acceso en dos lugares, o exigiría consultar `get_my_account_status` en cada solicitud, incluidas las públicas y los recursos.
3. Los *layouts* logran el objetivo (307 antes de transmitir) manteniendo una sola fuente de la decisión.
4. Un 307 sin cuerpo desde el middleware no evitaría el error residual de WebKit (§2.4).

**Lo que se conserva sin cambios:**
- criterios de autenticación, RLS y RPC;
- las comprobaciones de autorización de cada página (inscripción, publicación, permisos de administración);
- O-03-04: un fallo transitorio de Auth o del estado de la cuenta no redirige y muestra el aviso.

### 2.2. Verificación funcional (`e2e/ac06-redirecciones.spec.ts`, 11 proyectos)

**Resultado: 121/121.**

| Caso | Resultado |
| --- | --- |
| Persona anónima, 13 rutas protegidas (Formación: catálogo, programa, presentación, sesión, evaluación y lectura; resumen; perfil; administración y sus 4 subpáginas) | **307 → `/academia/login`**; el cuerpo no contiene contenido protegido (programa, sesión, seguimiento, correo) |
| Sin bucles | La cadena de redirecciones termina en 200 en `/academia/login` |
| Sin JavaScript (anónima) | Llega al acceso sin depender del `meta refresh` |
| Sesión válida e inscrita (con y sin JavaScript) | 200 con el contenido |
| Sesión vencida renovable | 200 (renovación por el middleware) |
| Sesión vencida con refresco inválido, o cookie basura | 307 al acceso: **una cookie no es una sesión válida** |
| Cuenta suspendida / inactiva | 307 a `/account-suspended` / `/account-inactive`; la cadena termina en 200 |
| Sin inscripción | 307 a `formacion/programa-de-prueba-a?aviso=inscripcion`, también sin JavaScript |
| Fallo del servidor de Auth (O-03-04) | 200 con «Tu sesión no se cerró»; sin redirección |
| Error al consultar el estado de la cuenta (O-03-04) | 200 con «No se pudo comprobar el acceso.»; sin redirección |
| Prefijo `/academia` | Conservado en todos los `Location` |
| Navegación cancelada | Una navegación abandonada no secuestra la siguiente |

**Rediseño de «navegación cancelada».** La versión con la que se obtuvo el 121/121 iniciaba ambas navegaciones casi a la vez, con orden no determinado; en la primera regresión completa de la ampliación, Chromium abortó una vez la segunda (`net::ERR_ABORTED`, movil-412). La versión vigente retiene 1,5 s la respuesta de la primera, de modo que está en curso con certeza cuando empieza la segunda, y conserva la aserción (la página sigue en Formación, con su encabezado). Resultado: 110/110 (10 repeticiones × 11 proyectos). Detalle en el informe 13, §4.3.

**Además:** las especificaciones de acceso existentes (`fase05-formacion`, `o-03-04-acceso`, `fase04-portal`, `fase04-integracion`, `ampliacion-correctiva-01`, `marco-autenticado`, `ac05-correctiva`, `ac05-correctiva-02`) pasaron en escritorio-1440 y WebKit iPhone 390: 265 aprobadas, 1 omitida (`fase04-portal.spec.ts:249`, sólo desde 1024 px), 0 fallidas. La regresión completa está en el informe 13, §4.1: 3410 pruebas, 2293 aprobadas, 0 fallidas.

### 2.3. Resultados instrumentados (`RG26=1`, 30 repeticiones, WebKit iPad 1024)

| Condición | n | Aprobadas | Fallidas | Carga del documento ms (med / p95 / máx.) | Carga → URL de acceso ms (med / p95 / máx.) |
| --- | --- | --- | --- | --- | --- |
| Aislada | 30 | 29 | 1 | 148 / 201 / 243 | 46 / 73 / 117 |
| Aislada, movimiento reducido | 30 | 29 | 1 | 137 / 190 / 207 | 44 / 65 / 95 |
| Paralela | 30 | 30 | 0 | 328 / 456 / 518 | 100 / 173 / 250 |
| Paralela (2.ª) | 30 | 30 | 0 | 326 / 454 / 516 | 104 / 190 / 242 |
| Paralela, movimiento reducido | 30 | 30 | 0 | 338 / 505 / 645 | 112 / 205 / 289 |
| Batería | 30 | 30 | 0 | 324 / 490 / 599 | 98 / 176 / 295 |

**Comparación con la fase 06:**
- En la aislada, el tiempo de la carga a la URL de acceso baja de 162 / 222 / 251 ms a **46 / 73 / 117 ms**: la página de acceso llega como primer documento.
- En la batería, de 436 / 717 / 1043 ms a **98 / 176 / 295 ms**.
- La aislada pasó de 28/30 a 29/30, y la paralela y la batería se mantienen en 30/30.
- La batería completa (1430 pruebas, 11 proyectos) dio 824 aprobadas, 0 fallidas y 606 omitidas, que son las de A y B fuera de su proyecto.

### 2.4. Residuo: error interno de WebKit en navegaciones encadenadas

**Síntoma.** Las 2 fallidas (una en cada condición aislada) terminan en `page.goto: WebKit encountered an internal error`. Ocurren en el `goto` **siguiente** de la prueba, unos 50 ms después de iniciarse, mientras la página de acceso anterior aún cancela la carga de sus tipografías. El servidor no llegó a registrar respuesta.

**Experimento de aislamiento.** Scripts fuera de la suite: `scripts/rg26-redireccion-webkit/`, con instrucciones en su `LEEME.md`. WebKit de Playwright, 5 navegaciones encadenadas por contexto:

| Condición | Navegaciones | Errores internos |
| --- | --- | --- |
| Academia, 5 rutas protegidas → 307 → acceso; WebKit sin emulación de dispositivo | 500 | 0 |
| Ídem, con «iPad Mini landscape» e interceptación de solicitudes (como las pruebas) | 750 | 1 |
| Ídem, sin interceptación | 1500 | 4 |
| Ídem, con interceptación (repetición) | 1500 | 1 |
| Academia, 5 páginas **sin redirección** (portada, acceso, alta, recuperación, verificación) | 1500 | **0** |
| Servidor mínimo **sin Next.js**: 307 con cuerpo → página trivial | 500 + 1500 | 0 |
| Servidor mínimo sin Next.js: 307 sin cuerpo → página trivial | 500 | 0 |
| Servidor mínimo sin Next.js: 307 **con el cuerpo de Next.js** → copia de la página de acceso con sus recursos | 1500 | **1** |
| Servidor mínimo sin Next.js: 307 **sin cuerpo** → copia de la página de acceso | 1500 | **6** |

**Conclusiones:**
1. El error se reproduce **sin Next.js** y **sin Academia en el servidor**. Basta una redirección hacia una página con subrecursos, seguida de otra navegación inmediata, en el WebKit de Playwright para Linux.
2. Que la redirección tenga cuerpo o no lo tenga no lo evita: el 307 sin cuerpo dio más errores (6 frente a 1 en 1500). Por eso, redirigir desde el middleware no aportaría nada en este aspecto.
3. Frecuencia: 0,07–0,4 % de las navegaciones encadenadas en estas condiciones. No se observó en Chromium ni en Firefox (batería, 0 fallidas).
4. **Efecto para las personas.**
   - Antes de B-1, si fallaba la navegación de documento que hacía el cliente, la persona quedaba ante un marco con estado de carga, sin salida.
   - Con B-1 no existe esa segunda navegación: el 307 es la respuesta a la propia solicitud. Si el motor fallara, mostraría su error de navegación, no una página parcial ni contenido protegido.

**Clasificación.**
- **La debilidad de diseño de RG-26 B queda resuelta.**
- El residuo es un defecto del motor de pruebas en una cadencia de navegación automatizada, no de Academia.
- **No se modificó la prueba** para absorberlo: ni reintentos ni esperas añadidas. Queda registrado y se volverá a valorar con WebKit real (Safari) en el servicio real.

### 2.5. Prueba que falló en la regresión anterior

`fase05-formacion.spec.ts:252` en WebKit iPhone 390, repetida 30 veces con el nuevo diseño: **30/30**.

## 3. Estado

| Id | Intervención | Resultado | Estado propuesto |
| --- | --- | --- | --- |
| A | A-2 | 180/180 en seis condiciones; desplazamiento durante la presión 0 px | Resuelta (localmente) |
| B | B-1 | 307 antes de la transmisión en 13 rutas y todos los estados de cuenta; 178/180 instrumentadas, con un residuo del motor WebKit caracterizado y reproducido sin Academia | Resuelta la debilidad de diseño (localmente); residuo del motor registrado |

Pendiente de comprobación en producción, tras RG-27: el código 307 sin sesión en `www.meriadock.org.mx/academia/*`. Hoy responde 200 (anexo 05 de la fase 06, §4).
