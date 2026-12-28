export const CERTIFICATE_INSTITUTION = {
  name: 'Centro Multidisciplinario Meriadock',
  legalLine: 'Formación y Asesoría A.C.',
  rfc: 'CMM250808AC8',
  motto: '“La fuerza interior nos impulsa, un pequeño apoyo de los demás nos bendice”',
  sealUrl: 'https://www.meriadock.org.mx/ac_seal.png',
  issuedPlace: 'Guanajuato',
  signerName: 'Miguel Hilario Olvera Aguilar',
  signerRole: 'Presidente',
} as const;

export function getAcademiaBaseUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.meriadock.org.mx/instituto-politecnico-meriadock').replace(/\/$/, '');
}

export function getCertificateVerificationUrl(token: string) {
  return `${getAcademiaBaseUrl()}/verificar/${encodeURIComponent(token)}`;
}

export function getIssuedYear(issuedAt: string | Date) {
  const date = issuedAt instanceof Date ? issuedAt : new Date(issuedAt);
  return new Intl.DateTimeFormat('es-MX', {
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(date);
}
