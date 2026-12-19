import { BookOpen } from 'lucide-react';
import type { Obra } from '@/lib/biblioteca/catalogo';
import { EstadoDeFormacion } from '@/components/formation/Formacion';

/**
 * Piezas comunes de la Biblioteca (fase 07, F07-01), con el sistema visual
 * de las fases 02 a 05.
 */

/** Datos de autoría y edición, en una línea. */
export function datosDeEdicion(obra: Pick<Obra, 'autor' | 'anio'>) {
  return [obra.autor, obra.anio ? String(obra.anio) : null].filter(Boolean).join(' · ');
}

/**
 * Portada reducida por el optimizador de la aplicación de publicaciones
 * (`srcSet`), con proporción fija 2:3 para no desplazar la página al
 * cargar. Es decorativa: el título acompaña siempre a la portada.
 */
export function Portada({ obra, tamanos, prioridad = false, className = '' }: { obra: Obra; tamanos: string; prioridad?: boolean; className?: string }) {
  return (
    <div className={`relative aspect-[2/3] overflow-hidden rounded-xl border border-slate-200 bg-tinte-gris ${className}`}>
      {obra.portada ? (
        // eslint-disable-next-line @next/next/no-img-element -- la imagen la optimiza la aplicación de publicaciones.
        <img
          src={obra.portada.src}
          srcSet={obra.portada.srcSet}
          sizes={tamanos}
          alt=""
          width={384}
          height={576}
          loading={prioridad ? 'eager' : 'lazy'}
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-verde-900">
          <BookOpen size={32} />
        </span>
      )}
    </div>
  );
}

/** Error al consultar el catálogo: no equivale a una biblioteca vacía. */
export function FalloDeBiblioteca() {
  return (
    <EstadoDeFormacion
      antetitulo="Biblioteca"
      variante="fuente"
      titulo="No se pudo consultar la biblioteca"
      mensaje="Ocurrió un error al consultar el catálogo de publicaciones. Esto no significa que no existan obras: inténtalo de nuevo en un momento."
      reintentar
    />
  );
}

/** Obra sin ubicación servida: tiene ficha, pero no lectura. */
export function LecturaNoDisponible({ id }: { id: string }) {
  return (
    <EstadoDeFormacion
      antetitulo="Biblioteca"
      variante="inexistente"
      titulo="Lectura no disponible"
      mensaje="La versión de lectura de esta obra todavía no está disponible en la Biblioteca."
      volver={{ href: `/biblioteca/${id}`, texto: 'Volver a la ficha' }}
    />
  );
}
