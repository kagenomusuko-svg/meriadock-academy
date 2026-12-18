import { Loading } from '@/components/ui/States';

/** Mientras el servidor consulta el resumen académico (fase 04). */
export default function CargandoResumen() {
  return <Loading label="Cargando el resumen académico…" />;
}
