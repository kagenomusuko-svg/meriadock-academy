'use client';

import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { SectionCard } from '@/components/ui/Cards';
import { Callout, StatusPill } from '@/components/ui/Controls';
import { EmptyState, Loading } from '@/components/ui/States';

/**
 * Auditoría (fase 04, D-09): marco y componentes comunes. Contrato vigente:
 * toda persona autenticada ve su propia auditoría; con `audit.view_all`, la
 * global. Si el permiso no puede comprobarse, se muestra sólo la propia
 * (falla cerrado). Últimos 100 registros.
 */
export default function AdminAuditPage() {
  const { acceso, reintentar } = useAccesoPortal();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [logs, setLogs] = useState<any[]>([]);
  const [canViewAll, setCanViewAll] = useState(false);
  const userId = acceso.estado === 'autorizado' ? acceso.user.id : null;

  useEffect(() => {
    if (!userId) return;
    let activo = true;
    const cargar = async () => {
      const supabase = createClient();
      // Verificar permisos
      const { data: canView } = await supabase.rpc('can_do', {
        p_permission_name: 'audit.view_all',
      });
      if (!activo) return;
      const global = canView === true;
      setCanViewAll(global);

      // Obtener logs
      let query = supabase.from('audit_logs').select(
        `
        *
      `
      );

      // Si no puede ver todos, solo su propia auditoría
      if (!global) {
        query = query.eq('actor_id', userId);
      }

      const { data: logsData, error } = await query.order('created_at', { ascending: false }).limit(100);
      if (!activo) return;

      if (logsData) {
        setLogs(logsData);
      }
      setLoadError(Boolean(error));
      setLoading(false);
    };
    void cargar();
    return () => {
      activo = false;
    };
  }, [userId]);

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="consultar la auditoría" />;
  }

  if (loading) {
    return <Loading label="Cargando la auditoría…" />;
  }

  return (
    <MarcoAdministracion
      titulo={`Auditoría ${canViewAll ? 'global' : 'personal'}`}
      descripcion={loadError ? 'No se pudo consultar el registro de auditoría.' : `Registro de operaciones críticas: ${logs.length}`}
    >
      {loadError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo text-red-900">
          No se pudo consultar el registro de auditoría. Esto no significa que no existan registros.
        </div>
      ) : logs.length > 0 ? (
        <ul className="space-y-4">
          {logs.map((log) => (
            <li key={log.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-tarjeta sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusPill>{log.action}</StatusPill>
                    <span className="text-auxiliar text-slate-600">{log.resource_type}</span>
                  </div>
                  <p className="mt-2 text-etiqueta font-semibold text-verde-950">{log.resource_name}</p>
                </div>
                <p className="whitespace-nowrap text-auxiliar text-slate-600">
                  {new Date(log.created_at).toLocaleString('es-MX')}
                </p>
              </div>

              {/* Detalles */}
              <div className="mt-4 space-y-3 text-auxiliar text-slate-700">
                {log.old_values ? (
                  <div>
                    <span className="font-semibold">Valores anteriores:</span>
                    <pre className="mt-1 overflow-auto rounded-xl bg-superficie p-3">{JSON.stringify(log.old_values, null, 2)}</pre>
                  </div>
                ) : null}
                {log.new_values ? (
                  <div>
                    <span className="font-semibold">Valores nuevos:</span>
                    <pre className="mt-1 overflow-auto rounded-xl bg-superficie p-3">{JSON.stringify(log.new_values, null, 2)}</pre>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <SectionCard>
          <EmptyState dashed icon={<FileText />} title="Sin registros de auditoría" description="Aún no hay operaciones registradas." />
        </SectionCard>
      )}

      <Callout eyebrow="Sobre el registro de auditoría">
        La auditoría registra todas las operaciones críticas del sistema: asignación y revocación de roles, cambios de
        estado de usuario y modificaciones administrativas.
        {!canViewAll ? (
          <>
            {' '}
            Actualmente ves sólo tu propia auditoría. Los administradores pueden ver el registro global.
          </>
        ) : null}
      </Callout>
    </MarcoAdministracion>
  );
}
