import { cifraDeHoras, horasAcademicas } from '@/lib/certificados/duracion';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/700.css';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { clasificarVerificacion } from '@/lib/certificados/verificacion';
import { createClient } from '@/lib/supabase/server';
import { denominacionDelPrograma } from '@/lib/certificates/denominacion';
import { createCertificateQrDataUri } from '@/lib/certificates/qr';
import { EscalaDelCertificado } from '@/components/formation/EscalaDelCertificado';
import { EstadoDeFormacion } from '@/components/formation/Formacion';
import { PrintCertificateButton } from '@/components/formation/PrintCertificateButton';
import { ButtonLink } from '@/components/ui/Button';

export const dynamic = 'force-dynamic';

export default async function CertificatePage({ params }: { params: { token: string } }) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('verify_certificate', {
    p_verification_token: params.token,
  });

  // Fase 05 (O-03-04): un error al consultar el registro no equivale a la
  // inexistencia del certificado. INC-01: el servicio señala la inexistencia
  // con la excepción P0001, que sí es «no existe» (404).
  const verificacion = clasificarVerificacion<any>(data, error);
  if (verificacion.estado === 'fallo')
    return (
      <EstadoDeFormacion
        variante="fallo"
        antetitulo="Certificado"
        titulo="No se pudo consultar el certificado"
        mensaje="Ocurrió un error al consultar el registro de certificados. Esto no significa que el certificado no exista: inténtalo de nuevo en un momento."
        reintentar
      />
    );
  if (verificacion.estado === 'inexistente') notFound();
  const certificate = verificacion.certificado;
  const horas = horasAcademicas(certificate.academic_hours);
  const { formula, nombre } = denominacionDelPrograma(String(certificate.course_title ?? ''));

  // Sólo para ofrecer el regreso a Formación a quien tiene sesión; la
  // consulta del certificado no depende de ello.
  const {
    data: { user },
  } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));

  const qrDataUri = await createCertificateQrDataUri(params.token);
  const year = new Intl.DateTimeFormat('es-MX', {
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(new Date(certificate.issued_at));

  return (
    <>
      <style>{`
        .site-header,.site-footer{display:none!important}
        @page{size:Letter portrait;margin:0}
        @media print{
          body{background:#fff!important}
          .certificate-actions{display:none!important}
          .certificate-shell{margin:0!important;box-shadow:none!important}
          .certificate-scale-frame{height:auto!important;max-width:none!important}
          .certificate-scale{transform:none!important;width:auto!important}
        }
      `}</style>
      <main className="min-h-screen overflow-x-hidden bg-[#ececec] px-3 py-6 print:overflow-visible print:bg-white print:p-0 sm:px-6">
        <div className="certificate-actions mx-auto mb-5 flex max-w-[8.5in] flex-col gap-3 rounded-tarjeta border border-slate-200/80 bg-white p-4 shadow-tarjeta sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {user ? (
              <ButtonLink href="/formacion" variant="outline" icon={<ArrowLeft size={18} />}>
                Volver a Formación
              </ButtonLink>
            ) : null}
            <p className="text-auxiliar text-slate-600">Para guardarlo como PDF, elige «Guardar como PDF» en el diálogo de impresión.</p>
          </div>
          <PrintCertificateButton />
        </div>

        <EscalaDelCertificado>

        <section
          className="certificate-shell relative mx-auto bg-white text-[#111] shadow-xl"
          style={{ width: '8.5in', height: '11in', padding: '.48in .55in', fontFamily: '"EB Garamond", Garamond, serif' }}
        >
          <div className="pointer-events-none absolute border-2 border-[#1f7a4f]" style={{ inset: '.22in' }} />
          <div className="pointer-events-none absolute border border-[#1f7a4f]/55" style={{ inset: '.30in' }} />

          <header className="text-center" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
            <img
              src="https://www.meriadock.org.mx/ac_seal.png"
              alt="Sello de la Asociación Civil"
              className="mx-auto mb-3 block h-auto w-[90px]"
              style={{ filter: 'drop-shadow(2px 3px 3px rgba(120,120,120,.30))' }}
            />
            <div className="mb-[3px] text-[16px] font-bold uppercase tracking-[1px] text-[#1f7a4f]">
              Centro Multidisciplinario Meriadock
            </div>
            <table className="my-[3px] w-full border-collapse" aria-hidden="true">
              <tbody><tr><td className="border-t border-[#1f7a4f]"/><td className="w-5"/><td className="border-t border-[#1f7a4f]"/></tr></tbody>
            </table>
            <div className="text-[12px] leading-[1.2] text-[#444]">Formación y Asesoría A.C.</div>
            <div className="text-[12px] leading-[1.2] text-[#555]">R.F.C. CMM250808AC8</div>
            <div className="mt-[7px] text-[10px] italic leading-[1.3] text-[#1f7a4f]">
              “La fuerza interior nos impulsa, un pequeño apoyo de los demás nos bendice”
            </div>
          </header>

          <div className="mt-[.74in] text-center text-[25px] leading-[1.3]">
            El Centro Multidisciplinario Meriadock<br/>Formación y Asesoría A.C. otorga el<br/>presente
          </div>
          <div className="mt-[.68in] text-center text-[47px] font-bold tracking-[.5px]">CERTIFICADO</div>
          <div className="mt-4 text-center text-[22px]">A</div>
          <div className="mt-[.55in] text-center text-[25px]">{certificate.holder_name}</div>
          <div className="mx-auto mt-[.58in] w-[86%] text-center text-[17px] not-italic leading-[1.45] text-[#444]">
            {/* Fase 06, ampliación correctiva 01 (V-06): sin cifra sustitutiva;
                sin duración válida registrada se omite la mención a las horas. */}
            Por haber concluido {formula}<br/>
            {horas !== null ? (
              <>
                {nombre} en línea con una carga académica de<br/>
                {cifraDeHoras(horas)} horas
              </>
            ) : (
              <>{nombre} en línea</>
            )}
          </div>

          <footer className="absolute bottom-[.56in] left-[.60in] right-[.60in] grid grid-cols-[1fr_1.15fr_1fr] items-end gap-[18px]">
            <div className="pb-2 text-left text-[18px]">Guanajuato {year}</div>
            <div className="text-center">
              <div className="flex h-[62px] items-end justify-center" aria-hidden="true">
                <img
                  src="/academia/firma.svg"
                  alt=""
                  className="block h-auto max-h-[60px] w-auto max-w-[230px]"
                />
              </div>
              <div className="mx-auto mb-2 w-[88%] border-t border-[#222]" />
              <div className="text-[17px]">Miguel Hilario Olvera Aguilar</div>
              <div className="mt-[2px] text-[13px]">Presidente</div>
            </div>
            <div className="text-center">
              <img src={qrDataUri} alt="Código QR de verificación" className="mx-auto mb-1 block h-[82px] w-[82px]" />
              <div className="text-[12px]">Código QR</div>
              <div className="mt-[3px] font-sans text-[9px] text-[#666]">{certificate.certificate_number}</div>
            </div>
          </footer>
        </section>
        </EscalaDelCertificado>
      </main>
    </>
  );
}
