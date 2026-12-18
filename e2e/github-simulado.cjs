// Simulador de la API de contenidos de GitHub para las pruebas (fase 05).
//
// Se carga en el servidor de Next.js de las pruebas con
// NODE_OPTIONS=--require (playwright.config.ts). Sustituye, sólo en ese
// proceso, las solicitudes a https://api.github.com/repos/<repositorio>/contents/
// por el Markdown ficticio de e2e/contenido-simulado/, con la misma forma
// de respuesta que la API (listado de directorio o archivo en base64). Así
// la regresión no depende de la red ni de credenciales, y
// src/lib/content/github.ts se ejercita sin modificarse.
//
// - Repositorio simulado: REPOSITORIO (cualquier otro responde 404).
// - Una ruta que contiene «fallo-github» responde 500 (error de la fuente).
// - Una ruta inexistente responde 404.
// Cualquier otra URL sigue su curso normal.
//
// Fase 06 (desactivado salvo que se indique; sin efecto en la regresión):
// - GITHUB_SIMULADO_DIPLOMADOS=<copia local>: sirve también el repositorio
//   kagenomusuko-svg/diplomados desde una copia local de sólo lectura
//   (recorridos académicos, apartado V).
// - GITHUB_SIMULADO_REGISTRO=<archivo>: anota en JSONL cada solicitud que
//   llega al simulador, es decir, cada una que la caché de datos de Next.js
//   no resolvió y que habría llegado a la API de GitHub (RG-24, apartado VI).
// - GITHUB_SIMULADO_LATENCIA=<ms>: demora simulada por solicitud (RG-24).
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const REPOSITORIO = 'prueba/contenido-ficticio';
const RAIZ = path.join(__dirname, 'contenido-simulado');
const RAICES = { [REPOSITORIO]: RAIZ };
if (process.env.GITHUB_SIMULADO_DIPLOMADOS) {
  RAICES['kagenomusuko-svg/diplomados'] = path.resolve(process.env.GITHUB_SIMULADO_DIPLOMADOS);
}
const REGISTRO = process.env.GITHUB_SIMULADO_REGISTRO || null;
const LATENCIA = Number(process.env.GITHUB_SIMULADO_LATENCIA || 0);
const PREFIJO = 'https://api.github.com/repos/';
const original = globalThis.fetch;

function json(estado, cuerpo) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

function responder(url) {
  const { pathname } = new URL(url);
  const partes = pathname.replace(/^\/repos\//, '').split('/');
  const repositorio = `${partes[0]}/${partes[1]}`;
  if (partes[2] !== 'contents') return json(404, { message: 'Not Found' });
  const relativa = partes.slice(3).map(decodeURIComponent).join('/');
  const raiz = RAICES[repositorio];
  if (!raiz) return json(404, { message: 'Not Found' });
  if (relativa.includes('fallo-github')) return json(500, { message: 'Error simulado de la fuente' });

  const absoluta = path.resolve(raiz, relativa);
  if (!absoluta.startsWith(raiz) || !fs.existsSync(absoluta)) return json(404, { message: 'Not Found' });

  const estado = fs.statSync(absoluta);
  if (estado.isDirectory()) {
    return json(
      200,
      fs.readdirSync(absoluta, { withFileTypes: true }).map((entrada) => ({
        name: entrada.name,
        path: `${relativa}/${entrada.name}`,
        type: entrada.isDirectory() ? 'dir' : 'file',
      })),
    );
  }
  return json(200, {
    name: path.basename(absoluta),
    path: relativa,
    type: 'file',
    encoding: 'base64',
    content: fs.readFileSync(absoluta).toString('base64'),
  });
}

globalThis.fetch = async function fetchConContenidoSimulado(entrada, opciones) {
  const url = typeof entrada === 'string' ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
  if (typeof url === 'string' && url.startsWith(PREFIJO)) {
    const inicio = Date.now();
    if (LATENCIA > 0) await new Promise((r) => setTimeout(r, LATENCIA));
    const respuesta = responder(url);
    if (REGISTRO) {
      const { pathname, search } = new URL(url);
      fs.appendFileSync(
        REGISTRO,
        JSON.stringify({ t: inicio, ms: Date.now() - inicio, ruta: pathname + search, estado: respuesta.status }) + '\n',
      );
    }
    return respuesta;
  }
  return original(entrada, opciones);
};
