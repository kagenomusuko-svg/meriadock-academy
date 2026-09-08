import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import QRCode from 'qrcode';
import { createClient } from '@/lib/supabase/server';
import { getCertificateVerificationUrl } from '@/lib/certificates/config';
import { CertificateDocument } from '@/components/certificates/CertificateDocument';
import { PrintCertificateButton } from '@/components/certificates/PrintCertificateButton';

export const metadata: Metadata = {
  title: 'Certificado | Academia Meriadock',
  robots: { index: false, follow: false },
};

export default async function CertificatePage({
  params,
}: {
  params: { certificateId: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/');

  const { data: certificate, error } = await supabase
    .from('certificates')
    .select(
      'id,certificate_number,verification_token,user_id,status,issued_at,holder_name,course_title,academic_hours,issued_place'
    )
    .eq('id', params.certificateId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error || !certificate) notFound();

  if (
    !certificate.holder_name ||
    !certificate.course_title ||
    !certificate.academic_hours ||
    !certificate.verification_token
  ) {
    notFound();
  }

  const verificationUrl = getCertificateVerificationUrl(certificate.verification_token);
  const qrDataUrl = await QRCode.toDataURL(verificationUrl, {
    errorCorrectionLevel: 'H',
    margin: 4,
    width: 320,
    color: { dark: '#000000', light: '#FFFFFF' },
  });

  return (
    <main>
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-5 print:hidden">
        <div>
          <p className="text-sm font-semibold text-[#1E4C45]">Certificado emitido</p>
          <p className="mt-1 text-xs text-slate-500">Folio {certificate.certificate_number}</p>
        </div>
        <PrintCertificateButton />
      </div>

      <CertificateDocument
        holderName={certificate.holder_name}
        courseTitle={certificate.course_title}
        academicHours={certificate.academic_hours}
        certificateNumber={certificate.certificate_number}
        issuedAt={certificate.issued_at}
        issuedPlace={certificate.issued_place}
        qrDataUrl={qrDataUrl}
      />
    </main>
  );
}
