# Fase 06 — Informe de validación integral y control de regresiones

- **Instrucción:** «Dictamen de dirección — Cierre de fase 05 y apertura de fase 06» (2026-12-18), apartados I a IX.
- **Estado de la entrega:** **EN_REVISION**, pendiente de dictamen expreso de la dirección. El operador no declara aprobada su propia entrega.
- **Código validado:** el árbol de aplicación de `5939001`, sin cambios durante la fase 06.
  - Entre `b6dc056` (cierre de la fase 05) y esta entrega sólo cambiaron `docs/`, `e2e/` y `scripts/`.
  - No se modificaron `src/`, el middleware, Supabase, la fuente académica ni los repositorios de consulta (R-INT-06, R-INT-07, R-FORM-15).
- **Rama:** todo el trabajo se publicó directamente en `main`, sin ramas auxiliares ni force push, verificando `origin/main` antes de cada publicación.
- **Fase 07:** BLOQUEADA. No se inició ninguna funcionalidad.

## 1. Commits de la entrega

| Commit | Apartado | Contenido |
| --- | --- | --- |
| `98d19c3` | I | Cierre documental de la fase 05 (commit independiente) |
| `c97f773` | II | `fase-06/00_INVENTARIO_CONSOLIDADO.md` |
| `c0ba48a` | III | `fase-06/01_RG-26_INVESTIGACION.md` y `e2e/rg26-investigacion.spec.ts` (`RG26=1`) |
| `a173b36` | IV y VII | `fase-06/02_VALIDACION_INTEGRAL.md`, `e2e/f06-barrido-integral.spec.ts` (`BARRIDO=1`), `scripts/hojas-de-capturas.cjs`, `capturas-fase-06/` (59 hojas) y `fase-06/05_SERVICIOS_REALES.md` |
| `95244ad` | V | `fase-06/03_RECORRIDOS_DIPLOMADOS.md`, `e2e/f06-recorridos-diplomados.spec.ts` (`RECORRIDOS=1`); ampliaciones del simulador de GitHub y del de Supabase, desactivadas por omisión |
| `03ff6aa` | VI | `fase-06/04_CONSUMO_GITHUB.md`, `e2e/f06-consumo-github.spec.ts` (`CONSUMO=1`) |
| (este commit) | VIII y IX | Este informe; README, mapa rector y registro de riesgos |

Las nuevas pruebas de la fase se activan con variables de entorno y no alteran la regresión ordinaria. Así la batería de §2 compara de forma homogénea con las de fases anteriores.

## 2. Regresión completa (apartado VIII)

**Ejecución:**
- `npx playwright test --trace off`, 11 proyectos, 4 procesos.
- Compilación de producción nueva, simulador de Supabase y de fuentes ordinarios (sin las ampliaciones de la fase 06).
- Duración: 29,3 min.
- Sin reintentos automáticos: `retries: 0`.

| Clase | Pruebas | Detalle |
| --- | --- | --- |
| **Aprobadas** | **1951** | — |
| **Fallidas** | **1** | `fase05-formacion.spec.ts:252` en `webkit-iphone-390` («acceso restringido: el servicio rechaza y no se crea inscripción»): `page.goto: WebKit encountered an internal error` |
| **Omitidas con justificación** | **1117** | 1111 de especificaciones opcionales que sólo corren con su variable: capturas de fases anteriores (308, `CAPTURAS=…`), barrido integral (770, `BARRIDO=1`), consumo (11, `CONSUMO=1`) e investigación de RG-26 (22, `RG26=1`). Las otras 6 son de `fase04-portal.spec.ts:249` («Dos columnas sólo desde 1024 px») en los 6 proyectos de menos de 1024 px |
| **No ejecutadas** | — | `e2e/servicio-real/` (configuración propia `playwright.servicio-real.config.ts`): sin entorno aislado y sin autorización. `f06-recorridos-diplomados.spec.ts`: sin `RECORRIDOS=1` no genera pruebas; se ejecutó aparte (§3.3) |
| **Intermitentes** | **1** | La fallida. Repetida sola 30 veces en `webkit-iphone-390`: 29 aprobadas y 1 fallida, con el mismo error |

**Total:** 3069 pruebas: 1952 ejecutadas, 1951 aprobadas.

