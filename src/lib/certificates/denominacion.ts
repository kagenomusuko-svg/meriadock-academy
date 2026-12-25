/**
 * Denominación del programa en el texto del certificado. El tipo se toma del
 * título registrado («Curso en …», «Taller de …», «Certificación en …»);
 * sin uno de esos prefijos se conserva la redacción vigente («el Diplomado en»)
 * y el título tal como está registrado.
 */
const TIPOS: { patron: RegExp; formula: string }[] = [
  { patron: /^Curso\s+(en|de)\s+/i, formula: 'el Curso' },
  { patron: /^Taller\s+(en|de)\s+/i, formula: 'el Taller' },
  { patron: /^Certificaci[oó]n\s+(en|de)\s+/i, formula: 'la Certificación' },
];

export function denominacionDelPrograma(titulo: string): { formula: string; nombre: string } {
  const limpio = titulo.trim();
  for (const { patron, formula } of TIPOS) {
    const prefijo = patron.exec(limpio);
    if (prefijo && limpio.length > prefijo[0].length)
      return { formula: `${formula} ${prefijo[1].toLocaleLowerCase('es-MX')}`, nombre: limpio.slice(prefijo[0].length) };
  }
  return { formula: 'el Diplomado en', nombre: titulo };
}
