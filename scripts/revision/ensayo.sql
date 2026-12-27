begin;
insert into auth.users(id,email) select gen_random_uuid(),'qa-'||gen_random_uuid()||'@example.invalid' returning set_config('request.jwt.claim.sub',id::text,true);
set local role authenticated;
do $$begin if (select count(*) from public.courses)<>3 or exists(select from public.lessons) then raise exception 'Third-party visibility';end if;end$$;
reset role;
insert into public.course_access_grants(user_id,course_id,source_type) select auth.uid(),id,'admin' from public.courses where institutional_review;
set local role authenticated;
do $$declare c record; l record; n int:=0; begin
if (select count(*) from public.courses)<>52 then raise exception 'Catalog'; end if;
for c in select id from public.courses where institutional_review loop
 perform public.start_course(c.id);
 for l in select id from public.lessons where course_id=c.id loop
  perform public.mark_lesson_complete(l.id); n:=n+1;
 end loop;
end loop;
if n<>291 then raise exception 'Lessons %',n;end if;
end$$;
reset role;
select (select count(*) from lesson_completions where user_id=auth.uid()) completed,count(*) started,count(accredited_at) accredited,(select count(*) from certificates where user_id=auth.uid()) issued from enrollments where user_id=auth.uid();rollback;
