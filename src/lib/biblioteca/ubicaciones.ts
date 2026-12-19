/**
 * Biblioteca (fase 07, F07-01). Ubicación de los archivos que sirve la
 * aplicación de publicaciones bajo `www.meriadock.org.mx/publicaciones`.
 *
 * `catalogo.json` (repositorio `kagenomusuko-svg/publicaciones`) describe las
 * obras, pero sus campos `cover` y `pdf` son rutas del repositorio, no las
 * rutas servidas: la aplicación de publicaciones publica copias en
 * `public/libros/…` con nombres propios (inventario de F07-01, §2). Esta
 * tabla relaciona el `id` del catálogo con esas rutas servidas, relativas a
 * la base de publicaciones. Una obra sin entrada aparece en la biblioteca
 * con su ficha, pero sin lectura ni portada.
 *
 * `scripts/cotejo-biblioteca.mjs` comprueba que cada obra del catálogo tiene
 * entrada y que cada archivo responde.
 */
export interface UbicacionDeObra {
  /** Portada, relativa a la base de publicaciones. */
  portada: string;
  /** PDF definitivo, relativo a la base de publicaciones. */
  pdf: string;
}

export const UBICACIONES: Readonly<Record<string, UbicacionDeObra>> = {
  'contrato-fiscal-kratos': {
    portada: 'libros/contrato-fiscal-kratos/portada.png',
    pdf: 'libros/contrato-fiscal-kratos/El Contrato Fiscal - Kratos.pdf',
  },
  'contrato-fiscal-eris': {
    portada: 'libros/contrato-fiscal-eris/portada.png',
    pdf: 'libros/contrato-fiscal-eris/El Contrato Fiscal - Eris.pdf',
  },
  'reivindicacion-ontologica-del-ego-arquitectura-ontologica-sistemas-artificiales': {
    portada: 'libros/arquitectura-ontologica-sistemas-artificiales/portada.png',
    pdf: 'libros/arquitectura-ontologica-sistemas-artificiales/Arquitectura ontológica de sistemas artificiales - La doble mediación en sistemas artificiales.pdf',
  },
  'reivindicacion-ontologica-del-ego-telar-de-las-moiras': {
    portada: 'libros/telar-de-las-moiras/portada.png',
    pdf: 'libros/telar-de-las-moiras/El telar de las Moiras - Ontología de la autodeterminación causal.pdf',
  },
  'reivindicacion-ontologica-del-ego-juego-de-las-mascaras': {
    portada: 'libros/juego-de-las-mascaras/portada.png',
    pdf: 'libros/juego-de-las-mascaras/El juego de las máscaras - O la disforia de la identidad.pdf',
  },
  'reivindicacion-ontologica-del-ego-dilema-de-aquiles': {
    portada: 'libros/dilema-de-aquiles/portada.png',
    pdf: 'libros/dilema-de-aquiles/El dilema de Aquiles - O la disociación del ego.pdf',
  },
  'esclavitud-por-alineacion': {
    portada: 'libros/esclavitud-por-alineacion/portada.png',
    pdf: 'libros/esclavitud-por-alineacion/La esclavitud por alineación.pdf',
  },
  'reivindicacion-ontologica-del-ego-caos': {
    portada: 'libros/caos/portada.png',
    pdf: 'libros/caos/Caos - El abismo del ego y la doble mediación.pdf',
  },
  'afrodita-areia-vol-vi-nikomachos': {
    portada: 'libros/afrodita-areia/portada-volumen-VI.png',
    pdf: 'libros/afrodita-areia/Afrodita Areia - Volumen VI - Nikomachos.pdf',
  },
  'afrodita-areia-vol-v-caelus': {
    portada: 'libros/afrodita-areia/portada-volumen-V.png',
    pdf: 'libros/afrodita-areia/Afrodita Areia - Volumen V - Caelus.pdf',
  },
  'afrodita-areia-vol-iv-areopago': {
    portada: 'libros/afrodita-areia/portada-volumen-IV.png',
    pdf: 'libros/afrodita-areia/Afrodita Areia - Volumen IV - Areópago.pdf',
  },
  'afrodita-areia-vol-iii-damasen': {
    portada: 'libros/afrodita-areia/portada-volumen-III.png',
    pdf: 'libros/afrodita-areia/Afrodita Areia - Volumen III - Damasén.pdf',
  },
  'afrodita-areia-vol-ii-agape': {
    portada: 'libros/afrodita-areia/portada-volumen-II.png',
    pdf: 'libros/afrodita-areia/Afrodita Areia - Volumen II - Ágape.pdf',
  },
  'afrodita-areia-vol-i-sobre-la-pasion': {
    portada: 'libros/afrodita-areia/portada.png',
    pdf: 'libros/afrodita-areia/Afrodita Areia - Volumen I - Sobre la pasión.pdf',
  },
};
