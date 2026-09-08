import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { discoverResources, readMarkdown } from '@/lib/content/github';
import { getCourseBySlug } from '@/lib/formation/server';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';

export default async function PresentationResourcePage({ params }: { params: { courseSlug: string; resourceSlug: string } }) {
  const supabase=createClient(); const {data:{user}}=await supabase.auth.getUser(); if(!user) redirect('/');
  const course=await getCourseBySlug(params.courseSlug); if(!course?.source_repository||!course.source_root) notFound();
  const resources=await discoverResources(course.source_repository,`${course.source_root}/Presentacion_Diplomado`);
  const resource=resources.find((item)=>item.slug===params.resourceSlug); if(!resource) notFound();
  const markdown=await readMarkdown(course.source_repository,resource.path);
  return <main className="min-h-screen bg-[#F6F8F7] py-8"><div className="mx-auto max-w-4xl px-4"><Link href={`/formacion/${course.slug}`} className="text-sm font-medium text-[#1E6B60] hover:underline">← Volver al diplomado</Link><div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10"><MarkdownArticle markdown={markdown}/></div></div></main>;
}
