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