**La fallida y RG-26 B.**
- **Mecanismo.** Es el mismo de RG-26 B (`fase-06/01_RG-26_INVESTIGACION.md`, §4):
  - la ruta `formacion/programa-restringido/sesion-1`, sin inscripción, ejecuta `redirect()` en el servidor (`cargarSesion`);
  - como `/formacion` tiene `loading.tsx`, la redirección llega después de iniciada la transmisión y la ejecuta el cliente;
  - WebKit reporta un error interno en el `goto` mientras el documento es sustituido.
- **Destino.** La captura del error muestra la página del programa, que es el destino correcto: la decisión de acceso fue correcta.
- **Alcance de RG-26 B.** Se amplía: no sólo afecta a las personas anónimas, sino a toda redirección de servidor dentro de Formación, incluida la de una sesión sin inscripción.
- **Sin ajustes.** No se modificó la prueba ni se añadió reintento.
- **Resultado.** Conforme a la instrucción, la batería **no** se da por aprobada por la repetición aislada: queda **1 fallida intermitente** con causa caracterizada.

**Baterías de la fase con pruebas opcionales** (detalle en sus anexos):

| Batería | Resultado |
| --- | --- |
| Barrido integral, 770 pruebas | 735 aprobadas y 35 fallidas: 24 por hallazgos (V-01, V-03, V-06) y 11 por la preparación de E05, rehecha y aprobada 11/11 |
| Recorridos, 9 | 5 aprobadas y 4 fallidas por V-10 |
| Consumo, 1 | Aprobada |
| RG-26 | 150 + 150 repeticiones instrumentadas por escenario y condición |

## 3. Resultados por apartado

### 3.1. RG-26 (apartado III) — caracterizado

| Id | Causa | ¿Defecto funcional? | Estado |
| --- | --- | --- | --- |
| A (perfil, iPhone 390) | `scroll-behavior: smooth` global: la página sigue desplazándose durante la pulsación automatizada bajo carga, y el `pointerup` cae fuera de «Guardar». Botón hidratado y habilitado en 150/150, sesión presente | No | Caracterizado; sin efecto demostrado en personas |
| B (Formación, iPad 1024; y la fallida de §2) | Error interno de WebKit en navegaciones de documento encadenadas. La redirección del servidor posterior a la transmisión depende del cliente: HTTP 200 y redirección en el navegador, confirmada en producción (`05_SERVICIOS_REALES.md`, §4) | No (la decisión de acceso es correcta) | Caracterizado, con una **debilidad de diseño** |

**Opciones** (requieren autorización; ninguna aplicada): A-1, A-2, B-1 y B-2 (anexo 01, §6). Se recomienda B-1, redirigir antes de transmitir, como intervención funcional de una fase posterior.

### 3.2. Validación integral (apartado IV)

- **Alcance:** 59 pantallas y estados × 11 proyectos = 649 mediciones; 110 recorridos con teclado; 11 impresiones del certificado.
- **Conformes en todas las pantallas:**
  - 0 infracciones de axe y 0 recursos de terceros;
  - 0 enlaces ajenos y 0 valores crudos;
  - 0 superposiciones;
  - sello conforme y `lang="es"`;
  - foco visible y dentro de la vista en todas las paradas;
  - el PDF del certificado en una hoja carta en los 7 proyectos de Chromium.
- **Hallazgos:** de V-01 a V-09 (§4). Matriz completa y 59 hojas de contacto en `fase-06/02_VALIDACION_INTEGRAL.md` y `capturas-fase-06/`, con datos ficticios.

### 3.3. Recorridos de los tres diplomados (apartado V)

- **Alcance:** 9 recorridos completos (3 diplomados × escritorio-1440, movil-360 y webkit-iphone-390) con el contenido real y un registro académico ficticio.
- **Volumen:** 144 sesiones, 1500 recursos visitados y 153 intentos.
- **Conforme:**
  - catálogo, programa e inscripción;
  - sesiones, lecturas, actividades y herramientas;
  - registro del recorrido, autoevaluación con intento fallido y aprobado, e historial;
  - persistencia, acreditación, certificado y verificación;
  - separación entre usuarios ficticios;
  - **0 fugas** de claves o justificaciones a las respuestas del navegador.
