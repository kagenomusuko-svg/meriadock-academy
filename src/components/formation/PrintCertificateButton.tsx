'use client';

import { Printer } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/** Impresión del certificado; el diálogo del navegador permite guardarlo como PDF. */
export function PrintCertificateButton() {
  return (
    <Button onClick={() => window.print()} icon={<Printer size={18} />}>
      Imprimir o guardar como PDF
    </Button>
  );
}
