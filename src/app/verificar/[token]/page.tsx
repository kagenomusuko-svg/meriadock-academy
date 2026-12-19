import { cifraDeHoras, horasAcademicas } from '@/lib/certificados/duracion';
import type { Metadata } from 'next';
import { clasificarVerificacion, FALLO_DE_VERIFICACION } from '@/lib/certificados/verificacion';
import { createClient } from '@/lib/supabase/server';
import { Reintentar } from '@/components/portal/Reintentar';
import {
  VerificationCard,
  VerificationData,
  VerificationNote,
  VerificationRow,
} from '../VerificationView';

export const metadata: Metadata = {
  title: 'Verificación de certificado | Academia Meriadock',
  description: 'Verificación pública de certificados emitidos por el Centro Multidisciplinario Meriadock.',
  robots: { index: false, follow: false },
};

function formatIssuedAt(value: string) {
  return new Intl.DateTimeFormat('es-MX', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(new Date(value));
}

export default async function VerifyCertificatePage({
  params,
}: {
  params: { token: string };
}) {
  const token = params.token.trim();
  const tokenLooksValid = /^[a-f0-9]{32}$/i.test(token);

  let certificate: any = null;

  if (tokenLooksValid) {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('verify_certificate', {
      p_verification_token: token,
    });

    // INC-01: «no existe» (P0001) y «no se pudo consultar» son estados distintos.
    const verificacion = clasificarVerificacion<any>(data, error);
    if (verificacion.estado === 'fallo') {
      return (
        <VerificationCard
          status="unavailable"
          statusLabel={FALLO_DE_VERIFICACION.etiqueta}
          title={FALLO_DE_VERIFICACION.titulo}
          description={FALLO_DE_VERIFICACION.descripcion}
        >
          <div className="flex justify-center px-6 pb-8">
            <Reintentar />
          </div>
        </VerificationCard>
      );
    }
    if (verificacion.estado === 'encontrado') certificate = verificacion.certificado;
  }

  if (!certificate) {
    return (
      <VerificationCard
        status="invalid"
        statusLabel="Sin registro verificable"
        title="Certificado no válido"
        description="El código de verificación no corresponde a un certificado emitido por el Centro Multidisciplinario Meriadock."
      />
    );
  }

  const isIssued = certificate.status === 'issued';
  const horas = horasAcademicas(certificate.academic_hours);

  return (
    <VerificationCard
      status={isIssued ? 'valid' : 'revoked'}
      statusLabel={isIssued ? 'Certificado válido' : 'Certificado revocado'}
      title="Verificación de certificado"
      description="Estado verificado directamente en el registro institucional."
    >
      <VerificationData>
        <VerificationRow label="Folio">
          <span className="font-semibold">{certificate.certificate_number}</span>
        </VerificationRow>
        <VerificationRow label="Titular">{certificate.holder_name}</VerificationRow>
        <VerificationRow label="Programa">{certificate.course_title}</VerificationRow>
        {/* Fase 06, ampliación correctiva 01 (V-11): criterio único de duración. */}
        {horas !== null ? <VerificationRow label="Carga académica">{cifraDeHoras(horas)} horas</VerificationRow> : null}
        <VerificationRow label="Emisión">
          {certificate.issued_place || 'Guanajuato'}, {formatIssuedAt(certificate.issued_at)}
        </VerificationRow>
      </VerificationData>
      <VerificationNote>
        Esta consulta verifica el estado actual del registro institucional. La autenticidad no depende de una copia del PDF, sino del folio y el código de verificación asociados al certificado.
      </VerificationNote>
    </VerificationCard>
  );
}
