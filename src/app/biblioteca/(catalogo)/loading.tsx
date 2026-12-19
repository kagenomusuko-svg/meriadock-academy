import { Loading } from '@/components/ui/States';

/** Mientras el servidor consulta la Biblioteca (fase 07, F07-01). */
export default function CargandoBiblioteca() {
  return <Loading label="Cargando la Biblioteca…" />;
}
