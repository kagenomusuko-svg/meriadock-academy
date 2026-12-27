do $alta$
declare
 titular uuid;
 item jsonb;
 m jsonb;
 cid uuid;
 mid uuid;
begin
 select id into strict titular from auth.users where email=:email and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now());
 perform pg_advisory_xact_lock(hashtext('meriadock-alta-01'));
 if (select count(*) from pg_proc where oid in ('private.recalculate_enrollment_accreditation(uuid)'::regprocedure,'private.issue_certificate(uuid)'::regprocedure) and prosrc like '%c.institutional_review%')<>2 then raise exception 'Missing protection'; end if;
 for item in select value from jsonb_array_elements('__DATA__'::jsonb) loop
   insert into public.courses(slug,title,description,status,access_mode,source_repository,source_root,published_at,institutional_review)
   select item->>'slug',item->>'title',item->>'description','published','restricted','kagenomusuko-svg/diplomados',item->>'slug',now(),true
   where not exists(select from public.courses where slug=item->>'slug' or source_root=item->>'slug');
   select id into strict cid from public.courses where slug=item->>'slug' and source_root=slug and title=item->>'title' and institutional_review and status='published' and access_mode='restricted' and price_amount is null;
   for m in select value from jsonb_array_elements(item->'modules') loop
     insert into public.course_modules(course_id,slug,title,source_path,position,status)
     select cid,m->>0,m->>1,m->>2,(m->>3)::int,'published' where not exists(select from public.course_modules where course_id=cid and slug=m->>0);
     select id into strict mid from public.course_modules where course_id=cid and slug=m->>0 and source_path=m->>2 and status='published' and position=(m->>3)::int;
     insert into public.lessons(course_id,module_id,title,slug,kind,position,status,is_required,source_path)
     select cid,mid,'Recorrido de la sesión','recorrido-completo','supplemental',999,'published',true,m->>2 where not exists(select from public.lessons where module_id=mid);
     if (select count(*) from public.lessons where module_id=mid and course_id=cid and is_required and status='published' and slug='recorrido-completo' and source_path=m->>2)<>1 then raise exception 'Lesson mismatch'; end if;
   end loop;
   insert into public.course_access_grants(user_id,course_id,source_type,source_reference)
   select titular,cid,'admin','revision-privada-area-01' where not exists(select from public.course_access_grants where course_id=cid);
   if not private.has_course_access(titular,cid) then raise exception 'Grant unavailable'; end if;
 end loop;
 if (select count(*) from public.courses where institutional_review and private.has_course_access(titular,id))<>49 then raise exception 'Incomplete review access'; end if;
end $alta$;
