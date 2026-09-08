import QRCode from 'qrcode';
import { getCertificateVerificationUrl } from './url';

export async function createCertificateQrDataUri(verificationToken: string) {
  const verificationUrl = getCertificateVerificationUrl(verificationToken);

  return QRCode.toDataURL(verificationUrl, {
    errorCorrectionLevel: 'M',
    margin: 4,
    width: 328,
    color: {
      dark: '#000000',
      light: '#FFFFFF',
    },
  });
}
