import { Loading } from '@/components/ui/States';

/** Mientras el servidor consulta Formación (fase 05). */
export default function CargandoFormacion() {
  return <Loading label="Cargando la información académica…" />;
}
