import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { discoverResources } from '@/lib/content/github';
import { getCourseBySlug, getCourseModules, getOwnEnrollment } from '@/lib/formation/server';
import { ResourceTile } from '@/components/formation/ResourceTile';
import { CompleteSessionButton } from '@/components/formation/CompleteSessionButton';

export default async function ModulePage({ params }: { params: { courseSlug: string; moduleSlug: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/');

  const course = await getCourseBySlug(params.courseSlug);
  if (!course) notFound();

  const enrollment = await getOwnEnrollment(course.id);
  if (!enrollment) redirect(`/formacion/${course.slug}`);

  const { data: module } = await supabase
    .from('course_modules')
    .select('*')
    .eq('course_id', course.id)
    .eq('slug', params.moduleSlug)
    .eq('status', 'published')
    .maybeSingle();
  if (!module) notFound();

  const modules = await getCourseModules(course.id);
  const currentIndex = modules.findIndex((item) => item.id === module.id);
  const previousModule = currentIndex > 0 ? modules[currentIndex - 1] : null;
  const nextModule = currentIndex >= 0 && currentIndex < modules.length - 1 ? modules[currentIndex + 1] : null;

  const { data: lesson } = await supabase
    .from('lessons')
    .select('id')
    .eq('module_id', module.id)
    .eq('slug', 'recorrido-completo')
    .maybeSingle();

  const { data: completion } = lesson
    ? await supabase
        .from('lesson_completions')
        .select('id')
        .eq('user_id', user.id)
        .eq('lesson_id', lesson.id)
        .maybeSingle()
    : { data: null };

  const { data: assessment } = await supabase
    .from('assessments')
    .select('id,passing_score')
    .eq('module_id', module.id)
    .eq('slug', 'evaluacion')
    .maybeSingle();

  const { data: passed } = assessment
    ? await supabase
        .from('assessment_attempts')
        .select('id')
        .eq('user_id', user.id)
        .eq('assessment_id', assessment.id)
        .eq('passed', true)
        .limit(1)
        .maybeSingle()
    : { data: null };

  let resources: any[] = [];
  let contentError = '';
  if (course.source_repository && module.source_path) {
    try {
      resources = await discoverResources(course.source_repository, module.source_path);
    } catch (error) {
      contentError = error instanceof Error ? error.message : 'No fue posible cargar los recursos.';
    }
  }

  const groups = ['Contenido', 'Lecturas', 'Actividades', 'Trabajo privado'];

  return (
    <main className="min-h-screen bg-[#F6F8F7] py-8">
      <div className="mx-auto max-w-6xl px-4">
        <Link href={`/formacion/${course.slug}`} className="text-sm font-medium text-[#1E6B60] hover:underline">
          ← Volver al diplomado
        </Link>

        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E6B60]">Sesión {module.position}</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">{module.title}</h1>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className={`rounded-full px-3 py-1 font-medium ${completion ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
              {completion ? 'Recorrido completado' : 'Recorrido pendiente'}
            </span>
            <span className={`rounded-full px-3 py-1 font-medium ${passed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
              {passed ? 'Evaluación aprobada' : 'Evaluación pendiente'}
            </span>
          </div>
        </div>

        {contentError ? (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{contentError}</div>
        ) : (
          groups.map((group) => {
            const items = resources.filter((resource) => resource.group === group);
            if (!items.length) return null;
            return (
              <section key={group} className="mt-8">
                <h2 className="mb-4 text-lg font-semibold text-slate-900">{group}</h2>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {items.map((resource) => (
                    <ResourceTile
                      key={resource.path}
                      title={resource.title}
                      kind={resource.kind}
                      href={`/formacion/${course.slug}/${module.slug}/recurso/${resource.slug}`}
                    />
                  ))}
                </div>
              </section>
            );
          })
        )}

        {assessment && (
          <section className="mt-8">
            <h2 className="mb-4 text-lg font-semibold text-slate-900">Evaluación</h2>
            <div className="grid max-w-sm grid-cols-1">
              <ResourceTile
                title="Autoevaluación de la sesión"
                kind="assessment"
                href={`/formacion/${course.slug}/${module.slug}/evaluacion`}
                subtitle={passed ? 'Aprobada' : '5 reactivos · mínimo 3 correctos'}
              />
            </div>
          </section>
        )}

        {lesson && (
          <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="font-semibold text-slate-900">Cierre de la sesión</h2>
            <p className="mb-4 mt-1 text-sm leading-6 text-slate-600">
              Cuando hayas recorrido los materiales de esta sesión, registra su finalización. La acreditación del módulo requiere también aprobar la evaluación.
            </p>
            <CompleteSessionButton lessonId={lesson.id} completed={Boolean(completion)} />
          </section>
        )}

        <nav aria-label="Navegación entre sesiones" className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-200 pt-6">
          <div>
            {previousModule ? (
              <Link
                href={`/formacion/${course.slug}/${previousModule.slug}`}
                className="group inline-flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-[#7BA69E] hover:bg-[#F8FBFA] sm:w-auto"
              >
                <ArrowLeft size={20} className="shrink-0 text-[#1E6B60] transition group-hover:-translate-x-0.5" />
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Anterior</span>
                  <span className="block truncate text-sm font-semibold text-slate-800">Sesión {previousModule.position}</span>
                </span>
              </Link>
            ) : null}
          </div>

          <div className="flex justify-end">
            {nextModule ? (
              <Link
                href={`/formacion/${course.slug}/${nextModule.slug}`}
                className="group inline-flex w-full items-center justify-end gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-right shadow-sm transition hover:border-[#7BA69E] hover:bg-[#F8FBFA] sm:w-auto"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Siguiente</span>
                  <span className="block truncate text-sm font-semibold text-slate-800">Sesión {nextModule.position}</span>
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
