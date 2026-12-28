// Comprobación en producción de F07-01 a F07-05: anónima, sólo GET, sin seguir redirecciones.
// Uso: node scripts/comprobacion-produccion-f07.mjs [base]  (por omisión, https://www.meriadock.org.mx/instituto-politecnico-meriadock)
const BASE = (process.argv[2] || 'https://www.meriadock.org.mx/instituto-politecnico-meriadock').replace(/\/$/, '');
const pedir = (ruta) => fetch(BASE + ruta, { redirect: 'manual', headers: { 'user-agent': 'comprobacion-academia' } });
const res = [];
const ok = (id, cumple, detalle) => res.push({ id, cumple, detalle });
const aLogin = (r) => r.status === 307 && /\/instituto-politecnico-meriadock\/login(\?|$)/.test(r.headers.get('location') || '');

for (const [id, ruta] of [['F07-01 biblioteca sin sesión → login', '/biblioteca'], ['F07-02 admin/accesos sin sesión → login', '/admin/accesos'], ['F07-05 admin/prometeo sin sesión → login', '/admin/prometeo'], ['Formación sin sesión → login (sin cambio)', '/formacion']]) {
  const r = await pedir(ruta); ok(id, aLogin(r), `${r.status} ${r.headers.get('location') || ''}`);
}
{
  const r = await pedir('/preguntas-frecuentes'); const html = r.status === 200 ? await r.text() : '';
  const n = (html.match(/<details/g) || []).length;
  ok('F07-03 preguntas frecuentes públicas (14)', r.status === 200 && /Preguntas frecuentes/.test(html) && n === 14, `${r.status}, ${n} preguntas`);
  ok('F07-04 pregunta sobre programas con costo', /tienen costo/.test(html), /tienen costo/.test(html) ? 'presente' : 'ausente');
}
for (const ruta of ['/login', '/register', '/forgot-password']) {
  const r = await pedir(ruta); ok(`Pública ${ruta} (sin cambio)`, r.status === 200, String(r.status));
}
{
  const r = await pedir('/login');
  const csp = r.headers.get('content-security-policy-report-only');
  ok('CSP en modo informativo (sin cambio)', !!csp && !r.headers.get('content-security-policy'), csp ? 'report-only' : 'ausente');
}
for (const x of res) console.log(`${x.cumple ? 'CUMPLE ' : 'NO     '} ${x.id} — ${x.detalle}`);
console.log(`${res.filter((x) => x.cumple).length}/${res.length} cumplen`);
