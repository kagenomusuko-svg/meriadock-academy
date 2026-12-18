'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { SectionCard } from '@/components/ui/Cards';
import { StatusPill } from '@/components/ui/Controls';
import { EmptyState, Loading } from '@/components/ui/States';
import { Role } from '@/types';

/**
 * Gestión de roles (fase 04, D-09): marco y componentes comunes. Se
 * conservan el permiso (`permissions.view`) y las consultas. Al cambiar de
 * rol, una respuesta tardía del rol anterior se descarta.
 */
export default function AdminRolesPage() {
  const { acceso, reintentar } = useAccesoPortal({ permiso: 'permissions.view' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [roles, setRoles] = useState<Role[]>([]);
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);
  const [roleAssignments, setRoleAssignments] = useState<any[]>([]);
  const consulta = useRef(0);

  const selectRole = useCallback(async (role: Role) => {
    const actual = ++consulta.current;
    setSelectedRole(role);
    setRoleAssignments([]);

    const supabase = createClient();
    const { data: assignments } = await supabase
      .from('role_assignments')
      .select(
        `
        *,
        users(email),
        user_profiles(first_name, last_name, display_name)
      `
      )
      .eq('role_id', role.id);

    if (assignments && actual === consulta.current) {
      setRoleAssignments(assignments);
    }
  }, []);

  useEffect(() => {
    if (acceso.estado !== 'autorizado') return;
    let activo = true;
    const cargar = async () => {
      const supabase = createClient();
      // Obtener roles
      const { data: rolesData, error } = await supabase.from('roles').select('*').order('name');
      if (!activo) return;

      if (rolesData) {
        setRoles(rolesData);
        if (rolesData.length > 0) {
          void selectRole(rolesData[0]);
        }
      }
      setLoadError(Boolean(error));
      setLoading(false);
    };
    void cargar();
    return () => {
      activo = false;
      consulta.current += 1;
    };
  }, [acceso.estado, selectRole]);

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="consultar los roles" />;
  }

  if (loading) {
    return <Loading label="Cargando roles…" />;
  }

  return (
    <MarcoAdministracion
      titulo="Gestión de roles"
      descripcion={loadError ? 'No se pudo consultar la lista de roles.' : `Total de roles: ${roles.length}`}
    >
      {loadError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo text-red-900">
          No se pudo consultar la lista de roles. Esto no significa que no existan registros.
        </div>
      ) : null}

      <div className="reticula grid grid-cols-1 lg:grid-cols-3">
        {/* Lista de roles */}
        <SectionCard className="!p-4 sm:!p-5" labelledBy="roles-lista">
          <h2 id="roles-lista" className="sr-only">
            Lista de roles
          </h2>
          {roles.length === 0 && !loadError ? (
            <EmptyState title="No hay roles definidos" />
          ) : (
            <ul className="space-y-1">
              {roles.map((role) => {
                const activo = selectedRole?.id === role.id;
                return (
                  <li key={role.id}>
                    <button
                      type="button"
                      onClick={() => void selectRole(role)}
                      aria-pressed={activo}
                      className={`min-h-[48px] w-full rounded-xl px-4 py-3 text-left transition ${
                        activo ? 'bg-verde-900 text-white' : 'text-verde-950 hover:bg-verde-50'
                      }`}
                    >
                      <span className="block text-etiqueta font-semibold">{role.name}</span>
                      {role.is_system_role ? (
                        <span className={`mt-1 block text-auxiliar ${activo ? 'text-plata' : 'text-slate-600'}`}>Sistema</span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>

        {/* Detalles del rol */}
        <SectionCard className="lg:col-span-2" labelledBy="rol-detalle">
          {selectedRole ? (
            <div>
              <h2 id="rol-detalle" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
                {selectedRole.name}
              </h2>
              {selectedRole.description ? <p className="mt-2 text-cuerpo text-slate-600">{selectedRole.description}</p> : null}
              {selectedRole.is_system_role ? (
                <div className="mt-4">
                  <StatusPill>Rol del sistema</StatusPill>
                </div>
              ) : null}

              {/* Usuarios con este rol */}
              <div className="mt-8 border-t border-slate-200 pt-6">
                <h3 className="mb-4 text-etiqueta font-semibold text-verde-950 lg:text-etiqueta-lg">
                  Usuarios asignados: {roleAssignments.length}
                </h3>

                {roleAssignments.length > 0 ? (
                  <ul className="space-y-3">
                    {roleAssignments.map((assignment) => (
                      <li key={assignment.id} className="rounded-2xl border border-slate-200/80 bg-superficie p-4">
                        <p className="text-etiqueta font-semibold text-verde-950">
                          {assignment.user_profiles?.display_name ||
                            assignment.user_profiles?.first_name ||
                            assignment.users?.email ||
                            'Usuario sin nombre'}
                        </p>
                        <p className="mt-1 break-all text-campo text-slate-600">{assignment.users?.email}</p>
                        {assignment.scope_id ? (
                          <p className="mt-2 text-auxiliar text-slate-600">Ámbito: {assignment.scope_id}</p>
                        ) : null}
                        <p className="mt-2 text-auxiliar text-slate-600">
                          Asignado: {new Date(assignment.assigned_at).toLocaleDateString('es-MX')}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-campo text-slate-600">No hay usuarios asignados a este rol</p>
                )}
              </div>
            </div>
          ) : (
            <div>
              <h2 id="rol-detalle" className="sr-only">
                Detalles del rol
              </h2>
              <EmptyState title="Selecciona un rol para ver detalles" />
            </div>
          )}
        </SectionCard>
      </div>
    </MarcoAdministracion>
  );
}
