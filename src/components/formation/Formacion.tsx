import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, EyeOff, FileWarning, LockKeyhole, SearchX, WifiOff } from 'lucide-react';
import { Reintentar } from '@/components/portal/Reintentar';
import { ButtonLink } from '@/components/ui/Button';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Piezas comunes de Formación (fase 05). Componentes de servidor sin
 * estado: los estados de acceso, la barra de avance y la navegación
 * secuencial con el nombre real del destino.
 */

const FORMATO_DIA = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Mexico_City',
});

export function fecha(valor: string | null | undefined) {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : FORMATO_DIA.format(d);
}

/** Estado operativo de la inscripción, sin valores técnicos crudos. */
export function estadoDeInscripcion(status: string): string {
  switch (status) {
    case 'active':
      return 'En curso';
    case 'completed':
      return 'Concluido';
    case 'accredited':
      return 'Acreditado';
    default:
      return 'Inscripción registrada';
  }
}

/** Modalidad de acceso registrada (`courses.access_mode`). */
export function modalidadDeAcceso(modo: string | null | undefined): { texto: string; abierto: boolean } {
  return modo === 'free'
    ? { texto: 'Acceso abierto', abierto: true }
    : { texto: 'Acceso sujeto a autorización', abierto: false };
}

/** Descripción de la autoevaluación con datos registrados, o neutral. */
export function descripcionDeAutoevaluacion(evaluacion: { preguntas: number | null; aprobacion: number | null } | null) {
  if (!evaluacion) return null;
  const partes: string[] = [];
  if (evaluacion.preguntas) partes.push(`${evaluacion.preguntas} ${evaluacion.preguntas === 1 ? 'pregunta' : 'preguntas'}`);
  if (evaluacion.aprobacion !== null) partes.push(`aprobación con ${evaluacion.aprobacion} % de respuestas correctas`);
  if (partes.length === 0) return 'Autoevaluación de la sesión';
  const texto = partes.join(' · ');
  return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

type Variante = 'fallo' | 'inexistente' | 'no-publicado' | 'sin-inscripcion' | 'fuente';

const ICONO: Record<Variante, ReactNode> = {
  fallo: <WifiOff size={28} />,
  inexistente: <SearchX size={28} />,
  'no-publicado': <EyeOff size={28} />,
  'sin-inscripcion': <LockKeyhole size={28} />,
  fuente: <FileWarning size={28} />,
};

/**
 * Estado de una página de Formación que no puede mostrarse (O-03-04): cada
 * causa con su propio mensaje; un fallo de consulta nunca se presenta como
 * ausencia de sesión, inexistencia o falta de registros.
 */
export function EstadoDeFormacion({
  variante,
  titulo,
  mensaje,
  reintentar = false,
  volver,
  antetitulo = 'Formación',
}: {
  antetitulo?: string;
  variante: Variante;
  titulo: string;
  mensaje: ReactNode;
  reintentar?: boolean;
  volver?: { href: string; texto: string };
}) {
  const alerta = variante === 'fallo' || variante === 'fuente';
  return (
    <main className="marco py-10 sm:py-14 lg:py-16">
      <section
        aria-labelledby="estado-formacion-titulo"
        data-estado={variante}
        className="mx-auto max-w-formulario rounded-tarjeta border border-slate-200/80 bg-white p-6 text-center shadow-tarjeta sm:p-8"
      >
        <span
          aria-hidden="true"
          className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tinte-gris text-verde-900"
        >
          {ICONO[variante]}
        </span>
        <Eyebrow className="justify-center">{antetitulo}</Eyebrow>
        <AccentTitle as="h1" size="section" className="mt-2" id="estado-formacion-titulo">
          {titulo}
        </AccentTitle>
        <div role={alerta ? 'alert' : undefined} className="mt-3 text-cuerpo text-slate-600">
          {mensaje}
        </div>
        <div className="mt-6 flex flex-col gap-3">
          {reintentar ? <Reintentar fullWidth /> : null}
          {volver ? (
            <ButtonLink href={volver.href} variant={reintentar ? 'outline' : 'primary'} fullWidth icon={<ArrowLeft size={18} />}>
              {volver.texto}
            </ButtonLink>
          ) : null}
        </div>
      </section>
    </main>
  );
}

/** Fallos de la comprobación de acceso común (sesión o estado de la cuenta). */
export function FalloDeAcceso({ motivo }: { motivo: 'fallo-sesion' | 'fallo-cuenta' }) {
  return (
    <EstadoDeFormacion
      variante="fallo"
      titulo="No se pudo comprobar el acceso"
      mensaje={
        motivo === 'fallo-sesion'
          ? 'No fue posible comunicarse con el servicio de cuentas. Tu sesión no se cerró: revisa tu conexión e inténtalo de nuevo.'
          : 'No fue posible comprobar el estado de tu cuenta. Tu sesión no se cerró: inténtalo de nuevo en un momento.'
      }
      reintentar
    />
  );
}

/** Error al consultar un registro: no equivale a su inexistencia. */
export function FalloDeConsulta({ que, volver }: { que: string; volver?: { href: string; texto: string } }) {
  return (
    <EstadoDeFormacion
      variante="fallo"
      titulo={`No se pudo consultar ${que}`}
      mensaje="Ocurrió un error al consultar la información académica. Esto no significa que no exista: inténtalo de nuevo en un momento."
      reintentar
      volver={volver}
    />
  );
}

/** Barra de avance comprobado (progressbar accesible). */
export function BarraDeAvance({
  porcentaje,
  etiqueta,
  sobreIdentidad = false,
}: {
  porcentaje: number;
  etiqueta: string;
  sobreIdentidad?: boolean;
}) {
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={porcentaje}
      className={`h-2.5 overflow-hidden rounded-full ${sobreIdentidad ? 'bg-white/20' : 'bg-slate-200'}`}
    >
      <div
        className={`h-full rounded-full ${sobreIdentidad ? 'bg-white' : 'bg-verde-900'}`}
        style={{ width: `${Math.max(0, Math.min(100, porcentaje))}%` }}
      />
    </div>
  );
}

