import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { discoverResources, readMarkdown } from '@/lib/content/github';
import { getCourseBySlug } from '@/lib/formation/server';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';

export default async function PresentationResourcePage({ params }: { params: { courseSlug: string; resourceSlug: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/');

  const course = await getCourseBySlug(params.courseSlug);
  if (!course?.source_repository || !course.source_root) notFound();

  const resources = await discoverResources(
    course.source_repository,
    `${course.source_root}/Presentacion_Diplomado`,
  );
  const resourceIndex = resources.findIndex((item) => item.slug === params.resourceSlug);
  const resource = resourceIndex >= 0 ? resources[resourceIndex] : null;
  if (!resource) notFound();

  const previousResource = resourceIndex > 0 ? resources[resourceIndex - 1] : null;
  const nextResource = resourceIndex < resources.length - 1 ? resources[resourceIndex + 1] : null;

  const markdown = await readMarkdown(course.source_repository, resource.path);

  return (
    <main className="min-h-screen bg-[#F6F8F7] py-8">
      <div className="mx-auto max-w-4xl px-4">
        <Link href={`/formacion/${course.slug}`} className="text-sm font-medium text-[#1E6B60] hover:underline">
          ← Volver al diplomado
        </Link>

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <MarkdownArticle markdown={markdown} />
        </div>

        <nav aria-label="Navegación entre contenidos de la presentación" className="mt-6 grid grid-cols-2 gap-4">
          <div>
            {previousResource ? (
              <Link
                href={`/formacion/${course.slug}/presentacion/recurso/${previousResource.slug}`}
                className="group inline-flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-[#7BA69E] hover:bg-[#F8FBFA] sm:w-auto"
              >
                <ArrowLeft size={20} className="shrink-0 text-[#1E6B60] transition group-hover:-translate-x-0.5" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Anterior</span>
                  <span className="block max-w-[220px] truncate text-sm font-semibold text-slate-800">{previousResource.title}</span>
                </span>
              </Link>
            ) : null}
          </div>

          <div className="flex justify-end">
            {nextResource ? (
              <Link
                href={`/formacion/${course.slug}/presentacion/recurso/${nextResource.slug}`}
                className="group inline-flex w-full items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm transition hover:border-[#7BA69E] hover:bg-[#F8FBFA] sm:w-auto"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Siguiente</span>
                  <span className="block max-w-[220px] truncate text-sm font-semibold text-slate-800">{nextResource.title}</span>
                </span>
                <ArrowRight size={20} className="shrink-0 text-[#1E6B60] transition group-hover:translate-x-0.5" />
              </Link>
            ) : null}
          </div>
        </nav>
      </div>
    </main>
  );
}
