const $ = i => document.getElementById(i), esc = s => String(s).replace(/[<>&]/g, '');
let save = Object.assign({ level: 1, name: 'Soldier', blood: true }, JSON.parse(localStorage.getItem('fz') || '{}'));
const store = () => localStorage.setItem('fz', JSON.stringify(save));
const RK = [[90,'Colonel'],[70,'Major'],[50,'Captain'],[30,'Lieutenant'],[20,'Sergeant'],[10,'Corporal'],[0,'Private']];
const rank = l => RK.find(r => l >= r[0])[1];

let cfg, sim, sock, myId, snap, placed, running, locked, scene, camera, renderer, clock, gun, flash, inited;
let meshes = {}, parts = [], ammo = 30, reload = false, nextShot = 0, yaw = 0, pitch = 0, mouse = false, kick = 0, lastSend = 0, ac;
const me = { x: 0, y: 0, z: 0, vy: 0 }, keys = {};

function menu() {
  const ok = save.level >= 30;
  $('lvl').textContent = `LEVEL ${save.level} - ${rank(save.level).toUpperCase()}`;
  $('ranked').disabled = !ok; $('ranked').checked = false;
  $('rlabel').textContent = ok ? 'Ranked (tougher bots, first to 20)' : 'Ranked unlocks at level 30';
  $('name').value = save.name; $('blood').checked = save.blood;
}
menu();
$('solo').onclick = () => start(false);
$('online').onclick = () => start(true);
$('resume').onclick = () => renderer.domElement.requestPointerLock();
$('quit').onclick = () => location.reload();

function start(online) {
  if (online && typeof io === 'undefined') return alert('Online play needs the Node server running (npm start). Solo vs bots works anywhere.');
  save.name = ($('name').value || 'Soldier').slice(0, 14); save.blood = $('blood').checked; store();
  cfg = { online, ranked: $('ranked').checked && save.level >= 30, bots: online ? $('bots').checked : true };
  init();
  if (online) {
    sock = io();
    sock.on('connect', () => sock.emit('join', { name: save.name, ranked: cfg.ranked, bots: cfg.bots }));
    sock.on('joined', d => { myId = d.id; go(); });
    sock.on('snap', onSnap);
    sock.on('full', () => { alert('That room is full.'); location.reload(); });
  } else {
    sim = new Sim({ bots: cfg.ranked ? 7 : 5, ranked: cfg.ranked }); myId = 'me'; sim.add(myId, save.name); go();
  }
}
function go() {
  $('menu').style.display = 'none'; $('hud').style.display = 'block';
  $('pause').style.display = 'flex'; $('ptitle').textContent = 'READY'; running = true;
}

function noise(base, cols, n, rep, sz) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < n; i++) {
    x.fillStyle = cols[i % cols.length]; x.beginPath();
    x.ellipse(Math.random() * 256, Math.random() * 256, 1 + Math.random() * sz, 1 + Math.random() * sz * .7, Math.random() * 3, 0, 7); x.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
}
const M = (c, r, m, map) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m || 0, map });

function soldier() {
  const camo = noise('#4b5232', ['#2f3a22', '#6a6a45', '#3b3326', '#59603a'], 70, 1, 22);
  const mc = M(0xffffff, .95, 0, camo), vest = M(0x2a2e22, .8), skin = M(0xc58c6b, .7), boot = M(0x111111, .6), helm = M(0x3d4530, .55), gm = M(0x151515, .4, .7);
  const g = new THREE.Group(); g.rotation.order = 'YXZ';
  const b = (w, h, d, m, x, y, z, rx) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
  for (const s of [-1, 1]) { b(.2, .85, .25, mc, s * .14, .5, 0); b(.22, .15, .32, boot, s * .14, .08, -.03); b(.12, .5, .12, mc, s * .34, 1.3, -.12, -1.2); }
  b(.52, .6, .3, mc, 0, 1.22, 0); b(.57, .42, .35, vest, 0, 1.25, 0); b(.42, .12, .08, vest, 0, 1.08, -.2);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(.12, 12, 10), skin); hd.position.y = 1.65; hd.castShadow = true; g.add(hd);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 8, 0, 6.3, 0, 1.75), helm); hm.position.y = 1.68; hm.castShadow = true; g.add(hm);
  b(.07, .1, .85, gm, .04, 1.25, -.5); b(.06, .16, .25, gm, .04, 1.2, -.05);
  return g;
}

