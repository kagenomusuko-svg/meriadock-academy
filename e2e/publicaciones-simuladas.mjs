// Archivos simulados de la aplicación de publicaciones (fase 07, F07-01),
// servidos por e2e/mock-supabase.mjs bajo /publicaciones. Se generan en
// memoria: no se versionan PDF ni imágenes, y ningún dato es real.
//
// - /publicaciones/libros/…/*.pdf → PDF de prueba de PAGINAS páginas, con
//   texto seleccionable («Página n de prueba»).
// - Un PDF cuya ruta contiene «Volumen I - Sobre» responde 500 (fallo de
//   lectura del lector).
// - /publicaciones/libros/…/*.png y /publicaciones/_next/image → portada de
//   prueba (PNG de 256 × 384 px, verde de identidad).
import { deflateSync } from 'node:zlib';

export const PAGINAS = 12;

function pdfDePrueba(paginas) {
  const objetos = [];
  const agregar = (cuerpo) => objetos.push(cuerpo) && objetos.length;
  const catalogo = agregar('');
  const arbol = agregar('');
  const fuente = agregar('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const hijos = [];
  for (let n = 1; n <= paginas; n++) {
    const texto = `BT /F1 28 Tf 72 560 Td (Pagina ${n} de prueba) Tj ET`;
    const contenido = agregar(`<< /Length ${texto.length} >>\nstream\n${texto}\nendstream`);
    hijos.push(
      agregar(`<< /Type /Page /Parent ${arbol} 0 R /MediaBox [0 0 432 648] /Resources << /Font << /F1 ${fuente} 0 R >> >> /Contents ${contenido} 0 R >>`),
    );
  }
  objetos[catalogo - 1] = `<< /Type /Catalog /Pages ${arbol} 0 R >>`;
  objetos[arbol - 1] = `<< /Type /Pages /Kids [${hijos.map((h) => `${h} 0 R`).join(' ')}] /Count ${paginas} >>`;
  let salida = '%PDF-1.4\n';
  const posiciones = [];
  objetos.forEach((cuerpo, i) => {
    posiciones.push(Buffer.byteLength(salida, 'latin1'));
    salida += `${i + 1} 0 obj\n${cuerpo}\nendobj\n`;
  });
  const xref = Buffer.byteLength(salida, 'latin1');
  salida += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  salida += posiciones.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('');
  salida += `trailer\n<< /Size ${objetos.length + 1} /Root ${catalogo} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(salida, 'latin1');
}

function crc32(buffer) {
  let c;
  let crc = 0xffffffff;
  for (const byte of buffer) {
    c = (crc ^ byte) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function bloque(tipo, datos) {
  const longitud = Buffer.alloc(4);
  longitud.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const control = Buffer.alloc(4);
  control.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([longitud, cuerpo, control]);
}

function pngDePrueba(ancho, alto, [r, g, b]) {
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera[8] = 8; // profundidad
  cabecera[9] = 2; // RGB
  const fila = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: ancho }, () => [r, g, b]).flat())]);
  const datos = deflateSync(Buffer.concat(Array.from({ length: alto }, () => fila)));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque('IHDR', cabecera),
    bloque('IDAT', datos),
    bloque('IEND', Buffer.alloc(0)),
  ]);
}

const PDF = pdfDePrueba(PAGINAS);
// 256 × 384 px: con `srcset` en descriptores w, el ancho natural es el
// intrínseco escalado por la densidad elegida; una imagen diminuta daría 0.
const PORTADA = pngDePrueba(256, 384, [0x1e, 0x4c, 0x45]);

/** Atiende /publicaciones/…; devuelve false si la ruta no le corresponde. */
export function atenderPublicaciones(req, res, ruta) {
  if (!ruta.startsWith('/publicaciones/')) return false;
  const comunes = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
  const decodificada = decodeURIComponent(ruta);
  if (decodificada.endsWith('.pdf')) {
    if (decodificada.includes('Volumen I - Sobre')) {
      res.writeHead(500, { ...comunes, 'Content-Type': 'text/plain' });
      res.end('Error simulado');
      return true;
    }
    res.writeHead(200, { ...comunes, 'Content-Type': 'application/pdf', 'Content-Length': PDF.length });
    res.end(req.method === 'HEAD' ? undefined : PDF);
    return true;
  }
  if (decodificada.endsWith('.png') || ruta.startsWith('/publicaciones/_next/image')) {
    res.writeHead(200, { ...comunes, 'Content-Type': 'image/png', 'Content-Length': PORTADA.length });
    res.end(req.method === 'HEAD' ? undefined : PORTADA);
    return true;
  }
  res.writeHead(404, { ...comunes, 'Content-Type': 'text/plain' });
  res.end('No encontrado');
  return true;
}
