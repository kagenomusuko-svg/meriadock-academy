'use client';

export function PrintCertificateButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-[#1E4C45] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#173D37]"
    >
      Imprimir / guardar PDF
    </button>
  );
}
