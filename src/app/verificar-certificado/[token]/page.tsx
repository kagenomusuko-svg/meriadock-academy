import { cifraDeHoras, horasAcademicas } from '@/lib/certificados/duracion';
import { createClient } from '@/lib/supabase/server';
import { VerificationCard, VerificationData, VerificationRow } from '../../verificar/VerificationView';

export const dynamic = 'force-dynamic';

export default async function VerifyCertificatePage({ params }: { params: { token: string } }) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('verify_certificate', {
    p_verification_token: params.token,
  });

  const certificate = Array.isArray(data) ? data[0] : null;
  const valid = !error && certificate;

  if (!valid) {
    return (
      <VerificationCard
        status="invalid"
        statusLabel="Sin registro verificable"
        title="Certificado no verificable"
        description="El código proporcionado no corresponde a un certificado verificable."
      />
    );
  }

  const isIssued = certificate.status === 'issued';
  const horas = horasAcademicas(certificate.academic_hours);

  return (
    <VerificationCard
      status={isIssued ? 'valid' : 'revoked'}
      statusLabel={isIssued ? 'Vigente' : 'Revocado'}
      title="Verificación de certificado"
      description="Este registro corresponde a un certificado emitido por Academia Meriadock."
    >
      <VerificationData>
        <VerificationRow label="Folio">
          <span className="font-semibold">{certificate.certificate_number}</span>
        </VerificationRow>
        <VerificationRow label="Titular">{certificate.holder_name}</VerificationRow>
        <VerificationRow label="Programa">{certificate.course_title}</VerificationRow>
        {/* Fase 06, ampliación correctiva 01 (V-11): criterio único de duración. */}
        {horas !== null ? <VerificationRow label="Carga académica">{cifraDeHoras(horas)} horas</VerificationRow> : null}
        <VerificationRow label="Fecha de emisión">
          {new Intl.DateTimeFormat('es-MX', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            timeZone: 'America/Mexico_City',
          }).format(new Date(certificate.issued_at))}
        </VerificationRow>
        <VerificationRow label="Estado">
          <span className={isIssued ? 'font-semibold text-emerald-800' : 'font-semibold text-red-800'}>
            {isIssued ? 'Vigente' : 'Revocado'}
          </span>
        </VerificationRow>
      </VerificationData>
    </VerificationCard>
  );
}
