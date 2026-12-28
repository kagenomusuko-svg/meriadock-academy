'use client';

import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, KeyRound, RotateCcw, Search, ShieldOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion, tabla } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Cards';
import { Field, StatusPill } from '@/components/ui/Controls';
import { EmptyState, ErrorAlert, Loading } from '@/components/ui/States';
import {
  COLUMNAS_DE_CONCESION,
  ESTADO_REVOCADO,
  ESTADO_VIGENTE,
  ORIGEN_ADMINISTRATIVO,
  PERMISO_DE_CONCESIONES,
  TABLA_DE_CONCESIONES,
  TEXTO_DE_SITUACION,
  esAdministrativa,
  fechaLegible,
  finDeVigencia,
  mensajeDeError,
  situacionDe,
  type Concesion,
} from '@/lib/accesos/contrato';

/**
 * F07-02 — Accesos a programas (D-41, D-42): concesiones individuales por
 * persona y programa sobre `course_access_grants`, con el permiso vigente
 * de sus políticas. La base decide; cada escritura se confirma con la fila
 * devuelta y un resultado sin filas se presenta como no confirmado.
 */
interface Persona {
  id: string;
  email: string | null;
  user_profiles?: { first_name?: string | null; last_name?: string | null; display_name?: string | null } | null;
}
interface Programa {
  id: string;
  title: string;
  access_mode: string | null;
  status: string | null;
}

type Carga =
  | { estado: 'cargando' }
  | { estado: 'error' }
  | { estado: 'ok'; concesiones: Concesion[]; personas: Persona[]; programas: Programa[] };

type Aviso = { tipo: 'exito' | 'error'; texto: string } | null;

const selectClases =
  'h-12 w-full rounded-boton border border-slate-300 bg-white px-4 text-valor text-slate-800 focus:border-verde-900 focus:outline-none focus:ring-2 focus:ring-verde-700/30';

const COLUMNAS_DE_PERSONA = 'id,email,user_profiles(first_name,last_name,display_name)';
type Cliente = ReturnType<typeof createClient>;

/** Personas de las concesiones, por bloques de identificadores; null si falla. */
async function leerPersonas(supabase: Cliente, ids: string[]): Promise<Persona[] | null> {
  const resultado: Persona[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const { data, error } = await supabase.from('users').select(COLUMNAS_DE_PERSONA).in('id', ids.slice(i, i + 100));
    if (error) return null;
    resultado.push(...((data ?? []) as unknown as Persona[]));
  }
  return resultado;
}

function nombreDe(p: Persona | undefined): string {
  if (!p) return 'Persona no disponible';
  const perfil = Array.isArray(p.user_profiles) ? p.user_profiles[0] : p.user_profiles;
  const nombre = perfil?.display_name || [perfil?.first_name, perfil?.last_name].filter(Boolean).join(' ');
  return nombre || p.email || 'Persona sin nombre';
}

