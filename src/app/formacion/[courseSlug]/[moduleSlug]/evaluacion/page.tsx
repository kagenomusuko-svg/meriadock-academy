import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft, Award } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { discoverResources, readMarkdown } from '@/lib/content/github';
import { parseAssessmentMarkdown } from '@/lib/content/assessment';
import { getCourseBySlug, getOwnEnrollment } from '@/lib/formation/server';
import { AssessmentForm } from '@/components/formation/AssessmentForm';

export default async function AssessmentPage({ params }: { params: { courseSlug: string; moduleSlug: string } }) {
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
  const previousResource = navigableResources.length ? navigableResources[navigableResources.length - 1] : null;

  const { data: assessment } = await supabase
    .from('assessments')
    .select('id,title,source_path,passing_score')
    .eq('module_id', module.id)
    .eq('slug', 'evaluacion')
    .eq('status', 'published')
    .maybeSingle();
  if (!assessment?.source_path) notFound();

  const markdown = await readMarkdown(course.source_repository, assessment.source_path);
  const parsed = parseAssessmentMarkdown(markdown);

  const { data: attempts } = await supabase
    .from('assessment_attempts')
    .select('attempt_number,score,passed,submitted_at')
    .eq('user_id', user.id)
    .eq('assessment_id', assessment.id)
    .order('attempt_number', { ascending: false })
    .limit(5);

  let certificate: { certificate_number: string; verification_token: string; status: string } | null = null;
  if (enrollment.accredited_at) {
    const { data } = await supabase
      .from('certificates')
      .select('certificate_number,verification_token,status')
      .eq('enrollment_id', enrollment.id)
      .eq('user_id', user.id)
      .maybeSingle();
    certificate = data || null;
  }

  return (
    <main className="min-h-screen bg-[#F6F8F7] py-8">
      <div className="mx-auto max-w-3xl px-4">
        <Link href={`/formacion/${course.slug}/${module.slug}`} className="text-sm font-medium text-[#1E6B60] hover:underline">
          ← {module.title}
        </Link>

        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E6B60]">Evaluación</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">{assessment.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Cada respuesta correcta habilita su explicación conceptual. Las respuestas incorrectas pueden revisarse y volver a intentarse.
          </p>
        </div>

        {certificate?.status === 'issued' && (
          <div className="mt-6 rounded-2xl border border-[#BFD3CE] bg-white p-5 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E7F0EE] text-[#1E4C45]">
                <Award size={26} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E6B60]">Diplomado acreditado</p>
                <h2 className="mt-1 text-lg font-semibold text-slate-900">Tu certificado ya está disponible</h2>
                <p className="mt-1 text-sm text-slate-600">Folio: {certificate.certificate_number}</p>
              </div>
              <Link
                href={`/certificado/${certificate.verification_token}`}
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-[#1E4C45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#173d37]"
              >
                Ver y descargar certificado
              </Link>
            </div>
          </div>
        )}

        {attempts?.length ? (
          <div className="my-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-sm font-semibold text-slate-800">Intentos recientes</div>
            <div className="mt-2 flex flex-wrap gap-2">
              {attempts.map((a: any) => (
                <span
                  key={a.attempt_number}
                  className={`rounded-full px-3 py-1 text-xs font-medium ${a.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}
                >
                  #{a.attempt_number} · {a.score}% {a.passed ? '✓' : ''}
                </span>
              ))}
            </div>
          </div>
        ) : null}

        <AssessmentForm
          assessmentId={assessment.id}
          questions={parsed.questions}
          passingScore={Number(assessment.passing_score || 60)}
        />

        {previousResource ? (
          <nav aria-label="Navegación de la evaluación" className="mt-6 border-t border-slate-200 pt-6">
            <Link
              href={`/formacion/${course.slug}/${module.slug}/recurso/${previousResource.slug}`}
              className="group inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-[#7BA69E] hover:bg-[#F8FBFA]"
            >
              <ArrowLeft size={20} className="shrink-0 text-[#1E6B60] transition group-hover:-translate-x-0.5" />
              <span className="min-w-0">
                <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Anterior</span>
                <span className="block max-w-[220px] truncate text-sm font-semibold text-slate-800">{previousResource.title}</span>
              </span>
            </Link>
          </nav>
        ) : null}
      </div>
    </main>
  );
}
