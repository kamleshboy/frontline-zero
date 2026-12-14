// Shared simulation: runs on the server (online) or in the browser (vs bots offline).
(function (g) {
  const H = 3, R = 50;
  // crates / ruined walls: [centerX, centerZ, width, depth]
  const BOX = [[-10,-10,5,5],[12,5,7,4],[-22,14,4,9],[18,-20,9,4],[0,1,4,4],[-28,-24,6,6],[26,24,5,7],[6,24,8,3],[-8,-34,3,7],[34,-4,3,10],[-36,8,6,3]];
  const NAMES = ['Ghost','Viper','Raven','Anvil','Hawk','Cobra','Reaper','Titan','Wolf','Specter'];

  function ray(o, d, mx) {
    let best = mx;
    for (const [cx, cz, w, dd] of BOX) {
      const mn = [cx - w / 2, 0, cz - dd / 2], mxx = [cx + w / 2, H, cz + dd / 2];
      let t0 = 0, t1 = best, ok = true;
      for (let i = 0; i < 3; i++) {
        if (Math.abs(d[i]) < 1e-8) { if (o[i] < mn[i] || o[i] > mxx[i]) { ok = false; break; } continue; }
        let a = (mn[i] - o[i]) / d[i], b = (mxx[i] - o[i]) / d[i];
        if (a > b) [a, b] = [b, a];
        t0 = Math.max(t0, a); t1 = Math.min(t1, b);
        if (t0 > t1) { ok = false; break; }
      }
      if (ok && t0 < best) best = t0;
    }
    return best;
  }

  function push(p) {
    const r = 0.4;
    p.x = Math.max(-R + .5, Math.min(R - .5, p.x)); p.z = Math.max(-R + .5, Math.min(R - .5, p.z));
    for (const [cx, cz, w, d] of BOX) {
      if (p.y >= H) continue;
      const l = p.x - (cx - w / 2 - r), rr = (cx + w / 2 + r) - p.x, f = p.z - (cz - d / 2 - r), b = (cz + d / 2 + r) - p.z;
      if (l > 0 && rr > 0 && f > 0 && b > 0) {
        const m = Math.min(l, rr, f, b);
        if (m === l) p.x -= l; else if (m === rr) p.x += rr; else if (m === f) p.z -= f; else p.z += b;
      }
    }
  }

  function Sim(o) {
    this.p = {}; this.ev = []; this.t = 0; this.over = false; this.rs = 0;
    this.ranked = !!o.ranked; this.lim = this.ranked ? 20 : 10;
    for (let i = 0; i < (o.bots || 0); i++) this.add('bot' + i, NAMES[i % NAMES.length], true);
  }
  const S = Sim.prototype;
  S.humans = function () { return Object.values(this.p).filter(a => !a.bot).length; };
  S.add = function (id, name, bot) {
    this.p[id] = { id, name, bot, x: 0, y: 0, z: 0, ry: 0, hp: 100, kills: 0, deaths: 0, nf: 0, rt: 0, ph: Math.random() * 6 };
    this.respawn(this.p[id]);
  };
  S.remove = function (id) { delete this.p[id]; };
  S.setState = function (id, s) {
    const a = this.p[id];
    if (a && a.hp > 0 && [s.x, s.y, s.z, s.ry].every(Number.isFinite)) { a.x = s.x; a.y = s.y; a.z = s.z; a.ry = s.ry; push(a); }
  };
  S.respawn = function (a) {
    let best = null, bd = -1;
    for (let i = 0; i < 12; i++) {
      const c = { x: (Math.random() - .5) * 90, y: 0, z: (Math.random() - .5) * 90 }, ox = c.x, oz = c.z; push(c);
      if (Math.hypot(c.x - ox, c.z - oz) > .01) continue;
      let md = 1e9; for (const q of Object.values(this.p)) if (q !== a && q.hp > 0) md = Math.min(md, Math.hypot(q.x - c.x, q.z - c.z));
      if (md > bd) { bd = md; best = c; }
    }
    best = best || { x: 40, z: 40 };
    a.hp = 100; a.x = best.x; a.z = best.z; a.y = 0;
    this.ev.push({ t: 'resp', id: a.id, x: a.x, z: a.z });
  };
  S.shoot = function (id, o, d, dmg) {
    const a = this.p[id];
    if (!a || a.hp <= 0 || this.over || this.t < a.nf) return;
    a.nf = this.t + 0.08;
    const n = Math.hypot(d[0], d[1], d[2]) || 1; d = [d[0] / n, d[1] / n, d[2] / n];
    this.ev.push({ t: 'shot', id, x: o[0], z: o[2] });
    let bt = 120, bq = null, hd = false;
    for (const q of Object.values(this.p)) {
      if (q === a || q.hp <= 0) continue;
      for (const [cy, r, h] of [[1.65, .22, 1], [1.2, .42, 0], [.5, .4, 0]]) {
        const x = q.x - o[0], y = q.y + cy - o[1], z = q.z - o[2], t = x * d[0] + y * d[1] + z * d[2];
        if (t < 0 || t >= bt) continue;
        if (x * x + y * y + z * z - t * t < r * r) { bt = t; bq = q; hd = !!h; }
      }
    }
    if (!bq || ray(o, d, bt) < bt) return;
    bq.hp -= dmg * (hd ? 2.5 : 1);
    this.ev.push({ t: 'hit', v: bq.id, by: id, x: o[0] + d[0] * bt, y: o[1] + d[1] * bt, z: o[2] + d[2] * bt });
    if (bq.hp <= 0) {
      a.kills++; bq.deaths++; bq.rt = 3;
      this.ev.push({ t: 'kill', bn: a.name, vn: bq.name });
    }
  };
  S.bot = function (a, dt) {
    if (a.hp <= 0 || this.over) return;
    let q = null, bd = 1e9;
    for (const o of Object.values(this.p)) { if (o === a || o.hp <= 0) continue; const d = Math.hypot(o.x - a.x, o.z - a.z); if (d < bd) { bd = d; q = o; } }
    if (!q) return;
    const want = Math.atan2(-(q.x - a.x), -(q.z - a.z));
    let da = want - a.ry; da = Math.atan2(Math.sin(da), Math.cos(da));
    a.ry += da * Math.min(1, dt * (this.ranked ? 8 : 5));
    const mv = bd > 12 ? 1 : bd < 6 ? -.5 : 0, st = Math.sin(this.t * .8 + a.ph), sp = this.ranked ? 4.5 : 3.5;
    a.x += (-Math.sin(a.ry) * mv + Math.cos(a.ry) * st * .8) * sp * dt;
    a.z += (-Math.cos(a.ry) * mv - Math.sin(a.ry) * st * .8) * sp * dt;
    push(a);
    if (this.t > a.nf && bd < 45) {
      const o = [a.x, 1.6, a.z], v = [q.x - a.x, q.y + 1.2 - 1.6, q.z - a.z], L = Math.hypot(...v), u = v.map(c => c / L);
      if (ray(o, u, L) >= L) {
        const sp2 = (this.ranked ? .03 : .07) * L;
        this.shoot(a.id, o, v.map(c => c + (Math.random() - .5) * sp2), this.ranked ? 14 : 9);
      }
      a.nf = this.t + (this.ranked ? .18 : .3) + Math.random() * .2;
    }
  };
  S.tick = function (dt) {
    this.t += dt;
    const all = Object.values(this.p);
    for (const a of all) {
      if (a.bot) this.bot(a, dt);
      if (a.hp <= 0 && !this.over && (a.rt -= dt) <= 0) this.respawn(a);
    }
    if (!this.over) {
      const w = all.find(a => a.kills >= this.lim);
      if (w) { this.over = true; this.rs = 8; this.ev.push({ t: 'end', w: w.id, n: w.name }); }
    } else if ((this.rs -= dt) <= 0) {
      this.over = false;
      for (const a of all) { a.kills = a.deaths = 0; this.respawn(a); }
      this.ev.push({ t: 'reset' });
    }
  };
  S.snapshot = function () {
    const f = v => +v.toFixed(2);
    return { lim: this.lim, ev: this.ev.splice(0), p: Object.values(this.p).map(a => [a.id, a.name, f(a.x), f(a.y), f(a.z), f(a.ry), Math.round(a.hp), a.kills, a.deaths]) };
  };
  Sim.push = push; Sim.BOX = BOX; Sim.H = H; Sim.R = R;
  if (typeof module !== 'undefined') module.exports = Sim; else g.Sim = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
