// Fase 06: compone, por pantalla, una hoja con las capturas de los 11
// proyectos del barrido integral (e2e/f06-barrido-integral.spec.ts).
//
// Uso: node scripts/hojas-de-capturas.cjs <BARRIDO_DIR> <destino>
//
// Cada columna muestra la captura de página completa de un proyecto,
// escalada a un ancho común; las páginas más altas que el límite se
// recortan por abajo (la captura completa queda en BARRIDO_DIR).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const PROYECTOS = [
  ['movil-320', 'Chromium 320'], ['movil-360', 'Chromium 360'], ['webkit-iphone-390', 'WebKit iPhone 390'],
  ['movil-412', 'Chromium 412'], ['tableta-768', 'Chromium 768'], ['webkit-ipad-768', 'WebKit iPad 768'],
  ['escritorio-1024', 'Chromium 1024'], ['webkit-ipad-1024', 'WebKit iPad 1024'], ['firefox-1280', 'Firefox 1280'],
  ['escritorio-1440', 'Chromium 1440'], ['escritorio-1920', 'Chromium 1920'],
];
const COLUMNA = 210;
const ALTO_MAXIMO = 1400;

(async () => {
  const [origen, destino] = process.argv.slice(2);
  if (!origen || !destino) throw new Error('Uso: node scripts/hojas-de-capturas.cjs <BARRIDO_DIR> <destino>');
  fs.mkdirSync(destino, { recursive: true });
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: PROYECTOS.length * (COLUMNA + 12) + 24, height: 800 } });
  const pantallas = fs.readdirSync(path.join(origen, 'capturas')).sort();
  for (const pantalla of pantallas) {
    const columnas = PROYECTOS.map(([id, nombre]) => {
      const archivo = path.join(origen, 'capturas', pantalla, `${id}.jpg`);
      const img = fs.existsSync(archivo)
        ? `<div class="v"><img src="data:image/jpeg;base64,${fs.readFileSync(archivo).toString('base64')}"></div>`
        : '<div class="v falta">sin captura</div>';
      return `<div class="c"><div class="e">${nombre}</div>${img}</div>`;
    }).join('');
    await pagina.setContent(`<!doctype html><meta charset="utf-8"><style>
      body{margin:0;padding:12px;background:#F6F8F7;font:14px/1.3 system-ui,sans-serif;color:#173C37}
      h1{font-size:16px;margin:0 0 10px}
      .f{display:flex;gap:12px;align-items:flex-start}
      .c{width:${COLUMNA}px}
      .e{font-weight:600;font-size:12px;margin-bottom:4px}
      .v{max-height:${ALTO_MAXIMO}px;overflow:hidden;border:1px solid #BFD3CE;background:#fff}
      .v img{width:100%;display:block}
      .falta{height:80px;display:flex;align-items:center;justify-content:center;color:#991b1b}
    </style><h1>Fase 06 · ${pantalla}</h1><div class="f">${columnas}</div>`);
    await pagina.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => null))));
    await pagina.screenshot({ path: path.join(destino, `${pantalla}.jpg`), type: 'jpeg', quality: 68, fullPage: true });
  }
  await navegador.close();
  console.log(`${pantallas.length} hojas en ${destino}`);
})();
