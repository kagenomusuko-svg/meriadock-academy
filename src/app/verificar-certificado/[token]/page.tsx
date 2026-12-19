import { cifraDeHoras, horasAcademicas } from '@/lib/certificados/duracion';
import { clasificarVerificacion, FALLO_DE_VERIFICACION } from '@/lib/certificados/verificacion';
import { createClient } from '@/lib/supabase/server';
import { Reintentar } from '@/components/portal/Reintentar';
import { VerificationCard, VerificationData, VerificationRow } from '../../verificar/VerificationView';

export const dynamic = 'force-dynamic';

export default async function VerifyCertificatePage({ params }: { params: { token: string } }) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('verify_certificate', {
    p_verification_token: params.token,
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

  if (verificacion.estado === 'inexistente') {
    return (
      <VerificationCard
        status="invalid"
        statusLabel="Sin registro verificable"
        title="Certificado no verificable"
        description="El código proporcionado no corresponde a un certificado verificable."
      />
    );
  }

  const certificate = verificacion.certificado;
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
