import Link from 'next/link';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Calculator,
  KeyRound,
  LayoutDashboard,
  Mail,
  Network,
  FileText,
  Route,
  ShieldCheck,
  UserRound,
  Users,
  WifiOff,
} from 'lucide-react';
import { comprobarAccesoDeServidor } from '@/lib/acceso-de-servidor';
import { getResumenAcademico, CERTIFICADO_EMITIDO, type Lectura, type ResumenAcademico } from '@/lib/formation/server';
import { CORREO_CONTACTO } from '@/lib/institucional';
import { URL_DE_PROMETEO, estaHabilitado } from '@/lib/prometeo/contrato';
import { leerMiAccesoAPrometeo, type LecturaDePrometeo } from '@/lib/prometeo/servidor';
import { AvisoAlta } from '@/components/portal/AvisoAlta';
import { Reintentar } from '@/components/portal/Reintentar';
import { ButtonLink, buttonClasses } from '@/components/ui/Button';
import { IdentityCard, IconTile, SectionCard, StatCard } from '@/components/ui/Cards';
import { StatusPill } from '@/components/ui/Controls';
import { EmptyState } from '@/components/ui/States';
import { AccentTitle, Eyebrow, PageHeading } from '@/components/ui/Typography';

/**
 * Resumen académico (fase 04, CAP-02, D-08).
 *
 * Componente de servidor: la sesión, el estado de la cuenta y los datos se
 * leen con el cliente de servidor (cookies de la persona; rigen RLS y
 * permisos). Corrección O-03-04: un fallo de comunicación con Auth o al
 * consultar el estado de la cuenta se presenta como tal y no redirige al
 * acceso; sólo la ausencia de sesión lo hace. Al ser una lectura de
 * servidor ligada a la navegación, una respuesta tardía de una página
 * abandonada no puede redirigir la navegación posterior.
 */
export const dynamic = 'force-dynamic';

const FORMATO_FECHA = new Intl.DateTimeFormat('es-MX', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Mexico_City',
});
const FORMATO_DIA = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Mexico_City',
});

function fechaActual() {
  const texto = FORMATO_FECHA.format(new Date());
  return texto.charAt(0).toLocaleUpperCase('es-MX') + texto.slice(1);
}

function fecha(valor: string | null) {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : FORMATO_DIA.format(d);
}

const ESTADO_INSCRIPCION: Record<string, string> = {
  active: 'En curso',
  completed: 'Concluido',
  accredited: 'Acreditado',
};

const NOMBRE_ROL: Record<string, string> = {
  system_admin: 'Administración del sistema',
  estudiante: 'Estudiante',
};

type FilaRol = { role_name: string; scope_code: string | null; scope_type: string | null };

function FalloDelResumen({ titulo, mensaje }: { titulo: string; mensaje: string }) {
  return (
    <main className="marco py-10 sm:py-14 lg:py-16">
      <section
        aria-labelledby="fallo-resumen-titulo"
        className="mx-auto max-w-formulario rounded-tarjeta border border-slate-200/80 bg-white p-6 text-center shadow-tarjeta sm:p-8"
      >
        <span
          aria-hidden="true"
          className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tinte-gris text-verde-900"
        >
          <WifiOff size={28} />
        </span>
        <Eyebrow className="justify-center">Portal académico</Eyebrow>
        <AccentTitle as="h1" size="section" className="mt-2" id="fallo-resumen-titulo">
          {titulo}
        </AccentTitle>
        <p role="alert" className="mt-3 text-cuerpo text-slate-600">
          {mensaje}
        </p>
        <div className="mt-6">
          <Reintentar fullWidth />
        </div>
      </section>
    </main>
  );
}

function Indicador({
  lectura,
  icon,
  tint,
  label,
  detail,
}: {
  lectura: Lectura<number>;
  icon: React.ReactNode;
  tint?: 'verde' | 'gris' | 'verdeGris' | 'plata';
  label: string;
  detail: string;
}) {
  if (lectura.estado === 'error') {
    return (
      <StatCard
        icon={icon}
        tint={tint}
        value={
          <>
            <span aria-hidden="true">—</span>
            <span className="sr-only">Sin dato</span>
          </>
        }
        label={label}
        detail="No se pudo consultar"
      />
    );
  }
  return <StatCard icon={icon} tint={tint} value={lectura.valor} label={label} detail={detail} />;
}

