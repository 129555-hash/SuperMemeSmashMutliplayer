const WebSocket = require('ws');
const port = process.env.PORT ? Number(process.env.PORT) : 8080;
const wss = new WebSocket.Server({ port });
const rooms = new Map();

function broadcast(room, data, exclude) {
  const set = rooms.get(room); if (!set) return;
  for (const ws of set) if (ws !== exclude && ws.readyState === WebSocket.OPEN) ws.send(data);
}

wss.on('connection', (ws) => {
  ws.room = null;
  ws.on('message', (msg) => {
    let d; try { d = JSON.parse(msg); } catch { return; }
    if (d.t === 'join') {
      ws.room = d.room;
      if (!rooms.has(ws.room)) rooms.set(ws.room, new Set());
      rooms.get(ws.room).add(ws);
      broadcast(ws.room, JSON.stringify({ t: 'ready' }), null);
      ws.send(JSON.stringify({ t: 'joined' }));
    } else if (ws.room) {
      broadcast(ws.room, JSON.stringify(d), ws);
    }
  });
  ws.on('close', () => {
    if (ws.room && rooms.has(ws.room)) {
      rooms.get(ws.room).delete(ws);
      if (rooms.get(ws.room).size === 0) rooms.delete(ws.room);
    }
  });
});

console.log('WS relay listening on port', port);
