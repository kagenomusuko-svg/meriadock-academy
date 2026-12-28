import Link from 'next/link';
import { BookOpen, LibraryBig } from 'lucide-react';
import { comprobarAccesoDeServidor } from '@/lib/acceso-de-servidor';
import { leerBiblioteca } from '@/lib/biblioteca/servidor';
import { tituloCompleto, type Obra } from '@/lib/biblioteca/catalogo';
import { FalloDeAcceso } from '@/components/formation/Formacion';
import { FalloDeBiblioteca, Portada, datosDeEdicion } from '@/components/biblioteca/Biblioteca';
import { ButtonLink } from '@/components/ui/Button';
import { IdentityCard } from '@/components/ui/Cards';
import { EmptyState } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Biblioteca (fase 07, F07-01): catálogo de las publicaciones de Meriadock,
 * leído de `catalogo.json` del repositorio de publicaciones. Sólo con
 * sesión (D-39).
 */
export const dynamic = 'force-dynamic';

function TarjetaDeObra({ obra, prioridad }: { obra: Obra; prioridad: boolean }) {
  const tituloId = `obra-${obra.id}`;
  const enlace = `/biblioteca/${obra.id}`;
  const edicion = datosDeEdicion(obra);
  return (
    <li>
      <article
        aria-labelledby={tituloId}
        className="flex h-full gap-4 rounded-tarjeta border border-slate-200/80 bg-white p-4 shadow-tarjeta sm:gap-6 sm:p-6"
      >
        <Portada obra={obra} tamanos="(min-width: 640px) 128px, 96px" prioridad={prioridad} className="w-24 shrink-0 self-start sm:w-32" />
        <div className="flex min-w-0 flex-1 flex-col">
          {obra.volumen ? <p className="text-antetitulo font-bold uppercase text-verde-700">{obra.volumen}</p> : null}
          <h3 id={tituloId} className="mt-1 text-etiqueta font-bold text-verde-950 sm:text-seccion">
            <Link href={enlace} className="inline-flex min-h-[44px] min-w-[44px] items-center underline-offset-4 hover:underline">
              {obra.titulo}
            </Link>
          </h3>
          {obra.subtitulo ? <p className="text-cuerpo text-slate-700">{obra.subtitulo}</p> : null}
          {edicion ? <p className="mt-2 text-auxiliar text-slate-600">{edicion}</p> : null}
          <div className="mt-auto pt-4">
            <ButtonLink href={enlace} variant="outline" arrow="next" aria-label={`Ver ficha de ${tituloCompleto(obra)}`}>
              Ver ficha
            </ButtonLink>
          </div>
        </div>
      </article>
    </li>
  );
}

export default async function BibliotecaPage() {
  const acceso = await comprobarAccesoDeServidor();
  if (acceso.estado !== 'ok') return <FalloDeAcceso motivo={acceso.estado} />;

  const biblioteca = await leerBiblioteca();
  if (biblioteca.estado === 'error') return <FalloDeBiblioteca />;
  const { obras } = biblioteca;

  return (
    <main className="marco space-y-8 py-8 sm:space-y-10 sm:py-10 lg:space-y-12 lg:py-12">
      <IdentityCard as="header" labelledBy="biblioteca-titulo">
        <Eyebrow tone="dark" icon={<LibraryBig size={16} />}>
          Instituto Politécnico Meriadock
        </Eyebrow>
        <AccentTitle tone="dark" id="biblioteca-titulo" className="mt-2">
          Biblioteca
        </AccentTitle>
        <p className="mt-4 max-w-2xl text-cuerpo text-white/85">
          Libros, tratados e investigaciones publicados por Meriadock. Consulta la ficha de cada obra y léela en el Instituto.
        </p>
      </IdentityCard>

      <section aria-labelledby="publicaciones-titulo">
        <div className="mb-5 flex items-start justify-between gap-4 lg:mb-6">
          <div>
            <Eyebrow>Colección</Eyebrow>
            <AccentTitle as="h2" size="section" accent={false} id="publicaciones-titulo" className="mt-1">
              Publicaciones
            </AccentTitle>
            <p className="mt-1 text-cuerpo text-slate-600">
              {obras.length === 1 ? '1 obra disponible.' : `${obras.length} obras disponibles.`}
            </p>
          </div>
          <span aria-hidden="true" className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tinte-gris text-verde-900">
            <BookOpen size={22} />
          </span>
        </div>
        {obras.length === 0 ? (
          <div className="rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6">
            <EmptyState dashed icon={<LibraryBig />} title="Todavía no hay publicaciones en la Biblioteca" />
          </div>
        ) : (
          <ul className="reticula grid grid-cols-1 lg:grid-cols-2">
            {obras.map((obra, i) => (
              <TarjetaDeObra key={obra.id} obra={obra} prioridad={i < 2} />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
