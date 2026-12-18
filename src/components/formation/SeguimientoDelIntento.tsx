'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { StatusPill } from '@/components/ui/Controls';
import { AccentTitle } from '@/components/ui/Typography';

/**
 * Distinción entre el historial y el envío actual (fase 05, ampliación
 * correctiva 02). El estado del encabezado y el historial proceden de los
 * intentos registrados; el resultado del formulario corresponde sólo al
 * envío actual. Este contexto comparte, sin nuevas consultas, qué sabe el
 * formulario de su envío:
 *
 * - con un resultado comprobado, su número de intento: el historial lo
 *   señala como «Este envío»;
 * - sin resultado comprobable, si su registro es incierto: el historial
 *   advierte que ningún intento de la lista se identifica con el envío.
 */
export type EnvioActual =
  | { estado: 'resultado'; intento: number; aprobado: boolean }
  | { estado: 'sin-resultado'; registro: 'no-registrado' | 'incierto' | 'desconocido' };

type Contexto = { envio: EnvioActual | null; setEnvio: (envio: EnvioActual | null) => void };

const ContextoDelEnvio = createContext<Contexto>({ envio: null, setEnvio: () => undefined });

export function SeguimientoDelIntento({ children }: { children: ReactNode }) {
  const [envio, setEnvio] = useState<EnvioActual | null>(null);
  const valor = useMemo(() => ({ envio, setEnvio }), [envio]);
  return <ContextoDelEnvio.Provider value={valor}>{children}</ContextoDelEnvio.Provider>;
}

export function useEnvioActual() {
  return useContext(ContextoDelEnvio);
}

export type IntentoDelHistorial = {
  numero: number | null;
  puntaje: number | null;
  aprobado: boolean;
  /** Fecha ya formateada en el servidor. */
  fecha: string | null;
};

export function HistorialDeIntentos({
  intentos,
  total,
}: {
  /** `null`: el historial no pudo consultarse. */
  intentos: IntentoDelHistorial[] | null;
  total: number | null;
}) {
  const { envio } = useEnvioActual();
  const sinConfirmar = envio?.estado === 'sin-resultado' && envio.registro !== 'no-registrado';
  const actual = envio?.estado === 'resultado' ? envio.intento : null;
  return (
    <section
      aria-labelledby="intentos-titulo"
      className="rounded-tarjeta border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-8 lg:p-10"
    >
      <AccentTitle as="h2" size="section" accent={false} id="intentos-titulo" className="mb-2">
        Historial de intentos
      </AccentTitle>
      <p className="mb-4 text-auxiliar text-slate-600">
        Intentos registrados por el servicio. El estado de la autoevaluación en el encabezado se deriva de este historial.
      </p>
      {sinConfirmar ? (
        <p data-historial="envio-sin-confirmar" className="mb-4 rounded-xl border border-slate-300 bg-superficie p-4 text-cuerpo text-slate-800">
          El resultado de tu último envío no pudo confirmarse, así que ningún intento de esta lista se identifica como ese envío. Si llegó a
          registrarse, figura aquí con el resultado que registró el servicio.
        </p>
      ) : null}
      {intentos === null ? (
        <p role="alert" className="text-cuerpo text-red-800">
          No se pudo consultar tu historial de intentos. Esto no significa que no existan registros.
        </p>
      ) : intentos.length === 0 ? (
        <p className="text-cuerpo text-slate-600">Aún no hay intentos registrados.</p>
      ) : (
        <>
          <ol className="divide-y divide-slate-200">
            {intentos.map((intento, i) => {
              const esActual = actual !== null && intento.numero === actual;
              return (
                <li
                  key={intento.numero ?? i}
                  data-intento={intento.numero ?? undefined}
                  aria-current={esActual ? 'true' : undefined}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <span className="text-etiqueta text-slate-700">
                    <span className="font-semibold text-verde-950">Intento {intento.numero ?? '—'}</span>
                    {intento.puntaje !== null ? ` · ${intento.puntaje} %` : ''}
                    {intento.fecha ? ` · ${intento.fecha}` : ''}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    {esActual ? <StatusPill>Este envío</StatusPill> : null}
                    <StatusPill tone={intento.aprobado ? 'achievement' : 'neutral'}>{intento.aprobado ? 'Aprobado' : 'No aprobado'}</StatusPill>
                  </span>
                </li>
              );
            })}
          </ol>
          {total !== null && total > intentos.length ? (
            <p className="mt-3 text-auxiliar text-slate-600">
              Se muestran los {intentos.length} intentos más recientes de {total}.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
