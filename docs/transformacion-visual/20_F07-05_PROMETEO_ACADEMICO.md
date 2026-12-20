# Fase 07 — F07-05: Prometeo académico (acceso y administración)

- **Fecha:** 2026-12-20.
- **Estado:** **APROBADA** (D-48, 2026-12-20). Q7 recibido el 2026-12-20: confirma el contrato, sin ajuste (documento 21, §5). Pendientes la promoción conjunta (D-49) y la comprobación en producción.
- **Autorización:** instrucción de la dirección del 2026-12-20 («Abrir F07-05») y D-47 (alcance y presentación sin acceso).
- **Commits:** `3cb2006` (implementación), `39b110b` (documentación) `1aa5e03` (ajuste de la prueba) y `d14508d` (cierre de la regresión), en `main`. **No está en producción**: sin promoción deliberada, el despliegue queda sin asignar.
- **Condición previa a la promoción:** la consulta de sólo lectura **Q7** (§6) y, si su resultado lo exige, el ajuste del contrato en `src/lib/prometeo/contrato.ts`.
- **Restricciones cumplidas:**
  - sin migraciones ni cambios en Supabase; ningún registro real escrito;
  - sin cambios en credenciales, permisos, roles ni políticas;
  - sin cambios en Prometeo, en su motor ni en el sitio institucional;
  - sin infraestructura nueva; CSP sin cambios;
  - sólo `main`.

## 1. Decisiones de la dirección (D-47)

| Decisión | Resolución |
| --- | --- |
| Alcance | **Acceso y administración.** El portal muestra a cada persona su acceso a Prometeo y enlaza con `/tecnologia/Prometeo`. Quien tiene `prometeo.access.manage` habilita o retira el acceso desde la administración. Academia no ejecuta el motor |
| Sin acceso | **Indicarlo y cómo pedirlo:** «Tu cuenta no tiene habilitado Prometeo» y la solicitud al correo institucional |

## 2. Inventario

**Método.** Lectura del Prometeo público (HTML y JavaScript servidos) y consulta anónima a PostgREST con `select=<columna>&limit=0`. Sin datos y sin escrituras (2026-12-20).

| Elemento | Hallazgo |
| --- | --- |
| Prometeo en producción | Isla separada en `www.meriadock.org.mx/tecnologia/Prometeo`: exportación estática en su propio proyecto de Vercel, que el sitio institucional sirve bajo esa ruta. Su repositorio fuente no está en el alcance de esta sesión |
| Autenticación | La misma cuenta de Supabase de Academia. Al entrar, Prometeo comprueba `prometeo_access` (`user_id` propio y `enabled = true`) |
| Motor | Ya se ejecuta del lado servidor y protegido: `POST /api/calcular` sin sesión responde 401 «Inicia sesión para usar Prometeo.». La ejecución protegida que el documento 15 (§4) consideraba infraestructura nueva **ya existe** en la isla |
| `prometeo_access` | Columnas `user_id`, `enabled`, `granted_at`, `granted_by`. No existen `id`, `created_at`, `updated_at`, `expires_at` ni `revoked_at` |
| Políticas (Q4, documento 15) | Lectura propia para usuarios activos, o con `prometeo.access.manage`, que también exige su administración |
| Otras tablas de Prometeo (casos, resultados) | No existen (`PGRST205`) |
| Plan rector de Prometeo (`ecosistema-meriadock/Prometeo`) | Fase 4 en curso; la integración institucional es su fase 12. Este incremento no adelanta ninguna de sus fases: sólo presenta y administra el acceso que ya existe |

**Consecuencia.** Academia puede presentar y administrar el acceso sin migraciones ni infraestructura. Integrar el cálculo en Academia duplicaría el motor o lo expondría: queda fuera de alcance.

## 3. Diseño (sin migraciones)

| Pieza | Contenido |
| --- | --- |
| Contrato | Tabla `prometeo_access`, permiso `prometeo.access.manage`, destino `https://www.meriadock.org.mx/tecnologia/Prometeo`. Habilitado sólo si `enabled === true`. **Provisional** hasta Q7 |
| Resumen académico | Tarjeta «Prometeo». Con acceso: «Acceso habilitado», la fecha y «Abrir Prometeo» (nueva pestaña). Retirado o sin registro: el texto de D-47 y «Solicitar acceso por correo» |
| O-03-04 | Si falla la lectura, «No se pudo consultar tu acceso a Prometeo.», nunca «sin acceso» ni el enlace |
| Administración | `/admin/prometeo`, con el permiso de las políticas vigentes: buscar por correo, «Habilitar Prometeo» y «Retirar» con confirmación. Lista de registros con situación, fecha y quién habilitó |
| Habilitar | Si la persona tiene registro, se actualiza (`enabled`, `granted_at`, `granted_by`); si no, se inserta. Se exige que la base devuelva una fila habilitada: sin ella, se informa el error y no el éxito |
| Retirar | `enabled = false`. El registro se conserva y puede volver a habilitarse. La tabla no guarda quién retiró ni cuándo |

## 4. Implementación

| Archivo | Contenido |
| --- | --- |
| `src/lib/prometeo/contrato.ts` | Contrato provisional: tabla, permiso, columnas, destino y `estaHabilitado` |
| `src/lib/prometeo/servidor.ts` | `leerMiAccesoAPrometeo`: lectura del registro propio, con estado de error |
| `src/app/dashboard/page.tsx` | Tarjeta «Prometeo» tras roles y ámbitos; su error cuenta en el aviso general del resumen |
| `src/app/admin/prometeo/page.tsx` | Página de administración (patrón de `/admin/accesos`, F07-02) |
| `src/components/navigation/items.ts`, `src/app/admin/page.tsx` | Entrada «Acceso a Prometeo» en la administración |

