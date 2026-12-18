'use client';

import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion, tabla } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { Button } from '@/components/ui/Button';
import { SectionCard } from '@/components/ui/Cards';
import { StatusPill } from '@/components/ui/Controls';
import { EmptyState, Loading } from '@/components/ui/States';

/**
 * Gestión de usuarios (fase 04, D-09): marco y componentes comunes. Se
 * conservan el permiso (`users.view_all`), las consultas y las funciones
 * admin_update_user_status, admin_assign_role y admin_revoke_role, con sus
 * restricciones (sin revocar el propio rol ni el de administración del
 * sistema).
 */
const ESTADOS: Record<string, string> = { active: 'Activo', suspended: 'Suspendido', inactive: 'Inactivo' };

const selectClases =
  'mb-3 h-12 w-full rounded-boton border border-slate-300 bg-white px-4 text-valor text-slate-800 focus:border-verde-900 focus:outline-none focus:ring-2 focus:ring-verde-700/30';

export default function AdminUsersPage() {
  const { acceso, reintentar } = useAccesoPortal({ permiso: 'users.view_all' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [newStatus, setNewStatus] = useState('');
  const [updating, setUpdating] = useState(false);
  const [message, setMessage] = useState('');
  const [userRoles, setUserRoles] = useState<any[]>([]);
  const [availableRoles, setAvailableRoles] = useState<any[]>([]);
  const [selectedRoleToAssign, setSelectedRoleToAssign] = useState('');
  const [assigningRole, setAssigningRole] = useState(false);
  const currentUser = acceso.estado === 'autorizado' ? acceso.user : null;

  useEffect(() => {
    if (acceso.estado !== 'autorizado') return;
    let activo = true;
    const cargar = async () => {
      const supabase = createClient();
      setLoading(true);
      setLoadError(false);
      // Obtener usuarios
      const { data: usersData, error } = await supabase
        .from('users')
        .select(
          `
          *,
          user_profiles(*)
        `
        )
        .order('created_at', { ascending: false });
      if (!activo) return;

      if (!error && usersData) {
        setUsers(usersData);
      } else {
        setLoadError(true);
      }

      // Obtener roles disponibles
      const { data: rolesData } = await supabase
        .from('roles')
        .select('*')
        .order('name');
      if (!activo) return;

      if (rolesData) {
        setAvailableRoles(rolesData);
      }

      setLoading(false);
    };

    void cargar();
    return () => {
      activo = false;
    };
  }, [acceso.estado]);

  const loadUserRoles = async (userId: string) => {
    const supabase = createClient();
    const { data: rolesData } = await supabase
      .from('role_assignments')
      .select('*, roles(name, is_system_role)')
      .eq('user_id', userId);

    if (rolesData) {
      setUserRoles(rolesData);
    }
  };

  const handleSelectUser = async (user: any) => {
    setSelectedUser(user);
    setNewStatus('');
    setSelectedRoleToAssign('');
    setMessage('');
    await loadUserRoles(user.id);
  };

  const handleStatusChange = async () => {
    if (!selectedUser || !newStatus) return;

    setUpdating(true);
    setMessage('');

    try {
      const supabase = createClient();
      const success = await supabase.rpc('admin_update_user_status', {
        p_target_user_id: selectedUser.id,
        p_new_status: newStatus,
      });

      if (success?.data) {
        setMessage('Estado actualizado correctamente');
        // Actualizar la lista
        const updatedUsers = users.map((u) =>
          u.id === selectedUser.id
            ? { ...u, status: newStatus }
            : u
        );
        setUsers(updatedUsers);
        setSelectedUser({ ...selectedUser, status: newStatus });
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error al actualizar el estado');
      }
    } catch (error) {
      setMessage('Error inesperado');
    } finally {
      setUpdating(false);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedUser || !selectedRoleToAssign) return;

    setAssigningRole(true);
    setMessage('');

    try {
      const supabase = createClient();
      const result = await supabase.rpc('admin_assign_role', {
        p_target_user_id: selectedUser.id,
        p_role_name: selectedRoleToAssign,
        p_scope_id: null,
      });

      if (result.data) {
        setMessage('Rol asignado correctamente');
        setSelectedRoleToAssign('');
        await loadUserRoles(selectedUser.id);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error al asignar el rol');
      }
    } catch (error: any) {
      setMessage(error.message || 'Error inesperado');
    } finally {
      setAssigningRole(false);
    }
  };

  const handleRevokeRole = async (roleAssignmentId: string) => {
    if (!selectedUser) return;

    setAssigningRole(true);
    setMessage('');

    try {
      const supabase = createClient();
      const roleAssignment = userRoles.find((r) => r.id === roleAssignmentId);
      if (!roleAssignment) return;

      const result = await supabase.rpc('admin_revoke_role', {
        p_target_user_id: selectedUser.id,
        p_role_name: (roleAssignment.roles as any).name,
        p_scope_id: roleAssignment.scope_id,
      });

      if (result.data) {
        setMessage('Rol revocado correctamente');
        await loadUserRoles(selectedUser.id);
        setTimeout(() => setMessage(''), 3000);
      } else {
        setMessage('Error al revocar el rol');
      }
    } catch (error: any) {
      setMessage(error.message || 'Error inesperado');
    } finally {
      setAssigningRole(false);
    }
  };

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="gestionar usuarios" />;
  }

  if (loading) {
    return <Loading label="Cargando usuarios…" />;
  }

  const esError = message.includes('Error') || message.includes('error');

  return (
    <MarcoAdministracion
      titulo="Gestión de usuarios"
      descripcion={loadError ? 'No se pudo consultar la lista de usuarios.' : `Total de usuarios: ${users.length}`}
    >
      {loadError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-5 text-cuerpo text-red-900">
          No se pudo consultar la lista de usuarios. Esto no significa que no existan registros.
        </div>
      ) : null}

      <div className="reticula grid grid-cols-1 lg:grid-cols-3">
        {/* Lista de usuarios */}
        <SectionCard className="!p-0 lg:col-span-2" labelledBy="usuarios-lista">
          <h2 id="usuarios-lista" className="sr-only">
            Lista de usuarios
          </h2>
          {users.length === 0 && !loadError ? (
            <EmptyState title="No hay usuarios registrados" />
          ) : (
            <div className={`${tabla.contenedor} border-0`}>
              <table className={tabla.tabla}>
                <thead className={tabla.cabecera}>
                  <tr>
                    <th scope="col" className={tabla.th}>Nombre</th>
                    <th scope="col" className={tabla.th}>Correo</th>
                    <th scope="col" className={tabla.th}>Estado</th>
                    <th scope="col" className={tabla.th}>Creado</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => {
                    const profile = user.user_profiles;
                    const displayName = profile?.display_name || profile?.first_name || 'Sin nombre';
                    const seleccionado = selectedUser?.id === user.id;
                    return (
                      <tr key={user.id} className={`${tabla.fila} ${seleccionado ? 'bg-verde-50' : ''}`}>
                        <td className={tabla.td}>
                          <button
                            type="button"
                            onClick={() => handleSelectUser(user)}
                            aria-pressed={seleccionado}
                            className="min-h-[44px] min-w-[44px] text-left font-semibold text-verde-950 underline-offset-4 hover:underline"
                          >
                            {displayName}
                          </button>
                        </td>
                        <td className={`${tabla.td} break-all`}>{user.email}</td>
                        <td className={tabla.td}>
                          <StatusPill>{ESTADOS[user.status] ?? user.status}</StatusPill>
                        </td>
                        <td className={tabla.td}>{new Date(user.created_at).toLocaleDateString('es-MX')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SectionCard>

        {/* Detalle del usuario */}
        <SectionCard labelledBy="usuario-detalle">
          {selectedUser ? (
            <div>
              <h2 id="usuario-detalle" className="text-seccion font-bold text-verde-950">
                Detalles del usuario
              </h2>

              {message ? (
                <div
                  role={esError ? 'alert' : 'status'}
                  className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-campo ${
                    esError ? 'border-red-200 bg-red-50 text-red-900' : 'border-verde-200 bg-verde-50 text-verde-950'
                  }`}
                >
                  {esError ? <AlertCircle aria-hidden="true" size={18} className="mt-0.5 shrink-0" /> : <CheckCircle aria-hidden="true" size={18} className="mt-0.5 shrink-0" />}
                  {message}
                </div>
              ) : null}

              <dl className="mt-4 space-y-4">
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Nombre</dt>
                  <dd className="mt-1 text-valor text-slate-700">
                    {selectedUser.user_profiles?.display_name || selectedUser.user_profiles?.first_name || 'Sin nombre'}
                  </dd>
                </div>
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Correo</dt>
                  <dd className="mt-1 break-all text-campo text-slate-700">{selectedUser.email}</dd>
                </div>
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Identificador técnico</dt>
                  <dd className="mt-1 break-all text-auxiliar text-slate-600">{selectedUser.id}</dd>
                </div>
                <div>
                  <dt className="text-auxiliar font-bold uppercase tracking-wide text-verde-900">Creado</dt>
                  <dd className="mt-1 text-valor text-slate-700">
                    {new Date(selectedUser.created_at).toLocaleDateString('es-MX')}
                  </dd>
                </div>
              </dl>

              {/* Cambiar estado */}
              <div className="mt-6 border-t border-slate-200 pt-6">
                <label htmlFor="usuario-estado" className="mb-2 block text-campo font-semibold text-verde-900">
                  Cambiar estado
                </label>
                <select
                  id="usuario-estado"
                  value={newStatus || selectedUser.status}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className={selectClases}
                  disabled={updating || assigningRole}
                >
                  <option value="">Seleccionar...</option>
                  <option value="active">Activo</option>
                  <option value="suspended">Suspendido</option>
                  <option value="inactive">Inactivo</option>
                </select>
                <Button fullWidth onClick={handleStatusChange} disabled={!newStatus || updating || assigningRole}>
                  {updating ? 'Actualizando…' : 'Actualizar'}
                </Button>
              </div>

              {/* Gestión de roles */}
              <div className="mt-6 border-t border-slate-200 pt-6">
                <h3 className="mb-4 text-etiqueta font-semibold text-verde-950">Roles del usuario</h3>

                {userRoles.length > 0 ? (
                  <ul className="mb-4 space-y-2">
                    {userRoles.map((roleAssignment) => {
                      const role = roleAssignment.roles as any;
                      const isSystemAdmin = role?.name === 'system_admin';
                      const canRevoke = currentUser?.id !== selectedUser.id && !isSystemAdmin;

                      return (
                        <li
                          key={roleAssignment.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-superficie p-3 text-campo"
                        >
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold text-verde-950">{role?.name}</span>
                            {isSystemAdmin ? <StatusPill>Sistema</StatusPill> : null}
                          </span>
                          {canRevoke ? (
                            <button
                              type="button"
                              onClick={() => handleRevokeRole(roleAssignment.id)}
                              disabled={assigningRole}
                              className="min-h-[44px] px-2 text-campo font-semibold text-red-700 hover:text-red-900 hover:underline"
                            >
                              Revocar
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mb-4 text-campo text-slate-600">Sin roles asignados</p>
                )}

                {/* Asignar rol */}
                {currentUser?.id !== selectedUser.id &&
                  !userRoles.some((r) => (r.roles as any)?.name === 'system_admin') && (
                    <div>
                      <label htmlFor="usuario-rol" className="mb-2 block text-campo font-semibold text-verde-900">
                        Asignar rol
                      </label>
                      <select
                        id="usuario-rol"
                        value={selectedRoleToAssign}
                        onChange={(e) => setSelectedRoleToAssign(e.target.value)}
                        className={selectClases}
                        disabled={assigningRole}
                      >
                        <option value="">Seleccionar...</option>
                        {availableRoles
                          .filter((role) => role.name !== 'system_admin')
                          .map((role) => (
                            <option key={role.id} value={role.name}>
                              {role.name}
                            </option>
                          ))}
                      </select>
                      <Button fullWidth onClick={handleAssignRole} disabled={!selectedRoleToAssign || assigningRole}>
                        {assigningRole ? 'Asignando…' : 'Asignar rol'}
                      </Button>
                    </div>
                  )}
              </div>
            </div>
          ) : (
            <div>
              <h2 id="usuario-detalle" className="sr-only">
                Detalles del usuario
              </h2>
              <EmptyState title="Selecciona un usuario para ver detalles" />
            </div>
          )}
        </SectionCard>
      </div>
    </MarcoAdministracion>
  );
}