function init() {
  if (inited) return; inited = true;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x8a7466); scene.fog = new THREE.Fog(0x8a7466, 15, 110);
  camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, .05, 200); camera.rotation.order = 'YXZ'; scene.add(camera);
  renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  document.body.prepend(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xc9b09a, 0x2a2a22, .7));
  const sun = new THREE.DirectionalLight(0xffb77a, 1.3); sun.position.set(-40, 50, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -65, right: 65, top: 65, bottom: -65, far: 160 }); scene.add(sun);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), M(0xffffff, 1, 0, noise('#5b5444', ['#4a4435', '#6d664f', '#3d382c'], 900, 14, 4)));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const conc = M(0xffffff, .95, 0, noise('#7a7a72', ['#66665f', '#8b8b82', '#55554e'], 400, 2, 6));
  for (const [cx, cz, w, d] of Sim.BOX) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, Sim.H, d), conc); m.position.set(cx, Sim.H / 2, cz); m.castShadow = m.receiveShadow = true; scene.add(m); }
  const wm = M(0x34342d, 1);
  for (const [x, z, w, d] of [[0, -50.5, 102, 1], [0, 50.5, 102, 1], [-50.5, 0, 1, 102], [50.5, 0, 1, 102]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 6, d), wm); m.position.set(x, 3, z); scene.add(m); }
  gun = new THREE.Group(); gun.position.set(.22, -.22, -.45);
  const gb = (w, h, d, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), M(0x1a1a1a, .4, .7)); m.position.set(x, y, z); gun.add(m); };
  gb(.06, .09, .55, 0, 0, 0); gb(.03, .03, .3, 0, .01, -.4); gb(.05, .16, .08, 0, -.12, .05); gb(.05, .1, .2, 0, -.02, .35);
  camera.add(gun);
  flash = new THREE.PointLight(0xffaa55, 0, 10); flash.position.set(.2, -.15, -1); camera.add(flash);
  clock = new THREE.Clock();
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  addEventListener('keydown', e => { keys[e.code] = 1; if (e.code === 'KeyR') doReload(); });
  addEventListener('keyup', e => keys[e.code] = 0);
  addEventListener('mousedown', e => { if (e.button === 0) mouse = true; });
  addEventListener('mouseup', () => mouse = false);
  addEventListener('mousemove', e => { if (!locked) return; yaw -= e.movementX * .0022; pitch = Math.max(-1.45, Math.min(1.45, pitch - e.movementY * .0022)); });
  document.addEventListener('pointerlockchange', () => {
    locked = !!document.pointerLockElement;
    if (running) { $('pause').style.display = locked ? 'none' : 'flex'; $('ptitle').textContent = 'PAUSED'; }
  });
  loop();
}

function snd(v) {
  if (v < .02) return;
  try {
    ac = ac || new AudioContext(); const b = ac.createBuffer(1, 5000, 44100), d = b.getChannelData(0);
    for (let i = 0; i < 5000; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / 5000, 3);
    const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(ac.destination); s.start();
  } catch (e) {}
}
const pg = new THREE.BoxGeometry(.05, .05, .05), bm = new THREE.MeshBasicMaterial({ color: 0x7a0000 }), sm = new THREE.MeshBasicMaterial({ color: 0xffcc66 });
function spark(x, y, z) {
  const m = new THREE.Mesh(pg, save.blood ? bm : sm); m.position.set(x, y, z); scene.add(m);
  parts.push({ m, v: new THREE.Vector3((Math.random() - .5) * 4, Math.random() * 3, (Math.random() - .5) * 4), l: .6 });
}
function msg(t, ms) { $('msg').textContent = t; setTimeout(() => { if ($('msg').textContent === t) $('msg').textContent = ''; }, ms); }

function ev(e) {
  if (e.t === 'shot') snd(.5 * Math.max(0, 1 - Math.hypot(e.x - me.x, e.z - me.z) / 70));
  else if (e.t === 'hit') {
    for (let i = 0; i < (save.blood ? 10 : 5); i++) spark(e.x, e.y, e.z);
    if (e.v == myId) { const d = $('dmg'); d.className = save.blood ? 'b' : 'w'; d.style.opacity = .8; setTimeout(() => d.style.opacity = 0, 120); }
    if (e.by == myId) { $('cross').classList.add('hit'); setTimeout(() => $('cross').classList.remove('hit'), 120); }
  } else if (e.t === 'kill') {
    const f = document.createElement('div'); f.textContent = `${e.bn}  >  ${e.vn}`; $('feed').append(f); setTimeout(() => f.remove(), 5000);
  } else if (e.t === 'resp' && e.id == myId) { Object.assign(me, { x: e.x, z: e.z, y: 0, vy: 0 }); ammo = 30; reload = false; placed = true; }
  else if (e.t === 'end') {
    if (e.w == myId) { save.level += 2; store(); msg(`VICTORY!  +2 LEVELS  -  LEVEL ${save.level}`, 8000); }
    else msg(`DEFEAT - ${esc(e.n)} WINS`, 8000);
  } else if (e.t === 'reset') ammo = 30;
}

