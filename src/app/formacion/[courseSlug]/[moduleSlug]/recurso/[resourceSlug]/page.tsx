import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { discoverResources, readMarkdown } from '@/lib/content/github';
import { getCourseBySlug, getOwnEnrollment } from '@/lib/formation/server';
import { MarkdownArticle } from '@/components/formation/MarkdownArticle';

const INSTITUTIONAL_AUTHOR = 'Miguel Hilario Olvera Aguilar';
const READING_METADATA_LINE = /^\*\*(?:Sesión|Estatuto|Estatus|Tipo|Autor|Obra|Edición de referencia|Selección(?: del diplomado)?|Versión(?: de lectura)?|Tramo sugerido|Lectura requerida|Tema de lectura|Fuente(?: doctrinal)?|Función):\*\*/i;

function isInstitutionalReading(markdown: string) {
  const metadataAuthor = markdown.match(/^\*\*Autor:\*\*[ \t]*([^\r\n]+)$/im)?.[1]?.trim();
  if (metadataAuthor === INSTITUTIONAL_AUTHOR) return true;

  const headingAuthor = markdown.match(/^#\s+Lectura\s+\d+\s*·\s*(.+?)\s*$/im)?.[1]?.trim();
  return headingAuthor === INSTITUTIONAL_AUTHOR;
}

function stripLeadingReadingMetadata(markdown: string) {
  const lines = markdown.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) => /^#\s+\S/.test(line.trim()));
  if (headingIndex < 0) return markdown;

  let index = headingIndex + 1;
  while (index < lines.length && !lines[index].trim()) index += 1;

  let removedMetadata = false;
  while (index < lines.length && READING_METADATA_LINE.test(lines[index].trim())) {
    lines.splice(index, 1);
    removedMetadata = true;
    while (index < lines.length && !lines[index].trim()) lines.splice(index, 1);
  }

  if (removedMetadata && lines[index]?.trim() === '---') {
    lines.splice(index, 1);
    while (index < lines.length && !lines[index].trim()) lines.splice(index, 1);
  }

  if (removedMetadata) lines.splice(index, 0, '');
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}

function prepareAcademicMarkdown(markdown: string, kind: string) {
  let prepared = markdown
    .replace(/^\uFEFF?\s*#\s+Sesión\s+\d+\s*·[^\r\n]*(?:\r?\n)+/, '')
    .replace(/^(#{1,6})\s+Bloque\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim, '$1 $2');

  if (kind === 'reading') {
    const institutional = isInstitutionalReading(markdown);
    prepared = prepared.replace(
      /^\s*#\s+Lectura\s+\d+\s*(?:·|:|-)?[^\r\n]*(?:\r?\n)+/i,
      '',
    );

    prepared = institutional
      ? prepared.replace(/^##\s+.*?\s+[—–-]\s+(.+?)\s*$/m, '# $1')
      : prepared.replace(/^##\s+(.+?)\s*$/m, '# $1');

    prepared = stripLeadingReadingMetadata(prepared);
  }

  if (kind === 'activity') {
    prepared = prepared.replace(
      /^(#{1,6})\s+Actividad\s+\d+\s*(?:·|:|-)\s*(.+?)\s*$/gim,
      '$1 $2',
    );
  }

  return prepared;
}

export default async function ResourcePage({ params }: { params: { courseSlug: string; moduleSlug: string; resourceSlug: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/');

  const course = await getCourseBySlug(params.courseSlug);
  if (!course?.source_repository) notFound();

  const enrollment = await getOwnEnrollment(course.id);
  if (!enrollment) redirect(`/formacion/${course.slug}`);

  const { data: module } = await supabase
    .from('course_modules')
    .select('id,title,slug,source_path')
    .eq('course_id', course.id)
    .eq('slug', params.moduleSlug)
    .maybeSingle();
  if (!module?.source_path) notFound();

  const resources = await discoverResources(course.source_repository, module.source_path);
  const navigableResources = resources.filter((item) => item.kind !== 'assessment');
  const assessment = resources.find((item) => item.kind === 'assessment') || null;
  const resourceIndex = navigableResources.findIndex((item) => item.slug === params.resourceSlug);
  const resource = resourceIndex >= 0 ? navigableResources[resourceIndex] : null;
  if (!resource) notFound();

  const previousResource = resourceIndex > 0 ? navigableResources[resourceIndex - 1] : null;
  const nextResource = resourceIndex < navigableResources.length - 1 ? navigableResources[resourceIndex + 1] : null;
  const nextHref = nextResource
    ? `/formacion/${course.slug}/${module.slug}/recurso/${nextResource.slug}`
    : assessment
      ? `/formacion/${course.slug}/${module.slug}/evaluacion`
      : null;
  const nextTitle = nextResource?.title || (assessment ? 'Autoevaluación de la sesión' : null);

  const markdown = await readMarkdown(course.source_repository, resource.path);
  const renderedMarkdown = prepareAcademicMarkdown(markdown, resource.kind);

  return (
    <main className="min-h-screen bg-[#F6F8F7] py-8">
      <div className="mx-auto max-w-4xl px-4">
        <Link href={`/formacion/${course.slug}/${module.slug}`} className="text-sm font-medium text-[#1E6B60] hover:underline">
          ← {module.title}
        </Link>

        {resource.kind === 'private_tool' && (
          <div className="mt-5 rounded-xl border border-violet-200 bg-violet-50 p-4 text-sm text-violet-900">
            <strong>Trabajo privado.</strong> Este recurso no se entrega ni forma parte de la calificación.
          </div>
        )}

        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10">
          <MarkdownArticle markdown={renderedMarkdown} />
        </div>

        <nav aria-label="Navegación entre contenidos de la sesión" className="mt-6 grid grid-cols-2 gap-4">
          <div>
            {previousResource ? (
              <Link
                href={`/formacion/${course.slug}/${module.slug}/recurso/${previousResource.slug}`}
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
            {nextHref && nextTitle ? (
              <Link
                href={nextHref}
                className="group inline-flex w-full items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm transition hover:border-[#7BA69E] hover:bg-[#F8FBFA] sm:w-auto"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Siguiente</span>
                  <span className="block max-w-[220px] truncate text-sm font-semibold text-slate-800">{nextTitle}</span>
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
