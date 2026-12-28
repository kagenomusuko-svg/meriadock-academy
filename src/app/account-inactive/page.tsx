'use client';

import { CircleSlash } from 'lucide-react';
import { AccountNotice } from '@/components/ui/AccountNotice';
import { Callout } from '@/components/ui/Controls';
import { CORREO_CONTACTO } from '@/lib/institucional';

export default function AccountInactivePage() {
  return (
    <AccountNotice
      title="Cuenta inactiva"
      icon={<CircleSlash size={28} />}
      description="Tu cuenta ha sido marcada como inactiva. Si deseas reactivarla, por favor contacta al administrador."
    >
      <Callout eyebrow="Estado de tu cuenta">
        Actualmente no tienes acceso al Instituto. Tu perfil está disponible pero requiere reactivación administrativa.
      </Callout>
      <Callout eyebrow="Cómo reactivar">
        Envía un correo a{' '}
        <a className="font-semibold text-verde-900 underline underline-offset-4" href={`mailto:${CORREO_CONTACTO}`}>
          {CORREO_CONTACTO}
        </a>
        .
      </Callout>
    </AccountNotice>
  );
}
