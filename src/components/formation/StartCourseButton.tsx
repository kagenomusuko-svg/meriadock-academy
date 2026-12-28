'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PlayCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { CORREO_CONTACTO } from '@/lib/institucional';
import { Button } from '@/components/ui/Button';
import { clasificarError, type ResultadoDeOperacion } from './operaciones';

/**
 * Inicio del programa con el contrato vigente (`start_course`). El servicio
 * decide el acceso con los permisos existentes (`access_mode`,
 * `course_access_grants`); la interfaz no lo presume ni lo sustituye.
 */
export function StartCourseButton({ courseId, abierto, conCosto = false }: { courseId: string; abierto: boolean; conCosto?: boolean }) {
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

  const iniciar = async () => {
    setEnviando(true);
    setFallo(null);
    let resultado: ResultadoDeOperacion | null = null;
    try {
      const { error } = await createClient().rpc('start_course', { p_course_id: courseId });
      if (error) resultado = clasificarError(error);
    } catch {
      resultado = 'red';
    }
    // Respuesta tardía tras abandonar la página: no altera nada.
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
      <Button onClick={iniciar} disabled={enviando} icon={<PlayCircle size={18} />}>
        {enviando ? 'Iniciando…' : 'Iniciar programa'}
      </Button>
      {fallo ? (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-cuerpo text-red-900">
          {fallo === 'red' ? (
            <p>No fue posible comunicarse con el servicio. Tu inscripción no se modificó: revisa tu conexión e inténtalo de nuevo.</p>
          ) : fallo === 'sesion' ? (
            <p>Tu sesión ya no es válida. Vuelve a iniciar sesión para continuar.</p>
          ) : (
            <p>
              El servicio no permitió iniciar este programa
              {abierto ? '.' : conCosto ? '. Para iniciarlo, el Instituto debe confirmar antes tu inscripción.' : '. Su acceso está sujeto a autorización.'} Si consideras que tu cuenta debería poder iniciarlo,
              escribe a{' '}
              <a href={`mailto:${CORREO_CONTACTO}`} className="font-semibold underline underline-offset-2">
                {CORREO_CONTACTO}
              </a>
              .
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
