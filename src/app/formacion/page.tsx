import Link from 'next/link';
import { redirect } from 'next/navigation';
import { BookOpen, CheckCircle2, GraduationCap } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getCourseProgress } from '@/lib/formation/server';

export default async function FormationPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/');

  const { data: courses } = await supabase
    .from('courses')
    .select('id,title,description,slug,access_mode')
    .eq('status', 'published')
    .order('created_at');

  const cards = await Promise.all((courses || []).map(async (course: any) => {
    const progress = await getCourseProgress(course.id);
    const { data: enrollment } = await supabase
      .from('enrollments')
      .select('status')
      .eq('course_id', course.id)
      .eq('user_id', user.id)
      .maybeSingle();
    return { course, progress, enrollment };
  }));

  return <main className="min-h-screen bg-[#F6F8F7] py-10">
    <div className="mx-auto max-w-6xl px-4">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#1E6B60]">Formación</p><h1 className="mt-2 text-3xl font-semibold text-slate-900">Mis diplomados</h1><p className="mt-2 max-w-2xl text-slate-600">Continúa tu recorrido, consulta recursos y revisa tu avance académico.</p></div>
        <GraduationCap className="hidden text-[#1E4C45] sm:block" size={42} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {cards.map(({ course, progress, enrollment }: any) => <Link key={course.id} href={`/formacion/${course.slug}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="bg-[#1E4C45] px-6 py-5 text-white"><div className="flex items-center gap-3"><BookOpen size={26} /><h2 className="text-xl font-semibold">{course.title}</h2></div></div>
          <div className="p-6">
            <p className="min-h-[48px] text-sm leading-6 text-slate-600">{course.description}</p>
            <div className="mt-6 flex items-center justify-between text-sm"><span className="font-medium text-slate-700">{enrollment ? `${progress.completedModules} de ${progress.totalModules} sesiones` : 'Disponible para comenzar'}</span><span className="font-semibold text-[#1E4C45]">{progress.percent}%</span></div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#1E6B60]" style={{ width: `${progress.percent}%` }} /></div>
            {progress.accredited && <div className="mt-4 flex items-center gap-2 text-sm font-semibold text-emerald-700"><CheckCircle2 size={17} /> Diplomado acreditado</div>}
          </div>
        </Link>)}
      </div>
    </div>
  </main>;
}
