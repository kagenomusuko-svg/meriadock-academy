# Fase 07 — F07-02: accesos institucionales (concesiones individuales)

- **Fecha:** 2026-12-19.
- **Estado:** **APROBADA** (D-43). Q5 recibido el 2026-12-20: el contrato se ajustó a la base real en `7fa7e32` (permiso `formation.manage_access` y origen `admin`; documento 21, §5). Pendiente la promoción conjunta (D-49).
- **Autorización:** D-41 (siguiente incremento de la fase 07) y D-42 (alcance y quién concede).
- **Commits:** `299d344` (implementación) y el commit documental de esta entrega, en `main`. **No está en producción**: sin promoción deliberada, el despliegue queda sin asignar.
- **Condición previa a la promoción:** la consulta de sólo lectura **Q5** (§6) y, si su resultado lo exige, el ajuste del contrato en un solo archivo (§3.2).
- **Restricciones cumplidas:**
  - sin migraciones ni cambios en Supabase; ningún registro real escrito;
  - sin cambios en credenciales, permisos, roles ni políticas;
  - sin infraestructura nueva; CSP sin cambios;
  - sin cambios en Prometeo ni en el sitio institucional;
  - sólo `main`.

## 1. Decisiones de la dirección (D-42)

| Decisión | Resolución |
| --- | --- |
| Alcance | **Concesiones individuales**: conceder, fijar la vigencia y revocar el acceso de una persona a un programa no abierto; el titular ve su autorización en Formación. Sobre la tabla existente, sin migraciones |
| Quién concede | **Quien ya tenga el permiso que exigen las políticas vigentes** de `course_access_grants`. Sin cambios en roles ni permisos |

## 2. Inventario de la base real

**Método.** Consulta anónima a PostgREST, sin datos y sin escrituras (2026-12-19):
- con `select=<columna>&limit=0`, la base responde `42501` (permiso denegado) si la columna existe y `42703` si no existe; no devuelve filas;
- una tabla inexistente responde `PGRST205`;
- la descripción completa del esquema (`/rest/v1/`) exige la clave secreta, de la que el equipo no dispone; por eso las políticas y las funciones se piden con Q5.

| Elemento | Hallazgo |
| --- | --- |
| `public.course_access_grants` | Existe. Columnas: `id`, `user_id`, `course_id`, `status`, `granted_at`, `expires_at`, `revoked_at`, `created_at`, `updated_at`. No se hallaron columnas de autoría (`granted_by`, `created_by`…), motivo ni origen. Lectura anónima denegada |
| `status` | Texto (un filtro con un valor arbitrario no provoca error de tipo enumerado). Valores admitidos: **sin confirmar** |
| Tablas de instituciones o grupos (`institutions`, `organizations`, `groups`, `cohorts`, miembros…), invitaciones, códigos de acceso, pagos, pedidos o licencias | **No existen**. El acceso por institución requeriría tablas nuevas (fuera de este incremento, D-42) |
| `public.scopes` y `public.role_assignments` | Existen (`scope_type`, `code`, `metadata`; asignaciones de rol con `scope_id`). Base posible para un incremento institucional futuro |
| `start_course` | Decide el acceso con `access_mode` y la concesión (documentación del alta de cursos, §13). La interfaz no lo sustituye |

## 3. Diseño de datos

### 3.1. Operaciones (sin migraciones)

| Operación | Quién | Escritura |
| --- | --- | --- |
| Listar las concesiones | Titular del permiso | `select` de todas las filas |
| Conceder | Titular del permiso | `insert` con `status` vigente, `granted_at` y `expires_at` opcional. Si ya existe una fila para esa persona y ese programa, se **actualiza** (no se duplica) |
| Revocar | Titular del permiso | `update` de `status` y `revoked_at` |
| Ver la propia autorización | Cada persona | `select` de sus filas |

- **Confirmación de cada escritura:** se pide la fila resultante. Una respuesta sin fila (por ejemplo, una política que filtra en silencio) se presenta como **operación no confirmada**, nunca como hecha.
- **Vigencia:** la fecha elegida vence al final de ese día en la Ciudad de México.
- **Situación presentada:** vigente, vencida (por `expires_at`), revocada, o «sin vigencia» para cualquier otro estado.

### 3.2. Contrato provisional

Todo lo que depende de la base está en `src/lib/accesos/contrato.ts`:

| Elemento | Valor provisional | Se confirma con |
| --- | --- | --- |
| Permiso de la función | `courses.access.manage` | Q5 (5c y 5e) |
| Estados | `active` y `revoked` | Q5 (5a, 5b y 5d) |
| Unicidad por persona y programa | Supuesta (por eso se actualiza la fila existente) | Q5 (5b) |
| Políticas de `select`, `insert` y `update` para el permiso, y de `select` propio | Supuestas | Q5 (5c) |

**Si las políticas no permiten alguna operación:** la base la rechaza y la interfaz informa «Tu cuenta no tiene permiso…» sin cambiar nada. Ampliar las políticas sería una migración y necesitaría autorización específica (RG-33).

## 4. Implementación

| Archivo | Contenido |
| --- | --- |
| `src/app/admin/accesos/page.tsx` | «Accesos a programas»: búsqueda de la persona por correo (mínimo 3 caracteres, hasta 20 resultados), programa (sólo los no abiertos), vigencia opcional, «Conceder acceso». Lista de concesiones: tarjetas en pantallas estrechas y tabla desde 768 px. Revocación con confirmación. Estados de carga, fallo con reintento, búsqueda sin resultados y lista vacía |
| `src/lib/accesos/contrato.ts` | Contrato (§3.2), situación, vigencia y mensajes |
| `src/lib/accesos/servidor.ts` | Lectura de la concesión propia |
| `src/app/formacion/[courseSlug]/(programa)/page.tsx` | En un programa no abierto y sin inscripción: «Tienes una autorización vigente… (hasta el …)», «Tu autorización… venció el …» o «…fue revocada». Sin concesión legible, o si la consulta falla, se mantiene el texto general, que no afirma ni niega el acceso |
| Navegación | Entrada «Accesos a programas» en la administración y enlace en el panel |