function SeccionError({ que }: { que: string }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo text-red-900">
      <p className="font-semibold">No se pudo consultar {que}.</p>
      <p className="mt-1 text-red-800">Esto no significa que no existan registros. Inténtalo de nuevo en un momento.</p>
    </div>
  );
}

function EncabezadoDeSeccion({ eyebrow, title, id, icon }: { eyebrow: string; title: string; id: string; icon: React.ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <AccentTitle as="h2" size="section" accent={false} id={id} className="mt-1">
          {title}
        </AccentTitle>
      </div>
      <span
        aria-hidden="true"
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-tinte-gris text-verde-900"
      >
        {icon}
      </span>
    </div>
  );
}

function ContinuarRecorrido({ programas }: { programas: ResumenAcademico['programas'] }) {
  if (programas.estado !== 'ok') return null;
  const programa = programas.valor.find((p) => !p.acreditado && p.slug && p.siguiente && p.avance);
  if (!programa || !programa.siguiente || !programa.avance) return null;
  return (
    <SectionCard labelledBy="continuar-titulo">
      <EncabezadoDeSeccion eyebrow="Continuar recorrido" title={programa.title ?? 'Programa'} id="continuar-titulo" icon={<Route size={22} />} />
      <div className="rounded-2xl border border-slate-200/80 bg-superficie p-5">
        <p className="text-auxiliar font-bold uppercase tracking-wide text-slate-600">Siguiente sesión</p>
        <p className="mt-1 text-etiqueta font-semibold text-verde-950 lg:text-etiqueta-lg">{programa.siguiente.title}</p>
        <p className="mt-1 text-auxiliar text-slate-600">
          {programa.avance.completados} de {programa.avance.total} sesiones completadas
        </p>
      </div>
      <div className="mt-5">
        <ButtonLink href={`/formacion/${programa.slug}/${programa.siguiente.slug}`} arrow="next">
          Continuar
        </ButtonLink>
      </div>
    </SectionCard>
  );
}

