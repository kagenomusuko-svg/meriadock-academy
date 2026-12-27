-- Contención sólo del alta nueva, conservando avance, auditoría y bloqueo de emisión.
-- Para recuperar después de la contención se requiere una autorización expresa.
begin;
update public.courses c set status='draft'
 where c.institutional_review and c.status='published' and exists
 (select from public.course_access_grants g where g.course_id=c.id and g.source_reference='revision-privada-area-01');
update public.course_access_grants g set status='revoked',revoked_at=now()
 where g.source_reference='revision-privada-area-01' and g.status='active'
 and exists(select from public.courses c where c.id=g.course_id and c.institutional_review and c.status='draft');
commit;
