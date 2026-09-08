import 'server-only';
import { createClient } from '@/lib/supabase/server';
import type { CourseProgress, FormationCourse, FormationModule } from '@/types/formation';

export async function getAuthenticatedContext() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function getCourseBySlug(slug: string): Promise<FormationCourse | null> {
  const supabase = createClient();
  const { data } = await supabase
    .from('courses')
    .select('id,title,description,status,access_mode,slug,source_repository,source_root')
    .eq('slug', slug)
    .eq('status', 'published')
    .maybeSingle();
  return (data as FormationCourse | null) || null;
}

export async function getCourseModules(courseId: string): Promise<FormationModule[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from('course_modules')
    .select('id,course_id,title,description,position,status,slug,source_path')
    .eq('course_id', courseId)
    .eq('status', 'published')
    .order('position');
  return (data as FormationModule[]) || [];
}

export async function getOwnEnrollment(courseId: string) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from('enrollments')
    .select('id,status,started_at,completed_at,accredited_at')
    .eq('course_id', courseId)
    .eq('user_id', user.id)
    .maybeSingle();
  return data;
}

export async function getCourseProgress(courseId: string): Promise<CourseProgress> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const modules = await getCourseModules(courseId);

  if (!user || modules.length === 0) {
    return { completedModules: 0, totalModules: modules.length, percent: 0, accredited: false };
  }

  const { data: enrollment } = await supabase
    .from('enrollments')
    .select('id,status')
    .eq('course_id', courseId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!enrollment) {
    return { completedModules: 0, totalModules: modules.length, percent: 0, accredited: false };
  }

  const moduleIds = modules.map((module) => module.id);
  const [{ data: lessons }, { data: assessments }] = await Promise.all([
    supabase.from('lessons').select('id,module_id').in('module_id', moduleIds).eq('slug', 'recorrido-completo'),
    supabase.from('assessments').select('id,module_id').in('module_id', moduleIds).eq('slug', 'evaluacion'),
  ]);

  const lessonIds = (lessons || []).map((lesson: any) => lesson.id);
  const assessmentIds = (assessments || []).map((assessment: any) => assessment.id);

  const [{ data: completions }, { data: attempts }] = await Promise.all([
    lessonIds.length
      ? supabase.from('lesson_completions').select('lesson_id').eq('user_id', user.id).in('lesson_id', lessonIds)
      : Promise.resolve({ data: [] as any[] }),
    assessmentIds.length
      ? supabase.from('assessment_attempts').select('assessment_id').eq('user_id', user.id).in('assessment_id', assessmentIds).eq('passed', true)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const completedLessonIds = new Set((completions || []).map((row: any) => row.lesson_id));
  const passedAssessmentIds = new Set((attempts || []).map((row: any) => row.assessment_id));
  const lessonByModule = new Map((lessons || []).map((row: any) => [row.module_id, row.id]));
  const assessmentByModule = new Map((assessments || []).map((row: any) => [row.module_id, row.id]));

  const completedModules = modules.filter((module) => {
    const lessonId = lessonByModule.get(module.id);
    const assessmentId = assessmentByModule.get(module.id);
    return Boolean(lessonId && assessmentId && completedLessonIds.has(lessonId) && passedAssessmentIds.has(assessmentId));
  }).length;

  return {
    completedModules,
    totalModules: modules.length,
    percent: modules.length ? Math.round((completedModules / modules.length) * 100) : 0,
    accredited: enrollment.status === 'accredited',
  };
}
