-- Exportar como JSON, sin identificadores de cuenta. Vincular :email.
select c.slug s,c.title t,c.source_root r,c.institutional_review v,
 private.has_course_access((select id from auth.users where email=:email and email_confirmed_at is not null and deleted_at is null),c.id) g,
 c.access_mode mode,c.description is not null descr,
 (select count(*) from certificates where course_id=c.id) cert,
 (select count(*) from enrollments where course_id=c.id and accredited_at is not null) acc,
 (select json_agg(json_build_array(m.slug,m.source_path,l.is_required,l.source_path=m.source_path) order by m.position)
 from course_modules m join lessons l on l.module_id=m.id and l.course_id=c.id and l.status='published' and l.slug='recorrido-completo'
 where m.course_id=c.id and m.status='published') ms
from courses c where c.status='published' order by c.slug;
