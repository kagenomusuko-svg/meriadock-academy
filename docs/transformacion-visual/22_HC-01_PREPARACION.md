# HC-01 — Preparación del hito final (restitución de la configuración de Vercel)

- **Fecha:** 2026-12-20.
- **Estado de HC-01:** **CUMPLIDO** (2026-12-21, D-55); acta en el documento 23. Este documento lo preparó; cada componente requirió la autorización expresa de la dirección (D-30).
- **Situación de partida:**
  - fase 06 CERRADA_POSITIVA (D-38);
  - fase 07 ABIERTA, con F07-01 a F07-05 aprobados y **en producción** desde el 2026-12-20 (D-50);
  - `autoAssignCustomDomains: false` desde D-29 (RG-30).

## 1. Consecuencia operativa de la restitución

Con `autoAssignCustomDomains: true`, **cada push a `main` se publica en producción** sin promoción (RG-27). Eso incluye los documentales, que crean su propio despliegue. Desde el componente 4:
- el equipo sólo hará push de la documentación de HC-01;
- cualquier cambio posterior del código llegará al público al publicarse, así que necesitará el modelo de trabajo que la dirección determine (§2, decisión B).

## 2. Decisiones que corresponden a la dirección

| # | Decisión | Propuesta del equipo |
| --- | --- | --- |
| **A** | **Versión definitiva** (componente 1) | La que está en producción: `e7e5c60`, `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`. Fase 06 con sus ampliaciones y F07-01 a F07-05. Regresión completa: 3850 pruebas, 0 fallidas. Comprobación de producción: 10/10. Los commits posteriores son sólo documentación |
| **B** | **Fase 07 ante el cierre** | Cerrarla con F07-01 a F07-05 y trasladar las candidatas no abiertas (proyectos de investigación, laboratorios, FD-04 y FD-05) fuera del programa. Tras HC-01 no hay separación entre publicación y producción, y todas ellas exigen migraciones o infraestructura |
| **C** | **O-1** (token de contenidos y `publicaciones`) | Resolverla antes del componente 1, con una de las dos observaciones del documento 21, §7.2. Si falta el acceso, la Biblioteca falla de forma controlada; decidir antes si la versión definitiva se aprueba así |
| **D** | **Pendientes complementarios** (documento 15, §3) | Que no condicionen HC-01, como ya se estableció. Pasan a seguimiento: CV-CERT-01 (espera Q1 y Q2), RG-24-R, RG-06 (dispositivos físicos), comprobación humana de D-24 y 8c-L (aceptada, D-36). INC-01 está resuelta: en producción desde D-50 |

## 3. Componentes y cómo se acreditan

| # | Componente | Quién | Ejecución | Evidencia |
| --- | --- | --- | --- | --- |
| 1 | Aprobación de la versión definitiva | Dirección | Dictamen sobre la decisión A | Decisión registrada |
| 2 | Promoción deliberada | Operador (ya ejecutada) | Si se aprueba `e7e5c60`, la promoción de D-50 es la del despliegue aprobado y no hay que repetirla | D-50 |
| 3 | Verificación de Academia y de su integración institucional | Equipo y operador | **Equipo:** `scripts/comprobacion-produccion-f07.mjs` (10/10) y `scripts/huella-produccion.mjs` a través del rewrite `www.meriadock.org.mx/academia`. **Operador, sólo lectura:** lista completa de dominios asignados y despliegue al que apunta cada uno. D-29 registró cinco dominios y D-50 cita tres; la lista completa lo concilia | Resultados en el acta |
| 4 | Restitución de `autoAssignCustomDomains: true` | Operador | Sólo ese ajuste, en el proyecto `prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv`. Sin variables, dominios ni otros ajustes | Hora y confirmación del operador |
| 5 | Verificación de la configuración restituida | Operador y equipo | **(a) Operador:** el valor persistido, en el panel o en una lectura de la API del proyecto. **(b) Equipo:** push del borrador del acta (sólo documentación). El despliegue que crea debe asignarse solo: el `buildId` servido cambia y los recursos (CSS) no, porque el código no cambia; comprobación 10/10 | (a) valor leído; (b) huella antes y después |
| 6 | Acta de cierre | Equipo, y dirección para el cierre | Documento con el despliegue promovido, las huellas, el valor restituido y su verificación, el estado final de los dominios y la declaración de cierre del programa | Acta y dictamen de la dirección |

