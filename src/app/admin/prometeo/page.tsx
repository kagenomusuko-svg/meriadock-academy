'use client';

import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Calculator, CheckCircle2, RotateCcw, Search, ShieldOff } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion, tabla } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Cards';
import { Field, StatusPill } from '@/components/ui/Controls';
import { EmptyState, ErrorAlert, Loading } from '@/components/ui/States';
import { fechaLegible, mensajeDeError } from '@/lib/accesos/contrato';
import {
  COLUMNAS_DE_PROMETEO,
  PERMISO_DE_PROMETEO,
  TABLA_DE_PROMETEO,
  estaHabilitado,
  type AccesoAPrometeo,
} from '@/lib/prometeo/contrato';

/**
 * F07-05 — Acceso a Prometeo (D-47): habilitar y retirar el acceso de una
 * persona a la isla Prometeo sobre `prometeo_access`, con el permiso
 * vigente de sus políticas. Academia no ejecuta el motor. La base decide;
 * cada escritura se confirma con la fila devuelta y un resultado sin filas
 * se presenta como no confirmado (contrato provisional hasta Q7).
 */
interface Persona {
  id: string;
  email: string | null;
  user_profiles?: { first_name?: string | null; last_name?: string | null; display_name?: string | null } | null;
}

type Carga = { estado: 'cargando' } | { estado: 'error' } | { estado: 'ok'; accesos: AccesoAPrometeo[]; personas: Persona[] };
type Aviso = { tipo: 'exito' | 'error'; texto: string } | null;

const COLUMNAS_DE_PERSONA = 'id,email,user_profiles(first_name,last_name,display_name)';
type Cliente = ReturnType<typeof createClient>;

/** Personas por bloques de identificadores; null si falla. */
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

