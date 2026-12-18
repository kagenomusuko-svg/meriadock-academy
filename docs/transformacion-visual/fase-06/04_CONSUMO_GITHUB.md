# Fase 06 — Consumo de la API de contenidos de GitHub (apartado VI, RG-24)

- **Instrucción:** apartado VI. Medir solicitudes, tiempos de respuesta y comportamiento de caché en cinco condiciones:
  - caché fría;
  - caché caliente;
  - navegación ordinaria;
  - navegación repetida;
  - usuarios concurrentes.

  Estimar el consumo por recorrido y la capacidad de operación, y distinguir las mediciones simuladas de las reales.
- **Naturaleza de las mediciones: todas SIMULADAS.**
  - No se usó el token de contenidos de producción ni se consultó api.github.com con él: no hay autorización expresa.
  - Las cifras de solicitudes son exactas para el código de `main`, porque cuentan las lecturas que la caché de datos de Next.js no resolvió.
  - Los tiempos son del servidor local, con una latencia de GitHub simulada de 150 ms. No son de Vercel ni de GitHub.
  - **Mediciones reales: ninguna. Pendientes de autorización** (§7).
- **Medios:**
  - `e2e/f06-consumo-github.spec.ts` (`CONSUMO=1`).
  - El registro del simulador `e2e/github-simulado.cjs` (`GITHUB_SIMULADO_REGISTRO`, `GITHUB_SIMULADO_LATENCIA`).
  - El registro de los 9 recorridos completos del apartado V (`03_RECORRIDOS_DIPLOMADOS.md`).
- **Código:** `main` en `95244ad`, sin optimizaciones. La instrucción prohíbe cambios de arquitectura sin dictamen.

## 1. Cómo lee la aplicación los contenidos

| Aspecto | Comportamiento (`src/lib/content/github.ts`) |
| --- | --- |
| Solicitud | `GET /repos/{repo}/contents/{ruta}?ref=main`, con `Authorization: Bearer GITHUB_CONTENT_TOKEN` si existe |
| Caché | `fetch` con `next: { revalidate: 300 }`: caché de datos de Next.js. Cada ruta se guarda 300 s. Después se sirve la copia vencida y se revalida en segundo plano |
| Página de sesión | `discoverResources`: lista el directorio de la sesión, lee **cada** Markdown para obtener su título (salvo las evaluaciones) y lista las subcarpetas. Las lecturas son **secuenciales** (`await` dentro de un `for`) |
| Página de recurso | Reutiliza las entradas ya leídas por la sesión |
| Programa | Lista la presentación y lee cada uno de sus documentos |
| Autoevaluación | Lee el archivo de la evaluación |
| Repositorio | `kagenomusuko-svg/diplomados` es **privado**: sin token, la API responde 404 y la aplicación muestra «No se pudo cargar el contenido académico». El límite anónimo de 60 solicitudes por hora no es aplicable: el token es imprescindible |

## 2. Escenarios medidos (simulados, escritorio-1440, latencia simulada de 150 ms)

**Arranque.** El servidor se reinició con la caché de datos vacía. Cada etapa registra:
- las solicitudes que llegaron al simulador, es decir, las que habrían llegado a GitHub;
- su duración.

| Etapa | Solicitudes | Duración |
| --- | --- | --- |
| Preparación: alta, catálogo, programa del diplomado 1 (caché fría) e inscripción | 13 | 5,4 s |
| **Caché fría, navegación ordinaria:** sesiones 1–3 del diplomado 1 con todos sus recursos y su autoevaluación (38 visitas) | **41** | 30,6 s |
| **Navegación repetida:** el mismo usuario y las mismas 38 visitas | **0** | 24,8 s |
| **Caché caliente:** otro usuario y las mismas 38 visitas | **0** | 24,7 s |
| **Concurrencia en caché fría:** 4 usuarios a la vez, sesión 1 del diplomado 2 con recursos y autoevaluación | **50** | 13,5 s |
| **Concurrencia en caché fría:** 8 usuarios a la vez, sesión 1 del diplomado 3 | **89** | 15,0 s |
| **Revalidación:** 1.ª pasada por las 38 visitas, pasados 300 s | **54** | 26,4 s |
| **Revalidación:** 2.ª pasada | **0** | 26,6 s |

Las altas e inscripciones de los usuarios concurrentes quedaron fuera de las etapas. El total del registro es 257 solicitudes, todas con estado 200.

### Solicitudes y tiempos por tipo de página