- **Hallazgos:** V-10 y V-11 (§4).
- **No comprobado:** la calificación, las RPC y las RLS reales.

### 3.4. Consumo de GitHub (apartado VI, RG-24) — medido en simulación

| Escenario | Solicitudes |
| --- | --- |
| Caché fría | ≈ 13 por página de sesión, **en serie**: 2,65 s con 150 ms simulados por lectura, frente a 0,67 s en caliente |
| Recursos tras la sesión | 0 |
| Autoevaluación | 1 |
| Caché caliente, con el mismo usuario o con otro | 0 |
| Concurrencia en frío | **Sin agrupación**: 4 usuarios, 50 solicitudes; 8 usuarios, 89 (la misma ruta hasta 8 veces) |
| Revalidación de 300 s | Una relectura en segundo plano por entrada usada, con la copia vencida servida sin demora |
| Un diplomado completo en frío | 214 a 230 solicitudes |

- **Estimación** de uso continuo de los tres diplomados: ≈ 7900 solicitudes por hora, por encima de las 5000 por hora de un token personal.
- **Mediciones reales:** ninguna, por falta de autorización (anexo 04, §7).

### 3.5. Servicios reales (apartado VII)

- **Protocolo.** Los 12 puntos del protocolo real están **pendientes**. No existe el entorno aislado: dependencias DR-01 a DR-08 en `fase-06/05_SERVICIOS_REALES.md`.
- **Salvaguardas de aislamiento.** Comprobadas en local: todos los casos indebidos se detienen.
- **Consultas anónimas de sólo lectura a producción** (dominio institucional):
  - el rewrite `/academia` funciona;
  - `/formacion` y `/dashboard` sin sesión responden 200 (RG-26 B);
  - sólo hay HSTS entre las cabeceras de seguridad;
  - la continuidad con el sitio institucional y el sello es conforme.
- **No se ejecutó nada contra producción** ni se creó infraestructura.

## 4. Hallazgos consolidados

| Id | Hallazgo | Clase | Intervención (requiere autorización) |
| --- | --- | --- | --- |
| V-01 | Tarjetas de requisitos del programa: desbordan 14 px a 320 px | Defecto visual (F-VIS) | Ajuste del panel de seguimiento (Formación) |
| V-02 | Nombre institucional recortado con puntos suspensivos a 320 y 360 px | Desviación del protocolo (§2.5) | Decisión de la dirección sobre el encabezado estrecho |
| V-03 | 404 predeterminada de Next.js, en inglés y con fuente del sistema | Defecto visual y de contenido | `not-found.tsx` propia |
| V-04 | Objetivos táctiles de 30–34 px en el catálogo; botones de nombre estrechos en la administración | Desviación del protocolo (§2.6), móvil y tableta | Ampliar las áreas activas |
| V-05 | h1 → h3 en Markdown ficticio | Observación (contenido de prueba) | — |
| V-06 | Documento del certificado: tipografía y paleta propias; `academic_hours \|\| 120` | Observación (documento preservado, D-10) | Dictamen sobre la cifra sustitutiva |
| V-07 | Un color transitorio de *hover* | Sin efecto | — |
| V-08 | Estados de carga sin `main` ni h1 | Observación de accesibilidad | — |
| V-09 | Mensajes de consola por precargas canceladas | Sin efecto | — |
| **V-10** | Desbordamiento horizontal de 3 recursos reales en móvil (tabla y palabras largas; hasta 95 px a 360) | Defecto visual del estilo de lectura | Contenedor desplazable para tablas y `overflow-wrap` en la prosa, sin tocar los Markdown |
| **V-11** | `/verificar/[token]` muestra «horas» sin cifra si el certificado no la trae; las tres vistas del certificado tratan el dato de forma distinta | Defecto de presentación anterior a la transformación, conservado en la fase 03 | Guarda como en `/verificar-certificado`; dictamen sobre V-06 |
| RG-26 A | Clic partido por el desplazamiento suave bajo carga | Prueba y entorno | A-1 o A-2 |
| RG-26 B | Redirección posterior a la transmisión; intermitencia de WebKit | Debilidad de diseño | B-1 (middleware protegido o rutas sin `loading.tsx`) |
| RG-24 | Lecturas en serie y sin agrupación; riesgo de cuota | Riesgo operativo | Mitigaciones del anexo 04, §6 |
| SEG-01 | Sin cabeceras de seguridad salvo HSTS | Preparación operativa | Configuración del sitio o del despliegue |
| D-OP-01 | `main` se despliega en producción automáticamente (CSS servido idéntico a la compilación local) | Gobierno del despliegue | Decisión de la dirección |

