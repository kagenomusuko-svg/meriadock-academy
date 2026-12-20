# Fase 07 — F07-04: cursos gratuitos y de pago (sin cobro en línea)

- **Fecha:** 2026-12-20.
- **Estado:** **APROBADA** (D-46, 2026-12-20). Q6 recibido el 2026-12-20: confirma la unidad (`numeric(10,2)`), sin ajuste (documento 21, §5). Pendiente la promoción conjunta (D-49).
- **Autorización:** instrucción de la dirección del 2026-12-20 (siguiente incremento en el orden del documento 15, §4.4) y D-45 (alcance, inscripción y costo).
- **Commits:** `0d48903` (implementación), `26a8b7b` (documentación) y el cierre de la regresión en este informe, en `main`. **No está en producción**: sin promoción deliberada, el despliegue queda sin asignar.
- **Condición previa a la promoción:** la consulta de sólo lectura **Q6** (§6) y, si su resultado lo exige, el ajuste de la unidad del importe en una sola constante.
- **Dependencia:** el acceso a un programa con costo se abre con una concesión de **F07-02**. F07-04 se promueve con F07-02 o después.
- **Restricciones cumplidas:**
  - sin migraciones ni cambios en Supabase; ningún registro real escrito;
  - sin cambios en credenciales, permisos, roles ni políticas;
  - sin proveedor de pagos ni infraestructura nueva; CSP sin cambios;
  - sin cambios en Prometeo ni en el sitio institucional;
  - sólo `main`.

## 1. Decisiones de la dirección (D-45)

| Decisión | Resolución |
| --- | --- |
| Alcance | **Sin cobro en línea.** Academia distingue «Gratuito» y «Con costo», muestra el costo registrado y explica cómo inscribirse. El pago se hace fuera de Academia y el acceso se abre con una concesión de F07-02. Sin migraciones ni infraestructura nueva |
| Inscripción | **Escribir al correo** institucional (`contacto@meriadock.org.mx`). Tras confirmar el pago, la administración concede el acceso (F07-02) |
| Costo | **Mostrarlo si existe.** Si falta, sólo «Con costo», sin cifra. Q6 confirma la unidad de `price_amount` antes de promover |

## 2. Inventario de la base real

**Método.** El mismo de F07-02 (informe 17, §2): consulta anónima a PostgREST con `select=<columna>&limit=0`, sin datos y sin escrituras (2026-12-20).

| Elemento | Hallazgo |
| --- | --- |
| `courses.access_mode` | Existe: `free`, `paid`, `restricted` (tipo de la aplicación). Hasta ahora `paid` y `restricted` se presentaban igual: «Acceso sujeto a autorización» |
| `courses.price_amount` y `courses.currency` | **Existen**. Tipo, unidad (pesos o centavos) y valores registrados: **sin confirmar** (la lectura anónima está denegada) |
| Otras columnas de precio o pago en `courses` (`price`, `price_cents`, `is_paid`, `payment_url`, `checkout_url`, `stripe_price_id`…) | No existen |
| Tablas de pagos, pedidos, facturas, recibos, productos, precios, cupones, suscripciones o datos fiscales | **No existen** (`PGRST205`) |
| Columnas de pago en `enrollments` (`payment_status`, `paid_at`, `payment_reference`…) | No existen |
| Acceso | `start_course` decide con `access_mode` y la concesión (`course_access_grants`); la interfaz no lo sustituye |
| Sitio institucional y repositorios de consulta | Sin precios, procedimientos de pago ni proveedores |

**Consecuencia.** El cobro en línea exigiría proveedor, contrato, régimen fiscal, tablas nuevas, funciones de servidor y secretos: fuera de este incremento (D-45).

## 3. Diseño (sin migraciones)

| Pieza | Contenido |
| --- | --- |
| Modalidades | `free` → «Gratuito»; `paid` → «Con costo»; `restricted` → «Acceso sujeto a autorización». Un valor ausente o desconocido nunca se presenta como abierto ni gratuito |
| Costo | Sólo si es coherente: importe numérico mayor que cero y moneda ISO 4217. Formato `es-MX`: «$1,500 MXN», «$1,250.50 MXN» |
| Unidad | `UNIDAD_DEL_IMPORTE = 'unidades'`, **provisional** hasta Q6. Si el importe está en centavos, se cambia esa constante |
| Lectura | El costo se consulta aparte (`id,price_amount,currency`) sólo para los programas con costo. Si la consulta falla, el resto de la página no cambia y el programa se presenta «Con costo», sin cifra (O-03-04) |
| Inscripción | En un programa con costo sin autorización vigente: costo, «Academia no recibe pagos en línea», el correo y la acción «Inscribirme por correo». Con autorización vigente, el texto de F07-02 sustituye al procedimiento |
| Inicio | «Iniciar programa» se conserva siempre: el servicio decide. Si rechaza un programa con costo: «Para iniciarlo, la Academia debe confirmar antes tu inscripción» |

## 4. Implementación

