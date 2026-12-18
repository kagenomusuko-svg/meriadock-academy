'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { RotateCw } from 'lucide-react';
import { Button, type ButtonVariant } from '@/components/ui/Button';

/** Vuelve a solicitar al servidor los datos de la página (fase 04). */
export function Reintentar({
  children = 'Reintentar',
  variant = 'primary',
  fullWidth = false,
}: {
  children?: string;
  variant?: ButtonVariant;
  fullWidth?: boolean;
}) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  return (
    <Button
      variant={variant}
      fullWidth={fullWidth}
      icon={<RotateCw size={18} className={pendiente ? 'animate-spin' : ''} />}
      disabled={pendiente}
      onClick={() => iniciar(() => router.refresh())}
    >
      {pendiente ? 'Consultando…' : children}
    </Button>
  );
}
