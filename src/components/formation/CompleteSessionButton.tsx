'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Flag } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/Button';
import { clasificarError, type ResultadoDeOperacion } from './operaciones';

/** Registro del recorrido de la sesión con el contrato vigente (`mark_lesson_complete`). */
export function CompleteSessionButton({ lessonId, completed }: { lessonId: string; completed: boolean }) {
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState<ResultadoDeOperacion | null>(null);
  const router = useRouter();
  const montado = useRef(true);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  if (completed) {
    return (
      <p className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-etiqueta font-semibold text-emerald-800">
        <CheckCircle2 aria-hidden="true" size={18} /> Recorrido de la sesión registrado
      </p>
    );
  }

  const registrar = async () => {
    setEnviando(true);
    setFallo(null);
    let resultado: ResultadoDeOperacion | null = null;
    try {
      const { error } = await createClient().rpc('mark_lesson_complete', { p_lesson_id: lessonId });
      if (error) resultado = clasificarError(error);
    } catch {
      resultado = 'red';
    }
    if (!montado.current) return;
    if (resultado) {
      setFallo(resultado);
      setEnviando(false);
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-3">
      <Button onClick={registrar} disabled={enviando} icon={<Flag size={18} />}>
        {enviando ? 'Registrando…' : 'Registrar el recorrido de la sesión'}
      </Button>
      {fallo ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-cuerpo text-red-900">
          {fallo === 'red'
            ? 'No fue posible comunicarse con el servicio. El recorrido no se registró: inténtalo de nuevo.'
            : fallo === 'sesion'
              ? 'Tu sesión ya no es válida. Vuelve a iniciar sesión para registrar el recorrido.'
              : 'El servicio no permitió registrar el recorrido de esta sesión.'}
        </p>
      ) : null}
    </div>
  );
}
