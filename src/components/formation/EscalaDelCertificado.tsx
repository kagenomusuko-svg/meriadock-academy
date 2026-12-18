'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Presentación del certificado en pantallas estrechas (fase 05, D-10): el
 * documento conserva su tamaño carta (8.5 × 11 in) y su composición; en
 * pantalla se reduce proporcionalmente para caber en el ancho disponible,
 * sin desbordamiento horizontal. En la impresión no se aplica ninguna
 * escala (la regla @media print restablece el documento).
 */
const ANCHO = 816; // 8.5 in a 96 ppp
const ALTO = 1056; // 11 in a 96 ppp

export function EscalaDelCertificado({ children }: { children: ReactNode }) {
  const marco = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);

  useEffect(() => {
    const elemento = marco.current;
    if (!elemento) return;
    const medir = () => setEscala(Math.min(1, elemento.clientWidth / ANCHO));
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(elemento);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={marco} className="certificate-scale-frame mx-auto w-full max-w-[8.5in]" style={{ height: escala < 1 ? ALTO * escala : undefined }}>
      <div
        className="certificate-scale"
        style={escala < 1 ? { transform: `scale(${escala})`, transformOrigin: 'top left', width: ANCHO } : undefined}
      >
        {children}
      </div>
    </div>
  );
}
