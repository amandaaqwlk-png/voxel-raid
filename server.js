// Servidor de salas x1 para o Voxel Raid.
// Serve o jogo (public/index.html) e repassa mensagens entre os 2 jogadores de cada sala.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const INDEX = path.join(__dirname, 'index.html');
const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // sem I e O
const rooms = new Map(); // código -> { host, guest }

const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200); return res.end('ok'); }
  fs.readFile(INDEX, (err, data) => {
    if (err) { res.writeHead(500); return res.end('index.html não encontrado'); }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server, maxPayload: 4096 });

const send = (ws, o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
const novoCodigo = () => {
  for (let i = 0; i < 200; i++) {
    let c = '';
    for (let j = 0; j < 4; j++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
};

function sair(ws) {
  const code = ws.room;
  if (!code) return;
  ws.room = null;
  const r = rooms.get(code);
  if (!r) return;
  const outro = r.host === ws ? r.guest : r.host;
  rooms.delete(code);
  if (outro) { outro.room = null; send(outro, { t: 'left' }); }
}

wss.on('connection', (ws) => {
  ws.alive = true;
  ws.room = null;
  ws.msgs = 0; ws.t0 = Date.now();
  ws.on('pong', () => { ws.alive = true; });

  ws.on('message', (raw) => {
    // limite simples contra spam: 60 mensagens/s
    const now = Date.now();
    if (now - ws.t0 > 1000) { ws.t0 = now; ws.msgs = 0; }
    if (++ws.msgs > 60) return;

    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'ping') return;

    if (m.t === 'create') {
      if (ws.room) return;
      const code = novoCodigo();
      if (!code) return send(ws, { t: 'err', m: 'Servidor cheio, tente mais tarde.' });
      rooms.set(code, { host: ws, guest: null });
      ws.room = code;
      return send(ws, { t: 'created', code });
    }

    if (m.t === 'join') {
      if (ws.room) return;
      const code = String(m.code || '').toUpperCase().trim();
      const r = rooms.get(code);
      if (!r) return send(ws, { t: 'err', m: 'Sala não encontrada. Confira o código.' });
      if (r.guest) return send(ws, { t: 'err', m: 'Essa sala já está cheia.' });
      r.guest = ws; ws.room = code;
      send(r.host, { t: 'joined' });
      return send(ws, { t: 'joined' });
    }

    // mensagens do jogo: repassa ao outro jogador da sala
    const r = rooms.get(ws.room);
    if (!r || !r.guest) return;
    const outro = r.host === ws ? r.guest : r.host;
    if (outro.readyState === 1) outro.send(raw.toString());
  });

  ws.on('close', () => sair(ws));
  ws.on('error', () => {});
});

// derruba conexões mortas (também mantém o proxy da hospedagem ativo)
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 25000);

server.listen(PORT, () => console.log('Voxel Raid online na porta ' + PORT));
