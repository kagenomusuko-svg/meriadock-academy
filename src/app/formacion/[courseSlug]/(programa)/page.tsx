import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Circle,
  CircleDashed,
  ClipboardCheck,
  Compass,
  FileWarning,
  LayoutList,
  LibraryBig,
  ListChecks,
  LockKeyhole,
  Presentation,
  Route,
  ShieldCheck,
  Mail,
  Unlock,
  Wallet,
} from 'lucide-react';
import { discoverResources, type ContentResource } from '@/lib/content/github';
import { leerMiConcesion, type MiConcesion } from '@/lib/accesos/servidor';
import { fechaLegible } from '@/lib/accesos/contrato';
import { costoLegible, etiquetaDeModalidad, type CostoRegistrado, type ModalidadDeAcceso } from '@/lib/costos';
import { CORREO_CONTACTO } from '@/lib/institucional';
import {
  CERTIFICADO_EMITIDO,
  leerCertificadosDeInscripcion,
  leerCostos,
  leerInscripcion,
  leerPrograma,
  esEstudioAutonomo,
  leerSesionesDelPrograma,
  type CertificadoPropio,
  type InscripcionPropia,
  type Lectura,
  type SesionDelPrograma,
} from '@/lib/formation/server';
import type { FormationCourse } from '@/types/formation';
import { comprobarAccesoAFormacion } from '@/lib/formation/acceso';
import { tituloVisible } from '@/lib/formation/presentacion';
import {
  BarraDeAvance,
  EstadoDeFormacion,
  FalloDeAcceso,
  FalloDeConsulta,
  estadoDeInscripcion,
  estadoDeSesion,
  fecha,
  modalidadDeAcceso,
} from '@/components/formation/Formacion';
import { PestanasDelPrograma } from '@/components/formation/PestanasDelPrograma';
import { ResourceTile } from '@/components/formation/ResourceTile';
import { StartCourseButton } from '@/components/formation/StartCourseButton';
import { Reintentar } from '@/components/portal/Reintentar';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { RequirementCard, SectionCard } from '@/components/ui/Cards';
import { Callout, StatusPill } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Presentación y seguimiento del programa (fase 05; CAP-09, CAP-11; D-20).
 *
 * Lecturas: programa por slug (1), inscripción propia (1) y, en paralelo,
 * sesiones publicadas con su cumplimiento (5 en 3 rondas), certificados de
 * la inscripción (1) y el índice de la presentación en la fuente académica.
 * Sin consultas por sesión. Las secciones (Resumen, Presentación, Sesiones,
 * Certificado) son pestañas de una misma página, sin rutas adicionales.
 */
export const dynamic = 'force-dynamic';

type Presentacion = { estado: 'ok'; valor: ContentResource[] } | { estado: 'sin-fuente' } | { estado: 'error' };

async function leerPresentacion(curso: FormationCourse): Promise<Presentacion> {
  if (!curso.source_repository || !curso.source_root) return { estado: 'sin-fuente' };
  try {
    return { estado: 'ok', valor: await discoverResources(curso.source_repository, `${curso.source_root}/Presentacion_Diplomado`) };
  } catch {
    return { estado: 'error' };
  }
}

function ErrorDeSeccion({ que, fuente = false }: { que: string; fuente?: boolean }) {
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-cuerpo">
        <p className="font-semibold text-red-900">No se pudo consultar {que}.</p>
        <p className="mt-1 text-red-800">
          {fuente
            ? 'La fuente académica no respondió correctamente. El contenido no se ha retirado: inténtalo de nuevo en un momento.'
            : 'Esto no significa que no existan registros. Inténtalo de nuevo en un momento.'}
        </p>
      </div>
      <Reintentar variant="outline" />
    </div>
  );
}

function Panel({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <SectionCard labelledBy={`${id}-titulo`}>
      <AccentTitle as="h2" size="section" accent={false} id={`${id}-titulo`} className="mb-5 lg:mb-6">
        {titulo}
      </AccentTitle>
      {children}
    </SectionCard>
  );
}

