# Fase 06 — Inventario consolidado previo a las comprobaciones

- **Instrucción:** «Dictamen de dirección — Cierre de fase 05 y apertura de fase 06» (2026-12-18), apartado II.
- **Commit de partida:** `98d19c3` (`main` = `origin/main`), cierre documental de la fase 05. El árbol de código es el de `5939001`.
- **Propósito:** fijar, antes de ejecutar comprobaciones, qué se valida, con qué medios, qué depende de servicios reales o de autorizaciones, y qué condiciones deben cumplirse para un dictamen positivo. Distingue lo **ejecutable de inmediato (E)** de lo que **requiere autorización o infraestructura adicional (A)**.

## 1. Criterios aplicables

Fuentes: `03_PROTOCOLO_DE_VALIDACION.md` (R-*) y `02_CORRESPONDENCIA_VISUAL.md` §7 (F-*).

Cobertura previa:
- «spec» = prueba automatizada existente;
- «06» = comprobación nueva de esta fase;
- «real» = requiere el servicio real.

### 1.1. Criterios de fidelidad (F-*)

| Criterio | Contenido | Cobertura previa | Fase 06 | Clase |
| --- | --- | --- | --- | --- |
| F-ID-01 | EB Garamond en todo texto visible | `accesibilidad.spec.ts` (marco), lectura (`fase05`) | Barrido DOM en todas las pantallas | E |
| F-ID-02 | Sello en encabezado y pie: URL, enlace a `/home`, forma, nitidez | `marco-*` | Barrido en todas las pantallas | E |
| F-ID-03 | Colores computados dentro de la tabla §5.1 y semánticos | Parcial (visual) | Barrido de colores computados | E |
| F-ID-04 | Ningún recurso de la referencia ni de terceros nuevos | Parcial | Registro de red por pantalla | E |
| F-ID-05 | Sin logotipos, fotografías, textos partidistas ni vocabulario de la referencia | Parcial | Barrido de texto e imágenes | E |
| F-VIS-01 a F-VIS-05 | Correspondencia con CAP-01 a CAP-13, medidas §5.3, proporciones, desviaciones registradas, regla de ampliación | Pruebas de geometría del marco; capturas por fase | Capturas por pantalla y dispositivo; matriz de cumplimiento. El juicio visual lo firma la dirección (protocolo §1) | E (evidencia); dictamen de la dirección |
| F-NAV-01 a F-NAV-03 | Hamburguesa y cajón; enlaces bajo `/academia`; administración sólo con `system_admin` | `marco-*`, `fase03-flujos` | Barrido de enlaces internos en todas las pantallas | E |
| F-SYS-01, F-SYS-02 | Sin colores literales nuevos; componentes únicos | Revisión de código (fase 02) | Búsqueda estática repetida | E |
| F-FRM-01, F-FRM-02 | Campos (etiqueta, tamaño, foco, error) y validación vigente | `fase03-*`, `ampliacion-correctiva-01` | Repetición en los 11 proyectos | E |
| F-DATA-01 a F-DATA-03 | Trazabilidad de cifras; ceros sin inscripciones; sin relleno ni valores crudos | `fase04-portal`, `fase05-formacion` | Barrido de valores crudos y textos de relleno | E (simulador); real para cifras efectivas |
| F-READ-01, F-READ-02 | Lectura 19–20 px, interlineado 1,6–1,7, 62–72 caracteres; jerarquía | `fase05-formacion` | Sobre lecturas reales de los tres diplomados | E |
| F-ACA-01, F-ACA-02 | Convenciones §10; tipos de recurso por ícono y etiqueta | `ac05-correctiva*`, cotejo de 48 sesiones | Recorridos por las 48 sesiones | E |
| F-A11Y-01 a F-A11Y-03 | Contraste; teclado y foco visible; objetivos ≥ 44 px | `accesibilidad`, `fase03-visual`, `fase04-portal` (axe) | axe y objetivos táctiles en todas las pantallas; recorrido con teclado | E |

### 1.2. Regresiones (R-*)

Algunos criterios del protocolo de la fase 01 quedaron **superados por decisiones aprobadas**; se validan conforme a la decisión vigente, no al texto original:

- **R-AUTH-01, R-AUTH-05 y R-AUTH-06:** el diálogo se sustituyó por páginas completas (D-04); Escape y el clic fuera no aplican.
- **R-AUTH-02:** el destino del acceso es el resumen académico (D-07).
- **R-FORM-01:** un anónimo va al acceso, no a `/` (O-03-04, fase 05).
- **R-FORM-08:** lectura conforme a la ampliación correctiva 01 y a E-1 a E-6.

