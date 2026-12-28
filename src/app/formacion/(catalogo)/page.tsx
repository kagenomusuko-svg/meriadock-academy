import Link from 'next/link';
import { ArrowRight, Award, BookOpen, CheckCircle2, Compass, GraduationCap, LibraryBig, LockKeyhole, Unlock, Wallet } from 'lucide-react';
import {
  getResumenAcademico,
  leerCatalogo,
  leerCostos,
  CERTIFICADO_EMITIDO,
  type CertificadoDelResumen,
  type ProgramaDelCatalogo,
  type ProgramaDelResumen,
} from '@/lib/formation/server';
import { comprobarAccesoAFormacion } from '@/lib/formation/acceso';
import {
  BarraDeAvance,
  FalloDeAcceso,
  estadoDeInscripcion,
  fecha,
  modalidadDeAcceso,
} from '@/components/formation/Formacion';
import { etiquetaDeModalidad, type CostoRegistrado } from '@/lib/costos';
import { Reintentar } from '@/components/portal/Reintentar';
import { ButtonLink } from '@/components/ui/Button';
import { IdentityCard } from '@/components/ui/Cards';
import { StatusPill } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Formación (fase 05, R-21, D-07): «Mis programas» (inscripciones
 * efectivas del titular) y «Catálogo académico» (oferta publicada).
 *
 * Lecturas: las ocho de getResumenAcademico (cuatro rondas, sin consultas
 * por programa) y una del catálogo publicado, ejecutadas en paralelo. El
 * avance es el mismo del resumen académico. Sólo información comprobada;
 * un error de consulta se informa como tal y no como ausencia de registros.
 */
export const dynamic = 'force-dynamic';

function SeccionConError({ que }: { que: string }) {
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-cuerpo">
        <p className="font-semibold text-red-900">No se pudo consultar {que}.</p>
        <p className="mt-1 text-red-800">Esto no significa que no existan registros. Inténtalo de nuevo en un momento.</p>
      </div>
      <Reintentar variant="outline" />
    </div>
  );
}

function EncabezadoDeSeccion({ id, eyebrow, titulo, descripcion, icono }: { id: string; eyebrow: string; titulo: string; descripcion: string; icono: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4 lg:mb-6">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <AccentTitle as="h2" size="section" accent={false} id={id} className="mt-1">
          {titulo}
        </AccentTitle>
        <p className="mt-1 max-w-2xl text-cuerpo text-slate-600">{descripcion}</p>
      </div>
      <span aria-hidden="true" className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tinte-gris text-verde-900">
        {icono}
      </span>
    </div>
  );
}

