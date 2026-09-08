'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { CheckCircle2 } from 'lucide-react';

export function CompleteSessionButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  if (completed) return <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"><CheckCircle2 size={18} /> Recorrido de la sesión completado</div>;

  const complete = async () => {
    setLoading(true); setError('');
    const supabase = createClient();
    const { error } = await supabase.rpc('mark_lesson_complete', { p_lesson_id: lessonId });
    if (error) { setError(error.message); setLoading(false); return; }
    router.refresh();
  };

  return <div className="space-y-2">
    <button onClick={complete} disabled={loading} className="rounded-lg bg-[#1E4C45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#173C37] disabled:opacity-60">{loading ? 'Registrando…' : 'Marcar recorrido de la sesión como completado'}</button>
    {error && <p className="text-sm text-red-600">{error}</p>}
  </div>;
}
