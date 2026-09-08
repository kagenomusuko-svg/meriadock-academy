'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export function StartCourseButton({ courseId }: { courseId: string }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const start = async () => {
    setLoading(true); setError('');
    const supabase = createClient();
    const { error } = await supabase.rpc('start_course', { p_course_id: courseId });
    if (error) { setError(error.message); setLoading(false); return; }
    router.refresh();
  };

  return <div className="space-y-2">
    <button onClick={start} disabled={loading} className="rounded-lg bg-[#1E4C45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#173C37] disabled:opacity-60">{loading ? 'Preparando acceso…' : 'Comenzar diplomado'}</button>
    {error && <p className="text-sm text-red-600">{error}</p>}
  </div>;
}
