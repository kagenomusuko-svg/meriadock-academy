import 'server-only';
import { cache, type ReactElement } from 'react';
import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { discoverResources, type ContentResource } from '@/lib/content/github';
import { comprobarAccesoAFormacion } from '@/lib/formation/acceso';
import { presentarRecursos } from '@/lib/formation/presentacion';
import {
  leerInscripcion,
  leerPrograma,
  leerSesion,
  leerSesionesDelPrograma,
  type InscripcionPropia,
  type SesionDelPrograma,
} from '@/lib/formation/server';
import type { FormationCourse } from '@/types/formation';
import type { createClient } from '@/lib/supabase/server';
import { EstadoDeFormacion, FalloDeAcceso, FalloDeConsulta } from '@/components/formation/Formacion';

/**
 * Contexto común de las rutas de una sesión (sesión, recurso y
 * autoevaluación; fase 05, O-03-04). Aplica en todas el mismo orden de
 * comprobaciones de servidor, de modo que el acceso directo por URL tenga
 * las mismas restricciones que los listados:
 *
 * 1. sesión y estado de la cuenta (comprobarAccesoAFormacion);
 * 2. programa: inexistente, no publicado o error de consulta;
 * 3. inscripción propia: error de consulta o ausencia (→ programa, aviso);
 * 4. sesión: inexistente, no publicada o error de consulta.
 *
 * Las lecturas 3 y 4 (y la lista de sesiones publicadas con el
 * cumplimiento del titular) se ejecutan en paralelo; se evalúan en el
 * orden indicado. Ocultar un enlace no autoriza: aquí se decide.
 */
export type ContextoDeSesion = {
  supabase: ReturnType<typeof createClient>;
  user: User;
  curso: FormationCourse;
  inscripcion: InscripcionPropia;
  sesion: SesionDelPrograma;
  sesiones: SesionDelPrograma[];
  indice: number;
};

export type Carga = { estado: 'ok'; contexto: ContextoDeSesion } | { estado: 'pagina'; pagina: ReactElement };

/**
 * Una sola ejecución por solicitud (`cache`): el layout de la sesión la
 * adelanta a la transmisión para que la redirección por falta de
 * inscripción sea una respuesta HTTP (fase 06, ampliación correctiva 01,
 * RG-26 B), y la página reutiliza el mismo resultado.
 */
export const cargarSesion = cache(cargarSesionSinCache);

async function cargarSesionSinCache(courseSlug: string, moduleSlug: string): Promise<Carga> {
  const acceso = await comprobarAccesoAFormacion();
  if (acceso.estado !== 'ok') return { estado: 'pagina', pagina: <FalloDeAcceso motivo={acceso.estado} /> };
  const { supabase, user } = acceso;
  const volverAFormacion = { href: '/formacion', texto: 'Volver a Formación' };

  const programa = await leerPrograma(supabase, courseSlug);
  if (programa.estado === 'error') return { estado: 'pagina', pagina: <FalloDeConsulta que="el programa" volver={volverAFormacion} /> };
  if (programa.estado === 'inexistente')
    return {
      estado: 'pagina',
      pagina: (
        <EstadoDeFormacion
          variante="inexistente"
          titulo="No encontramos este programa"
          mensaje="La dirección no corresponde a ningún programa de la Academia. Revisa el enlace o consulta el catálogo académico."
          volver={volverAFormacion}
        />
      ),
    };
  if (programa.estado === 'no-publicado')
    return {
      estado: 'pagina',
      pagina: (
        <EstadoDeFormacion
          variante="no-publicado"
          titulo="Este programa no está disponible actualmente"
          mensaje="El programa no está publicado en este momento. Si cuentas con una inscripción, tu avance registrado se conserva."
          volver={volverAFormacion}
        />
      ),
    };
  const curso = programa.valor;
  const volverAlPrograma = { href: `/formacion/${curso.slug}#sesiones`, texto: 'Volver al programa' };

  const [inscripcion, sesion, sesiones] = await Promise.all([
    leerInscripcion(supabase, user.id, curso.id),
    leerSesion(supabase, curso.id, moduleSlug),
    leerSesionesDelPrograma(supabase, curso.id, user.id, curso.institutional_review),
  ]);

  if (inscripcion.estado === 'error')
    return { estado: 'pagina', pagina: <FalloDeConsulta que="tu inscripción en el programa" volver={volverAFormacion} /> };
  if (!inscripcion.valor) redirect(`/formacion/${curso.slug}?aviso=inscripcion`);

  if (sesion.estado === 'error') return { estado: 'pagina', pagina: <FalloDeConsulta que="la sesión" volver={volverAlPrograma} /> };
  const noPublicada = (
    <EstadoDeFormacion
      variante="no-publicado"
      titulo="Esta sesión no está disponible"
      mensaje="La sesión no está publicada en este momento. Consulta las sesiones disponibles del programa."
      volver={volverAlPrograma}
    />
  );
  if (sesion.estado === 'inexistente')
    return {
      estado: 'pagina',
      pagina: (
        <EstadoDeFormacion
          variante="inexistente"
          titulo="No encontramos esta sesión"
          mensaje="La dirección no corresponde a ninguna sesión de este programa. Revisa el enlace o vuelve al programa."
          volver={volverAlPrograma}
        />
      ),
    };
  if (sesion.estado === 'no-publicado') return { estado: 'pagina', pagina: noPublicada };

  if (sesiones.estado === 'error') return { estado: 'pagina', pagina: <FalloDeConsulta que="la sesión" volver={volverAlPrograma} /> };
  const indice = sesiones.valor.findIndex((s) => s.id === sesion.valor.id);
  // Publicada en la consulta individual pero ausente de la lista: se trata
  // como no publicada (cambio de estado entre ambas lecturas).
  if (indice < 0) return { estado: 'pagina', pagina: noPublicada };

  return {
    estado: 'ok',
    contexto: { supabase, user, curso, inscripcion: inscripcion.valor, sesion: sesiones.valor[indice], sesiones: sesiones.valor, indice },
  };
}

/** Recursos de la sesión en la fuente académica (descubrimiento protegido). */
export type RecursosDeSesion = { estado: 'ok'; valor: ContentResource[] } | { estado: 'sin-fuente' } | { estado: 'error' };

export async function leerRecursosDeSesion(curso: FormationCourse, sesion: SesionDelPrograma): Promise<RecursosDeSesion> {
  if (!curso.source_repository || !sesion.source_path) return { estado: 'sin-fuente' };
  try {
    return { estado: 'ok', valor: presentarRecursos(await discoverResources(curso.source_repository, sesion.source_path)) };
  } catch {
    return { estado: 'error' };
  }
}

/** Error de la fuente académica: no equivale a la inexistencia del contenido. */
export function ErrorDeFuente({ volver }: { volver: { href: string; texto: string } }) {
  return (
    <EstadoDeFormacion
      variante="fuente"
      titulo="No se pudo cargar el contenido académico"
      mensaje="La fuente académica no respondió correctamente. El contenido no se ha retirado: inténtalo de nuevo en un momento."
      reintentar
      volver={volver}
    />
  );
}