**Simulador.** Tabla `prometeo_access` con un acceso habilitado y uno retirado; lectura propia y administración sólo con el permiso; cuenta dinámica con fallo de la lectura.

## 5. Verificación

### 5.1. Pruebas automatizadas

`e2e/f07-prometeo.spec.ts`, en los once proyectos:
- contrato: tabla, permiso, destino y habilitación;
- resumen: habilitado (fecha y enlace), retirado y sin registro (texto y correo, sin enlace), O-03-04;
- administración: 307 sin sesión antes de transmitir contenido; aviso explícito sin el permiso;
- recorrido completo con una cuenta nueva: habilitar, el titular lo ve; retirar con cancelación previa y confirmación, el titular deja de verlo; volver a habilitar;
- en cada pantalla: análisis axe (WCAG 2.1 A y AA), sin desbordamiento horizontal y sin objetivos de menos de 44 × 44 px (en el resumen, dentro de la tarjeta; el resto lo cubre el barrido integral).

**Resultados:**
- F07-05: **77/77**.
- Especificaciones relacionadas (portal, marco autenticado, accesibilidad, F07-02, F07-05): **599 aprobadas, 6 omitidas, 0 fallidas**.
- Regresión completa: §5.2.

### 5.2. Regresión completa

Sobre `3cb2006`, en los once proyectos: **3839 pruebas, 2721 aprobadas, 1 fallida, 1117 omitidas** (omisiones justificadas por proyecto, como en las entregas anteriores; 36,1 min).

**La fallida y su corrección (sólo en la prueba).** `f07-prometeo`, recorrido de habilitación, en `webkit-ipad-1024`: axe informó `color-contrast` en «Habilitar Prometeo» (blanco sobre `#738986`, 3,71:1). Al guardar, el botón se desactiva (`disabled:opacity-60`) y vuelve a la opacidad completa con una transición; axe medía el color intermedio. En reposo, el botón es blanco sobre `verde-900`, como los demás botones principales. Reproducido 6 veces de 8 en ese proyecto. La comprobación espera ahora a que terminen las transiciones en curso antes de medir. Después:
- habilitación repetida 12 veces en `webkit-ipad-1024`: sin ningún `color-contrast`. Una repetición falló al navegar, con «WebKit encountered an internal error», el fallo intermitente de WebKit ya registrado (RG-26), ajeno a la pantalla;
- habilitación repetida 6 veces en cada proyecto WebKit: **18/18**;
- F07-05 en los once proyectos: **77/77**.

La interfaz no cambió.

### 5.3. Capturas

En `capturas-f07-05/`, con datos simulados, a 320, 390 y 1440 px:
- tarjeta del resumen con acceso habilitado;
- tarjeta sin acceso;
- administración con un registro habilitado y uno retirado.

Sin datos personales ni gráficos de terceros (D-03).

### 5.4. Lo que no se ha comprobado

- Las políticas reales de INSERT y UPDATE de `prometeo_access`, sus valores por omisión y su clave. Sólo Q7 los muestra.
- Que Prometeo acepte el acceso escrito desde Academia. Lo lee con la misma condición (`enabled = true` del `user_id`), pero sólo puede comprobarse en producción tras la promoción.

## 6. Operación del operador externo: Q7 (sólo lectura)

```sql
-- 1. Columnas, tipos y valores por omisión.
select column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'prometeo_access'
order by ordinal_position;

-- 2. Clave primaria, unicidad y claves foráneas.
select conname, contype, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.prometeo_access'::regclass;

-- 3. Disparadores.
select tgname, pg_get_triggerdef(oid)
from pg_trigger
where tgrelid = 'public.prometeo_access'::regclass and not tgisinternal;

-- 4. Políticas, con su condición de escritura.
select policyname, cmd, roles, qual, with_check
from pg_policies
where schemaname = 'public' and tablename = 'prometeo_access';

-- 5. Recuento por situación (sin identificadores).
select enabled, count(*) from public.prometeo_access group by enabled;
```

**Resultado esperado y consecuencia:**
- `user_id` como clave primaria o única: sin cambios (Academia actualiza el registro existente y sólo inserta si no hay);
- INSERT y UPDATE permitidos con `prometeo.access.manage`: sin cambios; si no lo están, la administración informa el error y no escribe, y corresponde a la dirección decidir;
- un disparador que fije `granted_at` o `granted_by`: se deja de enviarlos.

Puede atenderse junto con Q5 (informe 17, §6) y Q6 (informe 19, §6).

## 7. Observaciones (sin cambios en este incremento)

- **Cierre de sesión global.** `cerrarSesion` de Academia llama a `supabase.auth.signOut()` con el alcance por omisión (global), que revoca todas las sesiones de la cuenta: es probable que cierre también la de Prometeo. Es anterior a la transformación. Cambiarlo afecta a D-24 y requiere decisión.
- **Defecto de Prometeo.** Su panel cierra sesión hacia `/login` sin el prefijo `/tecnologia/Prometeo`. Pertenece a Prometeo, fuera de alcance.

## 8. Fuera de alcance

- Ejecución del motor, casos o resultados de Prometeo en Academia.
- Cambios en Prometeo, en su repositorio o en su despliegue.
- Vigencias, caducidad y registro de quién retiró el acceso (exigirían migraciones).
- Solicitud de acceso desde un formulario.
