import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { CatalogoSistemaVisual } from './Catalogo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sistema visual · Instituto Politécnico Meriadock',
  robots: { index: false, follow: false },
};

/**
 * Catálogo interno del sistema visual (fase 02). Sólo existe cuando el
 * servidor se inicia con ACADEMIA_SISTEMA_VISUAL=1 (pruebas y revisión);
 * en cualquier otro caso responde 404. No muestra datos académicos.
 */
export default function SistemaVisualPage() {
  if (process.env.ACADEMIA_SISTEMA_VISUAL !== '1') notFound();
  return <CatalogoSistemaVisual />;
}
