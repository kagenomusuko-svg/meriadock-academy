// Huella del despliegue que sirve Academia (HC-01): anónima y sólo con GET.
// buildId cambia con cada compilación; los hashes de recursos sólo si cambia el código.
// Uso: node scripts/huella-produccion.mjs [base]  (por omisión, https://www.meriadock.org.mx/instituto-politecnico-meriadock)
const BASE = (process.argv[2] || 'https://www.meriadock.org.mx/instituto-politecnico-meriadock').replace(/\/$/, '');
const r = await fetch(`${BASE}/login`, { headers: { 'user-agent': 'comprobacion-academia' } });
const html = await r.text();
const buildId = (html.match(/buildId\\?":\\?"([A-Za-z0-9_-]+)/) || [])[1] ?? 'no encontrado';
const css = [...new Set(html.match(/_next\/static\/css\/[a-f0-9]+\.css/g) || [])].map((x) => x.split('/').pop());
const layout = (html.match(/chunks\/app\/layout-([a-f0-9]+)\.js/) || [])[1] ?? 'no encontrado';
console.log(JSON.stringify({ fecha: new Date().toISOString(), base: BASE, estado: r.status, buildId, css, layout }, null, 2));
