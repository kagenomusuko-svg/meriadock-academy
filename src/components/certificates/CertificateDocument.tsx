import { EB_Garamond } from 'next/font/google';
import { CERTIFICATE_INSTITUTION, getIssuedYear } from '@/lib/certificates/config';
import styles from './CertificateDocument.module.css';

const garamond = EB_Garamond({
  subsets: ['latin'],
  display: 'swap',
});

function getProgramName(courseTitle: string) {
  const name = courseTitle.replace(/^Diplomado\s+en\s+/i, '').trim();
  if (name.toLocaleLowerCase('es-MX') === 'autodeterminación causal') {
    return 'Autodeterminación Causal';
  }
  return name;
}

export interface CertificateDocumentProps {
  holderName: string;
  courseTitle: string;
  academicHours: number;
  certificateNumber: string;
  issuedAt: string;
  issuedPlace?: string | null;
  qrDataUrl: string;
}

export function CertificateDocument({
  holderName,
  courseTitle,
  academicHours,
  certificateNumber,
  issuedAt,
  issuedPlace,
  qrDataUrl,
}: CertificateDocumentProps) {
  const programName = getProgramName(courseTitle);
  const year = getIssuedYear(issuedAt);
  const place = issuedPlace || CERTIFICATE_INSTITUTION.issuedPlace;

  return (
    <div className={`${styles.screen} ${garamond.className}`}>
      <article className={styles.sheet} aria-label={`Certificado ${certificateNumber}`}>
        <div className={styles.frameOuter} aria-hidden="true" />
        <div className={styles.frameInner} aria-hidden="true" />

        <div className={styles.content}>
          <header className={styles.header}>
            <img
              className={styles.seal}
              src={CERTIFICATE_INSTITUTION.sealUrl}
              alt="Sello institucional"
            />
            <div className={styles.institutionName}>{CERTIFICATE_INSTITUTION.name}</div>
            <div className={styles.plecas} aria-hidden="true">
              <div className={styles.plecaLine} />
              <div />
              <div className={styles.plecaLine} />
            </div>
            <div className={styles.institutionSub}>{CERTIFICATE_INSTITUTION.legalLine}</div>
            <div className={styles.rfc}>R.F.C. {CERTIFICATE_INSTITUTION.rfc}</div>
            <div className={styles.motto}>{CERTIFICATE_INSTITUTION.motto}</div>
          </header>

          <div className={styles.grant}>
            El Centro Multidisciplinario Meriadock
            <br />
            Formación y Asesoría A.C. otorga el
            <br />
            presente
          </div>

          <div className={styles.title}>CERTIFICADO</div>
          <div className={styles.to}>A</div>
          <div className={styles.holderName}>{holderName}</div>

          <div className={styles.reason}>
            Por haber concluido el Diplomado en
            <br />
            {programName} en línea con una duración de
            <br />
            {academicHours} horas
          </div>

          <footer className={styles.bottom}>
            <div className={styles.place}>
              {place} {year}
            </div>

            <div className={styles.signature}>
              <div className={styles.signatureSpace} aria-hidden="true" />
              <div className={styles.signatureLine} />
              <div className={styles.signatureName}>{CERTIFICATE_INSTITUTION.signerName}</div>
              <div className={styles.signatureRole}>{CERTIFICATE_INSTITUTION.signerRole}</div>
            </div>

            <div className={styles.verify}>
              <img className={styles.qr} src={qrDataUrl} alt="Código QR de verificación" />
              <div className={styles.qrLabel}>Código QR</div>
              <div className={styles.folio}>{certificateNumber}</div>
            </div>
          </footer>
        </div>
      </article>
    </div>
  );
}