| Archivo | Contenido |
| --- | --- |
| `src/lib/costos.ts` | Contrato: modalidades, costo registrado, unidad provisional, formato y etiqueta |
| `src/lib/formation/server.ts` | `leerCostos`: lectura separada del costo |
| `src/components/formation/Formacion.tsx` | `modalidadDeAcceso` pasa a `src/lib/costos.ts` (se conserva la exportación) |
| `src/app/formacion/(catalogo)/page.tsx` | Etiqueta e icono de la modalidad en cada tarjeta, con el importe si existe |
| `src/app/formacion/[courseSlug]/(programa)/page.tsx` | Etiqueta en el encabezado; tarjeta «Modalidad de acceso» con el costo y el procedimiento; acción de correo |
| `src/components/formation/StartCourseButton.tsx` | Mensaje de rechazo propio de los programas con costo |
| `src/lib/preguntas-frecuentes.ts` | Nueva pregunta de F07-03: «¿Algunos programas tienen costo?» (14 en total). Sin cifras: remite a la página del programa |

**Simulador.** Dos programas con costo (con importe de 1500 MXN y sin importe) y una cuenta dinámica con fallo de la consulta del costo.

## 5. Verificación

### 5.1. Pruebas automatizadas

`e2e/f07-costos.spec.ts`, en los once proyectos:
- contrato: modalidades, valores desconocidos, costos válidos e inválidos, formato y etiqueta;
- catálogo: las tres modalidades, con y sin importe; ninguna «Acceso abierto» residual;
- programa con costo sin autorización: costo, procedimiento, enlace de correo y rechazo del inicio sin inscripción; sin importe, «Con costo» sin cifra;
- con la concesión vigente (concedida desde la administración de F07-02): desaparece el procedimiento y el inicio registra la inscripción;
- O-03-04: si falla la consulta del costo, «Con costo» sin cifra, nunca «Gratuito»;
- en cada pantalla: análisis axe (WCAG 2.1 A y AA), sin desbordamiento horizontal y sin objetivos de menos de 44 × 44 px.

**Prueba anterior ajustada.** `fase05-formacion` exigía que el catálogo no mostrara ningún signo de precio. Ahora exige que la única cifra sea el costo registrado del programa con costo, y que no aparezcan «precio» ni «pago».

**Defecto hallado y corregido en las capturas.** A 390 px, el texto de la acción de correo rebasaba el botón, de altura fija. La etiqueta pasó a «Inscribirme por correo» y el botón crece con el texto (comprobado a 320 px).

**Resultados:**
- F07-04 y preguntas frecuentes: **110/110**.
- Especificaciones relacionadas (F07-02, Formación, accesibilidad, barrido integral): sin fallos tras el ajuste anterior.
- Regresión completa: §5.2.

### 5.2. Regresión completa

Sobre `0d48903`, en los once proyectos: **3762 pruebas, 2645 aprobadas, 0 fallidas, 1117 omitidas** (omisiones justificadas por proyecto, como en las entregas anteriores; 32,2 min).

### 5.3. Capturas

En `capturas-f07-04/`, con datos simulados, a 320, 390 y 1440 px:
- catálogo con las tres modalidades;
- programa con costo, sin autorización;
- programa con costo sin importe.

Sin datos personales ni gráficos de terceros (D-03).

### 5.4. Lo que no se ha comprobado

El tipo y la unidad reales de `price_amount` y los valores registrados. Sólo Q6 los muestra.

## 6. Operación del operador externo: Q6 (sólo lectura)

```sql
-- 1. Definición de las columnas.
select column_name, data_type, numeric_precision, numeric_scale, is_nullable, column_default
from information_schema.columns
where table_schema = 'public' and table_name = 'courses'
  and column_name in ('access_mode', 'price_amount', 'currency');

-- 2. Restricciones y comentarios que documenten la unidad.
select conname, pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.courses'::regclass and pg_get_constraintdef(oid) ~* '(price_amount|currency|access_mode)';
select a.attname, col_description(a.attrelid, a.attnum)
from pg_attribute a
where a.attrelid = 'public.courses'::regclass and a.attname in ('price_amount', 'currency');

-- 3. Valores registrados por modalidad (sin títulos ni datos personales).
select access_mode, status, price_amount, currency, count(*)
from public.courses
group by access_mode, status, price_amount, currency
order by access_mode, status;
```

**Resultado esperado y consecuencia:**
- importe en unidades (p. ej., `1500` para 1500 pesos): sin cambios;
- importe en centavos (p. ej., `150000`): `UNIDAD_DEL_IMPORTE = 'centavos'`;
- programa `paid` sin importe o con moneda no ISO: se presenta «Con costo» sin cifra, sin error; corresponde a la dirección decidir si registra el importe.

Puede atenderse junto con Q5 (informe 17, §6).

## 7. Fuera de alcance

- Cobro en línea, proveedor de pagos, comprobantes, facturación y datos fiscales.
- Registro del pago o de su confirmación en Academia (la confirmación se refleja sólo en la concesión).
- Descuentos, becas, cupones y precios por institución.
- Alta o edición de importes desde la interfaz.
