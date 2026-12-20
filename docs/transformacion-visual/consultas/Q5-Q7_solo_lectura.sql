-- Q5, Q6 y Q7 (fase 07): una sola consulta de sólo lectura.
-- Es una única sentencia SELECT: no modifica datos, funciones, permisos,
-- políticas ni configuración. Lee catálogos de PostgreSQL y, en Q6.4 y Q7.5,
-- sólo recuentos sin identificadores ni datos personales.
-- Devuelve una fila por apartado: «consulta» y «resultado» (JSON).
-- Para entregar el resultado: copiar o exportar la tabla completa.
-- Detalle y consecuencias: informes 17 (§6), 19 (§6) y 20 (§6).

-- Q5 (F07-02): contrato de course_access_grants.
select 'Q5.1 columnas de course_access_grants' as consulta,
       (select jsonb_agg(to_jsonb(t) order by t.ordinal_position)
          from (select ordinal_position, column_name, data_type, udt_name, is_nullable, column_default
                  from information_schema.columns
                 where table_schema = 'public' and table_name = 'course_access_grants') t) as resultado
union all
select 'Q5.2 restricciones de course_access_grants',
       (select jsonb_agg(to_jsonb(t) order by t.conname)
          from (select conname, contype, pg_get_constraintdef(oid) as definicion
                  from pg_constraint
                 where conrelid = 'public.course_access_grants'::regclass) t)
union all
select 'Q5.3 políticas de course_access_grants',
       (select jsonb_agg(to_jsonb(t) order by t.policyname)
          from (select policyname, cmd, roles, qual as using_expr, with_check
                  from pg_policies
                 where schemaname = 'public' and tablename = 'course_access_grants') t)
union all
select 'Q5.4 funciones que usan course_access_grants',
       (select jsonb_agg(to_jsonb(t) order by t.esquema, t.funcion)
          from (select n.nspname as esquema, p.proname as funcion,
                       pg_get_function_identity_arguments(p.oid) as argumentos,
                       p.prosecdef as security_definer,
                       pg_get_functiondef(p.oid) as definicion
                  from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                 where n.nspname in ('public', 'private')
                   and p.prokind = 'f'
                   and pg_get_functiondef(p.oid) ilike '%course_access_grants%') t)
union all
select 'Q5.5 catálogo de permisos (sin usuarios)',
       (select jsonb_agg(to_jsonb(t)) from public.permissions t)

-- Q6 (F07-04): unidad y valores del costo en courses.
union all
select 'Q6.1 columnas de costo en courses',
       (select jsonb_agg(to_jsonb(t) order by t.column_name)
          from (select column_name, data_type, numeric_precision, numeric_scale, is_nullable, column_default
                  from information_schema.columns
                 where table_schema = 'public' and table_name = 'courses'
                   and column_name in ('access_mode', 'price_amount', 'currency')) t)
union all
select 'Q6.2 restricciones sobre costo y modalidad',
       (select jsonb_agg(to_jsonb(t) order by t.conname)
          from (select conname, pg_get_constraintdef(oid) as definicion
                  from pg_constraint
                 where conrelid = 'public.courses'::regclass
                   and pg_get_constraintdef(oid) ~* '(price_amount|currency|access_mode)') t)
union all
select 'Q6.3 comentarios de price_amount y currency',
       (select jsonb_agg(to_jsonb(t) order by t.attname)
          from (select a.attname, col_description(a.attrelid, a.attnum) as comentario
                  from pg_attribute a
                 where a.attrelid = 'public.courses'::regclass
                   and a.attname in ('price_amount', 'currency')) t)
union all
select 'Q6.4 recuento por modalidad, estado, importe y moneda (sin títulos)',
       (select jsonb_agg(to_jsonb(t) order by t.access_mode, t.status)
          from (select access_mode, status, price_amount, currency, count(*) as cursos
                  from public.courses
                 group by access_mode, status, price_amount, currency) t)

-- Q7 (F07-05): contrato de escritura de prometeo_access.
union all
select 'Q7.1 columnas de prometeo_access',
       (select jsonb_agg(to_jsonb(t) order by t.ordinal_position)
          from (select ordinal_position, column_name, data_type, is_nullable, column_default
                  from information_schema.columns
                 where table_schema = 'public' and table_name = 'prometeo_access') t)
union all
select 'Q7.2 restricciones de prometeo_access',
       (select jsonb_agg(to_jsonb(t) order by t.conname)
          from (select conname, contype, pg_get_constraintdef(oid) as definicion
                  from pg_constraint
                 where conrelid = 'public.prometeo_access'::regclass) t)
union all
select 'Q7.3 disparadores de prometeo_access',
       (select jsonb_agg(to_jsonb(t) order by t.tgname)
          from (select tgname, pg_get_triggerdef(oid) as definicion
                  from pg_trigger
                 where tgrelid = 'public.prometeo_access'::regclass and not tgisinternal) t)
union all
select 'Q7.4 políticas de prometeo_access',
       (select jsonb_agg(to_jsonb(t) order by t.policyname)
          from (select policyname, cmd, roles, qual as using_expr, with_check
                  from pg_policies
                 where schemaname = 'public' and tablename = 'prometeo_access') t)
union all
select 'Q7.5 recuento por situación (sin identificadores)',
       (select jsonb_agg(to_jsonb(t) order by t.enabled)
          from (select enabled, count(*) as registros
                  from public.prometeo_access
                 group by enabled) t);