export default function AdminPrometeoPage() {
  const { acceso, reintentar } = useAccesoPortal({ permiso: PERMISO_DE_PROMETEO });
  const [carga, setCarga] = useState<Carga>({ estado: 'cargando' });
  const [aviso, setAviso] = useState<Aviso>(null);
  const [persona, setPersona] = useState<Persona | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState<{ estado: 'inicial' | 'buscando' | 'error' } | { estado: 'ok'; personas: Persona[] }>({
    estado: 'inicial',
  });
  const [guardando, setGuardando] = useState(false);
  const [porRetirar, setPorRetirar] = useState<string | null>(null);
  const [retirando, setRetirando] = useState(false);
  const idResultados = useId();

  const cargar = useCallback(async () => {
    setCarga({ estado: 'cargando' });
    const supabase = createClient();
    try {
      const { data, error } = await supabase.from(TABLA_DE_PROMETEO).select(COLUMNAS_DE_PROMETEO).order('granted_at', { ascending: false });
      if (error) return setCarga({ estado: 'error' });
      const filas = (data ?? []) as unknown as AccesoAPrometeo[];
      const ids = new Set<string>();
      filas.forEach((f) => {
        ids.add(f.user_id);
        if (f.granted_by) ids.add(f.granted_by);
      });
      const personas = await leerPersonas(supabase, Array.from(ids));
      if (!personas) return setCarga({ estado: 'error' });
      setCarga({ estado: 'ok', accesos: filas, personas });
    } catch {
      setCarga({ estado: 'error' });
    }
  }, []);

  useEffect(() => {
    if (acceso.estado === 'autorizado') void cargar();
  }, [acceso.estado, cargar]);

  const personasPorId = useMemo(() => (carga.estado === 'ok' ? new Map(carga.personas.map((p) => [p.id, p])) : null), [carga]);

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="el acceso a Prometeo" />;
  }
  if (carga.estado === 'cargando') return <Loading label="Cargando los accesos a Prometeo…" />;

  const descripcion =
    'Habilitar o retirar el acceso de una persona a Prometeo, el calculador de Metrología causal. Prometeo comprueba este acceso al iniciar sesión.';

  if (carga.estado === 'error' || !personasPorId) {
    return (
      <MarcoAdministracion titulo="Acceso a Prometeo" descripcion={descripcion}>
        <SectionCard>
          <EmptyState
            icon={<ShieldOff />}
            title="No se pudieron consultar los accesos a Prometeo"
            description="La consulta falló; no significa que no existan accesos. Inténtalo de nuevo."
          >
            <Button variant="outline" icon={<RotateCcw size={18} />} onClick={() => void cargar()}>
              Reintentar
            </Button>
          </EmptyState>
        </SectionCard>
      </MarcoAdministracion>
    );
  }

  const { accesos, personas } = carga;
  const existente = persona ? accesos.find((a) => a.user_id === persona.id) ?? null : null;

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
      const { data, error } = await createClient().from('users').select(COLUMNAS_DE_PERSONA).ilike('email', patron).order('email').limit(20);
      if (error) return setResultados({ estado: 'error' });
      setResultados({ estado: 'ok', personas: (data ?? []) as unknown as Persona[] });
    } catch {
      setResultados({ estado: 'error' });
    }
  };

  const habilitar = async (e: React.FormEvent) => {
    e.preventDefault();
    setAviso(null);
    if (!persona) {
      setAviso({ tipo: 'error', texto: 'Busca y selecciona la persona.' });
      return;
    }
    if (estaHabilitado(existente)) {
      setAviso({ tipo: 'error', texto: `${nombreDe(persona)} ya tiene habilitado Prometeo.` });
      return;
    }
    setGuardando(true);
    const supabase = createClient();
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const datos = { enabled: true, granted_at: new Date().toISOString(), granted_by: user?.id ?? null };
      const { data, error } = existente
        ? await supabase.from(TABLA_DE_PROMETEO).update(datos).eq('user_id', persona.id).select(COLUMNAS_DE_PROMETEO)
        : await supabase.from(TABLA_DE_PROMETEO).insert({ user_id: persona.id, ...datos }).select(COLUMNAS_DE_PROMETEO);
      const filas = (data ?? []) as unknown as AccesoAPrometeo[];
      if (error || filas.length !== 1 || !estaHabilitado(filas[0])) {
        setAviso({ tipo: 'error', texto: mensajeDeError(error) });
      } else {
        const fila = filas[0];
        const nuevas = [persona, ...personas.filter((p) => p.id !== persona.id)];
        if (user && !nuevas.some((p) => p.id === user.id)) nuevas.push({ id: user.id, email: user.email ?? null });
        setCarga({ estado: 'ok', accesos: [fila, ...accesos.filter((a) => a.user_id !== fila.user_id)], personas: nuevas });
        setAviso({ tipo: 'exito', texto: `Prometeo habilitado para ${nombreDe(persona)}.` });
        setPersona(null);
        setResultados({ estado: 'inicial' });
        setBusqueda('');
      }
    } catch {
      setAviso({ tipo: 'error', texto: mensajeDeError(null) });
    } finally {
      setGuardando(false);
    }
  };

  const retirar = async (a: AccesoAPrometeo) => {
    setAviso(null);
    setRetirando(true);
    try {
      const { data, error } = await createClient()
        .from(TABLA_DE_PROMETEO)
        .update({ enabled: false })
        .eq('user_id', a.user_id)
        .select(COLUMNAS_DE_PROMETEO);
      const filas = (data ?? []) as unknown as AccesoAPrometeo[];
      if (error || filas.length !== 1 || estaHabilitado(filas[0])) {
        setAviso({ tipo: 'error', texto: mensajeDeError(error) });
      } else {
        setCarga({ estado: 'ok', accesos: accesos.map((x) => (x.user_id === a.user_id ? filas[0] : x)), personas });
        setAviso({ tipo: 'exito', texto: `Acceso a Prometeo retirado: ${nombreDe(personasPorId.get(a.user_id))}.` });
      }
    } catch {
      setAviso({ tipo: 'error', texto: mensajeDeError(null) });
    } finally {
      setRetirando(false);
      setPorRetirar(null);
    }
  };

  const datosDeFila = (a: AccesoAPrometeo) => {
    const habilitado = estaHabilitado(a);
    const p = personasPorId.get(a.user_id);
    const quien = nombreDe(p);
    const otorgante = a.granted_by ? personasPorId.get(a.granted_by) : undefined;
    return {
      quien,
      correo: p?.email && quien !== p.email ? p.email : null,
      pildora: (
        <StatusPill icon={habilitado ? <CheckCircle2 size={16} /> : <ShieldOff size={16} />}>{habilitado ? 'Habilitado' : 'Retirado'}</StatusPill>
      ),
      registro: [
        a.granted_at ? `Habilitado el ${fechaLegible(a.granted_at)}` : null,
        a.granted_by ? `por ${otorgante ? nombreDe(otorgante) : 'una cuenta no disponible'}` : null,
      ]
        .filter(Boolean)
        .join(' '),
      acciones: !habilitado ? null : porRetirar === a.user_id ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label={`Confirmar el retiro del acceso de ${quien} a Prometeo`}>
          <Button variant="primary" className="!h-11 !px-4" disabled={retirando} onClick={() => void retirar(a)}>
            {retirando ? 'Retirando…' : 'Confirmar'}
          </Button>
          <Button variant="outline" className="!h-11 !px-4" disabled={retirando} onClick={() => setPorRetirar(null)}>
            Cancelar
          </Button>
        </div>
      ) : (
        <Button variant="outline" className="!h-11 !px-4" aria-label={`Retirar el acceso de ${quien} a Prometeo`} onClick={() => setPorRetirar(a.user_id)}>
          Retirar
        </Button>
      ),
    };
  };

  return (
    <MarcoAdministracion titulo="Acceso a Prometeo" descripcion={descripcion}>
      <div aria-live="polite">
        {aviso?.tipo === 'error' ? <ErrorAlert title="Operación no confirmada" message={aviso.texto} onClose={() => setAviso(null)} /> : null}
        {aviso?.tipo === 'exito' ? (
          <p role="status" className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-cuerpo text-emerald-900">
            <CheckCircle2 aria-hidden="true" size={20} className="mt-0.5 shrink-0" />
            {aviso.texto}
          </p>
        ) : null}
      </div>

      <SectionCard labelledBy="habilitar-prometeo">
        <h2 id="habilitar-prometeo" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
          Habilitar Prometeo
        </h2>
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
        <form onSubmit={habilitar} className="mt-6 flex flex-col gap-2" noValidate aria-label="Habilitar Prometeo">
          {persona && existente ? (
            <p className="text-auxiliar text-slate-600">
              {estaHabilitado(existente)
                ? 'Esta persona ya tiene habilitado Prometeo.'
                : 'Esta persona tuvo acceso a Prometeo y le fue retirado: se volverá a habilitar.'}
            </p>
          ) : null}
          <div>
            <Button type="submit" icon={<Calculator size={18} />} disabled={guardando}>
              {guardando ? 'Habilitando…' : 'Habilitar Prometeo'}
            </Button>
          </div>
        </form>
      </SectionCard>

      <SectionCard labelledBy="accesos-registrados">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="accesos-registrados" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
            Accesos registrados
          </h2>
          <Button variant="link" icon={<RotateCcw size={18} />} onClick={() => void cargar()}>
            Actualizar
          </Button>
        </div>
        {accesos.length === 0 ? (
          <div className="mt-4">
            <EmptyState dashed icon={<Calculator />} title="No hay accesos a Prometeo registrados" />
          </div>
        ) : (
          <>
            {/* Pantallas estrechas: una tarjeta por acceso. */}
            <ul className="mt-4 space-y-3 md:hidden">
              {accesos.map((a) => {
                const d = datosDeFila(a);
                return (
                  <li key={a.user_id} data-prometeo={a.user_id} className="rounded-2xl border border-slate-200/80 bg-superficie p-4">
                    <p className="text-etiqueta font-semibold text-verde-950">{d.quien}</p>
                    {d.correo ? <p className="break-all text-auxiliar text-slate-600">{d.correo}</p> : null}
                    <div className="mt-3">{d.pildora}</div>
                    {d.registro ? <p className="mt-2 text-auxiliar text-slate-600">{d.registro}</p> : null}
                    {d.acciones ? <div className="mt-3">{d.acciones}</div> : null}
                  </li>
                );
              })}
            </ul>
            <div
              className={`mt-4 hidden md:block ${tabla.contenedor} focus:outline-none focus-visible:ring-2 focus-visible:ring-verde-700/40`}
              role="region"
              aria-label="Tabla de accesos a Prometeo (desplazable)"
              tabIndex={0}
            >
              <table className={tabla.tabla}>
                <caption className="sr-only">Accesos a Prometeo</caption>
                <thead className={tabla.cabecera}>
                  <tr>
                    <th scope="col" className={tabla.th}>Persona</th>
                    <th scope="col" className={tabla.th}>Situación</th>
                    <th scope="col" className={tabla.th}>Registro</th>
                    <th scope="col" className={tabla.th}><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {accesos.map((a) => {
                    const d = datosDeFila(a);
                    return (
                      <tr key={a.user_id} className={tabla.fila} data-prometeo={a.user_id}>
                        <td className={tabla.td}>
                          <span className="font-semibold text-verde-950">{d.quien}</span>
                          {d.correo ? <span className="block break-all text-auxiliar text-slate-600">{d.correo}</span> : null}
                        </td>
                        <td className={tabla.td}>{d.pildora}</td>
                        <td className={tabla.td}>{d.registro || '—'}</td>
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
