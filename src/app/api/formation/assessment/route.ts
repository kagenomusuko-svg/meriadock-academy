import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { readMarkdown } from '@/lib/content/github';
import { parseAssessmentMarkdown } from '@/lib/content/assessment';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const { assessmentId, responses } = await request.json();
    if (!assessmentId || !responses) return NextResponse.json({ error: 'Solicitud incompleta.' }, { status: 400 });

    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Sesión no autenticada.' }, { status: 401 });

    const { data: assessment, error: assessmentError } = await supabase
      .from('assessments')
      .select('id,course_id,source_path')
      .eq('id', assessmentId)
      .single();
    if (assessmentError || !assessment) return NextResponse.json({ error: 'Evaluación no disponible.' }, { status: 404 });

    const { data: course } = await supabase
      .from('courses')
      .select('source_repository')
      .eq('id', assessment.course_id)
      .single();
    if (!course?.source_repository || !assessment.source_path) return NextResponse.json({ error: 'Fuente académica no configurada.' }, { status: 500 });

    const markdown = await readMarkdown(course.source_repository, assessment.source_path);
    const parsed = parseAssessmentMarkdown(markdown);

    const { data, error } = await supabase.rpc('submit_assessment', {
      p_assessment_id: assessmentId,
      p_responses: responses,
    });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    const feedback = (data.feedback || []).map((item: any) => ({
      ...item,
      explanation: item.correct ? parsed.explanations[item.id] || null : null,
    }));

    return NextResponse.json({ ...data, feedback });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Error inesperado.' }, { status: 500 });
  }
}