**Si el componente 5 (b) falla** (el `buildId` no cambia en unos 15 minutos), la restitución no es efectiva. Se informa y no se cierra. **Si el despliegue automático presenta una incidencia,** el operador puede volver a promover `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`.

## 4. Huella de producción antes de HC-01

Tomada el 2026-12-20 a las 09:39 UTC, a través de `www.meriadock.org.mx/academia`, con `scripts/huella-produccion.mjs`:

| Elemento | Valor |
| --- | --- |
| `buildId` | `REgulPFB8LcFfSopuave2` |
| Hoja de estilos | `d84ecae04256c22d.css`, idéntica a la compilación local de `main` |
| Fragmento `layout` | `7d667ec5a75b56e2`. No es comparable con la compilación local: incorpora las variables públicas del entorno |
| Comprobación funcional | 10/10 (documento 21, §7.1) |
| Despliegue (operador, D-50) | `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`, de `e7e5c60` |

## 5. Secuencia propuesta

1. Dirección: decisiones A a D, con O-1 resuelta o aceptada.
2. Componentes 1 y 2: dictamen de la versión definitiva; la promoción de D-50 sirve.
3. Componente 3: verificación del equipo y lista de dominios del operador.
4. Componente 4: el operador restituye el ajuste. Autorización expresa.
5. Componente 5: lectura del valor por el operador; push del borrador del acta y cambio de `buildId`.
6. Componente 6: acta definitiva y dictamen de cierre.

## 6. Ejecución

### 6.1. Decisiones (D-51, 2026-12-20)

La dirección aprobó las propuestas A a D (§2). La fase 07 queda CERRADA_POSITIVA.

| Componente | Estado |
| --- | --- |
| 1. Versión definitiva | **Cumplido** (D-54): `e7e5c60`. O-1 deja de bloquear y pasa a seguimiento posterior, abierta (documento 21, §7.4 y §7.5) |
| 2. Promoción deliberada | **Acreditado** por D-50 |
| 3. Verificación de Academia e integración | **Cumplido** (§6.2 y §6.4) |
| 4. Restitución | **Cumplido**: el operador la ejecutó a las 2026-12-21T16:02:48.214Z (documento 23, §3) |
| 5. Verificación de la restitución | **Cumplido** funcionalmente: los cuatro dominios se asignaron solos a `dpl_2DP7TPGACeBQsqA99dbH3B5Wonkq`. La lectura directa (a) no se pudo acreditar (documento 23, §4) |
| 6. Acta de cierre | **Cumplido**: dictamen favorable (D-55, documento 23) |

### 6.2. Componente 3: verificación del equipo (2026-12-20, 09:41 UTC)

A través del rewrite `www.meriadock.org.mx/academia`, anónima y sólo con lectura:
- **Comprobación funcional:** `scripts/comprobacion-produccion-f07.mjs`, **10/10**.
- **Huella:** `buildId` `REgulPFB8LcFfSopuave2`, la misma de §4; hoja de estilos `d84ecae04256c22d.css`. El push del documento 22 (`ad9bab8`) no la cambió, lo que confirma que la asignación automática sigue desactivada.
- **Integración institucional:**
  - `/academia` responde 200;
  - la portada del sitio (`/home`) enlaza con `/academia`;
  - los enlaces de Academia al sitio responden 200: portada, aviso de privacidad, transparencia, «Queremos escucharte» y sello.

### 6.3. Pendiente del operador (sólo lectura)

1. **O-1:** confirmar si el token configurado como `GITHUB_CONTENT_TOKEN` en Vercel tiene lectura de contenidos sobre `kagenomusuko-svg/publicaciones` (documento 21, §7.2). La alternativa es abrir la Biblioteca con una cuenta real.
2. **Componente 3:** lista completa de los dominios asignados al proyecto y el despliegue al que apunta cada uno.

### 6.4. Componente 3: comprobación del operador (2026-12-20, sólo lectura)

Proyecto `prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv`, con cinco alias, todos suyos según la consulta individual de cada uno:

