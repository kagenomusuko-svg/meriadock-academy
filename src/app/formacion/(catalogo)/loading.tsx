import { Loading } from '@/components/ui/States';

/**
 * Mientras el servidor consulta Formación (fase 05). Desde la ampliación
 * correctiva 01 de la fase 06, los estados de carga están en cada página y
 * no en `formacion/`: así envuelven sólo la página, y los layouts que
 * comprueban el acceso y la inscripción quedan fuera del límite de carga
 * (sus redirecciones se resuelven antes de transmitir; RG-26 B).
 */
export default function CargandoFormacion() {
  return <Loading label="Cargando la información académica…" />;
}
