// Forma de respuesta de la API de GitHub sobre copias locales, compartida por
// el simulador de las pruebas (e2e/github-simulado.cjs) y el cotejo de
// fuentes (scripts/cotejo-de-fuentes.mjs).
//
// Fase 06, ampliación correctiva 01 (RG-24): además de la API de contenidos
// (`/repos/<repositorio>/contents/<ruta>`: listado de directorio o archivo
// en base64) sirve los blobs de git (`/repos/<repositorio>/git/blobs/<sha>`),
// y cada entrada de archivo de un listado lleva el SHA del blob, calculado
// como lo hace git (SHA-1 de «blob <bytes>\0<contenido>»). Sólo lectura.
//
// - Un repositorio sin copia responde 404.
// - Una ruta que contiene «fallo-github» responde 500 (error de la fuente),
//   también cuando se pide el blob del archivo que está en esa ruta.
// - Una ruta o un SHA inexistentes responden 404.
'use strict';

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

function shaDeBlob(contenido) {
  return crypto
    .createHash('sha1')
    .update(`blob ${contenido.length}\0`)
    .update(contenido)
    .digest('hex');
}

/**
 * @param {Record<string, string>} raices repositorio → copia local
 * @returns {(url: string) => { estado: number, cuerpo: unknown }}
 */
function crearApiSimulada(raices) {
  // SHA → { repositorio, relativa }. Se llena al listar o leer; si un SHA no
  // se conoce todavía, se recorre la copia una vez.
  const blobs = new Map();
  const recorridas = new Set();

  function anotar(repositorio, relativa, contenido) {
    const sha = shaDeBlob(contenido);
    blobs.set(`${repositorio}@${sha}`, relativa);
    return sha;
  }

  function recorrer(repositorio) {
    if (recorridas.has(repositorio)) return;
    recorridas.add(repositorio);
    const raiz = raices[repositorio];
    const pendientes = [''];
    while (pendientes.length) {
      const relativa = pendientes.pop();
      for (const e of fs.readdirSync(path.join(raiz, relativa), { withFileTypes: true })) {
        if (e.name === '.git') continue;
        const hija = relativa ? `${relativa}/${e.name}` : e.name;
        if (e.isDirectory()) pendientes.push(hija);
        else if (e.isFile()) anotar(repositorio, hija, fs.readFileSync(path.join(raiz, hija)));
      }
    }
  }

  function contenidoDe(repositorio, relativa) {
    const raiz = raices[repositorio];
    if (relativa.includes('fallo-github')) return { estado: 500, cuerpo: { message: 'Error simulado de la fuente' } };
    const absoluta = path.resolve(raiz, relativa);
    if (!absoluta.startsWith(raiz) || !fs.existsSync(absoluta)) return { estado: 404, cuerpo: { message: 'Not Found' } };
    if (fs.statSync(absoluta).isDirectory()) {
      return {
        estado: 200,
        cuerpo: fs.readdirSync(absoluta, { withFileTypes: true }).map((entrada) => {
          const hija = `${relativa}/${entrada.name}`;
          const directorio = entrada.isDirectory();
          return {
            name: entrada.name,
            path: hija,
            type: directorio ? 'dir' : 'file',
            ...(directorio ? {} : { sha: anotar(repositorio, hija, fs.readFileSync(path.join(absoluta, entrada.name))) }),
          };
        }),
      };
    }
    const contenido = fs.readFileSync(absoluta);
    return {
      estado: 200,
      cuerpo: {
        name: path.basename(absoluta),
        path: relativa,
        type: 'file',
        sha: anotar(repositorio, relativa, contenido),
        encoding: 'base64',
        content: contenido.toString('base64'),
      },
    };
  }

  function blobDe(repositorio, sha) {
    let relativa = blobs.get(`${repositorio}@${sha}`);
    if (relativa === undefined) {
      recorrer(repositorio);
      relativa = blobs.get(`${repositorio}@${sha}`);
    }
    if (relativa === undefined) return { estado: 404, cuerpo: { message: 'Not Found' } };
    if (relativa.includes('fallo-github')) return { estado: 500, cuerpo: { message: 'Error simulado de la fuente' } };
    const contenido = fs.readFileSync(path.join(raices[repositorio], relativa));
    return {
      estado: 200,
      cuerpo: { sha, size: contenido.length, encoding: 'base64', content: contenido.toString('base64') },
    };
  }

  return function responder(url) {
    const partes = new URL(url).pathname.replace(/^\/repos\//, '').split('/');
    const repositorio = `${partes[0]}/${partes[1]}`;
    if (!raices[repositorio]) return { estado: 404, cuerpo: { message: 'Not Found' } };
    if (partes[2] === 'contents') return contenidoDe(repositorio, partes.slice(3).map(decodeURIComponent).join('/'));
    if (partes[2] === 'git' && partes[3] === 'blobs' && partes.length === 5) return blobDe(repositorio, decodeURIComponent(partes[4]));
    return { estado: 404, cuerpo: { message: 'Not Found' } };
  };
}

module.exports = { crearApiSimulada, shaDeBlob };