| Grupo | Criterios | Cobertura previa (simulador) | Requiere servicio real |
| --- | --- | --- | --- |
| R-AUTH | 01–14 | `fase03-flujos`, `fase03-visual`, `ampliacion-correctiva-01`, `fase04-integracion`, `p02-recuperacion`, `marco-*` | 08 (alta y perfil), 09–11 (recuperación real y correo), 13 (estados en la base), 14 (middleware con cookies reales); D-AC01-01 a 09 |
| R-PORT | 01–06 | `fase04-portal`, `o-03-04-acceso` | 04 (cifras contra la base real), 05 (RLS de `user_profiles`) |
| R-ADM | 01, 01b, 02 | `fase04-portal`, `o-03-04-acceso` | 02 (asignación y revocación efectivas; no se ejecutan en producción) |
| R-FORM | 01–15 | `fase05-formacion`, `ac05-correctiva*`, cotejo | 04 (`start_course`), 10–13 (`submit_assessment`, `mark_lesson_complete`, avance), RLS de las tablas académicas |
| R-CERT | 01–05 | `fase05-formacion`, `fase03-flujos`, `marco-publico` | 01, 04 y 05 con certificados reales de un entorno de pruebas |
| R-INT | 01–07 | `tsc` y `next build` en cada fase | 03 y 04 bajo el dominio institucional (§5) |

## 2. Riesgos abiertos y observaciones trasladadas

| Id | Estado | Tratamiento en la fase 06 |
| --- | --- | --- |
| RG-01, RG-17 | Abiertos (referencias sólo móviles; medidas inferidas) | Evidencia por dispositivo; juicio de la dirección |
| RG-06 | Abierto | Legibilidad en dispositivo real: **no disponible** en este entorno (sólo emulación) |
| RG-09 | Abierto | Ninguna operación contra producción (§4) |
| RG-11 | Permanente | Verificación de `origin/main` antes de cada commit |
| RG-14 | Mitigado (cotejo) | Recorridos por las 48 sesiones |
| RG-20 | Abierto (institucional) | Fuera del alcance de Academia; se verifica el destino vigente del pie |
| RG-21 | Mitigado (E-1 a E-6) | Recorridos y cotejo con la fuente vigente |
| RG-22, RG-25 | Mitigados en la interfaz | Validación con `submit_assessment` real (A) |
| RG-23 | Mitigado | Sin cambio |
| **RG-24** | **Comprobación obligatoria** | Caché fría, caliente, navegación ordinaria y repetida, concurrencia; estimación por recorrido (simulado) y límites documentados del token real (A) |
| **RG-26** | **Investigación obligatoria** | Apartado III de la instrucción |
| D-AC01-01 a D-AC01-09 | Pendientes del servicio real | Protocolo real (§3), no ejecutable sin entorno aislado |
| Informe 08 §12; informe 09 §15; informe 10 §6 y §12; informe 11 §9 | Pendientes del servicio real | Protocolo real (§3) |

## 3. Comprobaciones pendientes con servicios reales

Todas requieren un **proyecto Supabase no productivo autorizado** (D-11). Este entorno no lo tiene: no hay credenciales y los hosts de Supabase no están en la lista de red permitida.

| Ámbito | Comprobación | Origen |
| --- | --- | --- |
| Autenticación | Registro, «Confirm email», enlace real, inicio y cierre de sesión (códigos de `/logout`), persistencia de sesión y middleware | D-AC01-01, D-AC01-08; R-AUTH-08, 13, 14 |
| Recuperación | Evento `PASSWORD_RECOVERY`, reclamación `amr`, PKCE, errores del enlace, política de contraseñas, límites de frecuencia | D-AC01-05 a 07 y 09 |
| Perfil | Fila de `user_profiles` al alta; RLS de actualización; `Content-Range` | D-AC01-02 a 04 |
| RLS | `user_profiles`, `enrollments`, `certificates`, `lesson_completions`, `assessment_attempts`, `courses`, `course_modules`, `lessons`, `assessments` (incluidas `definition` y `passing_score`); filas no publicadas | Informes 08 y 09 |
| RPC | Forma y códigos de `start_course`, `mark_lesson_complete`, `submit_assessment` (campos, `score`, `feedback` completo o parcial), `verify_certificate`; atomicidad del intento | Informes 09, 10 y 11 |
| Evaluación | Claves sólo en `private.assessment_answer_keys`; `definition` sin claves | AGENTS.md; informe 10 §6 |
| Progreso, acreditación y certificados | Persistencia, acreditación por requisitos publicados, emisión desde Supabase, QR y verificación | R-FORM-12, 13; R-CERT |
| Contenido | Títulos y orden con el token de contenido de producción y la fuente vigente | Informes 09 y 10 |
| GitHub | Cuota y latencia efectivas del token de contenido de producción | RG-24 |

## 4. Dispositivos, navegadores y resoluciones

| Proyecto de Playwright | Motor | Viewport | Clase |
| --- | --- | --- | --- |
| movil-320, movil-360, movil-412 | Chromium | 320 × 640, 360 × 800, 412 × 915 | E |
| webkit-iphone-390 | WebKit (emulación iPhone) | 390 × 844 | E |
| tableta-768 | Chromium | 768 × 1024 | E |
| webkit-ipad-768, webkit-ipad-1024 | WebKit (emulación iPad) | 768 × 1024, 1024 × 768 | E |
| escritorio-1024, escritorio-1440, escritorio-1920 | Chromium | 1024, 1440 × 900, 1920 × 1080 | E |
| firefox-1280 | Firefox | 1280 × 800 | E |
| Dispositivos físicos (teclado virtual, legibilidad, protocolo §2.7) | Safari iOS y Chrome Android reales | — | **A** (no hay dispositivos en este entorno) |
| Edge y Safari de escritorio reales | — | — | **A** (sólo motores equivalentes emulados) |

