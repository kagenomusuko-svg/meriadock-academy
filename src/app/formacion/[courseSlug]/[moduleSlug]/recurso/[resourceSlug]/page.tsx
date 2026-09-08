import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { discoverResources, readMarkdown } from '@/lib/content/github';
import { getCourseBySlug, getOwnEnrollment } from '@/lib/formation/server';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';

export default async function ResourcePage({params}:{params:{courseSlug:string;moduleSlug:string;resourceSlug:string}}){
 const supabase=createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user)redirect('/');
 const course=await getCourseBySlug(params.courseSlug); if(!course?.source_repository)notFound();
 const enrollment=await getOwnEnrollment(course.id); if(!enrollment)redirect(`/formacion/${course.slug}`);
 const {data:module}=await supabase.from('course_modules').select('id,title,slug,source_path').eq('course_id',course.id).eq('slug',params.moduleSlug).maybeSingle(); if(!module?.source_path)notFound();
 const resources=await discoverResources(course.source_repository,module.source_path); const resource=resources.find((item)=>item.slug===params.resourceSlug&&item.kind!=='assessment'); if(!resource)notFound();
 const markdown=await readMarkdown(course.source_repository,resource.path);
 return <main className="min-h-screen bg-[#F6F8F7] py-8"><div className="mx-auto max-w-4xl px-4"><Link href={`/formacion/${course.slug}/${module.slug}`} className="text-sm font-medium text-[#1E6B60] hover:underline">← {module.title}</Link>{resource.kind==='private_tool'&&<div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900"><strong>Trabajo privado.</strong> Este recurso no se entrega ni forma parte de la calificación.</div>}<div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10"><MarkdownArticle markdown={markdown}/></div></div></main>;
}