function TarjetaDePrograma({
  programa,
  descripcion,
  publicado,
  certificado,
}: {
  programa: ProgramaDelResumen;
  descripcion: string | null;
  publicado: boolean;
  certificado: CertificadoDelResumen | null;
}) {
  const titulo = programa.title ?? 'Programa sin datos disponibles';
  const tituloId = `programa-${programa.courseId}`;
  const enlace = publicado && programa.slug ? `/formacion/${programa.slug}` : null;
  return (
    <li>
      <article aria-labelledby={tituloId} className="flex h-full flex-col rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6 lg:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill tone={programa.acreditado ? 'achievement' : 'neutral'}>{estadoDeInscripcion(programa.enrollmentStatus)}</StatusPill>
        </div>
        <p className="mt-4 text-antetitulo font-bold uppercase text-verde-700">Programa</p>
        <h3 id={tituloId} className="mt-1 text-seccion font-bold text-verde-950 lg:text-seccion-lg">
          {enlace ? (
            // V-04 (fase 06, ampliación correctiva 01): área activa de 44 × 44 px como mínimo.
            <Link href={enlace} className="inline-flex min-h-[44px] min-w-[44px] items-center underline-offset-4 hover:underline">
              {titulo}
            </Link>
          ) : (
            titulo
          )}
        </h3>
        {descripcion ? <p className="mt-2 text-cuerpo text-slate-600">{descripcion}</p> : null}
        {fecha(programa.startedAt) ? <p className="mt-2 text-auxiliar text-slate-500">Inscripción: {fecha(programa.startedAt)}</p> : null}

        <div className="mt-5">
          {programa.avance ? (
            <>
              <div className="mb-2 flex items-baseline justify-between gap-3 text-etiqueta">
                <span className="font-semibold text-slate-700">
                  {programa.avance.completados} de {programa.avance.total} sesiones completadas
                </span>
                <span className="font-bold text-verde-950">{programa.avance.porcentaje} %</span>
              </div>
              <BarraDeAvance porcentaje={programa.avance.porcentaje} etiqueta={`Avance en ${titulo}`} />
            </>
          ) : (
            <p className="text-auxiliar text-slate-600">No se pudo comprobar el avance en este momento.</p>
          )}
        </div>

        <div className="mt-4 space-y-1 text-auxiliar text-slate-600">
          {programa.acreditado ? (
            <p className="flex items-center gap-2 font-semibold text-emerald-800">
              <CheckCircle2 aria-hidden="true" size={16} />
              Programa acreditado{fecha(programa.accreditedAt) ? ` el ${fecha(programa.accreditedAt)}` : ''}
            </p>
          ) : null}
          {certificado?.status === CERTIFICADO_EMITIDO ? (
            <p className="flex items-center gap-2">
              <Award aria-hidden="true" size={16} className="text-verde-700" />
              Certificado disponible
            </p>
          ) : certificado ? (
            <p className="flex items-center gap-2">
              <Award aria-hidden="true" size={16} className="text-slate-500" />
              Certificado revocado
            </p>
          ) : null}
          {!publicado ? <p>Este programa no está publicado actualmente.</p> : null}
        </div>

        {enlace ? (
          <div className="mt-auto flex flex-wrap gap-3 pt-6">
            <ButtonLink href={enlace} arrow="next">
              {programa.acreditado ? 'Ver programa' : 'Continuar'}
            </ButtonLink>
            {certificado?.status === CERTIFICADO_EMITIDO && certificado.verificationToken ? (
              <ButtonLink href={`/certificado/${certificado.verificationToken}`} variant="outline" icon={<Award size={18} />}>
                Ver certificado
              </ButtonLink>
            ) : null}
          </div>
        ) : null}
      </article>
    </li>
  );
}

function TarjetaDelCatalogo({ programa, costo }: { programa: ProgramaDelCatalogo; costo: CostoRegistrado | null }) {
  const acceso = modalidadDeAcceso(programa.access_mode);
  const tituloId = `catalogo-${programa.id}`;
  const icono =
    acceso.tipo === 'gratuito' ? <Unlock size={16} /> : acceso.tipo === 'con-costo' ? <Wallet size={16} /> : <LockKeyhole size={16} />;
  return (
    <li>
      <article aria-labelledby={tituloId} className="flex h-full flex-col rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6 lg:p-8">
        <div>
          <StatusPill icon={icono}>{etiquetaDeModalidad(acceso, costo)}</StatusPill>
        </div>
        <p className="mt-4 text-antetitulo font-bold uppercase text-verde-700">Programa</p>
        <h3 id={tituloId} className="mt-1 text-seccion font-bold text-verde-950 lg:text-seccion-lg">
          <Link href={`/formacion/${programa.slug}`} className="inline-flex min-h-[44px] min-w-[44px] items-center underline-offset-4 hover:underline">
            {programa.title}
          </Link>
        </h3>
        {programa.description ? <p className="mt-2 text-cuerpo text-slate-600">{programa.description}</p> : null}
        <div className="mt-auto pt-6">
          <ButtonLink href={`/formacion/${programa.slug}`} variant="outline" arrow="next">
            Ver programa
          </ButtonLink>
        </div>
      </article>
    </li>
  );
}

