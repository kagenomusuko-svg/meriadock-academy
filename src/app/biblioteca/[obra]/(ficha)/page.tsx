import Link from 'next/link';
import { ArrowLeft, BookOpenText, Download, ExternalLink } from 'lucide-react';
import { comprobarAccesoDeServidor } from '@/lib/acceso-de-servidor';
import { leerObra } from '@/lib/biblioteca/servidor';
import { tituloCompleto } from '@/lib/biblioteca/catalogo';
import { EstadoDeFormacion, FalloDeAcceso } from '@/components/formation/Formacion';
import { FalloDeBiblioteca, Portada, datosDeEdicion } from '@/components/biblioteca/Biblioteca';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { Callout } from '@/components/ui/Controls';
import { AccentTitle } from '@/components/ui/Typography';

/**
 * Ficha de una obra de la Biblioteca (fase 07, F07-01): portada, datos de
 * edición, DOI, descripción y acceso a la lectura y a la descarga del PDF
 * definitivo. Sólo con sesión (D-39).
 */
export const dynamic = 'force-dynamic';

const VOLVER = { href: '/biblioteca', texto: 'Volver a la Biblioteca' };

export default async function FichaDeObraPage({ params }: { params: { obra: string } }) {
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
        volver={VOLVER}
      />
    );
  }
  const { obra } = lectura;
  const edicion = datosDeEdicion(obra);
  const nombre = tituloCompleto(obra);

  return (
    <main className="marco space-y-6 py-8 sm:py-10 lg:py-12">
      <Link
        href="/biblioteca"
        className="inline-flex min-h-[44px] items-center gap-2 text-cuerpo font-semibold text-verde-700 underline-offset-4 hover:underline"
      >
        <ArrowLeft aria-hidden="true" size={18} />
        Volver a la Biblioteca
      </Link>

      <article
        aria-labelledby="obra-titulo"
        className="grid gap-6 rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-8 md:grid-cols-[minmax(0,15rem)_1fr] lg:gap-10 lg:p-10"
      >
        <Portada obra={obra} tamanos="(min-width: 768px) 240px, 60vw" prioridad className="mx-auto w-3/5 max-w-[15rem] md:w-full" />
        <div className="min-w-0">
          {obra.volumen ? <p className="text-antetitulo font-bold uppercase text-verde-700">{obra.volumen}</p> : null}
          <AccentTitle size="course" id="obra-titulo" className="mt-1">
            {obra.titulo}
          </AccentTitle>
          {obra.subtitulo ? <p className="mt-2 text-seccion font-semibold text-slate-700">{obra.subtitulo}</p> : null}

          <dl className="mt-5 grid gap-x-6 gap-y-3 text-cuerpo sm:grid-cols-2">
            {edicion ? (
              <div>
                <dt className="text-etiqueta font-semibold text-verde-900">Autoría y año</dt>
                <dd className="text-slate-700">{edicion}</dd>
              </div>
            ) : null}
            {obra.formato ? (
              <div>
                <dt className="text-etiqueta font-semibold text-verde-900">Formato</dt>
                <dd className="text-slate-700">{obra.formato}</dd>
              </div>
            ) : null}
            {obra.doi ? (
              <div className="sm:col-span-2">
                <dt className="text-etiqueta font-semibold text-verde-900">DOI</dt>
                <dd>
                  <a
                    href={`https://doi.org/${obra.doi}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 break-all text-verde-700 underline underline-offset-4"
                  >
                    {obra.doi}
                    <ExternalLink aria-hidden="true" size={16} className="shrink-0" />
                    <span className="sr-only">(se abre en otra pestaña)</span>
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>

          {obra.descripcion ? <p className="mt-5 max-w-prose text-cuerpo text-slate-700">{obra.descripcion}</p> : null}

          {obra.pdf ? (
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <ButtonLink href={`/biblioteca/${obra.id}/leer`} icon={<BookOpenText size={18} />} aria-label={`Leer ${nombre}`}>
                Leer en la Academia
              </ButtonLink>
              {/* Enlace directo al archivo servido por publicaciones: fuera del basePath de la Academia. */}
              <a href={obra.pdf} download className={buttonClasses('outline')} aria-label={`Descargar el PDF de ${nombre}`}>
                <Download aria-hidden="true" size={18} className="shrink-0" />
                <span>Descargar PDF</span>
              </a>
            </div>
          ) : (
            <div className="mt-6">
              <Callout eyebrow="Lectura">La versión de lectura de esta obra todavía no está disponible en la Biblioteca.</Callout>
            </div>
          )}
        </div>
      </article>
    </main>
  );
}
