// Servidor mínimo: /destino (200), /redir-cuerpo (307 con cuerpo fragmentado ~13 KB),
// /redir-vacio (307 sin cuerpo). Aísla el comportamiento del navegador del de Next.js.
const http = require('node:http');
const relleno = '<p>' + 'x'.repeat(1000) + '</p>';
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname.startsWith('/redir-cuerpo')) {
    res.writeHead(307, { Location: '/destino', 'Content-Type': 'text/html; charset=utf-8' });
    res.write('<!DOCTYPE html><html><head><title>r</title></head><body>');
    let i = 0;
    const t = setInterval(() => { res.write(relleno); if (++i === 13) { clearInterval(t); res.end('</body></html>'); } }, 2);
    return;
  }
  if (u.pathname.startsWith('/redir-vacio')) { res.writeHead(307, { Location: '/destino', 'Content-Length': '0' }); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end('<!DOCTYPE html><html><head><title>destino</title></head><body><h1>destino</h1></body></html>');
}).listen(Number(process.argv[2] || 3199), '127.0.0.1');
