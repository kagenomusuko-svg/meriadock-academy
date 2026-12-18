import { cargarSesion } from '@/lib/formation/contexto';

/**
 * Rutas de una sesión (sesión, recurso y autoevaluación; fase 06,
 * ampliación correctiva 01, RG-26 B): el contexto de la sesión se carga
 * aquí, fuera del límite de carga de cada página, para que la redirección
 * por falta de inscripción sea una respuesta HTTP. Los demás estados
 * (programa o sesión inexistentes o no publicados, errores de consulta) los
 * presenta la página con el mismo resultado, que `cache` no repite.
 */
export default async function LayoutDeSesion({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { courseSlug: string; moduleSlug: string };
}) {
  await cargarSesion(params.courseSlug, params.moduleSlug);
  return children;
}