export default function AdminAccesosPage() {
  const { acceso, reintentar } = useAccesoPortal({ permiso: PERMISO_DE_CONCESIONES });
  const [carga, setCarga] = useState<Carga>({ estado: 'cargando' });
  const [aviso, setAviso] = useState<Aviso>(null);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<{ estado: 'inicial' | 'buscando' | 'error' } | { estado: 'ok'; personas: Persona[] }>({
    estado: 'inicial',
  });
  const [programa, setPrograma] = useState('');
  const [vigencia, setVigencia] = useState('');
  const [errorVigencia, setErrorVigencia] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [porRevocar, setPorRevocar] = useState<string | null>(null);
  const [revocando, setRevocando] = useState(false);
  const idResultados = useId();
  const idPrograma = useId();

  const cargar = useCallback(async () => {
    setCarga({ estado: 'cargando' });
    const supabase = createClient();
    try {
      const [concesiones, programas] = await Promise.all([
        // Sólo las concesiones de esta administración: las de origen free las
        // crea start_course, y revocarlas bloquearía un programa gratuito.
        supabase
          .from(TABLA_DE_CONCESIONES)
          .select(COLUMNAS_DE_CONCESION)
          .eq('source_type', ORIGEN_ADMINISTRATIVO)
          .is('source_reference', null)
          .order('granted_at', { ascending: false }),
        supabase.from('courses').select('id,title,access_mode,status').neq('access_mode', 'free').order('title'),
      ]);
      if (concesiones.error || programas.error) return setCarga({ estado: 'error' });
      const filas = (concesiones.data ?? []) as unknown as Concesion[];
      const personas = await leerPersonas(supabase, Array.from(new Set(filas.map((c) => c.user_id))));
      if (!personas) return setCarga({ estado: 'error' });
      setCarga({
        estado: 'ok',
        concesiones: filas,
        personas,
        programas: (programas.data ?? []) as unknown as Programa[],
      });
    } catch {
      setCarga({ estado: 'error' });
    }
  }, []);

  useEffect(() => {
    if (acceso.estado === 'autorizado') void cargar();
  }, [acceso.estado, cargar]);

  const indices = useMemo(() => {
    if (carga.estado !== 'ok') return null;
    return {
      personas: new Map(carga.personas.map((p) => [p.id, p])),
      programas: new Map(carga.programas.map((p) => [p.id, p])),
    };
  }, [carga]);

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="los accesos a programas" />;
  }
  if (carga.estado === 'cargando') return <Loading label="Cargando los accesos a programas…" />;

  const descripcion =
    'Concesión individual de acceso a programas que requieren autorización. El acceso efectivo lo comprueba el Instituto al iniciar el programa.';

  if (carga.estado === 'error' || !indices) {
    return (
      <MarcoAdministracion titulo="Accesos a programas" descripcion={descripcion}>
        <SectionCard>
          <EmptyState
            icon={<ShieldOff />}
            title="No se pudieron consultar los accesos"
            description="La consulta falló; no significa que no existan concesiones. Inténtalo de nuevo."
          >
            <Button variant="outline" icon={<RotateCcw size={18} />} onClick={() => void cargar()}>
              Reintentar
            </Button>
          </EmptyState>
        </SectionCard>
      </MarcoAdministracion>
    );
  }

  const { concesiones, personas, programas } = carga;
  // Sólo la concesión de esta administración (origen admin, sin referencia):
  // las de otro origen (p. ej., free, de start_course) no se modifican.
  const existente = persona
    ? concesiones.find((c) => c.user_id === persona.id && c.course_id === programa && esAdministrativa(c)) ?? null
    : null;

  const buscar = async (e: React.FormEvent) => {
    e.preventDefault();
    const termino = busqueda.trim();
    setPersona(null);
    if (termino.length < 3) {
      setResultados({ estado: 'inicial' });
      setAviso({ tipo: 'error', texto: 'Escribe al menos tres caracteres del correo.' });
      return;
    }
    setAviso(null);
    setResultados({ estado: 'buscando' });
    try {
      const patron = `%${termino.replace(/[%_\\,()]/g, '')}%`;
      const { data, error } = await createClient()
        .from('users')
        .select(COLUMNAS_DE_PERSONA)
        .ilike('email', patron)
        .order('email')
        .limit(20);
      if (error) return setResultados({ estado: 'error' });
      setResultados({ estado: 'ok', personas: (data ?? []) as unknown as Persona[] });
    } catch {
      setResultados({ estado: 'error' });
    }
  };

  const conceder = async (e: React.FormEvent) => {
    e.preventDefault();
    setAviso(null);
    setErrorVigencia('');
    if (!persona || !programa) {
      setAviso({ tipo: 'error', texto: 'Busca y selecciona la persona, y elige el programa.' });
      return;
    }
    let expira: string | null;
    try {
      expira = finDeVigencia(vigencia);
    } catch (fallo) {
      setErrorVigencia(
        (fallo as Error).message === 'fecha-pasada' ? 'La fecha debe ser posterior a hoy.' : 'Escribe una fecha válida.',
      );
      return;
    }
    setGuardando(true);
    const ahora = new Date().toISOString();
    const supabase = createClient();
    const datos = { status: ESTADO_VIGENTE, granted_at: ahora, expires_at: expira, revoked_at: null };
    try {
      const { data, error } = existente
        ? await supabase.from(TABLA_DE_CONCESIONES).update(datos).eq('id', existente.id).select(COLUMNAS_DE_CONCESION)
        : await supabase
            .from(TABLA_DE_CONCESIONES)
            .insert({ user_id: persona.id, course_id: programa, source_type: ORIGEN_ADMINISTRATIVO, ...datos })
            .select(COLUMNAS_DE_CONCESION);
      const filas = (data ?? []) as unknown as Concesion[];
      if (error || filas.length !== 1) {
        setAviso({ tipo: 'error', texto: error ? mensajeDeError(error) : mensajeDeError(null) });
      } else {
        const fila = filas[0];
        setCarga({
          ...carga,
          concesiones: [fila, ...concesiones.filter((c) => c.id !== fila.id)],
          personas: [persona, ...personas.filter((p) => p.id !== persona.id)],
        });
        setAviso({
          tipo: 'exito',
          texto: `Acceso concedido a ${nombreDe(persona)} en «${indices.programas.get(programa)?.title ?? 'el programa'}»${
            expira ? `, vigente hasta el ${fechaLegible(expira)}` : ', sin fecha de vencimiento'
          }.`,
        });
        setPersona(null);
        setResultados({ estado: 'inicial' });
        setBusqueda('');
        setPrograma('');
        setVigencia('');
      }
    } catch {
      setAviso({ tipo: 'error', texto: mensajeDeError(null) });
    } finally {
      setGuardando(false);
    }
  };

  const revocar = async (c: Concesion) => {
    setAviso(null);
    setRevocando(true);
    const supabase = createClient();
    try {
      const { data, error } = await supabase
        .from(TABLA_DE_CONCESIONES)
        .update({ status: ESTADO_REVOCADO, revoked_at: new Date().toISOString() })
        .eq('id', c.id)
        .select(COLUMNAS_DE_CONCESION);
      const filas = (data ?? []) as unknown as Concesion[];
      if (error || filas.length !== 1) {
        setAviso({ tipo: 'error', texto: mensajeDeError(error) });
      } else {
        setCarga({ ...carga, concesiones: concesiones.map((x) => (x.id === c.id ? filas[0] : x)) });
        setAviso({
          tipo: 'exito',
          texto: `Acceso revocado: ${nombreDe(indices.personas.get(c.user_id))} en «${indices.programas.get(c.course_id)?.title ?? 'el programa'}».`,
        });
      }
    } catch {
      setAviso({ tipo: 'error', texto: mensajeDeError(null) });
    } finally {
      setRevocando(false);
      setPorRevocar(null);
    }
  };

  const datosDeFila = (c: Concesion) => {
    const situacion = situacionDe(c);
    const p = indices.personas.get(c.user_id);
    const quien = nombreDe(p);
    const que = indices.programas.get(c.course_id)?.title ?? 'Programa no disponible';
    return {
      quien,
      correo: p?.email && quien !== p.email ? p.email : null,
      que,
      pildora: (
        <StatusPill icon={situacion === 'vigente' ? <CheckCircle2 size={16} /> : situacion === 'vencida' ? <CalendarClock size={16} /> : <ShieldOff size={16} />}>
          {TEXTO_DE_SITUACION[situacion]}
        </StatusPill>
      ),
      vigencia:
        situacion === 'revocada'
          ? `Revocada${c.revoked_at ? ` el ${fechaLegible(c.revoked_at)}` : ''}`
          : c.expires_at
            ? `Hasta el ${fechaLegible(c.expires_at)}`
            : 'Sin vencimiento',
      concedida: c.granted_at ? `Concedida el ${fechaLegible(c.granted_at)}` : null,
      acciones:
        situacion !== 'vigente' ? null : porRevocar === c.id ? (
          <div className="flex flex-wrap gap-2" role="group" aria-label={`Confirmar la revocación de ${quien} en ${que}`}>
            <Button variant="primary" className="!h-11 !px-4" disabled={revocando} onClick={() => void revocar(c)}>
              {revocando ? 'Revocando…' : 'Confirmar'}
            </Button>
            <Button variant="outline" className="!h-11 !px-4" disabled={revocando} onClick={() => setPorRevocar(null)}>
              Cancelar
            </Button>
          </div>
        ) : (
          <Button variant="outline" className="!h-11 !px-4" aria-label={`Revocar el acceso de ${quien} a ${que}`} onClick={() => setPorRevocar(c.id)}>
            Revocar
          </Button>
        ),
    };
  };

  return (
    <MarcoAdministracion titulo="Accesos a programas" descripcion={descripcion}>
      <div aria-live="polite">
        {aviso?.tipo === 'error' ? <ErrorAlert title="Operación no confirmada" message={aviso.texto} onClose={() => setAviso(null)} /> : null}
        {aviso?.tipo === 'exito' ? (
          <p role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-cuerpo text-emerald-900">
            <CheckCircle2 aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
            {aviso.texto}
          </p>
        ) : null}
      </div>

      <SectionCard labelledBy="conceder-acceso">
        <h2 id="conceder-acceso" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
          Conceder acceso
        </h2>
        {programas.length === 0 ? (
          <div className="mt-4">
            <EmptyState dashed icon={<KeyRound />} title="No hay programas que requieran autorización" description="Todos los programas registrados son de acceso abierto." />
          </div>
        ) : (
          <>
          <div className="mt-4 space-y-4">
            <form onSubmit={buscar} role="search" aria-label="Buscar persona" className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="sm:flex-1">
                <Field
                  label="Correo de la persona"
                  type="search"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  hint="Escribe al menos tres caracteres del correo de su cuenta."
                  autoComplete="off"
                />
              </div>
              <Button type="submit" variant="outline" icon={<Search size={18} />} disabled={resultados.estado === 'buscando'} className="sm:mb-7">
                {resultados.estado === 'buscando' ? 'Buscando…' : 'Buscar'}
              </Button>
            </form>
            {resultados.estado === 'error' ? (
              <p role="alert" className="text-cuerpo text-red-800">
                No se pudo realizar la búsqueda. Inténtalo de nuevo.
              </p>
            ) : null}
            {resultados.estado === 'ok' && resultados.personas.length === 0 ? (
              <p role="status" className="text-cuerpo text-slate-600">
                Ninguna cuenta coincide con ese correo.
              </p>
            ) : null}
            {resultados.estado === 'ok' && resultados.personas.length > 0 ? (
              <fieldset aria-describedby={idResultados}>
                <legend className="mb-2 text-campo font-semibold text-verde-900">Persona</legend>
                <p id={idResultados} className="sr-only">
                  {resultados.personas.length === 1 ? '1 cuenta encontrada' : `${resultados.personas.length} cuentas encontradas`}
                </p>
                <ul className="grid gap-2 sm:grid-cols-2">
                  {resultados.personas.map((p) => (
                    <li key={p.id}>
                      <label className="flex min-h-[52px] cursor-pointer items-center gap-3 rounded-xl border border-slate-200/80 bg-superficie px-4 py-3 has-[:checked]:border-verde-700 has-[:checked]:bg-verde-50">
                        <input
                          type="radio"
                          name="persona"
                          value={p.id}
                          checked={persona?.id === p.id}
                          onChange={() => setPersona(p)}
                          className="h-5 w-5 shrink-0 accent-verde-900"
                        />
                        <span className="min-w-0">
                          <span className="block text-etiqueta font-semibold text-verde-950">{nombreDe(p)}</span>
                          {p.email && nombreDe(p) !== p.email ? <span className="block break-all text-auxiliar text-slate-600">{p.email}</span> : null}
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            ) : null}
          </div>
          <form onSubmit={conceder} className="mt-6 grid gap-4 lg:grid-cols-2" noValidate aria-label="Conceder acceso">
            <div>
              <label htmlFor={idPrograma} className="mb-2 block text-campo font-semibold text-verde-900">
                Programa
              </label>
              <select id={idPrograma} className={selectClases} value={programa} onChange={(e) => setPrograma(e.target.value)} required>
                <option value="">Selecciona un programa</option>
                {programas.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {p.status !== 'published' ? ' (no publicado)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <Field
              label="Vigente hasta (opcional)"
              type="date"
              value={vigencia}
              onChange={(e) => setVigencia(e.target.value)}
              hint="Sin fecha, el acceso no vence. Vence al final del día indicado (hora de la Ciudad de México)."
              error={errorVigencia || undefined}
            />
            <div className="flex flex-col justify-end gap-2">
              {existente ? (
                <p className="text-auxiliar text-slate-600">
                  Ya existe una concesión ({TEXTO_DE_SITUACION[situacionDe(existente)].toLocaleLowerCase('es-MX')}) para esta persona y este programa: se actualizará.
                </p>
              ) : null}
              <Button type="submit" icon={<KeyRound size={18} />} disabled={guardando}>
                {guardando ? 'Concediendo…' : 'Conceder acceso'}
              </Button>
            </div>
          </form>
          </>
        )}
      </SectionCard>

      <SectionCard labelledBy="concesiones-registradas">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="concesiones-registradas" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
            Concesiones registradas
          </h2>
          <Button variant="link" icon={<RotateCcw size={18} />} onClick={() => void cargar()}>
            Actualizar
          </Button>
        </div>
        {concesiones.length === 0 ? (
          <div className="mt-4">
            <EmptyState dashed icon={<KeyRound />} title="No hay concesiones registradas" />
          </div>
        ) : (
          <>
            {/* Pantallas estrechas: una tarjeta por concesión. */}
            <ul className="mt-4 space-y-3 md:hidden">
              {concesiones.map((c) => {
                const d = datosDeFila(c);
                return (
                  <li key={c.id} data-concesion={c.id} className="rounded-2xl border border-slate-200/80 bg-superficie p-4">
                    <p className="text-etiqueta font-semibold text-verde-950">{d.quien}</p>
                    {d.correo ? <p className="break-all text-auxiliar text-slate-600">{d.correo}</p> : null}
                    <p className="mt-2 text-campo text-slate-700">{d.que}</p>
                    <div className="mt-3">{d.pildora}</div>
                    <p className="mt-2 text-campo text-slate-700">{d.vigencia}</p>
                    {d.concedida ? <p className="text-auxiliar text-slate-600">{d.concedida}</p> : null}
                    {d.acciones ? <div className="mt-3">{d.acciones}</div> : null}
                  </li>
                );
              })}
            </ul>
            <div
              className={`mt-4 hidden md:block ${tabla.contenedor} focus:outline-none focus-visible:ring-2 focus-visible:ring-verde-700/40`}
              role="region"
              aria-label="Tabla de concesiones (desplazable)"
              tabIndex={0}
            >
              <table className={tabla.tabla}>
                <caption className="sr-only">Concesiones de acceso a programas</caption>
                <thead className={tabla.cabecera}>
                  <tr>
                    <th scope="col" className={tabla.th}>Persona</th>
                    <th scope="col" className={tabla.th}>Programa</th>
                    <th scope="col" className={tabla.th}>Situación</th>
                    <th scope="col" className={tabla.th}>Vigencia</th>
                    <th scope="col" className={tabla.th}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {concesiones.map((c) => {
                    const d = datosDeFila(c);
                    return (
                      <tr key={c.id} className={tabla.fila} data-concesion={c.id}>
                        <td className={tabla.td}>
                          <span className="font-semibold text-verde-950">{d.quien}</span>
                          {d.correo ? <span className="block break-all text-auxiliar text-slate-600">{d.correo}</span> : null}
                        </td>
                        <td className={tabla.td}>{d.que}</td>
                        <td className={tabla.td}>{d.pildora}</td>
                        <td className={tabla.td}>
                          {d.vigencia}
                          {d.concedida ? <span className="block text-auxiliar text-slate-600">{d.concedida}</span> : null}
                        </td>
                        <td className={tabla.td}>{d.acciones}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </SectionCard>
    </MarcoAdministracion>
  );
}
