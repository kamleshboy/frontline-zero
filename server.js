const express = require('express'), http = require('http'), { Server } = require('socket.io');
const Sim = require('./public/sim.js');
const app = express(); app.use(express.static('public'));
const srv = http.createServer(app), io = new Server(srv);
const rooms = {};
const ok3 = a => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);

io.on('connection', s => {
  s.on('join', ({ name, ranked, bots }) => {
    const key = (ranked ? 'R' : 'Q') + (bots ? 'B' : 'P');
    const r = rooms[key] || (rooms[key] = { sim: new Sim({ ranked: !!ranked, bots: bots ? (ranked ? 7 : 5) : 0 }) });
    if (r.sim.humans() >= 8) return s.emit('full');
    s.join(key); s.key = key;
    r.sim.add(s.id, String(name || 'Soldier').slice(0, 14), false);
    s.emit('joined', { id: s.id });
  });
  s.on('st', d => { const r = rooms[s.key]; if (r && d) r.sim.setState(s.id, d); });
  s.on('sh', d => { const r = rooms[s.key]; if (r && d && ok3(d.o) && ok3(d.d)) r.sim.shoot(s.id, d.o, d.d, 20); });
  s.on('disconnect', () => {
    const r = rooms[s.key]; if (!r) return;
    r.sim.remove(s.id);
    if (!r.sim.humans()) delete rooms[s.key];
  });
});

let n = 0;
setInterval(() => {
  n++;
  for (const k in rooms) {
    const sim = rooms[k].sim; sim.tick(1 / 30);
    if (n % 2 === 0) io.to(k).emit('snap', sim.snapshot());
  }
}, 1000 / 30);

srv.listen(process.env.PORT || 3000, () => console.log('Frontline Zero running on port ' + (process.env.PORT || 3000)));
