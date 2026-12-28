'use client';

import { AlertTriangle } from 'lucide-react';
import { AccountNotice } from '@/components/ui/AccountNotice';
import { Callout } from '@/components/ui/Controls';
import { CORREO_CONTACTO } from '@/lib/institucional';

export default function AccountSuspendedPage() {
  return (
    <AccountNotice
      title="Cuenta suspendida"
      icon={<AlertTriangle size={28} />}
      description="Tu cuenta ha sido suspendida. Si crees que esto es un error, por favor contacta al administrador del sistema."
    >
      <Callout eyebrow="¿Qué pasó?" tone="warning">
        Tu acceso al Instituto ha sido limitado temporalmente por razones de seguridad o administrativas.
      </Callout>
      <Callout eyebrow="Próximos pasos">
        Contacta a{' '}
        <a className="font-semibold text-verde-900 underline underline-offset-4" href={`mailto:${CORREO_CONTACTO}`}>
          {CORREO_CONTACTO}
        </a>
        .
      </Callout>
    </AccountNotice>
  );
}
