import { adelantarComprobacionDeAcceso } from '@/lib/acceso-de-servidor';

/**
 * Biblioteca (fase 07, F07-01; D-39: sólo con sesión). La comprobación de
 * acceso de servidor común al portal se adelanta aquí, fuera de los límites
 * de carga, como en Formación (RG-26 B): sin sesión, o con la cuenta
 * suspendida o inactiva, la redirección se responde antes de transmitir
 * contenido. Los fallos transitorios los presenta la página (O-03-04).
 */
export default async function LayoutDeBiblioteca({ children }: { children: React.ReactNode }) {
  await adelantarComprobacionDeAcceso();
  return children;
}
