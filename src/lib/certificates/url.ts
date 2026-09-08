const DEFAULT_SITE_URL = 'https://www.meriadock.org.mx/academia';

export function getCertificateVerificationUrl(token: string) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/$/, '');
  return `${base}/verificar-certificado/${encodeURIComponent(token)}`;
}
