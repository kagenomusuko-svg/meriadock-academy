// Igual que prueba.cjs, con las condiciones de la prueba RG-26 B:
// dispositivo «iPad Mini landscape», interceptación de solicitudes externas
// (fixtures.ts) y escuchas de red. Uso: node prueba2.cjs <base> <rutas> <n> [sin-ruta]
const { webkit, devices } = require('playwright');
(async () => {
  const [base, rutas, n, modo] = [process.argv[2], process.argv[3].split(','), Number(process.argv[4] || 100), process.argv[5] || ''];
  const navegador = await webkit.launch();
  let fallos = 0, total = 0; const errores = {}; const donde = {};
  for (let i = 0; i < n; i++) {
    const ctx = await navegador.newContext({ ...devices['iPad Mini landscape'], baseURL: base });
    const page = await ctx.newPage();
    if (!modo.includes('sin-ruta')) await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
    if (!modo.includes('sin-escuchas')) { page.on('request', () => {}); page.on('requestfailed', () => {}); }
    for (const r of rutas) {
      total++;
      try { await page.goto(r); } catch (e) { fallos++; const m = String(e.message).split('\n')[0]; errores[m] = (errores[m] || 0) + 1; donde[r] = (donde[r] || 0) + 1; }
    }
    await ctx.close();
  }
  await navegador.close();
  console.log(JSON.stringify({ base, modo, repeticiones: n, navegaciones: total, fallos, errores, donde }));
})();
