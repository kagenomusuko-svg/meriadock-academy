#!/usr/bin/env node
// Cotejo de la Biblioteca (fase 07, F07-01). Sólo lectura.
//
//   node scripts/cotejo-biblioteca.mjs <catalogo.json> [origen]
//
// - <catalogo.json>: copia local de `catalogo.json` del repositorio
//   kagenomusuko-svg/publicaciones (privado: se obtiene con las credenciales
//   de quien ejecuta el cotejo; el script no usa ninguna).
// - [origen]: por omisión https://www.meriadock.org.mx.
//
// Comprueba que cada obra del catálogo tiene ubicación en
// src/lib/biblioteca/ubicaciones.ts, que no sobran ubicaciones y que cada
// portada (original y reducida) y cada PDF responden. Sale con código 1 si
// algo falla.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [archivo, origen = 'https://www.meriadock.org.mx'] = process.argv.slice(2);
if (!archivo) {
  console.error('Uso: node scripts/cotejo-biblioteca.mjs <catalogo.json> [origen]');
  process.exit(2);
}

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const fuente = fs.readFileSync(path.join(raiz, 'src/lib/biblioteca/ubicaciones.ts'), 'utf8');
const ubicaciones = {};
for (const m of fuente.matchAll(/'([a-z0-9-]+)':\s*\{\s*portada:\s*'([^']+)',\s*pdf:\s*'([^']+)',?\s*\}/g)) {
  ubicaciones[m[1]] = { portada: m[2], pdf: m[3] };
}

const catalogo = JSON.parse(fs.readFileSync(archivo, 'utf8'));
const ids = new Set(catalogo.map((e) => e.id));
const url = (rel) => `${origen}/publicaciones/${rel.split('/').map(encodeURIComponent).join('/')}`;
const reducida = (rel) => `${origen}/publicaciones/_next/image?url=${encodeURIComponent(`/publicaciones/${rel.split('/').map(encodeURIComponent).join('/')}`)}&w=384&q=75`;

async function responde(direccion, tipo) {
  const r = await fetch(direccion, { headers: { Range: 'bytes=0-0', Accept: 'image/webp,*/*' } });
  const ct = r.headers.get('content-type') || '';
  await r.arrayBuffer().catch(() => undefined);
  return r.ok && ct.includes(tipo) ? null : `${r.status} ${ct}`;
}

let fallos = 0;
const anotar = (texto) => {
  fallos++;
  console.log(`  ✗ ${texto}`);
};
console.log(`Catálogo: ${catalogo.length} obras; ubicaciones: ${Object.keys(ubicaciones).length}; origen: ${origen}`);
for (const e of catalogo) {
  const u = ubicaciones[e.id];
  if (!u) {
    anotar(`${e.id}: sin ubicación (aparecerá sin lectura ni portada)`);
    continue;
  }
  for (const [que, direccion, tipo] of [
    ['portada', url(u.portada), 'image/'],
    ['portada reducida', reducida(u.portada), 'image/'],
    ['PDF', url(u.pdf), 'application/pdf'],
  ]) {
    const error = await responde(direccion, tipo);
    if (error) anotar(`${e.id}: ${que} no responde (${error})`);
  }
}
for (const id of Object.keys(ubicaciones)) if (!ids.has(id)) anotar(`${id}: ubicación sin obra en el catálogo`);
console.log(fallos ? `${fallos} incidencias` : 'Sin incidencias');
process.exit(fallos ? 1 : 0);
