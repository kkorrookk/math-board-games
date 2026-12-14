// 컴퓨터 호스팅용 서버: 앱 파일을 제공하고, 같은 네트워크의 폰들을 WebSocket으로 중계합니다.
// 실행: npm install && npm start  →  화면에 나오는 http://<내 IP>:8080 주소로 접속
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT) || 8080;
let actualPort = PORT;
let ROOT = path.resolve(__dirname, 'public');
const setRoot = (dir) => { ROOT = path.resolve(dir); };
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/info') {
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
    return res.end(JSON.stringify({ relay: true, lan: lanAddresses().map((ip) => `http://${ip}:${actualPort}/`) }));
  }
  let p;
  try { p = decodeURIComponent(url.pathname); } catch { p = '/'; }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.resolve(ROOT, '.' + p.split('/').join(path.sep));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) {
      // 확장자가 없는 주소(예: /index, /game)는 첫 화면으로
      if (!path.extname(file)) return fs.readFile(path.join(ROOT, 'index.html'), (e2, html) => {
        if (e2) { res.writeHead(500); return res.end('앱 파일(public 폴더)을 찾을 수 없습니다: ' + ROOT); }
        res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' }); res.end(html);
      });
      console.warn('404', p);
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }); return res.end('not found: ' + p);
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
});

// rooms: code -> { host: ws, peers: Map<cid, ws> }
const rooms = new Map();
let nextId = 1;
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('error', () => {}); // 포트 충돌은 start()에서 처리
const send = (ws, m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); };

wss.on('connection', (ws, req) => {
  const q = new URL(req.url, 'http://x').searchParams;
  const code = (q.get('room') || '').toUpperCase();
  if (q.get('role') === 'host') {
    if (!code || rooms.has(code)) { send(ws, { ev: 'error', msg: 'unavailable-id' }); return ws.close(); }
    const room = { host: ws, peers: new Map() };
    rooms.set(code, room);
    send(ws, { ev: 'ready' });
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      if (m.to) { const p = room.peers.get(m.to); if (p) send(p, { ev: 'msg', data: m.data }); }
      else for (const p of room.peers.values()) send(p, { ev: 'msg', data: m.data });
    });
    ws.on('close', () => {
      rooms.delete(code);
      for (const p of room.peers.values()) { send(p, { ev: 'closed' }); p.close(); }
    });
  } else {
    const room = rooms.get(code);
    if (!room) { send(ws, { ev: 'error', msg: 'nohost' }); return ws.close(); }
    const cid = 'c' + nextId++;
    room.peers.set(cid, ws);
    send(ws, { ev: 'ready' });
    send(room.host, { ev: 'join', cid });
    ws.on('message', (raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      send(room.host, { ev: 'msg', cid, data: m.data });
    });
    ws.on('close', () => { room.peers.delete(cid); send(room.host, { ev: 'leave', cid }); });
  }
});

// 연결 유지(일부 공유기/폰에서 유휴 연결이 끊기는 것 방지)
setInterval(() => { for (const c of wss.clients) { try { c.ping(); } catch {} } }, 25000);

function lanAddresses() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) for (const a of list || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  return out;
}

// 포트가 사용 중이면 다음 번호로 자동 변경
function start(port = PORT, tries = 20) {
  return new Promise((resolve, reject) => {
    const onErr = (e) => {
      server.off('listening', onOk);
      if (e.code === 'EADDRINUSE' && tries > 0) resolve(start(port + 1, tries - 1)); else reject(e);
    };
    const onOk = () => {
      server.off('error', onErr);
      actualPort = port;
      console.log('\n수학 게임 서버가 켜졌습니다.');
      console.log(`  이 컴퓨터:   http://localhost:${port}/`);
      for (const ip of lanAddresses()) console.log(`  같은 와이파이: http://${ip}:${port}/`);
      console.log('\n폰에서는 "같은 와이파이" 주소로 접속하거나, 방을 만든 뒤 나오는 QR을 찍으면 됩니다.\n');
      resolve(port);
    };
    server.once('error', onErr);
    server.once('listening', onOk);
    server.listen(port, '0.0.0.0');
  });
}

module.exports = { start, lanAddresses, setRoot, getRoot: () => ROOT };
if (require.main === module) start().catch((e) => { console.error(e); process.exit(1); });
