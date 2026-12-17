'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { cerrarSesion, MENSAJE_CIERRE_VIGENTE, PARAMETRO_CIERRE_SIN_CONFIRMAR } from '@/lib/cerrar-sesion';
import { ErrorAlert } from './States';
import { Button } from './Button';
import { AuthCard, AuthLayout } from './PublicShell';

/**
 * Aviso de estado de cuenta (suspendida o inactiva), derivado de la
 * composición de acceso (R-12). Conserva el contrato vigente: cerrar
 * sesión y regresar a /login, sólo si el cierre se comprobó.
 */
export function AccountNotice({
  title,
  icon,
  description,
  children,
}: {
  title: string;
  icon: ReactNode;
  description: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [fallido, setFallido] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    setFallido(false);
    const { resultado } = await cerrarSesion(createClient());
    if (resultado === 'vigente') {
      // La sesión sigue abierta: no se presenta como cerrada.
      setFallido(true);
      setLoading(false);
      return;
    }
    router.push(resultado === 'cerrada' ? '/login' : `/login?sesion=${PARAMETRO_CIERRE_SIN_CONFIRMAR}`);
  };

  return (
    <AuthLayout>
      <AuthCard eyebrow="Estado de la cuenta" title={title} icon={icon} description={description}>
        {fallido ? (
          <ErrorAlert title="No se pudo cerrar la sesión" message={MENSAJE_CIERRE_VIGENTE} onClose={() => setFallido(false)} />
        ) : null}
        <div className="space-y-4">{children}</div>
        <Button fullWidth onClick={handleLogout} disabled={loading} icon={<LogOut size={18} />} className="mt-6">
          {loading ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Button>
      </AuthCard>
    </AuthLayout>
  );
}