export default async function FormationPage() {
  const acceso = await comprobarAccesoAFormacion();
  if (acceso.estado !== 'ok') return <FalloDeAcceso motivo={acceso.estado} />;
  const { supabase, user } = acceso;

  const [resumen, catalogo] = await Promise.all([getResumenAcademico(supabase, user.id), leerCatalogo(supabase)]);
  const { programas, certificados } = resumen;

  const publicados = new Map(catalogo.estado === 'ok' ? catalogo.valor.map((c) => [c.id, c]) : []);
  const inscritos = new Set(programas.estado === 'ok' ? programas.valor.map((p) => p.courseId) : []);
  const oferta = catalogo.estado === 'ok' ? catalogo.valor.filter((c) => !inscritos.has(c.id)) : [];
  // F07-04: importe de los programas con costo; sin él, «Con costo» sin cifra.
  const costos = await leerCostos(
    supabase,
    oferta.filter((c) => modalidadDeAcceso(c.access_mode).tipo === 'con-costo').map((c) => c.id),
  );
  const costoDe = (id: string) => (costos.estado === 'ok' ? costos.valor.get(id) ?? null : null);

  const certificadoDe = (courseId: string): CertificadoDelResumen | null => {
    if (certificados.estado !== 'ok') return null;
    const propios = certificados.valor.filter((c) => c.courseId === courseId);
    return propios.find((c) => c.status === CERTIFICADO_EMITIDO) ?? propios[0] ?? null;
  };

  return (
    <main className="marco space-y-8 py-8 sm:space-y-10 sm:py-10 lg:space-y-12 lg:py-12">
      <IdentityCard as="header" labelledBy="formacion-titulo">
        <Eyebrow tone="dark" icon={<GraduationCap size={16} />}>
          Instituto Politécnico Meriadock
        </Eyebrow>
        <AccentTitle tone="dark" id="formacion-titulo" className="mt-2">
          Formación
        </AccentTitle>
        <p className="mt-4 max-w-2xl text-cuerpo text-white/85">
          Continúa tus programas, consulta tu avance comprobado y conoce la oferta académica publicada.
        </p>
        <nav aria-label="Secciones de Formación" className="mt-6 flex flex-wrap items-center gap-3">
          <ButtonLink href="#mis-programas" variant="light" icon={<BookOpen size={18} />}>
            Mis programas
          </ButtonLink>
          <ButtonLink href="#catalogo" variant="outlineLight" icon={<LibraryBig size={18} />}>
            Catálogo académico
          </ButtonLink>
        </nav>
      </IdentityCard>

      <section id="mis-programas" aria-labelledby="mis-programas-titulo" className="scroll-mt-28">
        <EncabezadoDeSeccion
          id="mis-programas-titulo"
          eyebrow="Seguimiento académico"
          titulo="Mis programas"
          descripcion="Programas en los que cuentas con una inscripción."
          icono={<BookOpen size={22} />}
        />
        {programas.estado === 'error' ? (
          <SeccionConError que="tus programas" />
        ) : programas.valor.length === 0 ? (
          <div className="rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6">
            <EmptyState
              dashed
              icon={<Compass />}
              title="Aún no estás inscrito en ningún programa"
              description="Consulta el catálogo académico para conocer los programas publicados."
            />
          </div>
        ) : (
          <ul className="reticula grid grid-cols-1 lg:grid-cols-2">
            {programas.valor.map((programa) => (
              <TarjetaDePrograma
                key={programa.courseId}
                programa={programa}
                descripcion={publicados.get(programa.courseId)?.description ?? null}
                publicado={catalogo.estado === 'error' || publicados.has(programa.courseId)}
                certificado={certificadoDe(programa.courseId)}
              />
            ))}
          </ul>
        )}
      </section>

      <section id="catalogo" aria-labelledby="catalogo-titulo" className="scroll-mt-28">
        <EncabezadoDeSeccion
          id="catalogo-titulo"
          eyebrow="Oferta publicada"
          titulo="Catálogo académico"
          descripcion="Programas publicados por el Instituto en los que todavía no tienes inscripción."
          icono={<LibraryBig size={22} />}
        />
        {catalogo.estado === 'error' ? (
          <SeccionConError que="el catálogo académico" />
        ) : oferta.length === 0 ? (
          <div className="rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6">
            <EmptyState
              dashed
              icon={<LibraryBig />}
              title={catalogo.valor.length === 0 ? 'No hay programas publicados por ahora' : 'Ya estás inscrito en todos los programas publicados'}
            />
          </div>
        ) : (
          <ul className="reticula grid grid-cols-1 lg:grid-cols-2">
            {oferta.map((programa) => (
              <TarjetaDelCatalogo key={programa.id} programa={programa} costo={costoDe(programa.id)} />
            ))}
          </ul>
        )}
        <p className="mt-4 flex items-center gap-2 text-auxiliar text-slate-600">
          <ArrowRight aria-hidden="true" size={14} />
          El acceso a cada programa se comprueba al iniciarlo, con los permisos vigentes de tu cuenta.
        </p>
      </section>
    </main>
  );
}
