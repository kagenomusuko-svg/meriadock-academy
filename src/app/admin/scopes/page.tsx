'use client';

import { useEffect, useState } from 'react';
import { Database } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { IconTile, SectionCard } from '@/components/ui/Cards';
import { Callout } from '@/components/ui/Controls';
import { EmptyState, Loading } from '@/components/ui/States';
import { Scope } from '@/types';

/**
 * Gestión de ámbitos (fase 04, D-09): marco y componentes comunes. Se
 * conservan el permiso (`permissions.view`) y la consulta.
 */
export default function AdminScopesPage() {
  const { acceso, reintentar } = useAccesoPortal({ permiso: 'permissions.view' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [scopes, setScopes] = useState<Scope[]>([]);

  useEffect(() => {
    if (acceso.estado !== 'autorizado') return;
    let activo = true;
    const cargar = async () => {
      const supabase = createClient();
      // Obtener scopes
      const { data: scopesData, error } = await supabase
        .from('scopes')
        .select('*')
        .order('created_at', { ascending: false });
      if (!activo) return;

      if (scopesData) {
        setScopes(scopesData);
      }
      setLoadError(Boolean(error));
      setLoading(false);
    };
    void cargar();
    return () => {
      activo = false;
    };
  }, [acceso.estado]);

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="consultar los ámbitos" />;
  }

  if (loading) {
    return <Loading label="Cargando ámbitos…" />;
  }

  return (
    <MarcoAdministracion
      titulo="Gestión de ámbitos"
      descripcion={loadError ? 'No se pudo consultar la lista de ámbitos.' : `Total de ámbitos: ${scopes.length}`}
    >
      {loadError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo text-red-900">
          No se pudo consultar la lista de ámbitos. Esto no significa que no existan registros.
        </div>
      ) : scopes.length > 0 ? (
        <ul className="reticula grid sm:grid-cols-2 lg:grid-cols-3">
          {scopes.map((scope) => (
            <li key={scope.id} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-tarjeta">
              <div className="flex items-center gap-3">
                <IconTile>
                  <Database size={18} />
                </IconTile>
                <h2 className="text-etiqueta font-semibold text-verde-950 lg:text-etiqueta-lg">{scope.code}</h2>
              </div>
              <dl className="mt-4 space-y-3">
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Tipo</dt>
                  <dd className="text-campo text-slate-700">{scope.scope_type}</dd>
                </div>
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Identificador técnico</dt>
                  <dd className="break-all text-auxiliar text-slate-600">{scope.id}</dd>
                </div>
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Creado</dt>
                  <dd className="text-campo text-slate-700">{new Date(scope.created_at).toLocaleDateString('es-MX')}</dd>
                </div>
                {scope.metadata ? (
                  <div>
                    <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Metadatos</dt>
                    <dd>
                      <pre className="mt-1 overflow-auto rounded-xl bg-superficie p-3 text-auxiliar text-slate-700">
                        {JSON.stringify(scope.metadata, null, 2)}
                      </pre>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </li>
          ))}
        </ul>
      ) : (
        <SectionCard>
          <EmptyState
            dashed
            icon={<Database />}
            title="No hay ámbitos configurados"
            description="Los ámbitos se crearán cuando se configuren grupos, proyectos o ámbitos específicos."
          />
        </SectionCard>
      )}

      <Callout eyebrow="¿Qué son los ámbitos?">
        Los ámbitos son contextos de autorización que permiten asignar roles a un usuario dentro de un ámbito específico
        (grupo, proyecto, departamento, etc.). Actualmente son infraestructura contextual que se configurará cuando se
        implementen entidades académicas reales.
      </Callout>
    </MarcoAdministracion>
  );
}
