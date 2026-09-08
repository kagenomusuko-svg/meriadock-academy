import type { Metadata } from 'next';
import { CheckCircle2, ShieldCheck, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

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

    if (!error && data?.length) certificate = data[0];
  }

  if (!certificate) {
    return (
      <main className="min-h-[70vh] bg-[#F6F8F7] py-14">
        <div className="mx-auto max-w-2xl px-4">
          <section className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">
            <XCircle className="mx-auto text-red-600" size={48} />
            <h1 className="mt-5 text-2xl font-semibold text-slate-900">Certificado no válido</h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-600">
              El código de verificación no corresponde a un certificado emitido por el Centro Multidisciplinario Meriadock.
            </p>
          </section>
        </div>
      </main>
    );
  }

  const isIssued = certificate.status === 'issued';

  return (
    <main className="min-h-[70vh] bg-[#F6F8F7] py-14">
      <div className="mx-auto max-w-2xl px-4">
        <div className="mb-6 text-center">
          <ShieldCheck className="mx-auto text-[#1E4C45]" size={44} />
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.18em] text-[#1E6B60]">
            Centro Multidisciplinario Meriadock
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-900">Verificación de certificado</h1>
        </div>

        <section className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${isIssued ? 'border-emerald-200' : 'border-red-200'}`}>
          <div className={`flex items-center gap-3 px-6 py-5 ${isIssued ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}>
            {isIssued ? <CheckCircle2 size={26} /> : <XCircle size={26} />}
            <div>
              <p className="font-semibold">{isIssued ? 'Certificado válido' : 'Certificado revocado'}</p>
              <p className="mt-0.5 text-sm">Estado verificado directamente en el registro institucional.</p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 px-6">
            <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]">
              <dt className="text-sm font-medium text-slate-500">Folio</dt>
              <dd className="font-semibold text-slate-900">{certificate.certificate_number}</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]">
              <dt className="text-sm font-medium text-slate-500">Titular</dt>
              <dd className="text-slate-900">{certificate.holder_name}</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]">
              <dt className="text-sm font-medium text-slate-500">Programa</dt>
              <dd className="text-slate-900">{certificate.course_title}</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]">
              <dt className="text-sm font-medium text-slate-500">Carga académica</dt>
              <dd className="text-slate-900">{certificate.academic_hours} horas</dd>
            </div>
            <div className="grid gap-1 py-4 sm:grid-cols-[160px_1fr]">
              <dt className="text-sm font-medium text-slate-500">Emisión</dt>
              <dd className="text-slate-900">
                {certificate.issued_place || 'Guanajuato'}, {formatIssuedAt(certificate.issued_at)}
              </dd>
            </div>
          </dl>
        </section>

        <p className="mt-6 text-center text-xs leading-5 text-slate-500">
          Esta consulta verifica el estado actual del registro institucional. La autenticidad no depende de una copia del PDF, sino del folio y el código de verificación asociados al certificado.
        </p>
      </div>
    </main>
  );
}