function onSnap(s) {
  snap = s; s.ev.forEach(ev);
  const m = s.p.find(a => a[0] == myId);
  if (m && !placed) { me.x = m[2]; me.z = m[4]; placed = true; }
  const seen = {};
  for (const a of s.p) {
    if (a[0] == myId) continue; seen[a[0]] = 1;
    let o = meshes[a[0]]; if (!o) { o = meshes[a[0]] = soldier(); o.position.set(a[2], a[3], a[4]); scene.add(o); }
    const dead = a[6] <= 0, k = dead ? 1 : .4;
    o.position.x += (a[2] - o.position.x) * k; o.position.z += (a[4] - o.position.z) * k; o.position.y = dead ? .15 : a[3];
    o.rotation.y = a[5]; o.rotation.x = dead ? -Math.PI / 2 : 0;
  }
  for (const id in meshes) if (!seen[id]) { scene.remove(meshes[id]); delete meshes[id]; }
  if (m) { $('hpv').textContent = Math.max(0, m[6]); $('hpb').style.width = Math.max(0, m[6]) + '%'; $('dead').style.display = m[6] <= 0 ? 'block' : 'none'; }
  $('ammo').textContent = reload ? 'RELOAD' : ammo + ' / 30';
  $('sb').innerHTML = `<div>FIRST TO ${s.lim}</div>` + [...s.p].sort((a, b) => b[7] - a[7]).slice(0, 6).map(a => `<div ${a[0] == myId ? 'class=me' : ''}>${esc(a[1])}<i>${a[7]}</i></div>`).join('');
}

function doReload() { if (reload || ammo === 30) return; reload = true; setTimeout(() => { ammo = 30; reload = false; }, 1800); }
function fire(now) {
  ammo--; nextShot = now + 100;
  const d = new THREE.Vector3(); camera.getWorldDirection(d);
  d.x += (Math.random() - .5) * .012; d.y += (Math.random() - .5) * .012; d.z += (Math.random() - .5) * .012; d.normalize();
  const o = [camera.position.x, camera.position.y, camera.position.z], dir = [d.x, d.y, d.z];
  cfg.online ? sock.emit('sh', { o, d: dir }) : sim.shoot(myId, o, dir, 20);
  flash.intensity = 3; kick = .06; pitch += .006;
  if (ammo <= 0) doReload();
}

function update(dt, now) {
  const m = snap && snap.p.find(a => a[0] == myId), alive = placed && locked && m && m[6] > 0;
  if (alive) {
    const f = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), l = Math.hypot(f, r) || 1, sp = keys.ShiftLeft ? 8.5 : 5.5;
    me.x += (-Math.sin(yaw) * f + Math.cos(yaw) * r) / l * sp * dt; me.z += (-Math.cos(yaw) * f - Math.sin(yaw) * r) / l * sp * dt;
    if (keys.Space && me.y === 0) me.vy = 6.5;
    me.vy -= 18 * dt; me.y = Math.max(0, me.y + me.vy * dt); if (me.y === 0) me.vy = 0;
    Sim.push(me);
    if (mouse && ammo > 0 && !reload && now > nextShot) fire(now);
    const st = { x: me.x, y: me.y, z: me.z, ry: yaw };
    if (cfg.online) { if (now - lastSend > 50) { sock.emit('st', st); lastSend = now; } } else sim.setState(myId, st);
  }
  camera.position.set(me.x, me.y + (m && m[6] <= 0 ? .4 : 1.65), me.z); camera.rotation.set(pitch, yaw, 0);
  flash.intensity *= .6; kick *= .85; gun.position.z = -.45 + kick;
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.v.y -= 9 * dt; p.m.position.addScaledVector(p.v, dt);
    if ((p.l -= dt) <= 0) { scene.remove(p.m); parts.splice(i, 1); }
  }
}

function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(.05, clock.getDelta()), now = performance.now();
  if (running) { if (!cfg.online) { sim.tick(dt); onSnap(sim.snapshot()); } if (snap) update(dt, now); }
  renderer.render(scene, camera);
}
