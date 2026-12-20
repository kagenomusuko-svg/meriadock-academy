# Fase 07 — Consultas Q5 a Q7 y promoción de F07-01 a F07-05

- **Fecha:** 2026-12-20.
- **Objeto:** reunir en una sola operación de sólo lectura las consultas pendientes de F07-02 (Q5), F07-04 (Q6) y F07-05 (Q7), y ordenar la promoción de los cinco incrementos aprobados.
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
| **Q5** o **Q7**: las políticas no permiten escribir | La administración informa el error y no escribe. Ampliar las políticas sería una migración: **corresponde a la dirección** (RG-33, RG-35) |

Cualquier ajuste se valida con las especificaciones del incremento y la regresión completa antes de promover.

## 3. Promoción

**Hecho relevante.** Un despliegue contiene todo `main`, y `main` ya contiene los cinco incrementos. La promoción O-2, autorizada sólo para F07-01, **ya no puede hacerse por separado**: promover cualquier despliegue actual lleva también F07-02 a F07-05. Por eso las tres consultas deben preceder a cualquier promoción.

**Secuencia propuesta:**
1. Q5 a Q7 (§1) y, si procede, los ajustes (§2), validados.
2. O-1: comprobar si el token de contenidos de producción lee `kagenomusuko-svg/publicaciones` (informe 16). Sin acceso, la Biblioteca informa «No se pudo consultar la biblioteca» sin afectar a lo demás. Ampliar el token requiere autorización específica.
3. **Una sola promoción deliberada** del despliegue del último commit de `main`, con F07-01 a F07-05. **Requiere autorización expresa de la dirección**, que sustituye a O-2 y a las promociones pendientes de F07-02 a F07-05.
4. Comprobación en producción por el equipo, no destructiva y sin sesión:
   - preguntas frecuentes (F07-03);
   - modalidades y costos en el catálogo (F07-04);
   - redirección sin sesión de la Biblioteca y de las páginas de administración (F07-01, F07-02 y F07-05).

   Lo que exige sesión (lectura de un PDF, concesiones, acceso a Prometeo) necesita una cuenta real autorizada por la dirección (D-11).
5. HC-01 sigue siendo el último hito.