**Acceso.** La página sigue el modelo de la administración: comprobación de servidor (307 sin sesión) y, con sesión, el permiso de la función mediante `can_do`. Sin el permiso: «Acceso no autorizado».

## 5. Verificación

### 5.1. Pruebas automatizadas

`e2e/f07-accesos.spec.ts`, en los once proyectos. Simulador con la tabla de concesiones, búsqueda por correo y comprobación de la concesión en `start_course`:
- contrato: situaciones, fin de vigencia y mensajes;
- sin sesión: 307 antes de transmitir contenido; sin el permiso: «Acceso no autorizado»;
- recorrido completo con una cuenta creada para la prueba:
  1. texto general sin concesión;
  2. concesión con fecha, visible para el titular con la fecha;
  3. revocación (con cancelación previa) y rechazo efectivo del inicio;
  4. nueva concesión sobre la misma fila, sin vencimiento;
  5. inicio del programa con la inscripción registrada;
- concesión vencida sin acción de revocar;
- validaciones (búsqueda corta, sin coincidencias, sin selección, fecha pasada);
- O-03-04: un fallo de la consulta no se presenta como lista vacía; una escritura rechazada (`42501`) o sin fila devuelta no se da por hecha;
- en cada pantalla: análisis axe (WCAG 2.1 A y AA), sin desbordamiento horizontal y sin objetivos de menos de 44 × 44 px.

**Defectos hallados y corregidos durante la prueba:**
- por debajo de 640 px, el campo de búsqueda tapaba el botón «Buscar»;
- en móvil, la tabla ensanchaba la página: se sustituyó por tarjetas por debajo de 768 px.

**Resultados:**
- F07-02: **88/88**.
- Especificaciones relacionadas (portal y administración, Formación, marco, accesibilidad, barrido integral): sin fallos atribuibles. Un `page.goto` con error interno de WebKit pasó al repetirse.
- Regresión completa: §5.2.

### 5.2. Regresión completa

Sobre `299d344`, en los once proyectos: **3652 pruebas, 2534 aprobadas, 1 fallida, 1117 omitidas** (omisiones justificadas por proyecto, como en las entregas anteriores; 34,8 min).
- La única fallida es una prueba existente de la fase 06 (`ac06-redirecciones`, sesión vencida e inválida, WebKit 390): la cookie de sesión todavía no estaba disponible bajo carga. Aislada, **5 de 5 aprobadas**. No interviene en F07-02 y no se modificó.
- Una ejecución anterior se interrumpió por un reinicio del contenedor a mitad de la batería (1630 de 3652, sin fallos hasta ese punto); se repitió completa.

### 5.3. Capturas

En `capturas-f07-02/`, con datos simulados, a 390 y 1440 px:
- formulario con la persona y el programa elegidos;
- concesión registrada;
- programa visto por el titular con autorización vigente;
- confirmación de la revocación;
- programa visto por el titular con la autorización revocada;
- cuenta sin el permiso.

Sin datos personales ni gráficos de terceros (D-03).

### 5.4. Lo que no se ha comprobado

Las políticas reales de `course_access_grants`. Sólo Q5 las muestra; hasta entonces la funcionalidad está probada contra el contrato provisional del simulador.

## 6. Operación del operador externo

| # | Operación | Tipo | Motivo |
| --- | --- | --- | --- |
| **Q5** | Ejecutar en el editor SQL de Supabase la consulta siguiente y devolver sus cinco salidas | Sólo lectura (catálogos) | Confirmar columnas, restricciones, políticas, funciones que usan la tabla y nombres de permisos (§3.2) |
| O-3 | Promoción del despliegue de F07-02, tras Q5 y el dictamen | Promoción | Con F07-01, si aún no se hubiera promovido |

```sql
-- Q5 (F07-02, sólo lectura): contrato vigente de course_access_grants.
-- Sólo consulta catálogos; no modifica nada.

-- 5a. Columnas, tipos, valores por omisión y nulabilidad
select column_name, data_type, udt_name, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'course_access_grants'
order by ordinal_position;

-- 5b. Restricciones (clave primaria, únicas, foráneas, check)
select conname, contype, pg_get_constraintdef(oid) as definicion
from pg_constraint
where conrelid = 'public.course_access_grants'::regclass
order by conname;

-- 5c. Políticas RLS de la tabla
select policyname, cmd, roles, qual as using_expr, with_check
from pg_policies
where schemaname = 'public' and tablename = 'course_access_grants'
order by policyname;

-- 5d. Funciones que leen o escriben la tabla (definición completa)
select n.nspname as esquema, p.proname as funcion,
       pg_get_function_identity_arguments(p.oid) as argumentos,
       p.prosecdef as security_definer,
       pg_get_functiondef(p.oid) as definicion
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname in ('public', 'private')
  and p.prokind = 'f'
  and pg_get_functiondef(p.oid) ilike '%course_access_grants%'
order by 1, 2;

-- 5e. Catálogo de permisos (sólo nombres y descripciones, sin usuarios)
select * from public.permissions order by 1;
```

## 7. Fuera de alcance

- Acceso por institución o grupo (tablas nuevas, migración).
- Pagos y comprobantes.
- Avisos por correo de concesión o revocación.
- Registro de autoría de la concesión: la tabla no tiene esa columna. Si existe auditoría por disparador, Q5 (5d) lo mostrará.
