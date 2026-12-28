'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Briefcase, Building2, CircleUser, PencilLine, Phone, UserRound } from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/client';
import { anunciarPerfilActualizado } from '@/lib/eventos-portal';
import { NOMBRE_INSTITUTO, NOMBRE_CENTRO } from '@/lib/institucional';
import { initialsFrom } from '@/components/navigation/usePortalSession';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { Button } from '@/components/ui/Button';
import { DataRow, DataSheet, IdentityCard, SectionCard } from '@/components/ui/Cards';
import { Callout, Field } from '@/components/ui/Controls';
import { Seal } from '@/components/ui/Identity';
import { ErrorAlert, Loading } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';

/**
 * Mi perfil (fase 04; CAP-04, CAP-01, CAP-08; R-17, R-18).
 *
 * - Credencial: superficie de identidad con el sello oficial, avatar de
 *   iniciales, nombre completo y correo de acceso. Sin matrícula, QR ni el
 *   identificador interno de Supabase (no es un identificador académico).
 * - Ficha «Datos registrados» con los datos de `user_profiles` y la fecha
 *   de creación de la cuenta; sin campos adicionales.
 * - Edición con el formulario y el contrato vigentes (actualización de
 *   user_profiles por user_id). El guardado sólo se afirma cuando la
 *   operación afectó la fila propia y una lectura posterior la confirma.
 * - Acceso (O-03-04): useAccesoPortal distingue ausencia de sesión, fallo
 *   transitorio, cancelación al abandonar la página y cuentas suspendidas
 *   o inactivas. RLS y permisos vigentes no cambian.
 */

interface Perfil {
  first_name: string | null;
  last_name: string | null;
  display_name: string | null;
  phone: string | null;
  official_position: string | null;
}

type Formulario = { first_name: string; last_name: string; display_name: string; phone: string; official_position: string };

const CAMPOS = 'first_name,last_name,display_name,phone,official_position';

const FORMATO_DIA = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'America/Mexico_City',
});

function aFormulario(perfil: Perfil | null): Formulario {
  return {
    first_name: perfil?.first_name ?? '',
    last_name: perfil?.last_name ?? '',
    display_name: perfil?.display_name ?? '',
    phone: perfil?.phone ?? '',
    official_position: perfil?.official_position ?? '',
  };
}

function coincide(guardado: Perfil, enviado: Formulario) {
  return (Object.keys(enviado) as Array<keyof Formulario>).every((clave) => (guardado[clave] ?? '') === enviado[clave]);
}

function nombreCompleto(perfil: Perfil | null) {
  return [perfil?.first_name, perfil?.last_name].filter(Boolean).join(' ').trim();
}

type Lectura = { estado: 'cargando' } | { estado: 'ok'; perfil: Perfil | null } | { estado: 'error' };

type Resultado =
  | { tipo: 'guardado' }
  | { tipo: 'error'; mensaje: string }
  | { tipo: 'sin-filas' }
  | { tipo: 'sin-comprobar' }
  | { tipo: 'distinto' };

function mensajeDeError(error: { code?: string; message?: string } | null): string {
  if (error?.code === '42501') return 'Tu cuenta no tiene permiso para modificar este perfil.';
  return 'No fue posible comunicarse con el servicio. Revisa tu conexión e inténtalo de nuevo.';
}

function SinRegistrar() {
  return <span className="text-slate-500">Sin registrar</span>;
}

export default function ProfilePage() {
  const { acceso, reintentar } = useAccesoPortal();
  const user = acceso.estado === 'autorizado' ? acceso.user : null;

  if (acceso.estado !== 'autorizado' || !user) {
    return <AvisoAcceso acceso={acceso as Exclude<typeof acceso, { estado: 'autorizado' }>} reintentar={reintentar} />;
  }
  return <PaginaPerfil key={user.id} user={user} />;
}

