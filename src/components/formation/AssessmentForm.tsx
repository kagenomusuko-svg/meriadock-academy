'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AssessmentFeedbackItem, AssessmentQuestion } from '@/types/formation';

interface Result {
  score: number;
  correct_count: number;
  total_questions: number;
  passed: boolean;
  feedback: AssessmentFeedbackItem[];
}

export function AssessmentForm({ assessmentId, questions, passingScore = 60 }: { assessmentId: string; questions: AssessmentQuestion[]; passingScore?: number }) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true); setError(''); setResult(null);
    const response = await fetch('/academia/api/formation/assessment', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assessmentId, responses: answers }),
    });
    const payload = await response.json();
    if (!response.ok) { setError(payload.error || 'No fue posible calificar el intento.'); setLoading(false); return; }
    setResult(payload); setLoading(false); router.refresh();
  };

  return <form onSubmit={submit} className="space-y-8">
    {questions.map((question, index) => {
      const feedback = result?.feedback?.find((item) => item.id === question.id);
      return <fieldset key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <legend className="px-2 text-sm font-semibold text-[#1E4C45]">Pregunta {index + 1}</legend>
        <p className="mb-4 mt-2 leading-7 text-slate-800">{question.prompt}</p>
        <div className="space-y-2">
          {question.options.map((option) => <label key={option.key} className="flex cursor-pointer items-start gap-3 rounded-lg border border-slate-200 px-4 py-3 transition hover:bg-slate-50">
            <input type="radio" name={question.id} value={option.key} checked={answers[question.id] === option.key} onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.key }))} className="mt-1" required />
            <span><strong>{option.key})</strong> {option.text}</span>
          </label>)}
        </div>
        {feedback && <div className={`mt-4 rounded-lg px-4 py-3 text-sm ${feedback.correct ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-900'}`}>
          <strong>{feedback.correct ? 'Correcta.' : 'Aún no.'}</strong>{feedback.correct && feedback.explanation ? ` ${feedback.explanation}` : !feedback.correct ? ' Revisa el material de la sesión antes del siguiente intento.' : ''}
        </div>}
      </fieldset>;
    })}

    <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">Criterio de aprobación: {passingScore}% ({Math.ceil((passingScore / 100) * questions.length)} de {questions.length} reactivos).</div>
    <button disabled={loading || questions.length === 0} className="rounded-lg bg-[#1E4C45] px-6 py-3 font-semibold text-white hover:bg-[#173C37] disabled:opacity-60">{loading ? 'Calificando…' : 'Enviar evaluación'}</button>
    {error && <p className="text-sm text-red-600">{error}</p>}
    {result && <div className={`rounded-xl border p-5 ${result.passed ? 'border-emerald-200 bg-emerald-50' : 'border-amber-200 bg-amber-50'}`}>
      <div className="text-lg font-semibold">Resultado: {result.correct_count}/{result.total_questions} · {result.score}%</div>
      <p className="mt-1 text-sm">{result.passed ? 'Evaluación aprobada.' : 'Todavía no alcanza el mínimo. Puedes revisar el material e intentarlo nuevamente.'}</p>
    </div>}
  </form>;
}
