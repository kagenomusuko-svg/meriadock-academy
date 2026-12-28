'use client';

import type { ReactNode } from 'react';
import { LogIn, ShieldOff, WifiOff } from 'lucide-react';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Loading } from '@/components/ui/States';
import { AccentTitle, Eyebrow } from '@/components/ui/Typography';
import type { Acceso } from './useAccesoPortal';

function Tarjeta({
  icono,
  titulo,
  children,
  acciones,
  rol,
}: {
  icono: ReactNode;
  titulo: string;
  children: ReactNode;
  acciones: ReactNode;
  rol?: 'alert' | 'status';
}) {
  return (
    <main className="marco py-10 sm:py-14 lg:py-16">
      <section
        aria-labelledby="aviso-acceso-titulo"
        className="mx-auto max-w-formulario rounded-tarjeta border border-slate-200/80 bg-white p-6 text-center shadow-tarjeta sm:p-8"
      >
        <span
          aria-hidden="true"
          className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-tinte-gris text-verde-900"
        >
          {icono}
        </span>
        <Eyebrow className="justify-center">Instituto Politécnico Meriadock</Eyebrow>
        <AccentTitle as="h1" size="section" className="mt-2" id="aviso-acceso-titulo">
          {titulo}
        </AccentTitle>
        <div role={rol} className="mt-3 text-cuerpo text-slate-600">
          {children}
        </div>
        <div className="mt-6 space-y-3">{acciones}</div>
      </section>
    </main>
  );
}

/**
 * Presentación de los estados de acceso que no muestran la página
 * (useAccesoPortal). `nombreFuncion` nombra la función protegida en el
 * aviso de falta de autorización.
 */
export function AvisoAcceso({
  acceso,
  reintentar,
  nombreFuncion = 'esta función',
}: {
  acceso: Exclude<Acceso, { estado: 'autorizado' }>;
  reintentar: () => void;
  nombreFuncion?: string;
}) {
  switch (acceso.estado) {
    case 'verificando':
      return <Loading label="Comprobando el acceso…" />;
    case 'redirigiendo':
      return <Loading label="Redirigiendo…" />;
    case 'fallo-transitorio':
      return (
        <Tarjeta
          icono={<WifiOff size={28} />}
          titulo="No se pudo comprobar el acceso"
          rol="alert"
          acciones={
            <Button fullWidth onClick={reintentar} arrow="next">
              Reintentar
            </Button>
          }
        >
          No fue posible comunicarse con el servicio de cuentas. Tu sesión no se cerró: revisa tu conexión e inténtalo
          de nuevo.
        </Tarjeta>
      );
    case 'sin-autorizacion':
      return (
        <Tarjeta
          icono={<ShieldOff size={28} />}
          titulo="Acceso no autorizado"
          rol="status"
          acciones={
            <ButtonLink href="/dashboard" fullWidth arrow="next">
              Ir al resumen académico
            </ButtonLink>
          }
        >
          Tu cuenta no tiene autorización para {nombreFuncion}. Si crees que debería tenerla, consulta con la
          administración del Instituto.
        </Tarjeta>
      );
    case 'sesion-concluida':
      return (
        <Tarjeta
          icono={<LogIn size={28} />}
          titulo="La sesión terminó"
          rol="status"
          acciones={
            <ButtonLink href="/login" fullWidth arrow="next">
              Iniciar sesión
            </ButtonLink>
          }
        >
          La sesión de esta cuenta se cerró en este navegador. Inicia sesión de nuevo para continuar.
        </Tarjeta>
      );
  }
}
