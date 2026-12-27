alter table public.courses add column if not exists institutional_review boolean not null default false;
do $guard$
declare
  original text;
  patched text;
begin
  if not exists(select from pg_policy where polname='review_requires_grant' and polrelid='public.courses'::regclass) then
    create policy review_requires_grant on public.courses as restrictive for select
      to authenticated using (not institutional_review or private.has_course_access((select auth.uid()),id));
  end if;
  foreach original in array array[pg_get_functiondef('private.recalculate_enrollment_accreditation(uuid)'::regprocedure),pg_get_functiondef('private.issue_certificate(uuid)'::regprocedure)] loop
    if position('c.institutional_review' in original)>0 then continue; end if;
    if position('private.issue_certificate(' in split_part(original,E'\n',1))>0 then
      patched:=replace(original,'if v_enrollment.accredited_at is null then',
       'if exists(select from public.courses c where c.id=v_enrollment.course_id and c.institutional_review) then
        raise exception ''Institutional review excludes document issuance'';
    end if;
    if v_enrollment.accredited_at is null then');
    else
      patched:=replace(original,'IF v_enrollment_record.accredited_at IS NOT NULL THEN',
        'IF EXISTS(select from public.courses c where c.id=v_enrollment_record.course_id and c.institutional_review) THEN
        RETURN;
    END IF;
    IF v_enrollment_record.accredited_at IS NOT NULL THEN');
    end if;
    if patched=original then raise exception 'Unexpected accreditation function'; end if;
    execute patched;
  end loop;
end $guard$;
do $area2$
begin
 update public.courses set institutional_review=true where slug=any(array['continuidad-sucesion-y-adquisicion-de-organizaciones',
'prestigio-de-la-organizacion',
'delegacion-efectiva-de-responsabilidades',
'diagnostico-de-problemas-organizacionales',
'diplomado-en-compliance-causal-organizacional',
'diplomado-en-diseno-de-estructuras-organizacionales',
'diplomado-en-diseno-institucional-y-jerarquia-causal',
'diplomado-en-estudio-ontologico-de-la-organizacion-como-ego-colectivo',
'diplomado-en-gestion-de-la-responsabilidad-organizacional',
'diplomado-en-liderazgo-y-direccion-de-equipos',
'especializacion-de-responsabilidades',
'evaluacion-de-dependencias-operativas',
'gestion-de-la-confianza-empresarial',
'gestion-de-la-cultura-organizacional',
'personalidad-juridica-y-responsabilidad-de-la-organizacion',
'sustituibilidad-de-posiciones-y-personas-clave',
'taller-de-reconstruccion-de-fallas-organizacionales',
'taller-de-rediseno-de-incentivos-y-procesos',
'taller-de-simulacion-de-direccion-y-encomiendas',
'analisis-de-fallas-en-procesos-colectivos',
'toma-de-decisiones-gerenciales',
'confianza-institucional-y-cadenas-de-encomienda',
'contabilidad-ontologica-de-la-organizacion']) and access_mode='restricted' and status='published' and not institutional_review;
 if (select count(*) from public.courses where institutional_review) not in (23,49) then raise exception 'Unexpected scope'; end if;
end $area2$;
