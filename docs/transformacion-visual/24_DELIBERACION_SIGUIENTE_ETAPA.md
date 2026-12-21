# Siguiente etapa de desarrollo funcional de Academia — preparación de la deliberación

- **Fecha:** 2026-12-21.
- **Estado:** **RESUELTA** (2026-12-21, D-56): M-1; pendientes y estudio de D-52; estudio autorizado; nuevo mapa rector en `../etapa-funcional-01/00_MAPA_RECTOR.md`.
- **Fuentes:**
  - mapa rector: horizonte y candidatos posteriores;
  - documento 15, §3 y §4: pendientes y candidatas;
  - documento 20, §2: inventario de Prometeo;
  - D-51 a D-54.

## 1. Condición previa: el modelo de trabajo

Tras HC-01 **no hay separación entre `main` y producción**: cada push se publica (RG-27). Durante el programa, esa separación la daba `autoAssignCustomDomains: false` (D-29). Antes de elegir el alcance, la dirección debe fijar cómo llegará el trabajo nuevo al público.

| Opción | Cómo funciona | A favor | En contra |
| --- | --- | --- | --- |
| **M-1. Desarrollo latente con interruptor** | El código nuevo llega a `main`, pero queda inactivo en producción tras una variable de servidor. El precedente es `ACADEMIA_SISTEMA_VISUAL`, con la que `/sistema-visual` responde 404 sin ella. La activación la hace el operador, con autorización, al definir la variable y redesplegar | Sin tocar Vercel ni las ramas; cada incremento se activa por separado y se desactiva igual | El código inactivo se publica. Exige que el interruptor sea completo (rutas, enlaces, consultas) y probado en las dos posiciones |
| M-2. Separación temporal, como en D-29 | El operador vuelve a poner `autoAssignCustomDomains: false` durante la etapa, y se cierra con un hito de restitución como HC-01 | Probado en este programa: la publicación es una promoción deliberada | Repite la carga de HC-01 y altera la configuración original mientras dura la etapa |
| M-3. Rama de desarrollo con despliegues de vista previa | El trabajo se hace fuera de `main` y se fusiona al aprobarse | Es el uso habitual de Vercel | Contradice la regla vigente de trabajar sólo en `main`; exige decidir qué base de datos usan las vistas previas |

**Propuesta del equipo: M-1** para incrementos sin migraciones. **M-2** si la etapa incluye migraciones o cambios transversales. Las migraciones de Supabase siguen requiriendo autorización específica y las ejecuta el operador.

## 2. Candidatos

### 2.1. Pendientes en seguimiento (sin desarrollo)

| Id | Lo que falta | Quién | Esfuerzo |
| --- | --- | --- | --- |
| O-1 / RG-32 | Ejecutar la ampliación ya autorizada (D-53) y comprobar la Biblioteca | Operador, y la dirección comprueba | Mínimo |
| CV-CERT-01 | Resultados de Q1 y Q2. Los scripts están preparados | Operador (sólo lectura), luego el equipo | Bajo |
| RG-24-R | Medir el consumo de GitHub con el token real | Equipo, con autorización | Bajo |
| RG-06 | Validar en dispositivos físicos | Dirección o personas usuarias | Bajo |
| 8c-L | Recuperación de contraseña con un enlace real | En el primer uso real | — |

### 2.2. Desarrollo funcional

| Candidato | Lo que ya existe | ¿Migraciones? | Dependencias | Preparación |
| --- | --- | --- | --- | --- |
| **D-52. Entorno didáctico de Prometeo** (ejercicios de metrología causal) | Acceso por `prometeo_access`, presentado y administrado en Academia (F07-05). Motor protegido en su propia isla (`/tecnologia/Prometeo`, `POST /api/calcular` con sesión). No hay tablas de casos ni de resultados | Probablemente sí: ejercicios, intentos y resultados | **Plan rector de Prometeo** (fase 4 en curso; integración institucional en la fase 12) y su repositorio fuente, fuera del alcance actual. No duplicar ni exponer el motor (documento 20, §2). Contenido didáctico real | Baja: requiere primero un estudio de viabilidad |
| Accesos institucionales | `source_type = 'institutional'` admitido por `course_access_grants` (Q5); concesiones individuales en F07-02 | Probablemente sí: entidad institución y pertenencias | Definir qué es una institución y quién la administra | Media |
| Biblioteca: progreso de lectura y marcadores | Biblioteca y lector (F07-01) | Sí | Depende de O-1 para funcionar en producción | Media |
| Cobro en línea de programas de pago | Precio y modalidad (F07-04), sin cobro | Sí | Proveedor de pagos, contrato y régimen fiscal: infraestructura nueva | Baja |
| Proyectos de investigación | Subsistema de revisores, fuera de Academia | Sí | Modelo de datos propio | Baja |
| Laboratorios de simulación y herramientas profesionales | — | Sí | Infraestructura y licencias | Baja |
| FD-04 (agenda y sesiones con fecha) y FD-05 (convocatorias) | — | Sí | Contenido y calendario reales | Baja |

## 3. Propuesta del equipo para la deliberación

1. **Decidir el modelo de trabajo** (§1).
2. **Cerrar los pendientes de bajo esfuerzo** (§2.1) en paralelo: O-1, ya autorizada, y Q1 y Q2 para CV-CERT-01. No requieren desarrollo.
3. **D-52 como candidato principal, empezando por un estudio de viabilidad.** Sería lectura y análisis, sin código. El estudio debe precisar:
   - qué ofrece la isla de Prometeo para ejercicios: interfaz, sesión, límites;
   - qué permite su plan rector y en qué fase;
   - qué datos harían falta y si exigen migraciones;
   - qué contenido didáctico existe;
   - opciones de integración que no dupliquen ni expongan el motor.

   Necesita acceso de lectura al repositorio de Prometeo y a su plan rector (`ecosistema-meriadock`), sin modificarlos.
4. Diferir los candidatos de preparación baja que exigen infraestructura nueva: cobro, laboratorios y herramientas.

## 4. Decisiones que corresponden a la dirección

| # | Decisión |
| --- | --- |
| E-1 | Modelo de trabajo de la etapa (M-1, M-2 o M-3) |
| E-2 | Alcance: qué candidatos entran y en qué orden |
| E-3 | Para D-52: autorizar o no el estudio de viabilidad, con acceso de lectura al repositorio y al plan rector de Prometeo |
| E-4 | Marco documental: un nuevo mapa rector para la etapa, o una ampliación del actual |