function PaginaPerfil({ user }: { user: User }) {
  const [lectura, setLectura] = useState<Lectura>({ estado: 'cargando' });
  const [editando, setEditando] = useState(false);
  const [form, setForm] = useState<Formulario>(aFormulario(null));
  const [guardando, setGuardando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const montado = useRef(true);

  const leerPerfil = useCallback(async () => {
    const supabase = createClient();
    const { data, error } = await supabase.from('user_profiles').select(CAMPOS).eq('user_id', user.id).maybeSingle();
    if (error) return { error: true as const };
    return { error: false as const, perfil: (data as Perfil | null) ?? null };
  }, [user.id]);

  const cargar = useCallback(async () => {
    setLectura({ estado: 'cargando' });
    try {
      const r = await leerPerfil();
      if (!montado.current) return;
      setLectura(r.error ? { estado: 'error' } : { estado: 'ok', perfil: r.perfil });
    } catch {
      if (montado.current) setLectura({ estado: 'error' });
    }
  }, [leerPerfil]);

  useEffect(() => {
    montado.current = true;
    void cargar();
    return () => {
      montado.current = false;
    };
  }, [cargar]);

  useEffect(() => {
    if (editando) document.getElementById('perfil-nombre')?.focus();
  }, [editando]);

  const perfil = lectura.estado === 'ok' ? lectura.perfil : null;
  const completo = nombreCompleto(perfil);
  const nombre = perfil?.display_name || completo || null;
  const iniciales = initialsFrom(completo || nombre, user.email ?? null);
  const creada = user.created_at ? FORMATO_DIA.format(new Date(user.created_at)) : null;

  const abrirEdicion = () => {
    setForm(aFormulario(perfil));
    setResultado(null);
    setEditando(true);
  };

  const cancelar = () => {
    setEditando(false);
    setResultado(null);
    setTimeout(() => document.getElementById('perfil-editar')?.focus(), 0);
  };

  const guardar = async (event: React.FormEvent) => {
    event.preventDefault();
    setGuardando(true);
    setResultado(null);
    const enviado = { ...form };
    try {
      const supabase = createClient();
      // Contrato vigente; se pide el número de filas afectadas para no
      // suponer que se guardó.
      const { error, count } = await supabase
        .from('user_profiles')
        .update(enviado, { count: 'exact' })
        .eq('user_id', user.id);
      if (!montado.current) return;
      if (error) {
        setResultado({ tipo: 'error', mensaje: mensajeDeError(error) });
        return;
      }
      if (!count) {
        setResultado({ tipo: 'sin-filas' });
        return;
      }
      // Comprobación: lo guardado corresponde a lo enviado.
      const r = await leerPerfil();
      if (!montado.current) return;
      if (r.error || !r.perfil) {
        setResultado({ tipo: 'sin-comprobar' });
        return;
      }
      setLectura({ estado: 'ok', perfil: r.perfil });
      anunciarPerfilActualizado();
      if (!coincide(r.perfil, enviado)) {
        setForm(aFormulario(r.perfil));
        setResultado({ tipo: 'distinto' });
        return;
      }
      setEditando(false);
      setResultado({ tipo: 'guardado' });
    } catch {
      if (montado.current) setResultado({ tipo: 'error', mensaje: mensajeDeError(null) });
    } finally {
      if (montado.current) setGuardando(false);
    }
  };

  const campo = (clave: keyof Formulario) => ({
    name: clave,
    value: form[clave],
    disabled: guardando,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [clave]: e.target.value })),
  });

  return (
    <main className="marco space-y-5 py-8 sm:space-y-6 sm:py-10 lg:space-y-8 lg:py-12">
      <header className="space-y-2">
        <Eyebrow>Identidad institucional</Eyebrow>
        <AccentTitle>Mi perfil</AccentTitle>
        <p className="text-cuerpo text-slate-600">Datos de identificación y de acceso de tu cuenta en el {NOMBRE_INSTITUTO}.</p>
      </header>

      {/* Credencial (CAP-04, R-17) */}
      <IdentityCard labelledBy="credencial-nombre">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex rounded-2xl bg-white p-2 shadow-boton">
            <Seal size={56} />
          </span>
          <p className="text-right text-antetitulo font-semibold uppercase text-plata">Portal académico</p>
        </div>
        <span
          aria-hidden="true"
          className="mt-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-white/30 bg-white/10 text-2xl font-bold text-plata"
        >
          {iniciales}
        </span>
        <p className="mt-5 text-antetitulo font-bold uppercase text-plata">Nombre completo</p>
        <p id="credencial-nombre" className="mt-1 break-words text-titulo-curso font-extrabold uppercase text-white lg:text-titulo-curso-lg">
          {lectura.estado === 'cargando' ? 'Cargando…' : completo || nombre || 'Sin nombre registrado'}
        </p>
        <div className="mt-6 rounded-2xl border border-white/20 bg-white/[0.06] px-5 py-4">
          <p className="text-antetitulo font-bold uppercase text-plata">Correo de acceso</p>
          <p className="mt-1 break-all text-valor font-semibold text-white">{user.email}</p>
        </div>
        <div className="mt-6 flex items-start gap-3 border-t border-white/15 pt-5 text-white/85">
          <Building2 aria-hidden="true" size={22} className="mt-0.5 shrink-0 text-plata" />
          <p className="text-auxiliar">
            <span className="block text-etiqueta text-white">{NOMBRE_CENTRO}</span>
            Identificación en el {NOMBRE_INSTITUTO}
          </p>
        </div>
      </IdentityCard>

      {resultado?.tipo === 'guardado' ? (
        <div role="status">
          <Callout eyebrow="Perfil actualizado">Los cambios se guardaron y se comprobaron.</Callout>
        </div>
      ) : null}

      {lectura.estado === 'error' ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo">
          <p className="font-semibold text-red-900">No se pudieron consultar tus datos registrados.</p>
          <p className="mt-1 text-red-800">Esto no significa que no existan. Inténtalo de nuevo.</p>
          <div className="mt-4">
            <Button variant="outline" onClick={() => void cargar()}>
              Reintentar
            </Button>
          </div>
        </div>
      ) : lectura.estado === 'cargando' ? (
        <Loading label="Cargando tus datos…" />
      ) : (
        <DataSheet
          band="header"
          icon={<CircleUser size={16} />}
          eyebrow="Persona"
          title="Datos registrados"
          id="ficha-titulo"
          action={
            // Sin fila de perfil no hay nada que editar (no se crean filas desde aquí).
            editando || perfil === null ? null : (
              <Button id="perfil-editar" variant="outline" icon={<PencilLine size={18} />} onClick={abrirEdicion}>
                Editar datos
              </Button>
            )
          }
        >
          {perfil === null ? (
            <div className="py-5 lg:col-span-2">
              <p className="text-cuerpo text-slate-600">
                No hay un perfil registrado para esta cuenta. No es posible editarlo desde aquí.
              </p>
            </div>
          ) : (
            <>
              <DataRow label="Nombre" value={perfil.first_name || <SinRegistrar />} />
              <DataRow label="Apellido" value={perfil.last_name || <SinRegistrar />} />
              <DataRow label="Nombre mostrado" value={perfil.display_name || <SinRegistrar />} />
              <DataRow label="Teléfono" value={perfil.phone || <SinRegistrar />} />
              <DataRow label="Puesto o cargo" value={perfil.official_position || <SinRegistrar />} />
              <DataRow label="Correo de acceso" value={<span className="break-all">{user.email}</span>} />
              <DataRow label="Cuenta creada" value={creada ?? <SinRegistrar />} />
            </>
          )}
        </DataSheet>
      )}

      {editando ? (
        <SectionCard labelledBy="edicion-titulo">
          <div id="perfil-edicion">
            <Eyebrow>Edición</Eyebrow>
            <AccentTitle as="h2" size="section" accent={false} id="edicion-titulo" className="mt-1">
              Editar datos registrados
            </AccentTitle>
            <p className="mt-2 text-cuerpo text-slate-600">El correo de acceso no se modifica desde aquí.</p>

            {resultado?.tipo === 'error' ? (
              <div className="mt-5">
                <ErrorAlert title="No se guardaron los cambios" message={resultado.mensaje} />
              </div>
            ) : null}
            {resultado?.tipo === 'sin-filas' ? (
              <div className="mt-5">
                <ErrorAlert
                  title="No se guardaron los cambios"
                  message="No se encontró un perfil de esta cuenta que pudiera actualizarse."
                />
              </div>
            ) : null}
            {resultado?.tipo === 'sin-comprobar' ? (
              <div className="mt-5" role="alert">
                <Callout eyebrow="Cambios sin comprobar" tone="warning">
                  El servicio aceptó la solicitud, pero no fue posible comprobar los datos guardados. Recarga la página
                  para verificarlos.
                </Callout>
              </div>
            ) : null}
            {resultado?.tipo === 'distinto' ? (
              <div className="mt-5" role="alert">
                <Callout eyebrow="Cambios no reflejados" tone="warning">
                  Los datos guardados no coinciden con los enviados. El formulario muestra ahora lo registrado.
                </Callout>
              </div>
            ) : null}

            <form method="post" onSubmit={guardar} className="mt-6 space-y-6" aria-busy={guardando || undefined}>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <Field id="perfil-nombre" label="Nombre" icon={<UserRound size={18} />} autoComplete="given-name" {...campo('first_name')} />
                <Field id="perfil-apellido" label="Apellido" autoComplete="family-name" {...campo('last_name')} />
                <Field
                  id="perfil-nombre-mostrado"
                  label="Nombre mostrado"
                  hint="Cómo quieres aparecer en el Instituto."
                  autoComplete="nickname"
                  {...campo('display_name')}
                />
                <Field id="perfil-telefono" label="Teléfono" type="tel" icon={<Phone size={18} />} autoComplete="tel" {...campo('phone')} />
                <Field
                  id="perfil-cargo"
                  label="Puesto o cargo"
                  icon={<Briefcase size={18} />}
                  autoComplete="organization-title"
                  {...campo('official_position')}
                />
              </div>
              <div className="flex flex-wrap gap-3 border-t border-slate-200 pt-6">
                <Button type="submit" disabled={guardando} arrow={guardando ? undefined : 'next'}>
                  {guardando ? 'Guardando…' : 'Guardar cambios'}
                </Button>
                <Button variant="outline" onClick={cancelar} disabled={guardando}>
                  Cancelar
                </Button>
              </div>
            </form>
          </div>
        </SectionCard>
      ) : null}
    </main>
  );
}