| Escenario | Página | Visitas | Solicitudes por visita | Mediana | p95 |
| --- | --- | --- | --- | --- | --- |
| Fría | Programa (12 documentos de presentación) | 1 | 13 | 2620 ms | — |
| Fría | Sesión | 3 | 12,7 (de 10 a 17 según la sesión) | 2652 ms | 2680 ms |
| Fría | Recurso, tras la sesión | 32 | 0 | 636 ms | 670 ms |
| Fría | Autoevaluación | 3 | 1 | 763 ms | 786 ms |
| Repetida y caliente | Sesión | 6 | 0 | 668–696 ms | 706 ms |
| Repetida y caliente | Recurso | 64 | 0 | 645–648 ms | 689 ms |
| Repetida y caliente | Autoevaluación | 6 | 0 | 649–663 ms | 689 ms |
| Concurrente, 4 usuarios | Sesión | 4 | — | 2864 ms | 2874 ms |
| Concurrente, 4 usuarios | Recurso | 40 | — | 966 ms | 1041 ms |
| Concurrente, 8 usuarios | Sesión | 8 | — | 3041 ms | 3078 ms |
| Concurrente, 8 usuarios | Recurso | 72 | — | 1182 ms | 1464 ms |
| Revalidación, 1.ª pasada | Sesión | 3 | 17 en promedio, en segundo plano | 698 ms | 710 ms |
| Revalidación, 1.ª pasada | Autoevaluación | 3 | 1, en segundo plano | 655 ms | 661 ms |

Los tiempos incluyen la carga completa en el navegador hasta la red en reposo, con unos 600 ms de base local. En la concurrencia, el recuento por visita no es separable porque las visitas son simultáneas; se da el total de la etapa.

## 3. Comportamiento observado

1. **Caché fría: lecturas en serie.**
   - La página de sesión hace unas 13 lecturas, una tras otra.
   - Con 150 ms simulados por lectura tarda 2,65 s, frente a 0,67 s en caliente.
   - El tiempo en frío crece linealmente con la latencia real de GitHub y con el número de archivos de la sesión.
2. **Caché caliente: consumo nulo.**
   - La navegación repetida y la de otro usuario no generan solicitudes mientras no venzan los 300 s.
   - La caché de datos es común a todos los usuarios del mismo servidor: el contenido no depende de la cuenta, y los datos personales vienen de Supabase, no de GitHub.
3. **Recursos.**
   - Leer una lectura, actividad o herramienta después de abrir su sesión no cuesta solicitudes.
   - Un acceso directo a un recurso sin pasar por la sesión no se midió por separado. Debería costar lo mismo que la sesión, porque la página de recurso descubre la sesión completa.
4. **Concurrencia en frío: sin agrupación.**
   - Varias personas que abren a la vez una sesión no cacheada provocan cada una sus propias lecturas.
   - 4 usuarios hicieron 50 solicitudes y 8 usuarios 89, frente a unas 13 de un usuario solo: cerca de 12,5 y 11 por usuario.
   - La misma ruta llegó a pedirse **8 veces**.
   - Es un efecto de estampida: el consumo y la latencia se multiplican al abrir una sesión a un grupo, por ejemplo al comenzar una clase.
5. **Revalidación de 300 s.**
   - Pasado el plazo, la primera visita sirve la copia vencida, sin coste de tiempo (698 ms), y dispara la relectura en segundo plano de las entradas que usa.
   - Esas relecturas se lanzan todas a la vez: se registraron en un intervalo de 3 ms.
   - La segunda pasada ya no consulta.
   - En la primera pasada se revalidaron también las 13 entradas de la presentación del programa. La página de sesión no las lee. El momento (130 ms después de la sesión) es compatible con la precarga del enlace «Volver al programa». No se instrumentó el enrutador para confirmarlo: la causa queda como **hipótesis**.
6. **Fallo de cuota (no medido).**
   - Si GitHub rechaza una lectura (403 o 429), `githubRequest` lanza un error y la sesión muestra el estado «No se pudo cargar el contenido académico», con «Reintentar».
   - No se comprobó si la caché conserva la copia vencida cuando la revalidación falla. Depende de la plataforma de producción.

## 4. Consumo por recorrido

| Recorrido | Solicitudes | Origen |
| --- | --- | --- |
| Diplomado completo, una persona, caché fría: programa, 16 sesiones, todos los recursos y autoevaluaciones | **214 a 230** según el diplomado (662 entre los tres) | Rutas distintas del registro de los recorridos del apartado V (simulado) |
| El mismo recorrido en caché caliente, dentro de los 300 s | **0** | Medido (simulado) |
| Una sesión en caché fría | 10 a 17, más 1 si se abre la autoevaluación | Medido (simulado) |
| Programa en caché fría | 1 + documentos de la presentación: 13 en autodeterminacion-causal, 5 en los otros dos | Medido (simulado) |
| Cotejo editorial completo (`scripts/cotejo-de-fuentes.mjs`, sin caché) | 1182 | Informe 11, §6 |
| 9 recorridos completos simultáneos (3 personas por diplomado, a velocidad de máquina, unos 22 min) | 1271 en total; 662 rutas distintas, repetidas hasta 4 veces por las revalidaciones; **máximo de 500 en 5 min** | Registro del apartado V (simulado) |

## 5. Estimación de la capacidad de operación (modelo, no medición)