/**
 * Aviso de los programas que no acreditan: visible antes de inscribirse y
 * durante el estudio (ningún requisito de acreditación registrado).
 */
function AvisoDeEstudioAutonomo() {
  return (
    <Callout eyebrow="Estudio autónomo" icon={<BookOpenCheck size={16} />}>
      Estudio autónomo. No acredita competencias ni emite constancia.
    </Callout>
  );
}

function plural(n: number, singular: string, varios: string) {
  return `${n} ${n === 1 ? singular : varios}`;
}

// ---------------------------------------------------------------------------
// Resumen
// ---------------------------------------------------------------------------

function ResumenInscrito({
  sesiones,
  inscripcion,
  certificado,
}: {
  sesiones: Lectura<SesionDelPrograma[]>;
  inscripcion: InscripcionPropia;
  certificado: CertificadoPropio | null;
}) {
  const acreditado = inscripcion.status === 'accredited';
  if (sesiones.estado === 'error') {
    return (
      <Panel id="resumen" titulo="Requisitos del programa">
        <ErrorDeSeccion que="el avance del programa" />
      </Panel>
    );
  }
  const lista = sesiones.valor;
  const conRecorrido = lista.filter((s) => s.recorrido);
  const recorridos = conRecorrido.filter((s) => s.recorrido?.registrado).length;
  const conEvaluacion = lista.filter((s) => s.evaluacion);
  const aprobadas = conEvaluacion.filter((s) => s.evaluacion?.aprobada).length;
  const completas = lista.filter((s) => s.completa).length;
  const porcentaje = lista.length ? Math.round((completas / lista.length) * 100) : 0;
  // Estudio autónomo: sin tarjeta de acreditación ni, si no las hay, de
  // autoevaluaciones; una acreditación ya registrada siempre se muestra.
  const autonomo = esEstudioAutonomo(lista) && !acreditado;
  const sinEvaluaciones = autonomo && conEvaluacion.length === 0;
  const requisito = autonomo ? 'Avance por sesión' : 'Requisito por sesión';

  return (
    <Panel id="resumen" titulo={autonomo ? 'Avance del programa' : 'Requisitos del programa'}>
      <p className="-mt-2 mb-6 max-w-3xl text-cuerpo text-slate-600">
        {sinEvaluaciones
          ? 'Cada sesión se completa al registrar su recorrido.'
          : 'Cada sesión se completa al registrar su recorrido y aprobar su autoevaluación.'}{' '}
        El avance considera sólo las sesiones publicadas.
      </p>
      {autonomo ? (
        <div className="mb-6">
          <AvisoDeEstudioAutonomo />
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <RequirementCard
          icon={<Route size={28} />}
          eyebrow={requisito}
          title="Recorrido de las sesiones"
          description={
            conRecorrido.length
              ? `${recorridos} de ${plural(conRecorrido.length, 'recorrido registrado', 'recorridos registrados')}`
              : 'Ninguna sesión publicada registra recorrido.'
          }
          achieved={conRecorrido.length > 0 && recorridos === conRecorrido.length}
        />
        {sinEvaluaciones ? null : (
          <RequirementCard
            icon={<ClipboardCheck size={28} />}
            eyebrow={requisito}
            title="Autoevaluaciones"
            description={
              conEvaluacion.length
                ? `${aprobadas} de ${plural(conEvaluacion.length, 'autoevaluación aprobada', 'autoevaluaciones aprobadas')}`
                : 'Ninguna sesión publicada registra autoevaluación.'
            }
            achieved={conEvaluacion.length > 0 && aprobadas === conEvaluacion.length}
          />
        )}
        <RequirementCard
          icon={<ListChecks size={28} />}
          eyebrow={sinEvaluaciones ? 'Recorrido' : 'Recorrido y autoevaluación'}
          title="Sesiones completadas"
          description={lista.length ? `${completas} de ${plural(lista.length, 'sesión completada', 'sesiones completadas')}` : 'El programa no tiene sesiones publicadas.'}
          achieved={lista.length > 0 && completas === lista.length}
        >
          {lista.length ? (
            <div className="mt-3">
              <BarraDeAvance porcentaje={porcentaje} etiqueta="Sesiones completadas del programa" />
              <p className="mt-1 text-auxiliar text-slate-600">{porcentaje} %</p>
            </div>
          ) : null}
        </RequirementCard>
        {autonomo ? null : (
          <RequirementCard
            icon={<ShieldCheck size={28} />}
            eyebrow="Programa"
            title={acreditado ? 'Programa acreditado' : 'Acreditación del programa'}
            description={
              acreditado
                ? fecha(inscripcion.accredited_at)
                  ? `Acreditación registrada el ${fecha(inscripcion.accredited_at)}.`
                  : 'Acreditación registrada.'
                : 'Aún no consta la acreditación del programa.'
            }
            achieved={acreditado}
          >
            {certificado?.status === CERTIFICADO_EMITIDO && certificado.verification_token ? (
              <div className="mt-4">
                <ButtonLink href={`/certificado/${certificado.verification_token}`} variant="outline" icon={<Award size={18} />}>
                  Ver certificado
                </ButtonLink>
              </div>
            ) : null}
          </RequirementCard>
        )}
      </div>
    </Panel>
  );
}

/**
 * F07-02: situación de la autorización propia en un programa no abierto.
 * Sólo se informa lo comprobado; sin concesión legible (o si la consulta
 * falla) se mantiene el texto general, que no afirma ni niega el acceso.
 */
function textoDeAutorizacion(concesion: MiConcesion): string {
  const general = 'El acceso a este programa requiere una autorización vigente para tu cuenta. Se comprueba al iniciarlo.';
  if (!concesion) return general;
  if (concesion.situacion === 'vigente')
    return `Tienes una autorización vigente para este programa${
      concesion.expires_at ? ` hasta el ${fechaLegible(concesion.expires_at)}` : ''
    }. Al iniciarlo se registra tu inscripción.`;
  if (concesion.situacion === 'vencida')
    return `Tu autorización para este programa venció${concesion.expires_at ? ` el ${fechaLegible(concesion.expires_at)}` : ''}. Para iniciarlo necesitas una autorización vigente.`;
  if (concesion.situacion === 'revocada') return 'Tu autorización para este programa fue revocada. Para iniciarlo necesitas una autorización vigente.';
  return general;
}

/**
 * F07-04 (D-45): programa con costo, sin cobro en línea. El pago se confirma
 * fuera de Academia y el acceso se abre con una concesión (F07-02).
 */
function textoDeInscripcionConCosto(costo: CostoRegistrado | null, concesion: MiConcesion): string {
  const importe = costo ? `Este programa tiene un costo de ${costoLegible(costo)}.` : 'Este programa tiene costo.';
  const previa =
    concesion?.situacion === 'vencida'
      ? ` Tu autorización anterior venció${concesion.expires_at ? ` el ${fechaLegible(concesion.expires_at)}` : ''}.`
      : concesion?.situacion === 'revocada'
        ? ' Tu autorización anterior fue revocada.'
        : '';
  return `${importe}${previa} Academia no recibe pagos en línea: para inscribirte, escribe a ${CORREO_CONTACTO}. Una vez confirmado el pago, la administración concede el acceso a tu cuenta y podrás iniciar el programa aquí.`;
}

function iconoDeModalidad(modalidad: ModalidadDeAcceso, size: number) {
  if (modalidad.tipo === 'gratuito') return <Unlock size={size} />;
  if (modalidad.tipo === 'con-costo') return <Wallet size={size} />;
  return <LockKeyhole size={size} />;
}

function ResumenSinInscripcion({
  curso,
  sesiones,
  concesion,
  costo,
}: {
  curso: FormationCourse;
  sesiones: Lectura<SesionDelPrograma[]>;
  concesion: MiConcesion;
  costo: CostoRegistrado | null;
}) {
  const acceso = modalidadDeAcceso(curso.access_mode);
  const autorizado = concesion?.situacion === 'vigente';
  const inscripcionPorCorreo = acceso.tipo === 'con-costo' && !autorizado;
  const lista = sesiones.estado === 'ok' ? sesiones.valor : [];
  const sinEvaluaciones = lista.length > 0 && lista.every((s) => !s.evaluacion);
  return (
    <Panel id="resumen" titulo="Iniciar el programa">
      {esEstudioAutonomo(lista) ? (
        <div className="mb-6">
          <AvisoDeEstudioAutonomo />
        </div>
      ) : null}
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <RequirementCard
          icon={iconoDeModalidad(acceso, 28)}
          eyebrow="Modalidad de acceso"
          title={etiquetaDeModalidad(acceso, costo)}
          description={
            acceso.abierto
              ? sinEvaluaciones
                ? 'Al iniciar el programa se registra tu inscripción y se habilitan sus sesiones y tu avance.'
                : 'Al iniciar el programa se registra tu inscripción y se habilitan sus sesiones, tu avance y las autoevaluaciones.'
              : inscripcionPorCorreo
                ? textoDeInscripcionConCosto(costo, concesion)
                : textoDeAutorizacion(concesion)
          }
        >
          {/* El servicio decide el acceso: «Iniciar programa» se conserva aunque
              la concesión no se haya podido leer (O-03-04). */}
          <div className="mt-4 space-y-3">
            <StartCourseButton courseId={curso.id} abierto={acceso.abierto} conCosto={acceso.tipo === 'con-costo'} />
            {inscripcionPorCorreo ? (
              <a href={`mailto:${CORREO_CONTACTO}`} className={buttonClasses('outline').replace('h-12', 'min-h-[48px] py-2 text-center')}>
                <Mail aria-hidden="true" size={18} />
                Inscribirme por correo
              </a>
            ) : null}
          </div>
        </RequirementCard>
        <RequirementCard
          icon={<LayoutList size={28} />}
          eyebrow="Contenido del programa"
          title="Sesiones publicadas"
          description={
            sesiones.estado === 'error'
              ? 'No se pudo consultar el número de sesiones en este momento.'
              : sesiones.valor.length
                ? plural(sesiones.valor.length, 'sesión publicada', 'sesiones publicadas')
                : 'El programa todavía no tiene sesiones publicadas.'
          }
        />
      </div>
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Presentación, sesiones y certificado
// ---------------------------------------------------------------------------

function PanelPresentacion({ curso, presentacion }: { curso: FormationCourse; presentacion: Presentacion }) {
  return (
    <Panel id="presentacion" titulo="Presentación del programa">
      {presentacion.estado === 'error' ? (
        <ErrorDeSeccion que="la presentación del programa" fuente />
      ) : presentacion.estado === 'sin-fuente' || presentacion.valor.length === 0 ? (
        <EmptyState dashed icon={<Presentation />} title="La presentación de este programa todavía no está disponible" />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {presentacion.valor.map((recurso) => (
            <li key={recurso.path}>
              <ResourceTile
                title={tituloVisible(recurso.title)}
                kind="supplemental"
                href={`/formacion/${curso.slug}/presentacion/recurso/${recurso.slug}`}
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function PanelSesiones({ curso, sesiones, inscrito }: { curso: FormationCourse; sesiones: Lectura<SesionDelPrograma[]>; inscrito: boolean }) {
  return (
    <Panel id="sesiones" titulo="Sesiones">
      {sesiones.estado === 'error' ? (
        <ErrorDeSeccion que="las sesiones del programa" />
      ) : sesiones.valor.length === 0 ? (
        <EmptyState dashed icon={<LayoutList />} title="El programa todavía no tiene sesiones publicadas" />
      ) : (
        <>
          {!inscrito ? (
            <p className="mb-4 flex items-center gap-2 text-cuerpo text-slate-600">
              <LockKeyhole aria-hidden="true" size={18} className="shrink-0 text-verde-700" />
              Inicia el programa para acceder a sus sesiones.
            </p>
          ) : null}
          <ol className="grid gap-3">
            {sesiones.valor.map((sesion) => {
              const estado = estadoDeSesion(sesion);
              const contenido = (
                <>
                  <span
                    aria-hidden="true"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-verde-100 text-etiqueta font-bold text-verde-900"
                  >
                    {sesion.numero}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-antetitulo font-bold uppercase text-verde-700">Sesión {sesion.numero}</span>
                    <span className="mt-0.5 block text-etiqueta font-semibold text-verde-950 [overflow-wrap:anywhere] lg:text-etiqueta-lg">
                      {sesion.title}
                    </span>
                    {sesion.description ? <span className="mt-1 block text-auxiliar text-slate-600">{sesion.description}</span> : null}
                    {inscrito ? (
                      <span
                        className={`mt-2 flex items-start gap-2 text-auxiliar font-semibold ${estado.completa ? 'text-emerald-800' : 'text-slate-600'}`}
                      >
                        {estado.completa ? (
                          <CheckCircle2 aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                        ) : estado.texto === 'Pendiente' ? (
                          <Circle aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                        ) : (
                          <CircleDashed aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
                        )}
                        {estado.texto}
                      </span>
                    ) : null}
                  </span>
                </>
              );
              return (
                <li key={sesion.id}>
                  {inscrito ? (
                    <Link
                      href={`/formacion/${curso.slug}/${sesion.slug}`}
                      className="group flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-tarjeta transition hover:border-verde-200 hover:bg-superficie lg:p-5"
                    >
                      {contenido}
                    </Link>
                  ) : (
                    <div className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-superficie p-4 lg:p-5">{contenido}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </Panel>
  );
}

function PanelCertificado({
  inscripcion,
  certificados,
  autonomo,
}: {
  inscripcion: InscripcionPropia | null;
  certificados: Lectura<CertificadoPropio[]>;
  autonomo: boolean;
}) {
  let cuerpo: React.ReactNode;
  const sinCertificados = certificados.estado === 'ok' && certificados.valor.length === 0;
  if (autonomo && sinCertificados && inscripcion?.status !== 'accredited') {
    cuerpo = (
      <EmptyState
        dashed
        icon={<Award />}
        title="Este programa no emite certificado"
        description="Estudio autónomo. No acredita competencias ni emite constancia."
      />
    );
  } else if (!inscripcion) {
    cuerpo = (
      <EmptyState
        dashed
        icon={<Award />}
        title="Sin certificado"
        description="El certificado se emite al acreditar el programa, una vez iniciado."
      />
    );
  } else if (certificados.estado === 'error') {
    cuerpo = <ErrorDeSeccion que="tus certificados" />;
  } else if (certificados.valor.length === 0) {
    cuerpo = (
      <EmptyState
        dashed
        icon={<Award />}
        title={inscripcion.status === 'accredited' ? 'El certificado todavía no está disponible' : 'Aún no hay certificado'}
        description={
          inscripcion.status === 'accredited'
            ? 'La acreditación del programa está registrada; el certificado aparecerá aquí cuando se emita.'
            : 'El certificado se emite al acreditar el programa.'
        }
      />
    );
  } else {
    cuerpo = (
      <ul className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        {certificados.valor.map((c, i) => {
          const emitido = c.status === CERTIFICADO_EMITIDO;
          return (
            <li key={c.certificate_number ?? i}>
              <RequirementCard
                icon={<Award size={28} />}
                eyebrow={emitido ? 'Certificado emitido' : 'Certificado revocado'}
                title={c.certificate_number ? `Folio ${c.certificate_number}` : 'Certificado'}
                description={fecha(c.issued_at) ? `Emitido el ${fecha(c.issued_at)}.` : undefined}
                achieved={emitido}
              >
                {emitido && c.verification_token ? (
                  <div className="mt-4">
                    <ButtonLink href={`/certificado/${c.verification_token}`} icon={<Award size={18} />}>
                      Ver y descargar certificado
                    </ButtonLink>
                  </div>
                ) : !emitido ? (
                  <p className="mt-2 text-auxiliar text-slate-600">Este certificado ya no es válido.</p>
                ) : null}
              </RequirementCard>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <Panel id="certificado" titulo="Certificado">
      {cuerpo}
    </Panel>
  );
}

// ---------------------------------------------------------------------------
// Página
// ---------------------------------------------------------------------------

export default async function ProgramaPage({
  params,
  searchParams,
}: {
  params: { courseSlug: string };
  searchParams?: { aviso?: string };
}) {
  const acceso = await comprobarAccesoAFormacion();
  if (acceso.estado !== 'ok') return <FalloDeAcceso motivo={acceso.estado} />;
  const { supabase, user } = acceso;
  const volverAFormacion = { href: '/formacion', texto: 'Volver a Formación' };

  const programa = await leerPrograma(supabase, params.courseSlug);
  if (programa.estado === 'error') return <FalloDeConsulta que="el programa" volver={volverAFormacion} />;
  if (programa.estado === 'inexistente')
    return (
      <EstadoDeFormacion
        variante="inexistente"
        titulo="No encontramos este programa"
        mensaje="La dirección no corresponde a ningún programa de la Academia. Revisa el enlace o consulta el catálogo académico."
        volver={volverAFormacion}
      />
    );
  if (programa.estado === 'no-publicado')
    return (
      <EstadoDeFormacion
        variante="no-publicado"
        titulo="Este programa no está disponible actualmente"
        mensaje="El programa no está publicado en este momento. Si cuentas con una inscripción, tu avance registrado se conserva."
        volver={volverAFormacion}
      />
    );
  const curso = programa.valor;

  const inscripcionLeida = await leerInscripcion(supabase, user.id, curso.id);
  if (inscripcionLeida.estado === 'error') return <FalloDeConsulta que="tu inscripción en el programa" volver={volverAFormacion} />;
  const inscripcion = inscripcionLeida.valor;

  const modalidad = modalidadDeAcceso(curso.access_mode);
  const restringido = !modalidad.abierto;
  const [sesiones, certificados, presentacion, concesion, costos] = await Promise.all([
    leerSesionesDelPrograma(supabase, curso.id, inscripcion ? user.id : null),
    inscripcion
      ? leerCertificadosDeInscripcion(supabase, user.id, inscripcion.id)
      : Promise.resolve<Lectura<CertificadoPropio[]>>({ estado: 'ok', valor: [] }),
    leerPresentacion(curso),
    !inscripcion && restringido ? leerMiConcesion(supabase, user.id, curso.id) : Promise.resolve<MiConcesion>(null),
    !inscripcion && modalidad.tipo === 'con-costo'
      ? leerCostos(supabase, [curso.id])
      : Promise.resolve<Lectura<Map<string, CostoRegistrado | null>>>({ estado: 'ok', valor: new Map() }),
  ]);
  // F07-04: sin importe legible, «Con costo» sin cifra (nunca «Gratuito»).
  const costo = costos.estado === 'ok' ? costos.valor.get(curso.id) ?? null : null;

  const certificado =
    certificados.estado === 'ok'
      ? certificados.valor.find((c) => c.status === CERTIFICADO_EMITIDO) ?? certificados.valor[0] ?? null
      : null;
  const acreditado = inscripcion?.status === 'accredited';
  const lista = sesiones.estado === 'ok' ? sesiones.valor : null;
  const completas = lista ? lista.filter((s) => s.completa).length : 0;
  const porcentaje = lista?.length ? Math.round((completas / lista.length) * 100) : 0;
  const siguiente = inscripcion && lista ? lista.find((s) => !s.completa) ?? null : null;

  const identidad = (
    <>
      <div className="mb-6">
        <ButtonLink
          href={inscripcion ? '/formacion#mis-programas' : '/formacion'}
          variant="outlineLight"
          icon={<ArrowLeft size={18} />}
        >
          {inscripcion ? 'Mis programas' : 'Volver a Formación'}
        </ButtonLink>
      </div>
      <Eyebrow tone="dark" icon={inscripcion ? <BookOpenCheck size={16} /> : <LibraryBig size={16} />}>
        {inscripcion ? 'Seguimiento académico del programa' : 'Catálogo académico · Programa'}
      </Eyebrow>
      <AccentTitle tone="dark" size="course" id="programa-titulo" className="mt-2">
        {curso.title}
      </AccentTitle>
      {curso.description ? <p className="mt-4 max-w-3xl text-cuerpo text-white/85">{curso.description}</p> : null}

      {inscripcion ? (
        <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_minmax(280px,380px)] lg:items-end">
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill tone="onIdentity" icon={acreditado ? <CheckCircle2 size={16} /> : undefined}>
              {estadoDeInscripcion(inscripcion.status)}
            </StatusPill>
            {fecha(inscripcion.started_at) ? (
              <span className="text-etiqueta text-white/85">Inscripción: {fecha(inscripcion.started_at)}</span>
            ) : null}
          </div>
          <div className="rounded-2xl bg-white/10 p-4 sm:p-5">
            {lista ? (
              <>
                <div className="mb-2 flex items-baseline justify-between gap-3 text-etiqueta">
                  <span className="font-semibold text-white">
                    {completas} de {plural(lista.length, 'sesión completada', 'sesiones completadas')}
                  </span>
                  <span className="font-bold text-white">{porcentaje} %</span>
                </div>
                <BarraDeAvance porcentaje={porcentaje} etiqueta={`Avance en ${curso.title}`} sobreIdentidad />
              </>
            ) : (
              <p className="text-etiqueta text-white/85">No se pudo comprobar el avance en este momento.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <StatusPill tone="onIdentity" icon={iconoDeModalidad(modalidad, 16)}>
            {etiquetaDeModalidad(modalidad, costo)}
          </StatusPill>
        </div>
      )}

      {siguiente ? (
        <div className="mt-6">
          <ButtonLink href={`/formacion/${curso.slug}/${siguiente.slug}`} variant="light" arrow="next">
            Continuar con la sesión {siguiente.numero}
          </ButtonLink>
        </div>
      ) : null}
    </>
  );

  return (
    <main className="marco space-y-6 py-8 sm:py-10 lg:space-y-8 lg:py-12">
      {searchParams?.aviso === 'inscripcion' && !inscripcion ? (
        <Callout eyebrow="Inscripción requerida" icon={<LockKeyhole size={16} />}>
          Para abrir las sesiones de este programa primero debes iniciarlo.
        </Callout>
      ) : null}
      <PestanasDelPrograma
        tituloId="programa-titulo"
        identidad={identidad}
        pestanas={[
          {
            id: 'resumen',
            etiqueta: 'Resumen',
            icono: <Compass size={18} />,
            panel: inscripcion ? (
              <ResumenInscrito sesiones={sesiones} inscripcion={inscripcion} certificado={certificado} />
            ) : (
              <ResumenSinInscripcion curso={curso} sesiones={sesiones} concesion={concesion} costo={costo} />
            ),
          },
          {
            id: 'presentacion',
            etiqueta: 'Presentación',
            icono: presentacion.estado === 'error' ? <FileWarning size={18} /> : <Presentation size={18} />,
            panel: <PanelPresentacion curso={curso} presentacion={presentacion} />,
          },
          {
            id: 'sesiones',
            etiqueta: 'Sesiones',
            icono: <LayoutList size={18} />,
            panel: <PanelSesiones curso={curso} sesiones={sesiones} inscrito={Boolean(inscripcion)} />,
          },
          {
            id: 'certificado',
            etiqueta: 'Certificado',
            icono: <Award size={18} />,
            panel: <PanelCertificado inscripcion={inscripcion} certificados={certificados} autonomo={lista ? esEstudioAutonomo(lista) : false} />,
          },
        ]}
      />
    </main>
  );
}