type Destino = { href: string; titulo: string } | null;

/** Anterior / Siguiente con el nombre real del destino (convenciones, §6). */
export function NavegacionSecuencial({ etiqueta, anterior, siguiente }: { etiqueta: string; anterior: Destino; siguiente: Destino }) {
  if (!anterior && !siguiente) return null;
  const tarjeta =
    'group flex h-full min-h-[72px] items-center gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-tarjeta transition hover:border-verde-200 hover:bg-superficie sm:px-5';
  return (
    <nav aria-label={etiqueta} className="grid gap-3 sm:grid-cols-2 sm:gap-4">
      <div>
        {anterior ? (
          <Link href={anterior.href} className={tarjeta} rel="prev">
            <ArrowLeft aria-hidden="true" size={20} className="shrink-0 text-verde-700 transition group-hover:-translate-x-0.5" />
            <span className="min-w-0">
              <span className="block text-antetitulo font-bold uppercase text-slate-500">Anterior</span>
              <span className="mt-0.5 block text-etiqueta font-semibold text-verde-950 [overflow-wrap:anywhere]">{anterior.titulo}</span>
            </span>
          </Link>
        ) : null}
      </div>
      <div>
        {siguiente ? (
          <Link href={siguiente.href} className={`${tarjeta} justify-end text-right`} rel="next">
            <span className="min-w-0">
              <span className="block text-antetitulo font-bold uppercase text-slate-500">Siguiente</span>
              <span className="mt-0.5 block text-etiqueta font-semibold text-verde-950 [overflow-wrap:anywhere]">{siguiente.titulo}</span>
            </span>
            <ArrowRight aria-hidden="true" size={20} className="shrink-0 text-verde-700 transition group-hover:translate-x-0.5" />
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/** Enlace de regreso discreto sobre fondo claro. */
export function EnlaceDeRegreso({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-[44px] items-center gap-2 text-cuerpo font-semibold text-verde-700 underline-offset-4 hover:underline"
    >
      <ArrowLeft aria-hidden="true" size={18} />
      <span>{children}</span>
    </Link>
  );
}

/**
 * Estado de cumplimiento de una sesión con sus dos requisitos (fase 05):
 * se distinguen «recorrido completado», «autoevaluación aprobada» y
 * «sesión completada» (ambos). La acreditación es del programa, no de la
 * sesión, y no se menciona aquí.
 */
export function estadoDeSesion(sesion: {
  recorrido: { registrado: boolean } | null;
  evaluacion: { aprobada: boolean } | null;
  completa: boolean;
}): { texto: string; completa: boolean } {
  if (sesion.completa) return { texto: 'Sesión completada: recorrido registrado y autoevaluación aprobada', completa: true };
  const recorrido = sesion.recorrido?.registrado ?? false;
  const aprobada = sesion.evaluacion?.aprobada ?? false;
  if (recorrido && sesion.evaluacion) return { texto: 'Recorrido completado · autoevaluación pendiente', completa: false };
  if (aprobada && sesion.recorrido) return { texto: 'Autoevaluación aprobada · recorrido pendiente', completa: false };
  if (recorrido) return { texto: 'Recorrido completado', completa: false };
  if (aprobada) return { texto: 'Autoevaluación aprobada', completa: false };
  return { texto: 'Pendiente', completa: false };
}