**Modelo.** Una vez caliente la caché, el consumo depende del **contenido distinto en uso**, no del número de usuarios.
- Cada entrada usada en un intervalo de 300 s cuesta como máximo una lectura por intervalo: 12 por hora.
- A eso se suman las estampidas en frío: hasta N lecturas por entrada si N personas la abren a la vez sin caché.

| Situación | Estimación de solicitudes por hora |
| --- | --- |
| Una sesión en uso continuo, con cualquier número de personas | unas 13 × 12 ≈ **160**, más unas 160 de la presentación si se visita el programa |
| Un diplomado entero en uso continuo (230 entradas) | ≈ **2800** |
| Los tres diplomados en uso continuo (662 entradas) | ≈ **7900** |
| Apertura simultánea de una sesión no cacheada a un grupo de N personas | hasta 13 × N en ese instante (medido: 89 con N = 8) |
| Ritmo intensivo medido: 9 recorridos automáticos | 500 en 5 min, equivalente a ≈ 6000 por hora |

**Límites documentados de GitHub para la API REST** (documentación pública de GitHub; no verificados contra la cuenta de producción):

| Credencial | Límite |
| --- | --- |
| Sin token | 60 por hora y por IP. No aplicable: el repositorio es privado |
| Token personal | 5000 por hora |
| Token de instalación de una GitHub App | Entre 5000 y 12 500 por hora; 15 000 en Enterprise Cloud |
| Límites secundarios | Concurrencia y ritmo por minuto |

**Contraste con los límites:**
- Con un token personal de 5000 por hora, el uso continuo de los tres diplomados (≈ 7900) o un ritmo como el de los recorridos automáticos (≈ 6000) **excedería la cuota**.
- Un uso moderado (unas pocas sesiones activas a la vez) queda muy por debajo.
- El margen real depende de cuatro incógnitas (§7):
  - el tipo de token de producción, y si existe;
  - si la caché de datos de la plataforma es compartida entre instancias y regiones (si no lo es, el consumo se multiplica por instancia);
  - si sobrevive a los despliegues (D-OP-01: cada commit en `main` despliega);
  - la latencia real.

**Cuenta del proxy de esta sesión.** La cuenta de GitHub del proxy de pruebas reporta 15 000 por hora. **No es representativa** de la producción y no se usó para medir.

## 6. Conclusión técnica

- **RG-24 queda caracterizado con mediciones simuladas.**
- **El consumo no crece con el número de usuarios en caché caliente.** Sí crece:
  - con el contenido distinto en uso;
  - en las aperturas simultáneas en frío, sin agrupación.
- **El riesgo de agotar la cuota es real.**
  - Con un token personal, el uso amplio y simultáneo de los tres diplomados excedería la cuota.
  - La latencia en frío de las páginas de sesión crece linealmente con el número de archivos, por las lecturas secuenciales.
- **Mitigaciones posibles** (todas requieren dictamen de dirección; ninguna se aplicó):
  - lecturas en paralelo en `discoverResources`;
  - índice de títulos precalculado;
  - un plazo de revalidación mayor o revalidación bajo demanda;
  - un token de GitHub App;
  - agrupar las solicitudes concurrentes.

## 7. Mediciones reales pendientes (requieren autorización)

| Id | Medición | Dependencia |
| --- | --- | --- |
| RG-24-R1 | Tipo, presencia y cuota del token `GITHUB_CONTENT_TOKEN` de producción. Lectura de `x-ratelimit-*` en una solicitud | Dirección: acceso de sólo lectura a la configuración o una consulta autorizada con el token |
| RG-24-R2 | Latencia real de la API de contenidos desde la región de despliegue | Entorno de validación aislado con token (DR-01, `05_SERVICIOS_REALES.md`) |
| RG-24-R3 | Comportamiento de la caché de datos de la plataforma: alcance entre instancias, persistencia entre despliegues, conducta ante un fallo de revalidación | Entorno de validación aislado |
| RG-24-R4 | Repetición de §2 contra GitHub real, con una copia aislada y sin producción | R1 a R3 |

## 8. Reproducción

1. Servidores con la caché vacía:
   - simulador de Supabase con `MOCK_DIPLOMADOS_COTEJO=<cotejo.json>`;
   - `next start` con `NODE_OPTIONS=--require e2e/github-simulado.cjs`, `GITHUB_SIMULADO_DIPLOMADOS=<copia>`, `GITHUB_SIMULADO_REGISTRO=<registro.jsonl>` y `GITHUB_SIMULADO_LATENCIA=150`;
   - borrar `.next/cache/fetch-cache` antes de arrancar.
2. Prueba:
   ```bash
   CONSUMO=1 GITHUB_SIMULADO_REGISTRO=<registro.jsonl> MOCK_DIPLOMADOS_COTEJO=<cotejo.json> CONSUMO_DIR=<dir> E2E_SKIP_BUILD=1 npx playwright test e2e/f06-consumo-github.spec.ts --project=escritorio-1440 --trace off
   ```
   La prueba dura unos 8,5 min e incluye la pausa de 305 s que reproduce el plazo de revalidación.
