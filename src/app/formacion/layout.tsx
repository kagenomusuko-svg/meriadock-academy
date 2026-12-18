import { adelantarComprobacionDeAcceso } from '@/lib/acceso-de-servidor';

/**
 * Formación (fase 06, ampliación correctiva 01, RG-26 B): la comprobación
 * de acceso de servidor (sesión validada por Auth y estado de la cuenta)
 * se ejecuta aquí, fuera de los límites de carga de las páginas. Una
 * persona sin sesión, suspendida o inactiva recibe una redirección HTTP
 * antes de que se transmita contenido; los fallos transitorios no
 * redirigen y los presenta la página (O-03-04).
 */
export default async function LayoutDeFormacion({ children }: { children: React.ReactNode }) {
  await adelantarComprobacionDeAcceso();
  return children;
}