## 5. Condiciones para un dictamen positivo

| # | Condición (inventario, §6) | Estado |
| --- | --- | --- |
| 1 | Protocolo sobre todas las pantallas en los 11 proyectos, con matriz y evidencia gráfica | **Cumplida** con el simulador (anexo 02); el juicio visual corresponde a la dirección |
| 2 | Regresión completa documentada por clase | **Ejecutada**: 1951 aprobadas y **1 fallida intermitente** con causa caracterizada (§2). No es una batería íntegramente aprobada |
| 3 | RG-26 resuelto o suficientemente caracterizado | **Caracterizado** (A y B), con una debilidad de diseño en B; sin resolver |
| 4 | RG-24 medido (simulado) con estimación fundamentada; mediciones reales identificadas | **Cumplida** en simulación; mediciones reales pendientes de autorización |
| 5 | **Autenticación real, confirmación por correo, recuperación de contraseña y RLS** | **NO CUMPLIDA.** Sin entorno aislado de Supabase (DR-01 a DR-08) |
| 6 | Sin cambios en Supabase, archivos protegidos ni fuente académica | **Cumplida** |

**Conclusión del operador.** La condición 5 es obligatoria según el mapa rector y la instrucción: «La fase 06 no podrá recibir dictamen positivo mientras permanezcan sin comprobar las condiciones obligatorias del mapa rector». **En el estado actual, la fase 06 no reúne las condiciones para un dictamen positivo.** Se entrega EN_REVISION con toda la validación ejecutable completa y el impedimento identificado.

## 6. Valoración técnica de la preparación operativa

**Valoración: Academia no está preparada para abrirse al público.** La interfaz transformada es sólida en lo comprobable: accesibilidad, identidad, recorridos académicos, confidencialidad evaluativa en el navegador y regresión casi íntegra. Pero subsisten impedimentos concretos.

**Impedimentos bloqueantes:**
1. **Servicios reales sin comprobar.**
   - Autenticación, confirmación por correo, recuperación, persistencia de sesión y cookies bajo el dominio compartido.
   - Políticas RLS de todas las tablas.
   - Contratos reales de las RPC, integridad de la calificación y protección de `private.assessment_answer_keys`.
   - Emisión y verificación reales de certificados.
   - Depende de **DR-01 a DR-08**: proyecto de Supabase no productivo con el esquema de producción sin datos, configuración de Auth equivalente, buzón de prueba, instancia apuntando a él, red, registro con claves ficticias y referencia de producción para la salvaguarda.
2. **Gobierno del despliegue (D-OP-01).**
   - El código de `main` ya es público en `https://www.meriadock.org.mx/academia`, aunque ninguna fase autoriza la puesta en producción.
   - La dirección debe decidir si el despliegue automático se mantiene, se restringe o se condiciona a la fase 06.
3. **Cuota de GitHub (RG-24).**
   - Se desconocen la presencia, el tipo y la cuota del token de producción, así como el comportamiento de la caché de la plataforma.
   - Con un token personal, el uso amplio y simultáneo excedería la cuota.
   - Medición real pendiente: RG-24-R1 a R4.

**Impedimentos no bloqueantes por sí solos, que deben resolverse o aceptarse antes de la apertura:**

4. **RG-26 B.** Las redirecciones de acceso dependen del cliente (HTTP 200). Hay intermitencia de WebKit en navegaciones encadenadas, y existe la posibilidad de que una persona quede en la pantalla de carga en condiciones adversas.
5. **Defectos visuales y de presentación:**
   - V-01, V-03, V-10 y V-11;
   - las desviaciones V-02 y V-04, a decidir;
   - la cifra sustitutiva de 120 horas del certificado (V-06).
6. **Cabeceras de seguridad (SEG-01).** Faltan CSP, `frame-ancestors` o `X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options` y `Permissions-Policy`.
7. **Dispositivos físicos.** No se probaron en Safari iOS ni en Chrome Android reales (RG-06, protocolo §2.7). Sólo hubo emulación.

