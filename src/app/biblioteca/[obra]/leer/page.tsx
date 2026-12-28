import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { comprobarAccesoDeServidor } from '@/lib/acceso-de-servidor';
import { leerObra } from '@/lib/biblioteca/servidor';
import { tituloCompleto } from '@/lib/biblioteca/catalogo';
import { EstadoDeFormacion, FalloDeAcceso } from '@/components/formation/Formacion';
import { FalloDeBiblioteca, LecturaNoDisponible } from '@/components/biblioteca/Biblioteca';
import { LectorPdf } from '@/components/biblioteca/LectorPdf';

/**
 * Lectura de una obra en el Instituto (fase 07, F07-01; D-39: lector
 * integrado, sólo con sesión). El PDF definitivo lo sirve la aplicación de
 * publicaciones en el mismo dominio.
 */
export const dynamic = 'force-dynamic';

export default async function LecturaDeObraPage({ params }: { params: { obra: string } }) {
  const acceso = await comprobarAccesoDeServidor();
  if (acceso.estado !== 'ok') return <FalloDeAcceso motivo={acceso.estado} />;

  const lectura = await leerObra(params.obra);
  if (lectura.estado === 'error') return <FalloDeBiblioteca />;
  if (lectura.estado === 'inexistente') {
    return (
      <EstadoDeFormacion
        antetitulo="Biblioteca"
        variante="inexistente"
        titulo="Obra no encontrada"
        mensaje="No hay ninguna obra con esta dirección en la Biblioteca. Puede que haya cambiado: consúltala desde el catálogo."
        volver={{ href: '/biblioteca', texto: 'Volver a la Biblioteca' }}
      />
    );
  }
  const { obra } = lectura;
  if (!obra.pdf) return <LecturaNoDisponible id={obra.id} />;

  return (
    <main className="marco space-y-4 py-6 sm:py-8">
      <Link
        href={`/biblioteca/${obra.id}`}
        className="inline-flex min-h-[44px] items-center gap-2 text-cuerpo font-semibold text-verde-700 underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden="true" size={18} />
        Volver a la ficha
      </Link>
      <header>
        {obra.volumen ? <p className="text-antetitulo font-bold uppercase text-verde-700">{obra.volumen}</p> : null}
        <h1 className="mt-1 text-seccion font-bold text-verde-950 lg:text-seccion-lg">{tituloCompleto(obra)}</h1>
        {obra.autor ? <p className="mt-1 text-auxiliar text-slate-600">{obra.autor}</p> : null}
      </header>
      <LectorPdf url={obra.pdf} titulo={tituloCompleto(obra)} />
    </main>
  );
}
