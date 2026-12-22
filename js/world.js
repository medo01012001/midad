/* عقل العالم المشترك (عند صاحب العالم) + مرآته عند الباقين. بلا رسم ولا شبكة، ليُختبر وحده */
(function (root) {
const node = typeof module !== 'undefined', Sim = node ? require('./sim.js') : root.Sim, { ARENAS, GAMES } = node ? require('./arenas.js') : root, { WORDS } = node ? require('./words.js') : root;
const r2 = v => Math.round(v * 100) / 100, num = v => typeof v === 'number' && isFinite(v);
const cleanName = s => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 14) || 'ضيف';
const okAv = a => typeof a === 'string' && a.length < 70000 && /^data:image\/(png|webp);base64,[A-Za-z0-9+/=]+$/.test(a) ? a : null;
const KEYS = ['id', 'kind', 'mat', 'w', 'h', 'r', 'poly', 'closed', 'fixed', 'user', 'owner', 'word', 'gate', 'heavy', 'seesaw', 'def', 'fuse', 'on'];

function describe(o) {
  const d = {}, p = o.body.getPosition(); for (const k of KEYS) if (o[k] !== undefined && !(o[k] && o[k].isPlayer)) d[k] = o[k];
  for (const k of ['pts', 'raw', 'ring']) if (o[k]) d[k] = o[k].map(q => [r2(q[0]), r2(q[1])]);
  if (o.trap) d.trap = 1; if (o.burn) d.burn = 1; d.x = r2(p.x); d.y = r2(p.y); d.a = r2(o.body.getAngle()); return d;
}

class World {
  // out: { all(d), one(pid,d), snap(buf) } — events: أحداث محليّة للرسم
  constructor(out) { this.out = out; this.pl = new Map(); this.game = null; this.phase = 'free'; this.left = 0; this.cups = {}; this.nSnap = 0; this.onLoad = null; this.acc = 0; this.last = new Map(); this.back = []; this.load('plaza'); }
  load(key) {
    this.key = key; this.sim = new Sim({ ...ARENAS[key], ink: ARENAS[key].ink }); this.sim.onReach = p => this.reach(p); this.last.clear(); this.back = [];
    for (const q of this.pl.values()) this.enter(q); this.loaded = true; if (this.onLoad) this.onLoad();
    this.out.all({ t: 'arena', key, n: (this.serial = (this.serial || 0) + 1) }); this.sendObjs(null); this.sim.events.length = 0;
  }
  spot(q) { const L = this.sim.L, n = [...this.pl.keys()].indexOf(q.pid), m = Math.max(1, this.pl.size - 1); if (this.key === 'ball') return [q.team ? 21 + n % 3 * 1.2 : 7 - n % 3 * 1.2, 0]; return [L.start[0] + (L.start[0] > L.w * .4 ? (n / m - .5) * L.spread * 2 : n % 6 / 6 * L.spread), L.start[1]]; }
  enter(q) { q.out = q.done = false; q.score = 0; const [x, y] = this.spot(q); q.p = this.sim.addPlayer(q.pid, x, y); q.p.av = q.av; q.p.name = q.name; q.p.team = q.team; q.p.safe = this.key === 'rain' ? 4 : 2; }
  sendObjs(pid) { const l = this.sim.objs.map(describe), send = d => pid === null ? this.out.all(d) : this.out.one(pid, d); for (let i = 0; i < l.length; i += 30) send({ t: 'objs', l: l.slice(i, i + 30) }); send({ t: 'ropes', l: this.sim.ropes.map(r => [r.a, r.obj.id]) }); send({ t: 'go' }); }
  card(q) { return { pid: q.pid, cid: q.cid, name: q.name, av: q.av, team: q.team }; }
  join(cid, name, av) {
    let pid = 1; while (this.pl.has(pid)) pid++; if (this.pl.size >= 16) return null;
    const q = { pid, cid, name: cleanName(name), av: okAv(av), team: [...this.pl.values()].filter(z => z.team).length * 2 < this.pl.size ? 1 : 0, inp: { dir: 0, j: 0, s: 0, jn: 0, sn: 0 }, score: 0 };
    this.out.all({ t: 'join', p: this.card(q) }); this.pl.set(pid, q); this.enter(q);
    if (this.phase === 'play' && this.game === 'rain') { q.out = true; this.sim.die('late', q.p); }
    this.out.one(pid, { t: 'you', pid }); for (const z of this.pl.values()) this.out.one(pid, { t: 'join', p: this.card(z) });
    this.out.one(pid, { t: 'arena', key: this.key, n: this.serial }); this.sendObjs(pid); this.state(); return q;
  }
  leave(pid) { const q = this.pl.get(pid); if (!q) return; this.sim.dropPlayer(q.p); this.pl.delete(pid); this.out.all({ t: 'left', pid }); this.state(); }
  state(extra) { const d = { t: 'gs', phase: this.phase, g: this.game, left: Math.ceil(this.left), rows: [...this.pl.values()].map(q => [q.pid, Math.floor(q.score), q.team, q.out ? 1 : 0, q.done ? 1 : 0, this.cups[q.pid] || 0]), goals: this.goals, ...extra }; this.gs = d; this.out.all(d); if (this.onState) this.onState(d); }

  /* ---------- أوامر اللاعبين ---------- */
  input(pid, a) { const q = this.pl.get(pid); if (!q || !q.p) return; const [dir, jn, sn, gx, gy, tx] = a; q.p.key = dir > .3 ? 1 : dir < -.3 ? -1 : 0; if (jn !== q.inp.jn) { q.inp.jn = jn; this.sim.jump(q.p); } if (sn !== q.inp.sn) { q.inp.sn = sn; this.sim.shove(q.p); } if (q.p.grabbed && num(gx) && num(gy)) this.sim.moveGrab(gx, gy, q.p); if (num(tx) && tx !== q.inp.tx) q.p.target = Math.max(.6, Math.min(this.sim.L.w - .6, tx)); if (num(tx)) q.inp.tx = tx; }
  command(pid, d) {
    const q = this.pl.get(pid); if (!q || !d) return {}; const p = q.p, S = this.sim; let r = {};
    if (d.t === 'word') { const w = WORDS.find(w => w.kind === d.k); if (w && num(d.x) && num(d.y)) { r = S.word(w, d.x, d.y, p); if (r.ok) this.limit(q, r.o); } }
    else if (d.t === 'draw') { if (Array.isArray(d.p) && d.p.length > 1 && d.p.length < 400 && d.p.every(z => Array.isArray(z) && num(z[0]) && num(z[1]))) { r = S.draw(d.p, p); if (r.ok) this.limit(q, r.o); } }
    else if (d.t === 'grab' && num(d.x) && num(d.y)) r = S.grab(d.x, d.y, p) || {};
    else if (d.t === 'rel') S.release(p);
    else if (d.t === 'erase' && num(d.x) && num(d.y)) r = S.erase(d.x, d.y, p);
    else if (d.t === 'say') { const s = String(d.s || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60); if (s && S.t - (q.said || -9) > .5) { q.said = S.t; this.fan({ t: 'say', pid, s }); } }
    else if (d.t === 'emo' && num(d.e)) { if (S.t - (q.emo || -9) > .4) { q.emo = S.t; this.fan({ t: 'emo', pid, e: d.e | 0 }); this.highFive(q, d.e | 0); } }
    else if (d.t === 'start') this.start(d.g, q);
    else if (d.t === 'stop' && this.phase !== 'free' && (pid === this.hostPid || pid === this.starter)) this.home();
    if (r.msg) { if (pid === this.hostPid) this.onTip && this.onTip(r.msg); else this.out.one(pid, { t: 'tip', s: r.msg }); } return r;
  }
  fan(d) { this.out.all(d); this.onFan && this.onFan(d); }
  highFive(q, e) { if (e !== 0) return; const a = q.p.body.getPosition(); for (const z of this.pl.values()) if (z !== q && this.sim.t - (z.five || -9) < 2.5) { const b = z.p.body.getPosition(); if (Math.hypot(a.x - b.x, a.y - b.y) < 2.2) { this.sim.emit('five', { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + .4 }); z.five = -9; return; } } q.five = this.sim.t; }
  limit(q, o) { if (o) o.life = Math.min(o.life, 100); const own = this.sim.objs.filter(z => z.user && z.owner === q.pid); if (own.length > 7) this.sim.remove(own[0], 'erase'); }

  /* ---------- الألعاب ---------- */
  start(g, q) { const G = GAMES[g]; if (!G || this.phase !== 'free') return; if (this.pl.size < G.min) { const s = `هذه اللعبة تحتاج ${G.min} لاعبين على الأقلّ`; q.pid === this.hostPid ? this.onTip && this.onTip(s) : this.out.one(q.pid, { t: 'tip', s }); return; } this.game = g; this.starter = q.pid; this.phase = 'count'; this.left = 5; this.stage = 0; this.state({ by: q.name }); }
  begin() { const G = GAMES[this.game]; if (this.game === 'ball') { let n = 0; for (const q of this.pl.values()) q.team = n++ % 2; } this.goals = [0, 0]; this.finish = []; this.phase = 'play'; if (!this.stage) this.left = G.time; this.load(G.arenas[this.stage]); this.state(); }
  end(text, winners) { if (this.phase !== 'play') return; for (const q of winners) this.cups[q.pid] = (this.cups[q.pid] || 0) + 1; this.phase = 'end'; this.left = 6; this.state({ text, win: winners.map(q => q.pid) }); this.sim.emit('party', {}); }
  home() { this.phase = 'free'; this.game = null; this.goals = null; this.left = 0; this.load('plaza'); this.state(); }
  reach(p) { const q = this.pl.get(p.id); if (!q || q.done || this.phase !== 'play') return; if (this.game === 'race') { q.done = true; this.finish.push(q); q.score = this.finish.length; this.sim.emit('spark', { x: p.body.getPosition().x, y: 2 }); this.state(); } }
  rules(dt) {
    const S = this.sim, all = [...this.pl.values()], q0 = S.L;
    if (this.phase !== 'free') { const c = Math.ceil(this.left); this.left -= dt; if (Math.ceil(this.left) !== c) this.state(this.phase === 'end' ? { text: this.gs.text, win: this.gs.win } : this.phase === 'count' ? { by: this.gs.by } : {}); }
    if (this.phase === 'count' && this.left <= 0) return this.begin();
    if (this.phase === 'end') { if (this.left <= 0) this.home(); return; }
    for (const q of all) { const p = q.p; p.inkUsed = Math.max(0, p.inkUsed - (this.key === 'rain' ? 0 : 4) * dt); if (p.dead && !q.out && (p.deadT -= dt) <= 0) { S.place(p, ...(q.cp || this.spot(q))); p.safe = S.t + 1.5; } if (q0.cp && !p.dead) { const x = p.body.getPosition().x; for (const c of q0.cp) if (x > c && (!q.cp || q.cp[0] < c)) q.cp = [c, this.floor(c)]; } else if (!q0.cp) q.cp = null; }
    if (this.phase !== 'play') return;
    if (this.game === 'coop') {
      const g = q0.goal; if (all.length && all.every(q => { const c = q.p.body.getPosition(); q.done = !q.p.dead && Math.hypot(c.x - g[0], c.y - .8 - g[1]) < 2.4; return q.done; })) { this.stage++; if (this.stage >= GAMES.coop.arenas.length) { this.stage--; this.end('أكملتم المغامرة معًا!', all); } else { S.emit('party', {}); this.begin(); } return; }
      if (this.left <= 0) this.end('انتهى الوقت. حاولوا مرّة أخرى!', []);
    }
    if (this.game === 'ball') {
      const b = S.objs.find(o => o.kind === 'ball'); if (!b) { S.preset(q0.o[0]); return; } b.noGrab = 1; const c = b.body.getPosition();
      if (c.y < 3.1 && (c.x < 1.6 || c.x > q0.w - 1.6)) { this.goals[c.x < 5 ? 1 : 0]++; S.emit('party', { x: c.x, y: 2 }); S.remove(b, 'fade'); S.preset(q0.o[0]); for (const q of all) S.place(q.p, ...this.spot(q)); this.state(); }
      const [a, z] = this.goals; if (a >= 5 || z >= 5 || this.left <= 0) this.end(a === z ? 'تعادل!' : a > z ? 'فاز الفريق الأصفر!' : 'فاز الفريق الورديّ!', a === z ? [] : all.filter(q => q.team === (a > z ? 0 : 1)));
    }
    if (this.game === 'rain') {
      const e = GAMES.rain.time - this.left; S.rains[0].every = Math.max(.1, 1.1 - e * .016); if (e > 25 && Math.random() < dt * .5) { const o = S.add('boulder', 1.5 + Math.random() * 21, 13, { r: .85 }); o.life = 4; o.preset = 1; }
      for (const q of all) if (q.p.dead && !q.out) { q.out = true; q.score = Math.floor(e); this.state(); } const alive = all.filter(q => !q.out); if (alive.length <= 1 || this.left <= 0) this.end(alive.length === 1 ? `${alive[0].name} آخر الناجين!` : alive.length ? 'نجوتم جميعًا!' : 'لم ينجُ أحد!', alive);
    }
    if (this.game === 'race' && (all.every(q => q.done) || this.left <= 0 || (this.finish.length && this.finish.length >= Math.min(3, all.length) && (this.grace = (this.grace || 20) - dt) <= 0))) { this.grace = 0; this.end(this.finish.length ? `${this.finish[0].name} في المركز الأوّل!` : 'لم يصل أحد!', this.finish.slice(0, 1)); }
    if (this.game === 'king') { const up = all.filter(q => { const c = q.p.body.getPosition(); return !q.p.dead && c.x > 9.9 && c.x < 16.1 && c.y > 3.6 && c.y < 6.5; }); if (up.length === 1) { const f = Math.floor(up[0].score); up[0].score += dt; if (Math.floor(up[0].score) !== f) this.state(); } const top = all.slice().sort((a, b) => b.score - a.score)[0]; if (top && (top.score >= 20 || this.left <= 0)) this.end(`${top.name} ملك القمّة!`, [top]); }
  }
  floor(x) { let y = -9; for (const [gx, gy, gw] of this.sim.L.g) if (x > gx && x < gx + gw && gy < 4) y = Math.max(y, gy); return y; }
  tick(dt) {                                     // يُعيد أحداث الرسم المحليّة
    this.acc = Math.min(.25, this.acc + dt); const ev = [];
    while (this.acc >= Sim.DT) {
      this.acc -= Sim.DT; const S = this.sim; S.step(); this.rules(Sim.DT); const cur = this.sim; if (cur !== S) { ev.length = 0; continue; }
      if (this.key === 'plaza') { for (const e of S.events) if (e.type === 'remove' && e.o.preset && e.o.src) this.back.push([S.t + 5, e.o.src]); this.back = this.back.filter(b => { if (S.t < b[0]) return true; S.preset(b[1]); return false; }); }
      ev.push(...S.events.splice(0));
    }
    if (ev.length) this.out.all({ t: 'ev', l: ev.map(e => this.pack(e)) });
    this.nSnap += dt; if (this.nSnap >= .045) { this.nSnap = 0; this.out.snap(this.snapshot()); } return ev;
  }
  pack(e) { const d = { type: e.type }; for (const k in e) { const v = e[k]; if (k === 'o') { if (v.isPlayer) d.pid = v.id; else if (e.type === 'add') d.d = describe(v); else d.id = v.id; } else if (k === 'p') d.pid = v.id; else if (k === 'rope') d.rid = v.obj.id; else if (typeof v !== 'object') d[k] = typeof v === 'number' ? r2(v) : v; } return d; }
  snapshot() {
    const S = this.sim, ps = [...this.pl.values()], ob = []; this.full = (this.full || 0) + 1; const full = this.full % 50 === 0;
    for (const o of S.objs) { const b = o.body; if (b.isStatic()) continue; const p = b.getPosition(), a = b.getAngle(), l = this.last.get(o.id); if (!full && l && Math.abs(l[0] - p.x) < .004 && Math.abs(l[1] - p.y) < .004 && Math.abs(l[2] - a) < .004) { if (l[3]++ > 3) continue; } else this.last.set(o.id, [p.x, p.y, a, 0]); ob.push([o.id, p.x, p.y, Math.atan2(Math.sin(a), Math.cos(a))]); }
    const buf = new ArrayBuffer(8 + ps.length * 11 + ob.length * 8), v = new DataView(buf); let k = 0; const i16 = x => { v.setInt16(k, Math.max(-32767, Math.min(32767, Math.round(x)))); k += 2; };
    v.setUint32(k, S.t * 1000); k += 4; v.setUint8(k++, this.serial & 255); v.setUint8(k++, ps.length); v.setUint16(k, ob.length); k += 2;
    for (const q of ps) { const p = q.p, c = p.body.getPosition(), w = p.body.getLinearVelocity(); v.setUint8(k++, q.pid); i16(c.x * 100); i16(c.y * 100); i16(w.x * 100); v.setInt8(k++, Math.max(-127, Math.min(127, w.y * 6))); v.setUint8(k++, (p.face > 0 ? 1 : 0) | (p.moving ? 2 : 0) | (p.air ? 4 : 0) | (p.climbing ? 8 : 0) | (p.dead ? 16 : 0) | (p.heldBy ? 32 : 0) | (q.out ? 64 : 0) | (p.safe > S.t ? 128 : 0)); v.setUint8(k++, Math.max(0, Math.min(255, S.L.ink - p.inkUsed))); v.setUint8(k++, 0); }
    for (const o of ob) { v.setUint16(k, o[0] & 65535); k += 2; i16(o[1] * 100); i16(o[2] * 100); i16(o[3] * 1000); } return buf;
  }
}

/* ---------- المرآة: تبدو للرسّام كأنّها Sim ---------- */
const lerp = (a, b, k) => a + (b - a) * k;
class Ghost {                                    // جسم له تاريخ مواضع قصير
  constructor(x, y, a = 0) { this.x = x; this.y = y; this.a = a; this.vx = this.vy = 0; this.buf = []; }
  getPosition() { return this; } getAngle() { return this.a; } getLinearVelocity() { return { x: this.vx, y: this.vy }; } isDynamic() { return true; }
  push(t, x, y, a) { const b = this.buf, l = b[b.length - 1]; if (l && t <= l.t) return; if (!l || t - l.t > 260) b.push({ t: t - 50, x: l ? l.x : x, y: l ? l.y : y, a: l ? l.a : a }); b.push({ t, x, y, a }); if (b.length > 12) b.shift(); }
  at(t) { const b = this.buf; if (!b.length) return; while (b.length > 2 && b[1].t <= t) b.shift(); const p = b[0], q = b[1]; if (!q) { this.x = p.x; this.y = p.y; this.a = p.a; return; } const k = Math.max(0, Math.min(1.25, (t - p.t) / (q.t - p.t))), jump = Math.hypot(q.x - p.x, q.y - p.y) > 4; this.x = jump ? q.x : lerp(p.x, q.x, k); this.y = jump ? q.y : lerp(p.y, q.y, k); this.a = p.a + Math.atan2(Math.sin(q.a - p.a), Math.cos(q.a - p.a)) * k; }
}
class Mirror {
  constructor(key, serial) { this.L = ARENAS[key]; this.key0 = key; this.serial = serial & 255; this.multi = true; this.objs = []; this.map = new Map(); this.ps = []; this.p = null; this.ropes = []; this.events = []; this.t = 0; this.won = false; this.off = null; this.ink = this.L.ink; this.delay = 95; }
  get dead() { return this.p && this.p.dead; } get grabbed() { return null; }
  inkLeft() { return this.ink; } get inkUsed() { return this.L.ink - this.ink; }
  addObj(d, ev) { if (this.map.has(d.id)) return; const o = { ...d, body: new Ghost(d.x, d.y, d.a) }; this.map.set(d.id, o); this.objs.push(o); if (ev) this.events.push({ type: 'add', o }); return o; }
  addPlayer(c) { if (this.ps.some(p => p.id === c.pid)) return; const s = this.L.start, p = { isPlayer: true, id: c.pid, name: c.name, av: c.av, team: c.team, face: 1, dead: false, body: new Ghost(s[0], s[1] + .8) }; this.ps.push(p); return p; }
  event(e) {
    if (e.type === 'add') { this.addObj(e.d, true); return; }
    const o = e.id !== undefined ? this.map.get(e.id) : null, p = e.pid !== undefined ? this.ps.find(p => p.id === e.pid) : null;
    if (e.type === 'remove') { if (!o) return; this.map.delete(e.id); this.objs.splice(this.objs.indexOf(o), 1); this.ropes = this.ropes.filter(r => r.obj !== o); }
    if (e.type === 'ignite') { if (o) o.burn = 1; const r = this.ropes.find(r => r.obj.id === e.rid); if (r) r.burn = 1; } if (e.type === 'doused' && o) o.burn = 0;
    if (e.type === 'button' && o) o.on = e.on; if (e.type === 'spring' && o) o.squash = this.t; if (e.type === 'crack') this.objs.forEach(z => { if (z.trap && Math.abs(z.body.x - e.x) < .3) z.trap = 0; }); if (e.type === 'grab' && o) o.trap = 0;
    if (e.type === 'snap') this.ropes = this.ropes.filter(r => Math.abs(r.a[0] - e.x) > .1);
    if (e.o !== undefined || o || p || !['remove', 'spring', 'button'].includes(e.type)) this.events.push({ ...e, o: o || undefined, p: p || undefined });
  }
  snap(buf, now) {
    const v = new DataView(buf); let k = 0; const t = v.getUint32(0); if (v.getUint8(4) !== this.serial) return; const np = v.getUint8(5), no = v.getUint16(6); k = 8; const i16 = () => { k += 2; return v.getInt16(k - 2); };
    const d = now - t; this.off = this.off === null ? d : d < this.off ? d : this.off + (d - this.off) * .01;
    for (let i = 0; i < np; i++) { const pid = v.getUint8(k++), x = i16() / 100, y = i16() / 100, vx = i16() / 100, vy = v.getInt8(k++) / 6, f = v.getUint8(k++), ink = v.getUint8(k++); k++; const p = this.ps.find(p => p.id === pid); if (!p) continue; p.body.push(t, x, y, 0); p.body.vx = vx; p.body.vy = vy; p.face = f & 1 ? 1 : -1; p.moving = !!(f & 2); p.air = !!(f & 4); p.climbing = !!(f & 8); p.dead = !!(f & 16); p.heldBy = !!(f & 32); p.out = !!(f & 64); p.shield = !!(f & 128); if (p === this.p) this.ink = ink; }
    for (let i = 0; i < no; i++) { const id = v.getUint16(k); k += 2; const x = i16() / 100, y = i16() / 100, a = i16() / 1000, o = this.map.get(id); if (o) o.body.push(t, x, y, a); }
  }
  tick(dt, now) { this.t += dt; if (this.off === null) return; const t = now - this.off - this.delay; for (const p of this.ps) p.body.at(t); for (const o of this.objs) { o.body.at(t); if (o.fuse) o.fuse -= dt; } }
  hitTest(x, y) {                                // هل تحت الإصبع شيء يُحمل؟
    if (this.L.grabPlayers && this.ps.some(p => p !== this.p && !p.dead && Math.abs(p.body.x - x) < .55 && Math.abs(p.body.y - y) < 1)) return true;
    return this.objs.some(o => { if (['gate', 'button', 'drop', 'umbrella', 'crusher', 'mover', 'flame'].includes(o.kind) || o.seesaw || o.fixed) return false; const b = o.body, dx = x - b.x, dy = y - b.y; if (o.kind === 'ink') { const c = Math.cos(-b.a), s = Math.sin(-b.a), lx = dx * c - dy * s, ly = dx * s + dy * c; return o.pts.some(q => Math.hypot(q[0] - lx, q[1] - ly) < .7); } if (o.r || o.poly) return Math.hypot(dx, dy) < (o.r || .7) + .3; const c = Math.cos(-b.a), s = Math.sin(-b.a); return Math.abs(dx * c - dy * s) < o.w / 2 + .3 && Math.abs(dx * s + dy * c) < o.h / 2 + .3; });
  }
}
root.World = World; root.Mirror = Mirror; if (node) module.exports = { World, Mirror };
})(typeof window !== 'undefined' ? window : globalThis);
