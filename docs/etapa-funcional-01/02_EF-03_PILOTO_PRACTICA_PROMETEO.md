# EF-03 — Piloto de práctica guiada con Prometeo

- **Fecha:** 2026-12-21.
- **Estado:** **APROBADA** (D-58, 2026-12-22). Implementación **latente** en producción: el interruptor `ACADEMIA_PROMETEO_DIDACTICO` **no** está definido y la activación requiere autorización expresa (§6).
- **Autorización:** D-57 (opción A del estudio EF-02; acceso por concesión individual; piloto en *Autodeterminación causal*). Modelo M-1 (D-56).
- **Sin cambios** en Supabase, Prometeo, `diplomados`, credenciales, permisos ni el sitio institucional. Sin migraciones ni datos nuevos.

## 1. Qué hace

| Situación | Comportamiento |
| --- | --- |
| **Interruptor desactivado** (producción) | Los archivos de práctica no se descubren ni como recurso ni como contenido. Su dirección responde «No encontramos este recurso». Academia se comporta exactamente como antes. Hoy `diplomados` no contiene ningún archivo con la marca de práctica |
| Interruptor activado: sesión | Nuevo grupo **«Práctica con Prometeo»**, después de *Actividades* y antes de *Trabajo privado*, con su ícono y su etiqueta. El recorrido secuencial pasa por él |
| Interruptor activado: práctica, con acceso a Prometeo | Aviso «Práctica con Prometeo»: el cálculo se hace en Prometeo con la misma cuenta, y lo que se haga allí **no se envía a Academia ni se califica**. Botón **«Abrir Prometeo»** a `/tecnologia/Prometeo` |
| Ídem, sin acceso (G-3) | La práctica se estudia igual. Se indica cómo solicitar el acceso, por correo a la dirección institucional, como en el resumen (F07-05) |
| Ídem, si falla la lectura del acceso | Aviso de que no se pudo comprobar el acceso. Nunca se presenta como «sin acceso» (O-03-04) |
| Solución comentada | Se separa del resto y se muestra **plegada** («Mostrar la solución comentada», con la indicación de consultarla después del propio intento). Funciona sin JavaScript |

## 2. Convención de autoría

- **Archivo:** un Markdown de la sesión cuyo nombre contiene `Practica_Prometeo`, por ejemplo `09_Practica_Prometeo_1_Titulo.md`.
- **Plantilla:** `plantillas/NN_Practica_Prometeo_N_Titulo.md`.
- **Encabezado:** `## Práctica N · Título`. El prefijo «Práctica N ·» se retira al presentarla, como en las actividades.
- **Solución comentada:** **última** sección, con el encabezado `## Solución comentada`.
- **Contenido:** casos didácticos, sin datos de personas reales. La solución es formativa; no se usa la línea `**Respuesta correcta:**` de las autoevaluaciones (`AGENTS.md`).
- **Fuera del piloto:**
  - **registro inicial** para importar en el constructor (`prometeo-registro-1`): pendiente de G-2;
  - entrega o recálculo de resultados: opción B;
  - efecto en la acreditación: la práctica no es requisito ni deja registro.

La convención se añade a `docs/CONVENCIONES_DE_PRESENTACION_DE_CURSOS.md`, §8 bis.

## 3. Implementación

| Archivo | Cambio |
| --- | --- |
| `src/lib/practica/contrato.ts` | Interruptor (lectura de servidor en cada petición), marca del archivo y separación de la solución |
| `src/lib/content/github.ts` | Tipo `practice` y grupo «Práctica con Prometeo». Las prácticas se filtran antes de leer sus títulos si el interruptor está desactivado, así que no hay lecturas nuevas a GitHub |
| `src/lib/formation/presentacion.ts` | Etiqueta, grupo en el orden de la sesión, prefijo organizativo y limpieza del encabezado |
| `src/components/formation/PracticaConPrometeo.tsx` | Aviso de acceso, con sus tres estados, y solución plegada |
| `src/components/formation/ResourceTile.tsx`, página de la sesión y página del recurso | Ícono y tinte del tipo, ancla del grupo, y lectura del acceso propio con `leerMiAccesoAPrometeo` (F07-05) sólo en las prácticas |
| `playwright.config.ts` | Segundo servidor de pruebas (puerto 3101), con la misma compilación y el interruptor activado |
| `e2e/ef03-practica-prometeo.spec.ts` y práctica ficticia en `e2e/contenido-simulado/` | Pruebas en las dos posiciones |

## 4. Verificación

- **Tipos:** `tsc` sin errores.
- **EF-03**, en los 11 proyectos: **66/66**. Cubre:
  - el contrato: marca del archivo y separación de la solución;
  - interruptor desactivado: la sesión sin práctica y su dirección inexistente;
  - interruptor activado, con acceso, sin acceso y en el recorrido secuencial;
  - axe WCAG 2.1 AA y ausencia de desbordamiento horizontal, también con la solución desplegada.
- **Regresión completa**, con el interruptor desactivado: 0 fallidas (§5).

## 5. Regresión completa

El 2026-12-21, con el interruptor desactivado en el servidor general: **3916 pruebas: 2799 superadas, 0 fallidas y 1117 omitidas por diseño** (38,1 min).

La línea base era de 3850 pruebas, con 2733 superadas. Las 66 nuevas son las de EF-03: ninguna prueba anterior cambió de resultado.

## 6. Activación (no solicitada todavía)

1. La dirección o su autor añaden a `diplomados`, en una sesión de *Autodeterminación causal*, las prácticas escritas con la plantilla. Con el interruptor desactivado no se ven.
2. La dirección concede el acceso a Prometeo a quienes participen en el piloto, desde Academia (F07-05).
3. Con autorización de la dirección, el operador define `ACADEMIA_PROMETEO_DIDACTICO=1` en producción y vuelve a desplegar.
4. El equipo comprueba la sesión y las prácticas en producción.

**Reversión:** retirar la variable y volver a desplegar.
