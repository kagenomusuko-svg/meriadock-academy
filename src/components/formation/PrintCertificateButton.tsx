'use client';

import { Printer } from 'lucide-react';

export function PrintCertificateButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg bg-[#1E4C45] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173d37] focus:outline-none focus:ring-2 focus:ring-[#1E6B60] focus:ring-offset-2"
    >
      <Printer size={18} />
      Descargar / imprimir certificado
    </button>
  );
}
