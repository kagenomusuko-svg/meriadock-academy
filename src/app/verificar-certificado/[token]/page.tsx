import { CheckCircle2, XCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function VerifyCertificatePage({ params }: { params: { token: string } }) {
  const supabase = createClient();
  const { data, error } = await supabase.rpc('verify_certificate', {
    p_verification_token: params.token,
  });

  const certificate = Array.isArray(data) ? data[0] : null;
  const valid = !error && certificate;

  return (
    <main className="min-h-screen bg-[#F6F8F7] py-12">
      <div className="mx-auto max-w-2xl px-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="flex items-start gap-4">
            {valid ? (
              <CheckCircle2 className="mt-1 shrink-0 text-emerald-700" size={34} />
            ) : (
              <XCircle className="mt-1 shrink-0 text-red-700" size={34} />
            )}
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[#1E6B60]">
                Centro Multidisciplinario Meriadock
              </p>
              <h1 className="mt-2 text-3xl font-semibold text-slate-900">
                {valid ? 'Verificación de certificado' : 'Certificado no verificable'}
              </h1>
              <p className="mt-2 text-slate-600">
                {valid
                  ? 'Este registro corresponde a un certificado emitido por Academia Meriadock.'
                  : 'El código proporcionado no corresponde a un certificado verificable.'}
              </p>
            </div>
          </div>

          {valid && (
            <dl className="mt-8 divide-y divide-slate-100 border-y border-slate-100">
              <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm font-medium text-slate-500">Folio</dt>
                <dd className="font-semibold text-slate-900">{certificate.certificate_number}</dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm font-medium text-slate-500">Titular</dt>
                <dd className="text-slate-900">{certificate.holder_name}</dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm font-medium text-slate-500">Programa</dt>
                <dd className="text-slate-900">{certificate.course_title}</dd>
              </div>
              {certificate.academic_hours && (
                <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                  <dt className="text-sm font-medium text-slate-500">Carga académica</dt>
                  <dd className="text-slate-900">{certificate.academic_hours} horas</dd>
                </div>
              )}
              <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm font-medium text-slate-500">Fecha de emisión</dt>
                <dd className="text-slate-900">
                  {new Intl.DateTimeFormat('es-MX', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                    timeZone: 'America/Mexico_City',
                  }).format(new Date(certificate.issued_at))}
                </dd>
              </div>
              <div className="grid gap-1 py-4 sm:grid-cols-[180px_1fr]">
                <dt className="text-sm font-medium text-slate-500">Estado</dt>
                <dd className={certificate.status === 'issued' ? 'font-semibold text-emerald-700' : 'font-semibold text-red-700'}>
                  {certificate.status === 'issued' ? 'Vigente' : 'Revocado'}
                </dd>
              </div>
            </dl>
          )}
        </div>
      </div>
    </main>
  );
}
