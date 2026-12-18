// Uso: node prueba.cjs <baseURL> <ruta1,ruta2,...> <repeticiones>
const { webkit } = require('playwright');
(async () => {
  const [base, rutas, n] = [process.argv[2], process.argv[3].split(','), Number(process.argv[4] || 100)];
  const navegador = await webkit.launch();
  let fallos = 0, total = 0; const errores = {};
  for (let i = 0; i < n; i++) {
    const ctx = await navegador.newContext(); const page = await ctx.newPage();
    for (const r of rutas) {
      total++;
      try { await page.goto(base + r); } catch (e) { fallos++; const m = String(e.message).split('\n')[0]; errores[m] = (errores[m] || 0) + 1; }
    }
    await ctx.close();
  }
  await navegador.close();
  console.log(JSON.stringify({ base, rutas, repeticiones: n, navegaciones: total, fallos, errores }));
})();
