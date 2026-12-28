'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Database, FileText, Lock, UserCheck, UserX, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { AvisoAcceso } from '@/components/portal/AvisoAcceso';
import { MarcoAdministracion } from '@/components/portal/MarcoAdministracion';
import { useAccesoPortal } from '@/components/portal/useAccesoPortal';
import { SectionCard, StatCard } from '@/components/ui/Cards';
import { Callout } from '@/components/ui/Controls';
import { Loading } from '@/components/ui/States';

/**
 * Panel de administración (fase 04, D-09): marco y componentes comunes. Se
 * conservan el permiso (`users.view_all`) y las consultas. Una cifra que no
 * pudo consultarse se marca «Sin dato» en lugar de cero.
 */
type Cifra = number | null;

interface AdminStats {
  totalUsers: Cifra;
  activeUsers: Cifra;
  suspendedUsers: Cifra;
  totalRoles: Cifra;
  totalScopes: Cifra;
  recentAudits: Cifra;
}

const cifra = ({ count, error }: { count: number | null; error: unknown }): Cifra =>
  error || typeof count !== 'number' ? null : count;

export default function AdminPage() {
  const { acceso, reintentar } = useAccesoPortal({ permiso: 'users.view_all' });
  const [stats, setStats] = useState<AdminStats | null>(null);

  useEffect(() => {
    if (acceso.estado !== 'autorizado') return;
    let activo = true;
    const cargar = async () => {
      const supabase = createClient();
      const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
      try {
        const [total, activos, suspendidos, roles, ambitos, auditorias] = await Promise.all([
          supabase.from('users').select('*', { count: 'exact', head: true }),
          supabase.from('users').select('*', { count: 'exact', head: true }).eq('status', 'active'),
          supabase.from('users').select('*', { count: 'exact', head: true }).eq('status', 'suspended'),
          supabase.from('roles').select('*', { count: 'exact', head: true }),
          supabase.from('scopes').select('*', { count: 'exact', head: true }),
          supabase
            .from('audit_logs')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', yesterday.toISOString()),
        ]);
        if (!activo) return;
        setStats({
          totalUsers: cifra(total),
          activeUsers: cifra(activos),
          suspendedUsers: cifra(suspendidos),
          totalRoles: cifra(roles),
          totalScopes: cifra(ambitos),
          recentAudits: cifra(auditorias),
        });
      } catch {
        if (!activo) return;
        setStats({ totalUsers: null, activeUsers: null, suspendedUsers: null, totalRoles: null, totalScopes: null, recentAudits: null });
      }
    };
    void cargar();
    return () => {
      activo = false;
    };
  }, [acceso.estado]);

  if (acceso.estado !== 'autorizado') {
    return <AvisoAcceso acceso={acceso} reintentar={reintentar} nombreFuncion="el panel de administración" />;
  }

  if (!stats) return <Loading label="Cargando el panel de administración…" />;

  const tarjetas = [
    { label: 'Usuarios totales', value: stats.totalUsers, icon: <Users size={20} />, href: '/admin/users' },
    { label: 'Usuarios activos', value: stats.activeUsers, icon: <UserCheck size={20} />, href: '/admin/users' },
    { label: 'Usuarios suspendidos', value: stats.suspendedUsers, icon: <UserX size={20} />, href: '/admin/users' },
    { label: 'Roles definidos', value: stats.totalRoles, icon: <Lock size={20} />, href: '/admin/roles' },
    { label: 'Ámbitos', value: stats.totalScopes, icon: <Database size={20} />, href: '/admin/scopes' },
    { label: 'Auditorías (24 h)', value: stats.recentAudits, icon: <FileText size={20} />, href: '/admin/audit' },
  ];
  const sinDato = tarjetas.some((t) => t.value === null);

  return (
    <MarcoAdministracion titulo="Panel de administración" descripcion="Gestión técnica del sistema.">
      {sinDato ? (
        <div role="alert">
          <Callout eyebrow="Datos incompletos" tone="warning">
            Algunas cifras no pudieron consultarse y se marcan «Sin dato»; no equivalen a cero.
          </Callout>
        </div>
      ) : null}

      <ul className="reticula grid grid-cols-2 lg:grid-cols-3">
        {tarjetas.map((t) => (
          <li key={t.label}>
            <Link href={t.href} className="block rounded-2xl transition hover:-translate-y-0.5">
              <StatCard
                icon={t.icon}
                value={
                  t.value === null ? (
                    <>
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">Sin dato</span>
                    </>
                  ) : (
                    t.value
                  )
                }
                label={t.label}
              />
            </Link>
          </li>
        ))}
      </ul>

      <SectionCard labelledBy="admin-infraestructura">
        <h2 id="admin-infraestructura" className="text-seccion font-bold text-verde-950 lg:text-seccion-lg">
          Infraestructura del sistema
        </h2>
        <p className="mt-2 text-cuerpo text-slate-600">
          Este panel proporciona acceso a las funciones técnicas de administración del Instituto Politécnico Meriadock:
        </p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { href: '/admin/users', label: 'Gestionar usuarios y sus estados' },
            { href: '/admin/roles', label: 'Administrar asignaciones de roles' },
            { href: '/admin/scopes', label: 'Configurar ámbitos de autorización' },
            { href: '/admin/accesos', label: 'Conceder y revocar accesos a programas' },
            { href: '/admin/prometeo', label: 'Habilitar y retirar el acceso a Prometeo' },
            { href: '/admin/audit', label: 'Consultar registros de auditoría' },
          ].map((e) => (
            <li key={e.href}>
              <Link
                href={e.href}
                className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-superficie px-4 py-3 text-etiqueta font-semibold text-verde-950 hover:border-verde-200 hover:bg-verde-50"
              >
                {e.label}
                <ArrowRight aria-hidden="true" size={18} className="shrink-0 text-verde-700" />
              </Link>
            </li>
          ))}
        </ul>
      </SectionCard>
    </MarcoAdministracion>
  );
}