## 7. Limitaciones del entorno y riesgos residuales

**Limitaciones del entorno:**
- Sin Supabase aislado ni acceso de red a `*.supabase.co`.
- Sin token de contenidos de producción, sin correo y sin dispositivos físicos.
- Sin acceso directo al despliegue de Vercel, sólo a través del dominio institucional.
- Los tiempos medidos son locales.

**Riesgos residuales:**

| Id | Riesgo | Estado |
| --- | --- | --- |
| RG-24 | Cuota y latencia de GitHub | Caracterizado en simulación |
| RG-26 | Intermitencias de WebKit; redirección dependiente del cliente | Caracterizado |
| RG-22 y RG-25 | Contrato real de `submit_assessment` | Mitigados en la interfaz; sin validar contra el servicio real |
| RG-06 | Legibilidad en dispositivo real | Sin comprobar |
| RG-20 | Enlace institucional del Código de Conducta | Abierto, de orden institucional |

Además, registrados como riesgos nuevos en `04_RIESGOS_Y_DECISIONES.md`:
- RG-27: D-OP-01;
- RG-28: SEG-01;
- RG-29: hallazgos sin corregir.

También persiste la variabilidad de la fuente académica: hay que repetir el cotejo tras cambios de `diplomados`.

**Confidencialidad.** No se versionó ningún contenido académico real, reactivo, clave ni captura de contenido real. Las capturas de `capturas-fase-06/` usan datos ficticios. Los JSON de los recorridos y del consumo, que sólo contienen recuentos, quedan fuera del repositorio.

## 8. Anexos

| Anexo | Contenido |
| --- | --- |
| [`fase-06/00_INVENTARIO_CONSOLIDADO.md`](./fase-06/00_INVENTARIO_CONSOLIDADO.md) | Criterios, riesgos, dependencias y condiciones del dictamen |
| [`fase-06/01_RG-26_INVESTIGACION.md`](./fase-06/01_RG-26_INVESTIGACION.md) | Investigación de RG-26 |
| [`fase-06/02_VALIDACION_INTEGRAL.md`](./fase-06/02_VALIDACION_INTEGRAL.md) | Matriz de cumplimiento, hallazgos V-01 a V-09 y evidencia ([`capturas-fase-06/`](./capturas-fase-06/)) |
| [`fase-06/03_RECORRIDOS_DIPLOMADOS.md`](./fase-06/03_RECORRIDOS_DIPLOMADOS.md) | Recorridos de los tres diplomados; V-10 y V-11 |
| [`fase-06/04_CONSUMO_GITHUB.md`](./fase-06/04_CONSUMO_GITHUB.md) | RG-24: mediciones simuladas, estimaciones y mediciones reales pendientes |
| [`fase-06/05_SERVICIOS_REALES.md`](./fase-06/05_SERVICIOS_REALES.md) | Protocolo real, dependencias DR-01 a DR-08, salvaguardas, rewrite y cabeceras |

## 9. Decisiones que se someten a la dirección

1. **Dictamen sobre RG-26.** Si la caracterización es suficiente, y qué hacer con las opciones A-1, A-2 y B-1.
2. **Entorno aislado de Supabase.** Autorización y provisión de DR-01 a DR-08 para cumplir la condición 5. Sin ello la fase no puede cerrarse positivamente.
3. **Mediciones reales de RG-24.** Autorización de RG-24-R1 a R4 y decisión sobre las mitigaciones.
4. **Intervenciones correctivas** de V-01, V-03, V-10 y V-11, y decisión sobre V-02, V-04 y V-06. Indicar la fase o ampliación en que se autorizarían.
5. **D-OP-01.** Política de despliegue de `main` mientras la apertura al público no esté autorizada.
6. **SEG-01.** Cabeceras de seguridad, en el sitio institucional o en el despliegue.

## 10. Estado de las fases

| Fase | Estado |
| --- | --- |
| 01–05 | CERRADA_POSITIVA |
| **06** | **EN_REVISION**, pendiente de dictamen expreso. La condición 5 no está cumplida |
| 07 | BLOQUEADA |

Ninguna fase autoriza por sí misma la puesta en producción.