## 5. Dependencias externas y entornos

| Dependencia | Disponibilidad en este entorno | Uso en la fase 06 | Clase |
| --- | --- | --- | --- |
| Simulador de Supabase (`e2e/mock-supabase.mjs`) y de fuentes (`e2e/github-simulado.cjs`) | Disponibles | Validación funcional, visual y de recorridos | E |
| Copia local de `kagenomusuko-svg/diplomados` (`a2bf09f`, sólo lectura) | Disponible | Recorridos de los 3 diplomados y consumo simulado | E |
| Supabase de pruebas aislado (D-11) | **No disponible** (sin proyecto, credenciales ni red) | Protocolo real (§3) | **A** |
| Supabase de producción | Prohibido | — | Prohibido |
| Token de contenido de producción (`GITHUB_CONTENT_TOKEN`) | No disponible; uso no autorizado | Cuota y latencia reales | **A** |
| API de GitHub con la credencial de esta sesión | Disponible (`gh`) | Sólo consulta de la política de límites (`rate_limit`), sin consumo de cuota ni lectura masiva | E (acotado) |
| `meriadock-site` (rewrite `/academia` → despliegue de Vercel) | Copia local de sólo lectura (`12815be`); dominio institucional accesible por HTTPS | Revisión del rewrite; consultas anónimas de sólo lectura (GET) de páginas y recursos públicos, sin iniciar sesión ni enviar formularios | E (sólo lectura) |
| Despliegue de Vercel de Academia (`meriadock-academy-six.vercel.app`) | Host no permitido por la red | Sólo a través del dominio institucional | — |
| Correo (confirmación, recuperación) | No disponible | Protocolo real | **A** |

**Hallazgo previo (D-OP-01, gobierno del despliegue).** Consulta anónima de sólo lectura del 2026-12-18:
- `https://www.meriadock.org.mx/academia` sirve la portada transformada, con el vocabulario de la fase 03 y el sello institucional;
- la hoja de estilos servida (`f685ad8b5e511efd.css`) es **idéntica byte a byte** a la compilación local del `main` vigente.

`main` parece desplegarse en producción de forma automática a través del rewrite institucional. El cierre de las fases de implementación «no constituye autorización de puesta en producción», pero el código transformado ya es público. No se intervino en el despliegue; se somete a la dirección.

## 6. Condiciones para un dictamen positivo de la fase 06

Del mapa rector y de la instrucción:

1. Protocolo completo ejecutado sobre todas las pantallas en los 11 proyectos, con matriz de cumplimiento y evidencia gráfica.
2. Regresión completa en los 11 proyectos, con resultados documentados por separado: aprobadas, fallidas, omitidas, no ejecutadas, intermitentes, defectos, limitaciones y riesgos residuales. Una ejecución aislada no sustituye una batería fallida.
3. RG-26 resuelto o suficientemente caracterizado.
4. RG-24 medido (simulado) y con una estimación fundamentada; las mediciones reales, identificadas como pendientes si no se autorizan.
5. **Autenticación real, confirmación por correo, recuperación de contraseña y políticas RLS resueltas o comprobadas expresamente.** Es condición del mapa rector: la fase 06 no puede cerrarse positivamente sin ella. Depende de un entorno aislado (A).
6. Sin cambios atribuibles en Supabase (R-INT-07), en archivos protegidos (R-INT-06) ni en la fuente académica (R-FORM-15).

**Consecuencia:** sin el entorno aislado de Supabase, la fase 06 puede entregar toda la validación ejecutable y su informe, pero **no puede cumplir la condición 5**. El informe lo indicará como impedimento expreso.

## 7. Plan de ejecución

| Orden | Trabajo | Clase |
| --- | --- | --- |
| 1 | Investigación de RG-26: instrumentación de eventos, hidratación, red, autenticación y tiempos; aislada frente a batería y carga | E |
| 2 | Validación visual y funcional integral: barridos F-ID, F-NAV, F-DATA y F-A11Y y desbordamientos en todas las pantallas y los 11 proyectos; capturas por pantalla y dispositivo; matriz | E |
| 3 | Recorridos académicos de los 3 diplomados (48 sesiones), de punta a punta, con el simulador sirviendo la copia local de `diplomados`; separación entre cuentas ficticias | E |
| 4 | Consumo de GitHub y rendimiento: contador de solicitudes en el simulador de fuentes; caché fría y caliente; navegación ordinaria y repetida; concurrencia | E (simulado) / A (real) |
| 5 | Servicios reales: revisión de `e2e/servicio-real/`, del aislamiento y del protocolo; rewrite e integración bajo `/academia` (sólo lectura) | E (revisión) / A (ejecución) |
| 6 | Regresión completa, informe 12 y entrega EN_REVISION | E |