| Alias | Apunta a |
| --- | --- |
| `meriadock-academy-six.vercel.app` | `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte` (D-50) |
| `academia.meriadock.org.mx` | `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte` |
| `www.academia.meriadock.org.mx` | `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte` |
| `meriadock-academy-hilario-olveras-projects.vercel.app` | `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte` |
| `meriadock-academy-git-main-hilario-olveras-projects.vercel.app` | `dpl_9G4Fkkm2Vu6VLZRT6KDJCVdbZfQX`, la última compilación (READY) |

- **Conciliación:** son los cinco dominios de D-29. D-50 citaba sólo tres.
- **El quinto** es el alias de rama de Vercel: sigue siempre a la última compilación de `main`, también con la asignación automática desactivada. No es un dominio productivo y el ajuste de HC-01 no lo cambia.
- **Los cuatro productivos** sirven la versión aprobada.

**Componente 3: cumplido.** Verificación del equipo (§6.2) y del operador.

**Comprobación de la dirección.** Con su cuenta habitual: inicio de sesión correcto y acceso a Prometeo correcto tras la promoción (evidencia para D-24). La Biblioteca no recupera el catálogo: O-1 sigue abierta (documento 21, §7.3). El componente 1 espera su resolución (decisión C). El componente 4 no se ha ejecutado.

### 6.5. Componentes 4 y 5: autorización e instrucciones (D-54, 2026-12-21)

**Huella inmediatamente anterior** (2026-12-21, 15:49 UTC, a través de `www.meriadock.org.mx/academia`):
- `buildId` `REgulPFB8LcFfSopuave2`; hoja de estilos `d84ecae04256c22d.css`; comprobación funcional **10/10**.
- Es la misma huella de §4, pese a los cuatro push documentales posteriores. La asignación automática sigue desactivada.
- Desde `e7e5c60`, el código de la aplicación no ha cambiado: el único archivo fuera de `docs/` es `scripts/huella-produccion.mjs`, que no forma parte de la compilación. El primer despliegue automático servirá, por tanto, la misma aplicación aprobada.

**Instrucciones al operador.**

Componente 4, la restitución:
1. Antes de empezar, que no haya ningún push a `main` en curso. El equipo no hará ninguno hasta recibir la confirmación del paso 4.
2. En el proyecto `prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv` (Academia), y sólo en él, cambiar **únicamente** `autoAssignCustomDomains` a `true`. En el panel es el ajuste que asigna automáticamente los dominios de producción a los nuevos despliegues de producción. Por API: `PATCH /v9/projects/prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv` con el cuerpo `{"autoAssignCustomDomains": true}`.
3. No modificar variables de entorno, dominios, alias, el token de contenidos, otros ajustes ni otros proyectos. No promover ni volver a desplegar nada.
4. Comunicar la hora del cambio en UTC.

Componente 5 (a), la lectura del valor persistido:

5. Volver a leer la configuración del proyecto, en el panel o con `GET /v9/projects/prj_K6kzmA0vPYJod7LUFVsmXC1E5Vkv`, y comunicar el valor de `autoAssignCustomDomains`. No se piden tokens ni valores de variables.

**Componente 5 (b), lo que hará después el equipo:**
1. Push del borrador del acta de cierre. Es sólo documentación: crea el primer despliegue de producción con la asignación automática restituida.
2. En unos 15 minutos, a través de `www.meriadock.org.mx/academia`, el `buildId` debe cambiar respecto a `REgulPFB8LcFfSopuave2`, y la hoja de estilos seguir siendo `d84ecae04256c22d.css`.
3. Repetir la comprobación funcional, con resultado 10/10.
4. Pedir al operador, en sólo lectura, el despliegue al que apuntan después los cuatro dominios productivos.

**Si falla.** Si el `buildId` no cambia, la restitución no es efectiva: se informa y no se cierra. Si el despliegue automático presenta una incidencia, el operador puede volver a promover `dpl_Fgyko3USQ4ZFkDWEdGrwBSDdGyte`.

**Desde el componente 4,** cada push a `main` se publica en producción (§1). Hasta el acta, el equipo sólo hará push de la documentación de HC-01.

