import { denominacionDelPrograma } from '@/lib/certificates/denominacion';

export interface CertificateTemplateData {
  holderName: string;
  courseTitle: string;
  academicHours: number;
  issuedAt: string | Date;
  certificateNumber: string;
  qrDataUri: string;
  signatureDataUri?: string | null;
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>'"]/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  }[char] || char));

export function renderCertificateHtml(data: CertificateTemplateData) {
  const { formula, nombre } = denominacionDelPrograma(data.courseTitle);
  const issuedAt = new Date(data.issuedAt);
  const year = new Intl.DateTimeFormat('es-MX', {
    year: 'numeric',
    timeZone: 'America/Mexico_City',
  }).format(issuedAt);

  const signature = data.signatureDataUri
    ? `<img class="signature-image" src="${data.signatureDataUri}" alt="Firma" />`
    : '<div class="signature-space" aria-hidden="true"></div>';

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(data.certificateNumber)}</title>
<style>
  @page { size: Letter portrait; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #fff; }
  body { font-family: 'EB Garamond', Garamond, 'Times New Roman', Times, serif; color: #111; }
  .sheet { width: 8.5in; height: 11in; position: relative; padding: .48in .55in; background: #fff; }
  .frame-outer { position:absolute; inset:.22in; border:2px solid #1f7a4f; pointer-events:none; }
  .frame-inner { position:absolute; inset:.30in; border:1px solid rgba(31,122,79,.55); pointer-events:none; }
  .header { text-align:center; font-family:inherit; }
  .seal { width:90px; height:auto; display:block; margin:0 auto 12px; filter:drop-shadow(2px 3px 3px rgba(120,120,120,.30)); }
  .org { font-size:16px; font-weight:bold; text-transform:uppercase; letter-spacing:1px; color:#1f7a4f; margin-bottom:3px; }
  .plecas { width:100%; margin:3px auto 4px; border-collapse:collapse; }
  .plecas td { padding:0; height:1px; line-height:0; font-size:0; }
  .plecas .line { border-top:1px solid #1f7a4f; }
  .plecas .gap { width:20px; }
  .sub { font-size:12px; color:#444; line-height:1.2; }
  .rfc { font-size:12px; color:#555; line-height:1.2; }
  .motto { margin-top:7px; font-size:10px; font-style:italic; color:#1f7a4f; line-height:1.3; }
  .grant { margin-top:.74in; text-align:center; font-size:25px; line-height:1.3; }
  .title { margin-top:.68in; text-align:center; font-size:47px; font-weight:bold; letter-spacing:.5px; }
  .to { text-align:center; font-size:22px; margin-top:16px; }
  .name { text-align:center; font-size:25px; margin-top:.55in; }
  .reason { margin:.58in auto 0; width:86%; text-align:center; font-size:17px; line-height:1.45; color:#444; font-style:normal; }
  .bottom { position:absolute; left:.60in; right:.60in; bottom:.56in; display:grid; grid-template-columns:1fr 1.15fr 1fr; align-items:end; gap:18px; }
  .place { font-size:18px; text-align:left; padding-bottom:8px; }
  .signature { text-align:center; }
  .signature-image { display:block; max-width:180px; max-height:62px; object-fit:contain; margin:0 auto -1px; }
  .signature-space { height:62px; }
  .sig-line { width:88%; border-top:1px solid #222; margin:0 auto 8px; }
  .sig-name { font-size:17px; }
  .sig-role { font-size:13px; margin-top:2px; }
  .verify { text-align:center; }
  .qr { width:82px; height:82px; display:block; margin:0 auto 4px; }
  .qr-label { font-size:12px; }
  .folio { margin-top:3px; font:9px 'EB Garamond', Garamond, 'Times New Roman', Times, serif; color:#666; }
</style>
</head>
<body>
<section class="sheet">
  <div class="frame-outer"></div>
  <div class="frame-inner"></div>
  <header class="header">
    <img class="seal" src="https://www.meriadock.org.mx/ac_seal.png" alt="Sello de la Asociación Civil" />
    <div class="org">Centro Multidisciplinario Meriadock</div>
    <table class="plecas" cellspacing="0" cellpadding="0" aria-hidden="true"><tbody><tr><td class="line">&nbsp;</td><td class="gap">&nbsp;</td><td class="line">&nbsp;</td></tr></tbody></table>
    <div class="sub">Formación y Asesoría A.C.</div>
    <div class="rfc">R.F.C. CMM250808AC8</div>
    <div class="motto">“La fuerza interior nos impulsa, un pequeño apoyo de los demás nos bendice”</div>
  </header>
  <div class="grant">El Centro Multidisciplinario Meriadock<br/>Formación y Asesoría A.C. otorga el<br/>presente</div>
  <div class="title">CERTIFICADO</div>
  <div class="to">A</div>
  <div class="name">${escapeHtml(data.holderName)}</div>
  <div class="reason">Por haber concluido ${formula}<br/>${escapeHtml(nombre)} en línea con una carga académica de<br/>${data.academicHours} horas</div>
  <footer class="bottom">
    <div class="place">Guanajuato ${year}</div>
    <div class="signature">${signature}<div class="sig-line"></div><div class="sig-name">Miguel Hilario Olvera Aguilar</div><div class="sig-role">Presidente</div></div>
    <div class="verify"><img class="qr" src="${data.qrDataUri}" alt="Código QR de verificación"/><div class="qr-label">Código QR</div><div class="folio">${escapeHtml(data.certificateNumber)}</div></div>
  </footer>
</section>
</body>
</html>`;
}
