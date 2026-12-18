// Ganchos de resolución para ejecutar en Node, fuera de Next.js, los
// módulos de servidor de Academia (cotejo de fuentes académicas):
// - «server-only» se resuelve como un módulo vacío;
// - el alias «@/…» de tsconfig.json apunta a src/…, con extensión .ts o .tsx.
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));

export async function resolve(especificador, contexto, siguiente) {
  if (especificador === 'server-only') {
    return { url: 'data:text/javascript,export{}', shortCircuit: true };
  }
  if (especificador.startsWith('@/')) {
    const base = SRC + especificador.slice(2);
    const archivo = ['.ts', '.tsx', '/index.ts'].map((ext) => base + ext).find((ruta) => fs.existsSync(ruta));
    if (archivo) return { url: pathToFileURL(archivo).href, shortCircuit: true };
  }
  return siguiente(especificador, contexto);
}
