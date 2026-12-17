'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from './Button';
import { AuthCard, AuthLayout } from './PublicShell';

/**
 * Aviso de estado de cuenta (suspendida o inactiva), derivado de la
 * composición de acceso (R-12). Conserva el contrato vigente: cerrar
 * sesión y regresar a /login.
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

  const handleLogout = async () => {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <AuthLayout>
      <AuthCard eyebrow="Estado de la cuenta" title={title} icon={icon} description={description}>
        <div className="space-y-4">{children}</div>
        <Button fullWidth onClick={handleLogout} disabled={loading} icon={<LogOut size={18} />} className="mt-6">
          {loading ? 'Cerrando sesión…' : 'Cerrar sesión'}
        </Button>
      </AuthCard>
    </AuthLayout>
  );
}
