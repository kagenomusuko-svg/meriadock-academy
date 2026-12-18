// /redir-pesado → 307 (cuerpo de Next.js, de una vez) → /destino-pesado (HTML de la página de acceso con sus recursos).
const http = require('node:http'); const fs = require('node:fs');
const login = fs.readFileSync((process.env.MUESTRAS || __dirname) + '/login.html'); const cuerpo = fs.readFileSync((process.env.MUESTRAS || __dirname) + '/cuerpo307.html');
http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/redir-pesado') { res.writeHead(307, { Location: '/destino-pesado', 'Content-Type': 'text/html; charset=utf-8' }); return res.end(cuerpo); }
  if (u.pathname === '/redir-vacio') { res.writeHead(307, { Location: '/destino-pesado', 'Content-Length': '0' }); return res.end(); }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(login);
}).listen(3198, '127.0.0.1');
