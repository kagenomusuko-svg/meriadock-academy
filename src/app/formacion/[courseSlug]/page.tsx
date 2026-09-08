import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Award, CheckCircle2, Circle, Presentation } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { discoverResources } from '@/lib/content/github';
import { getCourseBySlug, getCourseModules, getCourseProgress, getOwnEnrollment } from '@/lib/formation/server';
import { ResourceTile } from '@/components/formation/ResourceTile';
import { StartCourseButton } from '@/components/formation/StartCourseButton';

export default async function CoursePage({ params }: { params: { courseSlug: string } }) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/');
  const course=await getCourseBySlug(params.courseSlug);
  if (!course) notFound();

  const [modules, enrollment, progress] = await Promise.all([
    getCourseModules(course.id), getOwnEnrollment(course.id), getCourseProgress(course.id),
  ]);

  let presentation: any[] = [];
  let contentError = '';
  if (course.source_repository && course.source_root) {
    try { presentation = await discoverResources(course.source_repository, `${course.source_root}/Presentacion_Diplomado`); }
    catch (error) { contentError = error instanceof Error ? error.message : 'No fue posible cargar la presentación.'; }
  }

  let completedModules = new Set<string>();
  if (enrollment) {
    const moduleIds = modules.map((m) => m.id);
    const [{ data: lessons }, { data: assessments }] = await Promise.all([
      supabase.from('lessons').select('id,module_id').in('module_id', moduleIds).eq('slug','recorrido-completo'),
      supabase.from('assessments').select('id,module_id').in('module_id', moduleIds).eq('slug','evaluacion'),
    ]);
    const [{ data: completions }, { data: attempts }] = await Promise.all([
      lessons?.length ? supabase.from('lesson_completions').select('lesson_id').eq('user_id', user.id).in('lesson_id', lessons.map((x:any)=>x.id)) : Promise.resolve({data:[]}),
      assessments?.length ? supabase.from('assessment_attempts').select('assessment_id').eq('user_id', user.id).eq('passed',true).in('assessment_id',assessments.map((x:any)=>x.id)) : Promise.resolve({data:[]}),
    ]);
    const doneLessons = new Set((completions||[]).map((x:any)=>x.lesson_id));
    const doneAssessments = new Set((attempts||[]).map((x:any)=>x.assessment_id));
    const lessonByModule = new Map((lessons||[]).map((x:any)=>[x.module_id,x.id]));
    const assessmentByModule = new Map((assessments||[]).map((x:any)=>[x.module_id,x.id]));
    completedModules = new Set(modules.filter((m)=>doneLessons.has(lessonByModule.get(m.id)) && doneAssessments.has(assessmentByModule.get(m.id))).map((m)=>m.id));
  }

  let certificateId: string | null = null;
  if (enrollment && progress.accredited) {
    const { data: certificate } = await supabase
      .from('certificates')
      .select('id')
      .eq('enrollment_id', enrollment.id)
      .eq('user_id', user.id)
      .maybeSingle();
    certificateId = certificate?.id || null;
  }

  return <main className="min-h-screen bg-[#F6F8F7] py-8">
    <div className="mx-auto max-w-6xl px-4">
      <Link href="/formacion" className="text-sm font-medium text-[#1E6B60] hover:underline">← Mis diplomados</Link>
      <section className="mt-4 overflow-hidden rounded-2xl bg-[#1E4C45] text-white shadow-sm">
        <div className="grid gap-6 p-7 md:grid-cols-[1fr_280px] md:items-center">
          <div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#C9DBD7]">Diplomado</p><h1 className="mt-2 text-3xl font-semibold">{course.title}</h1><p className="mt-3 max-w-3xl leading-7 text-[#E7EFED]">{course.description}</p></div>
          <div className="rounded-xl bg-white/10 p-5"><div className="flex justify-between text-sm"><span>Avance</span><strong>{progress.percent}%</strong></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full bg-white" style={{width:`${progress.percent}%`}} /></div><p className="mt-3 text-sm text-[#D9E5E2]">{progress.completedModules} de {progress.totalModules} sesiones acreditadas</p></div>
        </div>
      </section>

      {!enrollment && <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"><h2 className="font-semibold text-slate-900">Tu recorrido aún no ha comenzado</h2><p className="mb-4 mt-1 text-sm text-slate-600">Al comenzar se crea tu inscripción y se habilitan las sesiones, el progreso y las evaluaciones.</p><StartCourseButton courseId={course.id} /></div>}

      {certificateId && <Link href={`/certificados/${certificateId}`} className="mt-6 flex items-center gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-900 shadow-sm transition hover:border-emerald-300 hover:shadow-md"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white"><Award size={26} /></div><div><h2 className="font-semibold">Diplomado acreditado</h2><p className="mt-1 text-sm text-emerald-800">Consulta, imprime o guarda tu certificado con folio y código QR de verificación.</p></div></Link>}

      <section className="mt-8"><div className="mb-4 flex items-center gap-2"><Presentation size={22} className="text-[#1E4C45]"/><h2 className="text-xl font-semibold text-slate-900">Presentación</h2></div>
        {contentError ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{contentError}</div> : <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{presentation.map((resource)=> <ResourceTile key={resource.path} title={resource.title} kind="supplemental" href={`/formacion/${course.slug}/presentacion/recurso/${resource.slug}`} />)}</div>}
      </section>

      <section className="mt-10"><h2 className="text-xl font-semibold text-slate-900">Sesiones</h2><div className="mt-4 grid gap-3">
        {modules.map((module)=> <Link key={module.id} href={enrollment ? `/formacion/${course.slug}/${module.slug}` : '#'} className={`flex items-center gap-4 rounded-xl border bg-white p-4 shadow-sm ${enrollment ? 'border-slate-200 hover:border-[#7BA69E]' : 'cursor-not-allowed border-slate-100 opacity-60'}`}>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E7F0EE] font-semibold text-[#1E4C45]">{module.position}</div><div className="min-w-0 flex-1"><h3 className="font-semibold text-slate-800">{module.title}</h3><p className="mt-1 text-xs text-slate-500">{completedModules.has(module.id) ? 'Recorrido y evaluación completados' : enrollment ? 'Disponible' : 'Comienza el diplomado para acceder'}</p></div>{completedModules.has(module.id) ? <CheckCircle2 className="text-emerald-600" size={22}/> : <Circle className="text-slate-300" size={22}/>}</Link>)}
      </div></section>
    </div>
  </main>;
}
