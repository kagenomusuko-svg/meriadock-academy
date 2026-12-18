// Fase 06, ampliación correctiva 01 (anexo 02): compone hojas «antes /
// después» a partir de dos barridos integrales (e2e/f06-barrido-integral.spec.ts,
// BARRIDO_DIR), sólo con datos ficticios del simulador.
//
// Uso: node scripts/comparacion-de-capturas.cjs <barrido-antes> <barrido-despues> <destino>
//
// Cada hoja muestra, para una pantalla y un proyecto, la captura anterior y
// la posterior lado a lado, recortadas a una altura común.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

// [hallazgo, pantalla, proyecto, altura máxima en px de la captura]
const HOJAS = [
  ['V-01', 'C02-programa-acreditado', 'movil-320', 2600],
  ['V-02', 'P02-portada-cajon-abierto', 'movil-320', 700],
  ['V-02', 'Q01-resumen-sin-inscripciones', 'movil-360', 420],
  ['V-02', 'C01-resumen-programa-acreditado', 'webkit-iphone-390', 420],
  ['V-03', 'P16-ruta-inexistente', 'movil-360', 2200],
  ['V-03', 'P16-ruta-inexistente', 'escritorio-1440', 1000],
  ['V-04', 'F02-formacion-catalogo-y-mis-programas', 'movil-360', 1600],
  ['V-04', 'D03-administracion-usuarios', 'escritorio-1440', 1100],
];
const ANCHO = 420;

(async () => {
  const [antes, despues, destino] = process.argv.slice(2);
  if (!antes || !despues || !destino) throw new Error('Uso: node scripts/comparacion-de-capturas.cjs <antes> <despues> <destino>');
  fs.mkdirSync(destino, { recursive: true });
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage({ viewport: { width: 2 * ANCHO + 72, height: 800 } });
  for (const [hallazgo, pantalla, proyecto, alto] of HOJAS) {
    const imagen = (dir) => {
      const archivo = path.join(dir, 'capturas', pantalla, `${proyecto}.jpg`);
      return fs.existsSync(archivo) ? `data:image/jpeg;base64,${fs.readFileSync(archivo).toString('base64')}` : null;
    };
    const columna = (titulo, src) => `
      <figure><figcaption>${titulo}</figcaption>
        <div class="marco" style="max-height:${Math.round((alto * ANCHO) / 1000)}px">${src ? `<img src="${src}">` : '<p>Sin captura</p>'}</div>
      </figure>`;
    await pagina.setContent(`<!DOCTYPE html><html><head><style>
      body{margin:0;padding:16px 24px;font:14px/1.4 system-ui,sans-serif;color:#1E4C45;background:#fff}
      h1{font-size:15px;margin:0 0 10px} .fila{display:flex;gap:24px}
      figure{margin:0;width:${ANCHO}px} figcaption{font-weight:600;margin-bottom:6px}
      .marco{overflow:hidden;border:1px solid #D9D9D9} img{width:100%;display:block}
    </style></head><body>
      <h1>${hallazgo} · ${pantalla} · ${proyecto} (datos ficticios del simulador)</h1>
      <div class="fila">${columna('Antes (fase 06, 08a96b1)', imagen(antes))}${columna('Después (AC01, local)', imagen(despues))}</div>
    </body></html>`);
    await pagina.waitForLoadState('load');
    await pagina.screenshot({ path: path.join(destino, `${hallazgo}-${pantalla}-${proyecto}.jpg`), type: 'jpeg', quality: 80, fullPage: true });
  }
  await navegador.close();
})();
