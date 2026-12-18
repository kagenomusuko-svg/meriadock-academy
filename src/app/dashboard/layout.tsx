import { adelantarComprobacionDeAcceso } from '@/lib/acceso-de-servidor';

/**
 * El resumen académico (fase 06, ampliación correctiva 01, RG-26 B): la comprobación de
 * acceso de servidor se ejecuta fuera del límite de carga, de modo que una
 * persona sin sesión validada, suspendida o inactiva recibe una
 * redirección HTTP, también sin JavaScript. Los fallos transitorios no
 * redirigen: los presenta la página (O-03-04).
 */
export default async function Layout({ children }: { children: React.ReactNode }) {
  await adelantarComprobacionDeAcceso();
  return children;
}