function MisProgramas({ programas }: { programas: ResumenAcademico['programas'] }) {
  return (
    <SectionCard labelledBy="programas-titulo">
      <EncabezadoDeSeccion eyebrow="Formación" title="Mis programas" id="programas-titulo" icon={<GraduationCap size={22} />} />
      {programas.estado === 'error' ? (
        <SeccionError que="tus programas" />
      ) : programas.valor.length === 0 ? (
        <EmptyState
          dashed
          icon={<BookOpen />}
          title="Aún no tienes programas inscritos"
          description="Cuando te inscribas en un programa de Formación, aquí verás tu avance."
        >
          <ButtonLink href="/formacion" variant="outline" arrow="next">
            Consultar Formación
          </ButtonLink>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {programas.valor.map((p) => {
            const titulo = p.title ?? 'Programa sin datos disponibles';
            const inicio = fecha(p.startedAt);
            const acreditacion = fecha(p.accreditedAt);
            return (
              <li key={p.courseId} className="rounded-2xl border border-slate-200/80 bg-superficie p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    {p.slug ? (
                      <Link
                        href={`/formacion/${p.slug}`}
                        className="text-etiqueta font-semibold text-verde-950 underline-offset-4 hover:underline lg:text-etiqueta-lg"
                      >
                        {titulo}
                      </Link>
                    ) : (
                      <p className="text-etiqueta font-semibold text-verde-950 lg:text-etiqueta-lg">{titulo}</p>
                    )}
                    {inicio ? <p className="mt-1 text-auxiliar text-slate-600">Inscripción: {inicio}</p> : null}
                  </div>
                  {p.acreditado ? (
                    <StatusPill tone="achievement">Acreditado</StatusPill>
                  ) : (
                    <StatusPill>{ESTADO_INSCRIPCION[p.enrollmentStatus] ?? 'Inscrito'}</StatusPill>
                  )}
                </div>
                {p.avance ? (
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-auxiliar text-slate-700">
                      <span>
                        {p.avance.completados} de {p.avance.total} sesiones completadas
                      </span>
                      <span className="font-semibold text-verde-900">{p.avance.porcentaje}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={`Avance en ${titulo}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={p.avance.porcentaje}
                      className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200"
                    >
                      <div className="h-full rounded-full bg-verde-700" style={{ width: `${p.avance.porcentaje}%` }} />
                    </div>
                  </div>
                ) : (
                  <p className="mt-3 text-auxiliar text-red-800">No se pudo consultar el avance de este programa.</p>
                )}
                {acreditacion ? <p className="mt-3 text-auxiliar text-slate-600">Acreditado el {acreditacion}</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

function MisCertificados({ certificados }: { certificados: ResumenAcademico['certificados'] }) {
  return (
    <SectionCard labelledBy="certificados-titulo">
      <EncabezadoDeSeccion eyebrow="Acreditación" title="Certificados" id="certificados-titulo" icon={<Award size={22} />} />
      {certificados.estado === 'error' ? (
        <SeccionError que="tus certificados" />
      ) : certificados.valor.length === 0 ? (
        <EmptyState
          dashed
          icon={<Award />}
          title="Aún no tienes certificados emitidos"
          description="El certificado se emite al acreditar un programa."
        />
      ) : (
        <ul className="space-y-4">
          {certificados.valor.map((c, i) => {
            const emitido = c.status === CERTIFICADO_EMITIDO;
            const dia = fecha(c.issuedAt);
            return (
              <li key={c.certificateNumber ?? i} className="rounded-2xl border border-slate-200/80 bg-superficie p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-etiqueta font-semibold text-verde-950">{c.courseTitle ?? 'Certificado'}</p>
                    {c.certificateNumber ? (
                      <p className="mt-1 text-auxiliar text-slate-600">Folio {c.certificateNumber}</p>
                    ) : null}
                    {dia ? <p className="mt-1 text-auxiliar text-slate-600">Emitido el {dia}</p> : null}
                  </div>
                  {emitido ? (
                    <StatusPill tone="achievement">Emitido</StatusPill>
                  ) : (
                    <StatusPill>{c.status === 'revoked' ? 'Revocado' : 'No vigente'}</StatusPill>
                  )}
                </div>
                {emitido && c.verificationToken ? (
                  <div className="mt-3">
                    <ButtonLink href={`/certificado/${c.verificationToken}`} variant="link" arrow="next">
                      Ver certificado
                    </ButtonLink>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}

function RolesYAmbitos({ roles }: { roles: Lectura<FilaRol[]> }) {
  return (
    <SectionCard labelledBy="roles-titulo">
      <EncabezadoDeSeccion eyebrow="Cuenta" title="Roles y ámbitos" id="roles-titulo" icon={<ShieldCheck size={22} />} />
      {roles.estado === 'error' ? (
        <SeccionError que="tus roles" />
      ) : roles.valor.length === 0 ? (
        <p className="text-cuerpo text-slate-600">Tu cuenta no tiene roles asignados.</p>
      ) : (
        <ul className="divide-y divide-slate-200">
          {roles.valor.map((r, i) => (
            <li key={`${r.role_name}-${r.scope_code ?? 'global'}-${i}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
              <span className="text-etiqueta font-semibold text-verde-950">{NOMBRE_ROL[r.role_name] ?? r.role_name}</span>
              <span className="text-auxiliar text-slate-600">{r.scope_code ? `Ámbito: ${r.scope_code}` : 'Todo el Instituto'}</span>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}

/**
 * F07-05 (D-47): acceso propio a Prometeo, la isla institucional del
 * calculador de Metrología causal. Academia no ejecuta el motor: informa y
 * enlaza. Un fallo de la consulta no se presenta como «sin acceso».
 */
function MiPrometeo({ lectura }: { lectura: LecturaDePrometeo }) {
  const habilitado = lectura.estado === 'ok' && estaHabilitado(lectura.fila);
  const desde = habilitado && lectura.estado === 'ok' ? fecha(lectura.fila?.granted_at ?? null) : null;
  return (
    <SectionCard labelledBy="prometeo-titulo">
      <EncabezadoDeSeccion eyebrow="Herramienta institucional" title="Prometeo" id="prometeo-titulo" icon={<Calculator size={22} />} />
      {lectura.estado === 'error' ? (
        <SeccionError que="tu acceso a Prometeo" />
      ) : habilitado ? (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <StatusPill icon={<CheckCircle2 size={16} />}>Acceso habilitado</StatusPill>
            {desde ? <span className="text-auxiliar text-slate-600">Desde el {desde}</span> : null}
          </div>
          <p className="mt-3 text-cuerpo text-slate-700">
            Calculador de Metrología causal del Centro. Se abre en su propio espacio institucional: inicia sesión allí con esta
            misma cuenta.
          </p>
          <div className="mt-5">
            <ButtonLink href={URL_DE_PROMETEO} arrow="external">
              Abrir Prometeo
            </ButtonLink>
          </div>
        </>
      ) : (
        <>
          <p className="text-cuerpo text-slate-700">
            Tu cuenta no tiene habilitado Prometeo, el calculador de Metrología causal del Centro. Para solicitarlo, escribe a{' '}
            {CORREO_CONTACTO}.
          </p>
          <div className="mt-5">
            <a href={`mailto:${CORREO_CONTACTO}`} className={buttonClasses('outline').replace('h-12', 'min-h-[48px] py-2 text-center')}>
              <Mail aria-hidden="true" size={18} />
              Solicitar acceso por correo
            </a>
          </div>
        </>
      )}
    </SectionCard>
  );
}

function Administracion({ usuarios, permisos }: { usuarios: boolean; permisos: boolean }) {
  const enlaces = [
    usuarios && { href: '/admin', label: 'Panel de administración', icon: <LayoutDashboard size={18} /> },
    usuarios && { href: '/admin/users', label: 'Usuarios', icon: <Users size={18} /> },
    permisos && { href: '/admin/roles', label: 'Roles', icon: <KeyRound size={18} /> },
    permisos && { href: '/admin/scopes', label: 'Ámbitos', icon: <Network size={18} /> },
    { href: '/admin/audit', label: 'Auditoría', icon: <FileText size={18} /> },
  ].filter(Boolean) as Array<{ href: string; label: string; icon: React.ReactNode }>;
  return (
    <SectionCard labelledBy="administracion-titulo">
      <EncabezadoDeSeccion eyebrow="Funciones autorizadas" title="Administración" id="administracion-titulo" icon={<LayoutDashboard size={22} />} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {enlaces.map((e) => (
          <li key={e.href}>
            <Link
              href={e.href}
              className="flex min-h-[56px] items-center gap-3 rounded-xl border border-slate-200/80 bg-superficie px-4 py-3 text-etiqueta font-semibold text-verde-950 transition hover:border-verde-200 hover:bg-verde-50"
            >
              <IconTile tint="verdeGris">{e.icon}</IconTile>
              <span className="flex-1">{e.label}</span>
              <ArrowRight aria-hidden="true" size={18} className="text-verde-700" />
            </Link>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }) {
  // Comprobación común de servidor (sesión validada por Auth y estado de la
  // cuenta), adelantada por el layout para que las redirecciones precedan a
  // la transmisión (fase 06, ampliación correctiva 01, RG-26 B).
  const acceso = await comprobarAccesoDeServidor();
  if (acceso.estado === 'fallo-sesion') {
    return (
      <FalloDelResumen
        titulo="No se pudo cargar el resumen académico"
        mensaje="No fue posible comunicarse con el servicio de cuentas. Tu sesión no se cerró: revisa tu conexión e inténtalo de nuevo."
      />
    );
  }
  if (acceso.estado === 'fallo-cuenta') {
    return (
      <FalloDelResumen
        titulo="No se pudo cargar el resumen académico"
        mensaje="No fue posible comprobar el estado de tu cuenta. Inténtalo de nuevo en un momento."
      />
    );
  }
  const { supabase, user } = acceso;

  const [perfil, roles, resumen, puedeUsuarios, puedePermisos, prometeo] = await Promise.all([
    supabase.from('user_profiles').select('first_name,last_name,display_name').eq('user_id', user.id).maybeSingle(),
    supabase.rpc('get_my_roles'),
    getResumenAcademico(supabase, user.id),
    supabase.rpc('can_do', { p_permission_name: 'users.view_all' }),
    supabase.rpc('can_do', { p_permission_name: 'permissions.view' }),
    leerMiAccesoAPrometeo(supabase, user.id),
  ]);

  const nombreCompleto = [perfil.data?.first_name, perfil.data?.last_name].filter(Boolean).join(' ').trim();
  const nombre = perfil.data?.display_name || nombreCompleto || null;
  const lecturaRoles: Lectura<FilaRol[]> = roles.error
    ? { estado: 'error' }
    : { estado: 'ok', valor: (Array.isArray(roles.data) ? roles.data : []) as FilaRol[] };
  // Falla cerrado: sin confirmación del permiso no se ofrece la función.
  const accesoUsuarios = !puedeUsuarios.error && puedeUsuarios.data === true;
  const accesoPermisos = !puedePermisos.error && puedePermisos.data === true;

  const { indicadores } = resumen;
  const algunError =
    Object.values(indicadores).some((i) => i.estado === 'error') ||
    resumen.programas.estado === 'error' ||
    resumen.certificados.estado === 'error' ||
    lecturaRoles.estado === 'error' ||
    prometeo.estado === 'error' ||
    Boolean(perfil.error);

  const registro = searchParams.registro === '1';
  const perfilPendiente = searchParams.perfil === 'pendiente';

  return (
    <main className="marco space-y-5 py-8 sm:space-y-6 sm:py-10 lg:space-y-8 lg:py-12">
      <PageHeading eyebrow="Centro Multidisciplinario Meriadock" date={fechaActual()} />

      {registro ? <AvisoAlta perfilPendiente={perfilPendiente} /> : null}

      <IdentityCard as="header" labelledBy="resumen-titulo">
        <Eyebrow tone="dark">Portal académico</Eyebrow>
        <AccentTitle tone="dark" id="resumen-titulo" className="mt-2">
          Resumen académico
        </AccentTitle>
        <p className="mt-4 text-cuerpo text-white/90">
          Estudiante:{' '}
          <span className="font-semibold">{nombre ?? user.email}</span>
        </p>
        <p className="mt-1 max-w-2xl text-cuerpo text-white/80">
          Consulta tus programas, tu avance por sesión y tus certificados de acreditación.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <ButtonLink href="/formacion" variant="light" icon={<BookOpen size={18} />} arrow="next">
            Ir a Formación
          </ButtonLink>
          <ButtonLink href="/profile" variant="linkLight" icon={<UserRound size={18} />} arrow="next">
            Mi perfil
          </ButtonLink>
        </div>
      </IdentityCard>

      {algunError ? (
        <div role="alert" className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-cuerpo">
            <p className="font-semibold text-red-900">Parte de tu información no pudo consultarse.</p>
            <p className="mt-1 text-red-800">Los datos no disponibles se marcan como «Sin dato»; no equivalen a cero.</p>
          </div>
          <Reintentar variant="outline" />
        </div>
      ) : null}

      <section aria-labelledby="indicadores-titulo">
        <h2 id="indicadores-titulo" className="sr-only">
          Indicadores
        </h2>
        <div className="reticula grid grid-cols-2 lg:grid-cols-4">
          <Indicador
            lectura={indicadores.programasInscritos}
            icon={<BookOpen size={20} />}
            tint="verde"
            label="Programas inscritos"
            detail="Inscripciones registradas"
          />
          <Indicador
            lectura={indicadores.sesionesCompletadas}
            icon={<CheckCircle2 size={20} />}
            tint="gris"
            label="Sesiones completadas"
            detail="Recorrido y autoevaluación"
          />
          <Indicador
            lectura={indicadores.autoevaluacionesAprobadas}
            icon={<ClipboardCheck size={20} />}
            tint="verdeGris"
            label="Autoevaluaciones aprobadas"
            detail="Distintas, por sesión"
          />
          <Indicador
            lectura={indicadores.certificadosEmitidos}
            icon={<Award size={20} />}
            tint="plata"
            label="Certificados emitidos"
            detail="Vigentes en el Instituto"
          />
        </div>
      </section>

      <ContinuarRecorrido programas={resumen.programas} />

      <div className="reticula grid grid-cols-1 lg:grid-cols-2 lg:items-start">
        <MisProgramas programas={resumen.programas} />
        <div className="reticula grid min-w-0 grid-cols-1 content-start">
          <MisCertificados certificados={resumen.certificados} />
          <RolesYAmbitos roles={lecturaRoles} />
          <MiPrometeo lectura={prometeo} />
        </div>
      </div>

      {accesoUsuarios || accesoPermisos ? <Administracion usuarios={accesoUsuarios} permisos={accesoPermisos} /> : null}
    </main>
  );
}
