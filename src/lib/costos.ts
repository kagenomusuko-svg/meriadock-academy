/**
 * F07-04 (D-45): cursos gratuitos y de pago, sin cobro en línea.
 *
 * Contrato con la base real, sin migraciones: `courses.access_mode`
 * (`free`, `paid`, `restricted`) y, para los programas con costo,
 * `courses.price_amount` y `courses.currency` (existentes; inventario de
 * F07-04, informe 19, §2). Academia no cobra: muestra el costo registrado
 * y explica cómo inscribirse; el pago se confirma fuera de Academia y el
 * acceso se abre con una concesión individual (F07-02).
 */

/**
 * Unidad de `price_amount`: unidades de la moneda. Q6 (2026-12-20;
 * documento 21, §5) muestra `numeric(10,2)`, con dos decimales para los
 * centavos, no un entero en centavos.
 */
export const UNIDAD_DEL_IMPORTE: 'unidades' | 'centavos' = 'unidades';

export type TipoDeAcceso = 'gratuito' | 'con-costo' | 'autorizacion';

export interface ModalidadDeAcceso {
  tipo: TipoDeAcceso;
  texto: string;
  /** El servicio permite iniciar el programa sin concesión. */
  abierto: boolean;
}

/**
 * Modalidad registrada en `courses.access_mode`. Un valor desconocido o
 * ausente nunca se presenta como abierto ni como gratuito.
 */
export function modalidadDeAcceso(modo: string | null | undefined): ModalidadDeAcceso {
  if (modo === 'free') return { tipo: 'gratuito', texto: 'Gratuito', abierto: true };
  if (modo === 'paid') return { tipo: 'con-costo', texto: 'Con costo', abierto: false };
  return { tipo: 'autorizacion', texto: 'Acceso sujeto a autorización', abierto: false };
}

export interface CostoRegistrado {
  monto: number;
  moneda: string;
}

/**
 * Costo registrado, sólo si es coherente: importe numérico finito y mayor
 * que cero, y moneda ISO 4217 que el navegador sepa presentar. En otro caso
 * no hay cifra (se muestra «Con costo» sin importe; nunca «Gratuito»).
 */
export function costoRegistrado(importe: unknown, moneda: unknown): CostoRegistrado | null {
  const numero = typeof importe === 'number' ? importe : typeof importe === 'string' && importe.trim() !== '' ? Number(importe) : NaN;
  if (!Number.isFinite(numero) || numero <= 0) return null;
  if (typeof moneda !== 'string') return null;
  const codigo = moneda.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(codigo)) return null;
  try {
    new Intl.NumberFormat('es-MX', { style: 'currency', currency: codigo }).format(1);
  } catch {
    return null;
  }
  const monto = UNIDAD_DEL_IMPORTE === 'centavos' ? numero / 100 : numero;
  return { monto, moneda: codigo };
}

/** «$1,500 MXN», «$1,250.50 MXN», «$80 USD». */
export function costoLegible({ monto, moneda }: CostoRegistrado): string {
  const entero = Number.isInteger(monto);
  const cifra = new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: moneda,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: entero ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(monto);
  return `${cifra} ${moneda}`;
}

/** Etiqueta de la modalidad, con el importe cuando hay costo registrado. */
export function etiquetaDeModalidad(modalidad: ModalidadDeAcceso, costo: CostoRegistrado | null | undefined): string {
  return modalidad.tipo === 'con-costo' && costo ? `${modalidad.texto} · ${costoLegible(costo)}` : modalidad.texto;
}
