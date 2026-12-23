/* محرّك الفيزياء والقواعد — بلا أي رسم، لكي يمكن اختباره وحده */
(function (root) {
const pl = root.planck || require('../lib/planck.min.js');
const V = (x, y) => new pl.Vec2(x, y);
const G = 20, DT = 1 / 60;
const C = { GROUND: 1, OBJ: 2, PLAYER: 4, GHOST: 8, SHIELD: 16 };
const P = { hw: .3, hh: .8, r: .33, speed: 3.3, climb: 2.7 };

const rough = (r, seed) => { const o = []; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + .2; const k = .84 + ((Math.sin(seed + i * 12.9) * 43758.5) % 1 + 1) % 1 * .2; o.push([Math.cos(a) * r * k, Math.sin(a) * r * k]); } return o; };

/* مواصفات كل شيء في العالم */
const KINDS = {
  plank:    { w: 5,   h: .3,  d: .6,  mat: 'wood',  fr: .8 },
  ladder:   { w: .9,  h: 3.9, d: .5,  mat: 'wood',  fr: .9, ghost: 1, fixed: 1 },
  rock:     { poly: rough(.68, 3), d: 2.6, mat: 'stone', fr: .7 },
  stone:    { poly: rough(.4, 8),  d: 2.6, mat: 'stone', fr: .6 },
  boulder:  { r: 1,   d: 2.6, mat: 'stone', fr: .8 },
  block:    { w: 1.9, h: 2.2, d: 2.6, mat: 'stone', fr: .7 },
  box:      { w: 1.3, h: 1.3, d: .7,  mat: 'wood',  fr: .7 },
  ball:     { r: .5,  d: .3,  mat: 'rubber', fr: .6, re: .78, soft: 1 },
  tree:     { w: .45, h: 3,   d: .5,  mat: 'wood',  fr: .8, crown: 1 },
  cloud:    { w: 2.9, h: .5,  mat: 'cloud', fr: .8, still: 1, life: 15, soft: 1 },
  balloon:  { r: .55, d: .05, mat: 'balloon', ghost: 1, soft: 1 },
  spring:   { w: 1.3, h: .5,  d: 2,   mat: 'metal', fr: .9, fixed: 1, soft: 1 },
  flame:    { r: .3,  d: .4,  mat: 'fire', ghost: 1, fixed: 1, fr: 1, life: 6, soft: 1, noGrab: 1 },
  drop:     { r: .13, d: 1,   mat: 'water', ghost: 1, fr: .05, life: 5, soft: 1, noGrab: 1 },
  ice:      { w: 1.4, h: 1,   d: .9,  mat: 'ice', fr: .02 },
  floe:     { w: 4.4, h: .35, mat: 'ice', fr: .3, still: 1, life: 14, soft: 1 },
  bomb:     { r: .42, d: 1.2, mat: 'metal', fr: .8, fuse: 2.6, soft: 1 },
  key:      { w: .9,  h: .4,  d: .6,  mat: 'metal', fr: .7, ghost: 1, soft: 1 },
  blob:     { r: .5,  d: 1.1, mat: 'blob', fr: .3, fixed: 1, soft: 1, noGrab: 1 },
  umbrella: { w: 2.1, h: .16, d: .05, mat: 'cloth', shield: 1, soft: 1, noGrab: 1 },
};
const GADGET = { fan: 2.4, belt: 6, portal: 1.2, beam: .4, crumble: 1.5 };
const FLAMMABLE = { wood: 1, ice: 1, cloth: 0 };

/* تبسيط الخطّ المرسوم */
function rdp(p, e) {
  if (p.length < 3) return p;
  const a = p[0], b = p[p.length - 1]; let m = 0, k = 0;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 1; i < p.length - 1; i++) {
    const d = L < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L;
    if (d > m) { m = d; k = i; }
  }
  return m > e ? rdp(p.slice(0, k + 1), e).slice(0, -1).concat(rdp(p.slice(k), e)) : [a, b];
}
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
function triangulate(poly) {                 // قصّ الآذان
  let p = area(poly) < 0 ? poly.slice().reverse() : poly.slice(); const out = []; let guard = 500;
  const cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  while (p.length > 3 && guard--) {
    let cut = false;
    for (let i = 0; i < p.length; i++) {
      const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
      if (cr(a, b, c) <= 1e-6) continue;
      if (p.some(q => q !== a && q !== b && q !== c && cr(a, b, q) >= 0 && cr(b, c, q) >= 0 && cr(c, a, q) >= 0)) continue;
      out.push([a, b, c]); p.splice(i, 1); cut = true; break;
    }
    if (!cut) break;
  }
  if (p.length === 3) out.push(p);
  return out;
}
const segDist = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0; return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };

class Sim {
  constructor(level) {
    this.L = level; this.objs = []; this.ropes = []; this.winds = []; this.events = []; this.later = [];
    this.t = 0; this.id = 1; this.won = false; this.ps = []; this.p = null; this.multi = !!level.multi;
    const w = this.world = new pl.World({ gravity: V(0, -G) });
    this.ground = w.createBody();
    const gf = { friction: .8, filterCategoryBits: C.GROUND, filterMaskBits: 0xffff };
    const wall = (x, y, ww, h) => this.ground.createFixture({ shape: new pl.Box(ww / 2, h / 2, V(x + ww / 2, y - h / 2), 0), ...gf });
    for (const [x, y, ww, h] of level.g) wall(x, y, ww, h);
    wall(-1, 40, 1, 70); wall(level.w, 40, 1, 70);
    for (const o of level.o || []) this.preset(o);
    if (!this.multi) this.p = this.addPlayer(0, level.start[0], level.start[1]);
    this.rains = (level.rain || []).map(r => ({ ...r, t: .5, n: 0 }));
    w.on('begin-contact', c => this.begin(c));
    // في العالم المفتوح يمرّ اللاعبون بعضهم بجانب بعض، لكن يمكن الوقوف على رأس صديق
    if (level.hub) w.on('pre-solve', c => { const A = c.getFixtureA().getBody(), B = c.getFixtureB().getBody(), a = A.getUserData(), b = B.getUserData(); if (a && b && a.isPlayer && b.isPlayer && Math.abs(A.getPosition().y - B.getPosition().y) < 1.35) c.setEnabled(false); });
  }
  addPlayer(pid, x, y) {
    const p = { isPlayer: true, id: pid, face: 1, ground: null, climbing: false, hop: 0, stuck: 0, balloon: null, umbrella: null, keyObj: null, key: 0, target: null, dead: false, deadT: 0, grabbed: null, inkUsed: 0, spawn: [x, y] };
    const b = p.body = this.world.createBody({ type: 'dynamic', position: V(x, y + P.hh + .02), fixedRotation: true, bullet: true, allowSleep: false });
    const f = { density: 1, friction: 0, restitution: 0, filterCategoryBits: C.PLAYER, filterMaskBits: C.GROUND | C.OBJ | (this.multi && !this.L.ghosts ? C.PLAYER : 0) };
    b.createFixture({ shape: new pl.Box(P.hw, .6, V(0, .2), 0), ...f });
    b.createFixture({ shape: new pl.Circle(V(0, -P.hh + P.r), P.r), ...f });
    b.setUserData(p); this.ps.push(p); return p;
  }
  dropPlayer(p) { this.release(p); for (const k of ['umbrella', 'balloon']) if (p[k]) this.remove(p[k], 'pop'); for (const q of this.ps) if (q.grabbed && q.grabbed.o === p) this.release(q); this.ps.splice(this.ps.indexOf(p), 1); this.world.destroyBody(p.body); p.gone = true; }
  place(p, x, y) { this.release(p); p.body.setActive(true); p.body.setTransform(V(x, y + P.hh + .05), 0); p.body.setLinearVelocity(V(0, 0)); p.target = null; p.dead = false; p.fall = 0; p.climbing = false; p.hop = 0; }
  held(o) { return this.ps.some(p => p.grabbed && p.grabbed.o === o); }
  // في المراحل الفرديّة: sim.target هو هدف اللاعب الوحيد
  get target() { return this.p.target; } set target(v) { this.p.target = v; }
  get key() { return this.p.key; } set key(v) { this.p.key = v; }
  get dead() { return this.p ? this.p.dead : false; }
  get grabbed() { return this.p && this.p.grabbed; }
  get inkUsed() { return this.p.inkUsed; } set inkUsed(v) { this.p.inkUsed = v; }
  emit(type, d = {}) { this.events.push({ type, ...d }); }

  /* ---------- الإضافة والحذف ---------- */
  preset(o) { const g = this._preset(o); g.src = o; return g; }
  _preset(o) {
    if (o.k === 'gate') {
      const body = this.world.createBody({ type: o.t === 'button' ? 'kinematic' : 'static', position: V(o.x + o.w / 2, o.y + o.h / 2) });
      body.createFixture({ shape: new pl.Box(o.w / 2, o.h / 2), friction: .3, filterCategoryBits: C.GROUND });
      const g = { id: this.id++, kind: 'gate', gate: o.t, gid: o.id, body, w: o.w, h: o.h, y0: o.y + o.h / 2, mat: { wood: 'wood', ice: 'ice' }[o.t] || o.t, noGrab: 1 };
      body.setUserData(g); this.objs.push(g); return g;
    }
    if (o.k === 'button') {
      const body = this.world.createBody({ position: V(o.x, o.y + .08) });
      body.createFixture({ shape: new pl.Box(.8, .08), friction: .8, filterCategoryBits: C.GROUND });
      const g = { id: this.id++, kind: 'button', body, need: o.need, hold: o.hold || 0, or: o.or, gid: o.id, w: 1.6, h: .16, noGrab: 1, on: false };
      body.setUserData(g); this.objs.push(g); return g;
    }
    if (o.k === 'crusher' || o.k === 'mover') {
      const body = this.world.createBody({ type: 'kinematic', position: V(o.x, o.y) });
      body.createFixture({ shape: new pl.Box(o.w / 2, o.h / 2), friction: .9, filterCategoryBits: C.GROUND });
      const g = { id: this.id++, kind: o.k, body, w: o.w, h: o.h, def: o, noGrab: 1, mat: 'metal', life: Infinity, ph: o.ph || 0, soft: 1 };
      body.setUserData(g); this.objs.push(g); return g;
    }
    if (GADGET[o.k]) {                       // آلات الفصول المتأخّرة: تيّار، سير، باب، شعاع، ورق هشّ
      const solid = o.k === 'belt' || o.k === 'crumble', w = o.w || GADGET[o.k], h = solid ? .3 : o.h || .3, body = this.world.createBody({ position: V(solid ? o.x + w / 2 : o.x, solid ? o.y - .15 : o.y) });
      body.createFixture({ shape: new pl.Box(w / 2, h / 2), friction: .8, filterCategoryBits: solid ? C.GROUND : C.GHOST, filterMaskBits: solid ? 0xffff : 0 });
      const g = { id: this.id++, kind: o.k, body, w, h, def: o, noGrab: 1, mat: 'paper', life: Infinity, soft: 1, gadget: 1, tag: o.tag };
      body.setUserData(g); this.objs.push(g); return g;
    }
    if (o.k === 'seesaw') {
      const g = this.add('plank', o.x, o.y + 1, { w: o.w, d: 1.2 }); g.preset = 1; g.noGrab = 1; g.noBurn = 1; g.seesaw = o; g.body.setAngle(o.a || 0);
      this.world.createJoint(new pl.RevoluteJoint({ enableLimit: true, lowerAngle: -.32, upperAngle: .32 }, this.ground, g.body, V(o.x, o.y + 1)));
      return g;
    }
    const g = this.add(o.k, o.x, o.y, o); g.preset = 1; g.life = Infinity; g.tag = o.tag;
    if (o.trap) { g.body.setType('static'); g.trap = o.trap; }
    if (o.fixed) g.body.setType('static');
    if (o.k === 'blob') { g.home = o.x; g.range = o.range || 3; g.see = o.see || 5; g.vx = 1; }
    if (o.heavy) { g.noGrab = 1; g.heavy = 1; }
    if (o.rope) {
      const a = [o.x, o.y + o.rope];
      const j = this.world.createJoint(new pl.DistanceJoint({ length: o.rope, collideConnected: true }, this.ground, g.body, V(...a), V(o.x, o.y)));
      this.ropes.push({ a, obj: g, j, burn: 0 });
    }
    return g;
  }
  add(kind, x, y, opt = {}) {
    const k = KINDS[kind], o = { id: this.id++, kind, mat: k.mat, w: opt.w || k.w, h: k.h, r: opt.r || k.r, poly: k.poly, life: k.life || Infinity, soft: k.soft, noGrab: k.noGrab, fuse: k.fuse, born: this.t };
    const b = o.body = this.world.createBody({ type: k.still ? 'static' : 'dynamic', position: V(x, y), fixedRotation: !!k.fixed, angularDamping: .6, linearDamping: kind === 'balloon' ? 1.5 : 0, gravityScale: kind === 'balloon' ? -.35 : 1, bullet: k.mat === 'stone' });
    const f = { density: opt.d || k.d || 0, friction: k.fr || .5, restitution: k.re || .02, filterCategoryBits: k.shield ? C.SHIELD : k.ghost ? C.GHOST : C.OBJ };
    f.filterMaskBits = k.shield ? C.OBJ : k.ghost ? (kind === 'ladder' || kind === 'key' ? C.GROUND | C.OBJ : C.GROUND | (kind === 'balloon' ? 0 : C.OBJ)) : 0xffff;
    if (o.r) b.createFixture({ shape: new pl.Circle(V(0, 0), o.r), ...f });
    else if (o.poly) b.createFixture({ shape: new pl.Polygon(o.poly.map(q => V(...q))), ...f });
    else b.createFixture({ shape: new pl.Box(o.w / 2, o.h / 2), ...f });
    if (k.crown) b.createFixture({ shape: new pl.Circle(V(0, 2), .85), ...f, density: .2 });
    b.setUserData(o); this.objs.push(o); this.emit('add', { o });
    return o;
  }
  remove(o, why) {
    if (o.gone) return; o.gone = true;
    for (const p of this.ps) { if (p.grabbed && p.grabbed.o === o) this.release(p); for (const k of ['balloon', 'umbrella', 'keyObj']) if (p[k] === o) p[k] = null; }
    this.ropes = this.ropes.filter(r => r.obj !== o);
    const q = o.body.getPosition(); this.emit('remove', { o, why, x: q.x, y: q.y });
    this.world.destroyBody(o.body); this.objs.splice(this.objs.indexOf(o), 1);
  }

  /* ---------- قوى اللاعب: كتابة، رسم، حمل، مسح ---------- */
  inkLeft(p = this.p) { return this.L.ink - p.inkUsed; }
  anyNear(x, y, w, h) { return this.ps.some(p => { const q = p.body.getPosition(); return !p.dead && Math.abs(q.x - x) < w && Math.abs(q.y - y) < h; }); }
  unstick(x, y, w, h) {                       // إن وُضع الشيء داخل الأرض نُخرجه من أقرب جهة
    for (let n = 0; n < 3; n++) for (const [gx, gy, gw, gh] of this.L.g) {
      const l = x + w / 2 - gx, r = gx + gw - x + w / 2, u = gy - y + h / 2, d = y + h / 2 - (gy - gh);
      if (l <= 0 || r <= 0 || u <= 0 || d <= 0) continue;
      const m = w > h * 2 ? Math.min(u, d) : Math.min(l, r, u, d);
      if (m === u) y += u + .01; else if (m === d) y -= d + .01; else if (m === l) x -= l + .01; else x += r + .01;
    }
    return [Math.max(w / 2 + .05, Math.min(this.L.w - w / 2 - .05, x)), y];
  }
  word(def, x, y, p = this.p) {
    if (p.dead || this.won) return { ok: false };
    if ((this.L.ban || []).includes(def.kind)) return { ok: false, msg: 'هذه الكلمة ممنوعة في هذه الصفحة' };
    if (def.cost > this.inkLeft(p)) return { ok: false, msg: 'لا يكفي الحبر! امسح شيئًا لتستعيد حبره' };
    const kd = KINDS[def.kind], pp = p.body.getPosition(); let o;
    if (def.kind === 'wind') { const d = p.face; this.winds.push({ x, y, dir: d, t: 3.5 }); this.emit('wind', { x, y, dir: d }); }
    else if (def.kind === 'water') { for (let i = 0; i < 14; i++) { const q = this.add('drop', x + (i % 5 - 2) * .27, y + Math.floor(i / 5) * .27); q.body.setLinearVelocity(V((i % 5 - 2) * .5, 0)); } }
    else if (def.kind === 'umbrella') {
      if (p.umbrella) return { ok: false, msg: 'المظلّة فوق رأسك بالفعل' };
      o = this.add('umbrella', pp.x, pp.y + 1.35);
      this.world.createJoint(new pl.WeldJoint({}, p.body, o.body, V(pp.x, pp.y + 1.35))); p.umbrella = o; o.on = p;
    } else {
      const w = kd.w || (kd.r || .68) * 2, h = kd.h || (kd.r || .68) * 2; [x, y] = this.unstick(x, y, w, h);
      if (def.kind !== 'balloon' && def.kind !== 'cloud' && !kd.ghost && this.anyNear(x, y, w / 2 + .3, h / 2 + .8)) return { ok: false, msg: 'ابتعد قليلًا، اللاعب في هذا المكان' };
      o = this.add(def.kind, x, y);
      if (o.kind === 'ladder') this.snapLadder(o);
      if (o.kind === 'balloon') this.tie(o, p);
    }
    if (o) { o.user = true; o.cost = def.cost; o.word = def.names[0]; o.owner = p.id; }
    p.inkUsed += def.cost;
    return { ok: true, o };
  }
  tie(o, p) {
    const b = o.body.getPosition(), pp = p.body.getPosition(); let best = null, bd = 2.6;
    const dp = Math.hypot(pp.x - b.x, pp.y - b.y); if (dp < bd && !p.balloon) { best = 'player'; bd = dp; }
    for (const q of this.objs) if (q !== o && !q.noGrab && !q.balloon && q.body.isDynamic() && q.kind !== 'balloon' && q.kind !== 'drop') { const c = q.body.getPosition(), d = Math.hypot(c.x - b.x, c.y - b.y); if (d < bd - .5) { best = q; bd = d; } }
    if (!best) return;
    const tb = best === 'player' ? p.body : best.body, c = tb.getPosition(), top = best === 'player' ? .8 : 0;
    o.body.setPosition(V(c.x, c.y + top + 1.5));
    this.world.createJoint(new pl.DistanceJoint({ length: 1.5, frequencyHz: 5, dampingRatio: .6 }, tb, o.body, V(c.x, c.y + top), o.body.getPosition()));
    o.tied = best; if (best === 'player') { p.balloon = o; o.on = p; } else best.balloon = o;
  }
  snapLadder(o) {
    const c = o.body.getPosition();
    for (const s of [1, -1]) for (const f of [-.45, -.2, .1, .4]) {
      const y = c.y + f * o.h, hit = this.ray(c.x, y, c.x + s * (o.w / 2 + 1.3), y, true);
      if (hit) { o.body.setPosition(V(hit.x - s * (o.w / 2 + .02), c.y)); return; }
    }
  }
  static closed(pts, len) { const a = pts[0], z = pts[pts.length - 1]; return len > 2 && Math.hypot(a[0] - z[0], a[1] - z[1]) < Math.max(.55, len * .13); }
  static length(pts) { let l = 0; for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return l; }
  draw(raw, p = this.p) {
    if (p.dead || this.won) return { ok: false };
    if (this.L.nodraw) return { ok: false, msg: 'القلم جافّ في هذه الصفحة، استعمل الكلمات' };
    const len = Sim.length(raw); if (len < .5) return { ok: false };
    const cost = Math.ceil(len * 4); if (cost > this.inkLeft(p)) return { ok: false, msg: 'لا يكفي الحبر لهذا الخطّ' };
    const closed = Sim.closed(raw, len); let pts = rdp(raw, closed ? .08 : .05);
    for (const z of this.ps) { const pp = z.body.getPosition(); if (!z.dead) for (let i = 1; i < pts.length; i++) for (const dy of [-.45, 0, .45]) if (segDist(pp.x, pp.y + dy, pts[i - 1], pts[i]) < .42) return { ok: false, msg: 'لا ترسم فوق اللاعب' }; }
    const anchored = q => this.L.g.some(([x, y, w, h]) => q[0] > x - .4 && q[0] < x + w + .4 && q[1] < y + .4 && q[1] > y - h - .4);
    const fixed = !closed && anchored(pts[0]) && anchored(pts[pts.length - 1]);
    let cx = 0, cy = 0; for (const q of pts) { cx += q[0] / pts.length; cy += q[1] / pts.length; }
    const loc = pts.map(q => [q[0] - cx, q[1] - cy]);
    const o = { id: this.id++, kind: 'ink', mat: 'ink', pts: loc, raw: raw.map(q => [q[0] - cx, q[1] - cy]), closed, fixed, user: true, owner: p.id, cost, life: Infinity, born: this.t };
    const body = this.world.createBody({ type: fixed ? 'static' : 'dynamic', position: V(cx, cy), angularDamping: .6 });
    const f = { density: closed ? 1.1 : .9, friction: .8, restitution: .02, filterCategoryBits: C.OBJ, filterMaskBits: 0xffff };
    let made = 0;
    if (closed) {
      const ring = Math.hypot(loc[0][0] - loc[loc.length - 1][0], loc[0][1] - loc[loc.length - 1][1]) < .12 ? loc.slice(0, -1) : loc;
      for (const t of triangulate(ring)) if (Math.abs(area(t)) > .008) { try { body.createFixture({ shape: new pl.Polygon(t.map(q => V(...q))), ...f }); made++; } catch (e) {} }
      o.ring = ring;
    }
    if (!made) { o.closed = false; for (let i = 1; i < loc.length; i++) { const a = loc[i - 1], b = loc[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .02) continue; body.createFixture({ shape: new pl.Box(l / 2 + .05, .1, V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), Math.atan2(b[1] - a[1], b[0] - a[0])), ...f }); } }
    o.body = body; body.setUserData(o); this.objs.push(o); p.inkUsed += cost; this.emit('add', { o });
    return { ok: true, o };
  }
  pick(x, y, ok = () => true) {
    for (const r of [0, .18, .36]) for (let i = this.objs.length - 1; i >= 0; i--) {
      const o = this.objs[i]; if (!ok(o)) continue;
      for (let k = 0; k < (r ? 8 : 1); k++) { const q = V(x + Math.cos(k * .785) * r, y + Math.sin(k * .785) * r); for (let f = o.body.getFixtureList(); f; f = f.getNext()) if (f.testPoint(q)) return o; }
    }
    return null;
  }
  erase(x, y, p = this.p) {
    const o = this.pick(x, y, o => o.user && o.owner === p.id); if (!o) return this.pick(x, y) ? { ok: false, msg: 'هذا جزء من الصفحة، لا يُمسح' } : { ok: false };
    p.inkUsed -= o.cost || 0; this.remove(o, 'erase'); return { ok: true };
  }
  standingOn(o) { return this.ps.some(p => p.ground === o && !p.dead); }
  grab(x, y, p = this.p) {
    if (p.dead || p.grabbed) return null;
    let o = this.L.grabPlayers ? this.ps.find(q => { const c = q.body.getPosition(); return q !== p && !q.dead && Math.abs(c.x - x) < .55 && Math.abs(c.y - y) < 1; }) : null;
    if (!o) o = this.pick(x, y, o => !o.gadget && !['gate', 'button', 'drop', 'umbrella', 'crusher', 'mover'].includes(o.kind));
    if (!o) return null;
    if (!o.isPlayer) {
      if (o.kind === 'balloon') { if (o.on && o.on !== p && this.multi) return null; this.remove(o, 'pop'); return { msg: '' }; }
      if (o.heavy) return { msg: 'ثقيلة جدًا! لن تحملها يدك' };
      if (o.kind === 'blob') return { msg: 'لزجة! لا يمكن الإمساك بها' };
      if (o.noGrab || o.fixed || this.held(o) || (!o.body.isDynamic() && !o.trap)) return null;
      if (this.standingOn(o)) return { msg: 'لا يمكنك حمله وفوقه لاعب' };
      if (o.trap) { o.trap = null; o.body.setType('dynamic'); }
    }
    const m = o.body.getMass();
    const j = this.world.createJoint(new pl.MouseJoint({ maxForce: m * (o.isPlayer ? 90 : 160), frequencyHz: o.isPlayer ? 2.5 : 5, dampingRatio: .95 }, this.ground, o.body, V(x, y)));
    o.body.setAwake(true); if (!o.isPlayer) o.body.setAngularDamping(5); else { o.heldBy = p; o.target = null; } p.grabbed = { o, j }; this.emit('grab', { o });
    return { o };
  }
  moveGrab(x, y, p = this.p) { if (p.grabbed) p.grabbed.j.setTarget(V(x, y)); }
  release(p = this.p) {
    const g = p.grabbed; if (!g) return; p.grabbed = null;
    if (!g.o.gone) { try { this.world.destroyJoint(g.j); } catch (e) {} }
    if (g.o.isPlayer) { g.o.heldBy = null; g.o.fall = 0; return; }
    if (!g.o.gone) { g.o.body.setAngularDamping(.6); const v = g.o.body.getLinearVelocity(), s = v.length(); if (s > 9) g.o.body.setLinearVelocity(V(v.x * 9 / s, v.y * 9 / s)); if (g.o.kind === 'ladder') { g.o.body.setLinearVelocity(V(0, 0)); this.snapLadder(g.o); } }
  }
  // دفعة باليد: للأصدقاء والكرات والأشياء القريبة
  shove(p) {
    if (p.dead || this.t - (p.shoveT || -9) < .5) return; p.shoveT = this.t; const q = p.body.getPosition(); this.emit('shove', { p, x: q.x + p.face, y: q.y });
    const hit = (b, vx, vy) => { const c = b.getPosition(), dx = (c.x - q.x) * p.face; if (dx > -.3 && dx < 1.7 && Math.abs(c.y - q.y) < 1.5) { const v = b.getLinearVelocity(); b.setAwake(true); b.setLinearVelocity(V(v.x + p.face * vx, Math.max(v.y, vy))); return true; } };
    for (const o of this.ps) if (o !== p && !o.dead && hit(o.body, 8, 5)) { o.hop = .35; o.target = null; }
    for (const o of this.objs) if (o.body.isDynamic() && !o.noGrab && !this.held(o)) { const m = o.body.getMass(), k = Math.min(1, 1.6 / m); hit(o.body, 11 * k, 5.5 * k); }
  }
  jump(p) { if (p.dead || p.air || p.hop > 0 || p.heldBy) return; const v = p.body.getLinearVelocity(); p.body.setGravityScale(1); p.body.setLinearVelocity(V(v.x, 8.6)); p.hop = .18; this.emit('hop'); }

  /* ---------- التصادم ---------- */
  begin(c) {
    const A = c.getFixtureA().getBody(), B = c.getFixtureB().getBody(), a = A.getUserData(), b = B.getUserData();
    if ((a && a.isPlayer) || (b && b.isPlayer)) {
      const p = a && a.isPlayer ? a : b, o = p === a ? b : a; if (!o || o.isPlayer) return;
      if (o.kind === 'spring') { if (p.body.getPosition().y - P.hh > o.body.getPosition().y) this.later.push(() => this.bounce(o, p)); return; }
      if (o.kind === 'blob') { this.later.push(() => { if (!o.gone) this.die('blob', p); }); return; }
      if (o.soft || !o.pv || !o.body.isDynamic()) return;
      const n = c.getWorldManifold(null).normal, s = p === a ? -1 : 1, v = o.pv.x * n.x * s + o.pv.y * n.y * s; // سرعة الشيء نحو اللاعب
      if (v > 4 && v * o.body.getMass() > 7) this.later.push(() => this.die('crush', p));
      return;
    }
    if (!a || !b) { const o = a || b; if (o && o.pv && o.pv.length() > 4) this.emit('thud', { x: o.body.getPosition().x, y: o.body.getPosition().y, m: o.body.getMass(), mat: o.mat }); if (o && o.kind === 'ink') return; return; }
    for (const [x, y] of [[a, b], [b, a]]) {
      if (x.kind === 'spring' && y.body.isDynamic() && y.body.getPosition().y > x.body.getPosition().y + .2) this.later.push(() => this.bounce(x, y));
      if (x.kind === 'blob' && y.kind !== 'blob' && y.pv && y.pv.length() * y.body.getMass() > 6 && y.pv.length() > 3) this.later.push(() => this.remove(x, 'splat'));
      if (x.kind === 'umbrella' && y.body.isDynamic()) this.later.push(() => { if (y.gone) return; const d = y.body.getPosition().x >= x.body.getPosition().x ? 1 : -1; y.body.setLinearVelocity(V(d * 4, 3)); this.emit('thud', { x: y.body.getPosition().x, y: y.body.getPosition().y, m: 1, mat: 'cloth' }); });
    }
    const s = Math.max(a.pv ? a.pv.length() : 0, b.pv ? b.pv.length() : 0);
    if (s > 4 && a.kind !== 'drop' && b.kind !== 'drop') { const q = (a.body.isDynamic() ? a : b).body.getPosition(); this.emit('thud', { x: q.x, y: q.y, m: 1, mat: a.mat }); }
  }
  bounce(s, who) {
    if (s.gone || who.gone) return; const v = who.body.getLinearVelocity();
    who.body.setLinearVelocity(V(v.x, who.isPlayer ? 15.5 : 12)); if (who.isPlayer) who.hop = .3; s.squash = this.t; this.emit('spring', { o: s });
  }
  die(why, p = this.p) {
    if (p.dead || this.won || p.safe > this.t) return; p.dead = why; p.deadT = 2; this.release(p); for (const q of this.ps) if (q.grabbed && q.grabbed.o === p) this.release(q);
    const q = p.body.getPosition(); p.body.setLinearVelocity(V(0, 0)); if (this.multi) { for (const k of ['umbrella', 'balloon']) if (p[k]) this.remove(p[k], 'pop'); p.body.setActive(false); } this.emit('die', { why, x: q.x, y: q.y, p });
  }

  ray(x1, y1, x2, y2, onlyGround) {
    let best = null;
    this.world.rayCast(V(x1, y1), V(x2, y2), (f, p, n, fr) => {
      const b = f.getBody(), o = b.getUserData();
      if ((o && o.isPlayer) || f.getFilterCategoryBits() & (C.GHOST | C.SHIELD)) return -1;
      if (onlyGround && b !== this.ground && !(o && o.kind === 'gate')) return -1;
      best = { x: p.x, y: p.y, o, fr }; return fr;
    });
    return best;
  }
  explode(o) {
    const c = o.body.getPosition(), x = c.x, y = c.y; this.emit('boom', { x, y }); this.remove(o, 'boom');
    for (const q of this.objs.slice()) {
      const d = q.body.getPosition(), dx = d.x - x, dy = d.y - y, L = Math.hypot(dx, dy) || .1;
      if (q.kind === 'blob' && L < 3) { this.remove(q, 'splat'); continue; }
      if (q.kind === 'gate') { const ex = Math.max(0, Math.abs(dx) - q.w / 2), ey = Math.max(0, Math.abs(dy) - q.h / 2); if (q.gate === 'crack' && Math.hypot(ex, ey) < 2.2) this.remove(q, 'break'); continue; }
      if (L < 3.4 && q.body.isDynamic()) { const f = 9 * (1 - L / 3.6) * q.body.getMass(); q.body.applyLinearImpulse(V(dx / L * f, dy / L * f + f * .4), d, true); if (q.kind === 'balloon') this.remove(q, 'pop'); }
    }
    for (const z of this.ps) { const p = z.body.getPosition(); if (!z.dead && Math.hypot(p.x - x, p.y - y) < 2.7) this.die('boom', z); }
  }

  /* ---------- الخطوة الزمنية ---------- */
  step() {
    const dt = DT; this.t += dt;
    for (const o of this.objs) o.pv = o.body.getLinearVelocity().clone();
    for (const p of this.ps.slice()) if (!p.dead) this.stepPlayer(p, dt);
    this.machines(dt);
    this.forces(dt);
    this.gadgets(dt);
    this.world.step(dt, 10, 6);
    const l = this.later; this.later = []; l.forEach(f => f());
    this.rules(dt);
  }
  stepPlayer(p, dt) {
    const b = p.body, pos = b.getPosition(), v = b.getLinearVelocity(), m = b.getMass(), feet = pos.y - P.hh;
    if (p.heldBy) { b.setGravityScale(1); p.air = true; p.moving = false; p.ground = null; p.fall = 0; return; }
    let dir = this.won ? 0 : p.key;
    if (dir) p.target = null;
    else if (p.target !== null && !this.won) { if (Math.abs(p.target - pos.x) < .12) p.target = null; else dir = Math.sign(p.target - pos.x); }
    p.hop -= dt;
    // ماذا يلمس اللاعب؟
    let gn = null, gb = null, gp = null, wall = null, load = 0;
    for (let e = b.getContactList(); e; e = e.next) {
      const c = e.contact; if (!c.isTouching() || !c.isEnabled()) continue;
      const wm = c.getWorldManifold(null); if (!wm) continue; const isA = c.getFixtureA().getBody() === b, s = isA ? -1 : 1, nx = wm.normal.x * s, ny = wm.normal.y * s;
      const ob = isA ? c.getFixtureB().getBody() : c.getFixtureA().getBody();
      if (ny > .55 && (!gn || ny > gn.y)) { gn = { x: nx, y: ny }; gb = ob; gp = wm.points[0]; }
      if (dir && nx * dir < -.75) wall = ob;
      if (ny < -.6 && ob.isDynamic()) load += ob.getMass();
    }
    if (load > 7 && gn) return this.die('crush', p);
    p.ground = gb ? gb.getUserData() || 'ground' : null; p.air = !gn;
    // توقّف ذكيّ قبل الخطر حين يمشي وحده
    if (dir && p.target !== null && gn && this.danger(pos.x, feet, dir)) { p.target = null; dir = 0; this.emit('scared', { x: pos.x, y: pos.y }); }
    if (dir) p.face = dir; p.moving = !!dir;
    // السلّم
    const lad = this.objs.find(o => { if (o.kind !== 'ladder' || this.held(o)) return false; const q = o.body.getPosition(); return Math.abs(q.x - pos.x) < o.w / 2 + .55 && feet > q.y - o.h / 2 - .3 && feet < q.y + o.h / 2 + .1; });
    if (lad && ((dir && wall) || (p.climbing && (!dir || p.lastDir === dir)))) {
      p.climbing = !!(wall || !dir || p.climbT > 0); p.climbT = wall ? .12 : p.climbT - dt; p.lastDir = dir || p.lastDir;
      if (p.climbing) { b.setGravityScale(0); b.setLinearVelocity(dir ? V(dir * 1.2, P.climb) : V(0, 0)); p.stuck = 0; return; }
    }
    p.climbing = false; p.climbT = 0;
    if (p.balloon) {
      b.setGravityScale(0); const top = this.L.top || 8, vy = pos.y > top ? 0 : 1.7;
      b.applyForceToCenter(V(m * (dir * 2.3 - v.x) * 5, m * (vy - v.y) * 6), true); return;
    }
    const fan = p.umbrella && this.objs.find(o => o.kind === 'fan' && Math.abs(pos.x - o.def.x) < o.w / 2 && feet > o.def.y - .2 && feet < o.def.y + o.def.h);
    if (fan) {                                  // المظلّة تحمل صاحبها فوق التيّار
      b.setGravityScale(0); const k = Math.min(1, (fan.def.y + fan.def.h - feet) / .8); b.applyForceToCenter(V(m * Math.max(-26, Math.min(26, (dir * P.speed - v.x) * 12)), m * (3.4 * k - v.y) * 9), true); p.fall = 0; return;
    }
    const cap = (x, y, k) => { const l = Math.hypot(x, y); return l > k ? [x * k / l, y * k / l] : [x, y]; };
    if (gn && p.hop <= 0) {
      const gv = gb.getLinearVelocityFromWorldPoint(gp).clone(), belt = p.ground && p.ground.kind === 'belt' && (gv.x += p.ground.def.v), ice = p.ground && p.ground.mat === 'ice' && p.ground.kind === 'ice';
      const sp = dir * (this.L.speed || P.speed); b.setGravityScale(0);
      const [fx, fy] = cap((sp * gn.y + gv.x - v.x) / dt, (-sp * gn.x + gv.y - v.y) / dt, ice ? 8 : 48);
      b.applyForceToCenter(V(m * (fx - gn.x * 3), m * (fy - gn.y * 3)), true);
      if (gb.isDynamic()) gb.applyForce(V(0, -m * G), gp, true);
      if (dir && wall) {                        // قفزة صغيرة فوق العوائق المنخفضة
        let h = 0, free = false; const H = this.L.hop || 1.02;
        for (let k = .1; k < H + .03; k += .1) if (this.ray(pos.x, feet + k, pos.x + dir * .75, feet + k)) h = k + .1;
        free = h > 0 && h < H + (H > 1.02 ? .1 : 0) && !this.ray(pos.x, feet + h + .3, pos.x + dir * .75, feet + h + .3) && !this.ray(pos.x, feet + h + 1.2, pos.x + dir * .75, feet + h + 1.2);
        if (free) { b.setLinearVelocity(V(v.x, Math.sqrt(2 * G * (h + .3)))); b.setGravityScale(1); p.hop = .15; this.emit('hop'); }
      }
      p.stuck = dir && Math.abs(v.x) < .4 ? p.stuck + dt : 0;
      if (p.stuck > .9) { if (p.target !== null) { p.wish = p.target; p.wishT = this.t; } p.target = null; p.stuck = 0; }
    } else {
      b.setGravityScale(1);
      if (v.y > 6 && p.wish != null) { if (this.t - p.wishT < 15 && p.target === null) p.target = p.wish; p.wish = null; } // قُذف إلى الأعلى: يُكمل نحو هدفه
      const f = Math.max(-26, Math.min(26, (dir * (this.L.speed || P.speed) - v.x) * 14)); b.applyForceToCenter(V(m * f, 0), true);
      if (p.umbrella && v.y < -2.6) b.setLinearVelocity(V(v.x, -2.6));
      if (v.y < -.1) p.fall = Math.max(p.fall || 0, -v.y);
    }
    if (gn) { if (p.fall > 17.5) this.die('fall', p); else if (p.fall > 6) this.emit('land'); p.fall = 0; }
  }
  // هل يقطع الشعاع هذا الجسد؟
  burns(o, x, feet) { return o.on && Math.abs(o.def.x - x) < .42 && o.end < feet + 1.5 && o.def.y > feet; }
  gadgets(dt) {
    for (const o of this.objs) {
      const d = o.def;
      if (o.kind === 'beam') {
        const was = o.on, k = d.T ? (this.t / d.T + (d.ph || 0)) % 1 : 0; o.on = !d.T || k < d.on; o.soon = d.T && !o.on && k > 1 - .5 / d.T;
        const h = this.ray(d.x, d.y - .02, d.x, d.y - 30); o.end = h ? h.y : d.y - 30; if (d.T && o.on !== was) this.emit('zap', { on: o.on });
        for (const p of this.ps) { const c = p.body.getPosition(); if (!p.dead && this.burns(o, c.x, c.y - P.hh)) this.later.push(() => this.die('beam', p)); }
      }
      if (o.kind === 'fan') for (const z of this.objs) if (z.body.isDynamic() && z.kind !== 'umbrella' && z.body.getMass() < 1.3) { const q = z.body.getPosition(), v = z.body.getLinearVelocity(); if (Math.abs(q.x - d.x) < o.w / 2 && q.y > d.y - .2 && q.y < d.y + d.h) z.body.applyForceToCenter(V(0, z.body.getMass() * (G + (3 - v.y) * 5)), true); }
      if (o.kind === 'belt') for (let e = o.body.getContactList(); e; e = e.next) { const z = e.other.getUserData(); if (!z || z.isPlayer || !e.contact.isTouching() || !e.other.isDynamic() || this.held(z)) continue; const v = e.other.getLinearVelocity(); e.other.setAwake(true); e.other.setLinearVelocity(V(v.x + (d.v - v.x) * Math.min(1, dt * 9), v.y)); }
      if (o.kind === 'crumble') {
        if (o.left == null) { let m = 0; for (let e = o.body.getContactList(); e; e = e.next) if (e.contact.isTouching() && e.other.isDynamic() && e.other.getPosition().y > o.body.getPosition().y) m += e.other.getMass(); if (m > .9) { o.left = d.delay || .6; this.emit('crack', { x: d.x + o.w / 2, y: d.y }); } }
        else if (o.left > 0 && (o.left -= dt) <= 0) { this.later.push(() => { if (o.gone) return; o.body.setType('dynamic'); o.body.setAwake(true); o.life = 1.4; }); }
      }
      if (o.kind === 'portal') {
        const A = [d.x, d.y], B = [d.x2, d.y2];
        const go = (z, body, tall) => {
          const q = body.getPosition(), at = P2 => Math.abs(q.x - P2[0]) < .5 && Math.abs(q.y - P2[1]) < (tall ? .95 : .75), a = at(A), b = at(B); if (z.via === o) { if (Math.hypot(q.x - A[0], q.y - A[1]) > 1.35 && Math.hypot(q.x - B[0], q.y - B[1]) > 1.35) z.via = null; return; }
          if (!a && !b) return; const T = a ? B : A; z.via = o;
          this.later.push(() => { if (z.gone) return; for (const p of this.ps) if (p.grabbed && p.grabbed.o === z) this.release(p); const dx = T[0] - q.x, dy = T[1] - q.y; for (const y of tall ? [z.umbrella, z.balloon, z.keyObj] : []) if (y) { const c = y.body.getPosition(); y.body.setTransform(V(c.x + dx, c.y + dy), y.body.getAngle()); } body.setTransform(V(T[0], T[1]), body.getAngle()); if (tall) { z.target = null; z.fall = 0; } this.emit('port', { x: A[0], y: A[1], x2: B[0], y2: B[1] }); });
        };
        for (const p of this.ps) if (!p.dead) go(p, p.body, 1);
        for (const z of this.objs) if (z.body.isDynamic() && !['umbrella', 'balloon', 'drop'].includes(z.kind) && !(z.kind === 'key' && z.on)) go(z, z.body);
      }
    }
  }
  danger(x, feet, dir) {
    for (const o of this.objs) if (o.kind === 'beam' && o.on && o.end < feet + 1.5 && o.def.y > feet) { const d = (o.def.x - x) * dir; if (d > 0 && d < 1.3) return true; }
    for (const o of this.objs) if (o.kind === 'flame' || o.kind === 'bomb' || o.kind === 'blob') { const q = o.body.getPosition(), d = (q.x - x) * dir; if (d > 0 && d < (o.kind === 'flame' ? 1.5 : 3) && Math.abs(q.y - feet) < 1.5) return true; }
    if (this.ray(x, feet + .9, x + dir * 1.25, feet + .9) || this.ray(x, feet + .3, x + dir * 1.25, feet + .3)) return false; // جدار أمامه لا هاوية
    const bad = ax => {
      const h = this.ray(ax, feet + .9, ax, feet - 4.2); if (!h) return true;
      for (const w of this.L.water || []) if (ax > w[0] && ax < w[0] + w[1] && h.y < w[2] - .1) return true;
      for (const s of this.L.spikes || []) if (ax > s[0] - .2 && ax < s[0] + s[1] + .2 && h.y < s[2] + .35 && h.y > s[2] - .4) return true;
      return false;
    };
    return bad(x + dir * .7) && bad(x + dir * 1.15);   // الشقوق الضيّقة لا تُخيف
  }
  machines(dt) {
    for (const o of this.objs) {
      const b = o.body, q = b.getPosition();
      if (o.kind === 'mover') { const d = o.def, s = .5 - .5 * Math.cos((this.t / d.T + o.ph) * Math.PI * 2), tx = d.x + (d.dx || 0) * s, ty = d.y + (d.dy || 0) * s; b.setLinearVelocity(V((tx - q.x) / dt, (ty - q.y) / dt)); }
      if (o.kind === 'crusher') {                // يهبط بسرعة ويصعد ببطء؛ الحجر وحده يوقفه
        const d = o.def, T = d.T, k = ((this.t / T + o.ph) % 1), low = d.y - d.drop; let v = k < d.wait / T ? (d.y - q.y) * 8 : k < (d.wait + .9) / T ? (q.y > low + .02 ? -13 : 0) : q.y < d.y ? d.drop / (T - d.wait - .95) : 0;
        if (v < 0) { v = Math.max(v, (low - q.y) / dt); for (const z of this.objs) if (z.mat === 'stone' && z.body.isDynamic()) { const c = z.body.getPosition(), top = c.y + (z.h ? z.h / 2 : z.r || .6); if (Math.abs(c.x - q.x) < o.w / 2 + (z.w ? z.w / 2 : z.r || .6) - .15 && c.y < q.y && q.y - o.h / 2 + v * dt < top + .03) { v = 0; if (!o.jam) this.emit('thud', { x: c.x, y: top, m: 8, mat: 'metal' }); o.jam = true; } } if (v) o.jam = false; }
        const bottom = q.y - o.h / 2;
        if (v < -1) for (const p of this.ps) { const c = p.body.getPosition(); if (!p.dead && Math.abs(c.x - q.x) < o.w / 2 + .2 && c.y + .8 > bottom - .25 && c.y < q.y) this.later.push(() => this.die('press', p)); }
        if (v < -1) for (const z of this.objs) if (z.kind === 'blob' && Math.abs(z.body.getPosition().x - q.x) < o.w / 2 && z.body.getPosition().y < q.y && z.body.getPosition().y + .5 > bottom) this.later.push(() => this.remove(z, 'splat'));
        if (Math.abs(q.y - low) < .06 && o.wasV < -5 && !o.jam) this.emit('thud', { x: q.x, y: low - o.h / 2, m: 5, mat: 'metal' });
        o.wasV = v; b.setLinearVelocity(V(0, v));
      }
      if (o.kind === 'blob') {
        let near = null, nd = o.see; for (const p of this.ps) { const c = p.body.getPosition(), d = Math.hypot(c.x - q.x, (c.y - q.y) * 1.3); if (!p.dead && d < nd && !this.ray(q.x, q.y + .2, c.x, c.y, true)) { nd = d; near = c; } }
        const v = b.getLinearVelocity(), was = o.angry; o.angry = !!near; if (near && !was) this.emit('growl', { x: q.x, y: q.y });
        if (near) o.vx = Math.sign(near.x - q.x) * 2.15;
        else { if (q.x > o.home + o.range) o.vx = -1.1; else if (q.x < o.home - o.range) o.vx = 1.1; else o.vx = Math.sign(o.vx || 1) * 1.1; const s = Math.sign(o.vx); if (this.ray(q.x, q.y, q.x + s * .75, q.y) || !this.ray(q.x + s * .7, q.y, q.x + s * .7, q.y - 1.4)) { o.vx = -o.vx; o.home = q.x - s * o.range * .5; } }
        b.applyForceToCenter(V(b.getMass() * Math.max(-30, Math.min(30, (o.vx - v.x) * 12)), 0), true);
      }
    }
  }
  forces(dt) {
    for (const o of this.objs) {
      const b = o.body; if (!b.isDynamic()) continue; const q = b.getPosition();
      if (o.balloon && !o.balloon.gone) { const m = b.getMass(); if (m < 4.5) { const v = b.getLinearVelocity(); b.applyForceToCenter(V(-v.x * m, m * G + m * ((q.y > (this.L.top || 8) ? 0 : 1.4) - v.y) * 4), true); } }
      if (o.kind === 'drop' || o.kind === 'umbrella') continue;
      for (const [wx, ww, wy, wd] of this.L.water || []) {
        if (q.x < wx || q.x > wx + ww || q.y > wy + 1.2 || q.y < wy - (wd || 5)) continue;
        const half = o.r || (o.h || .8) / 2, sub = Math.max(0, Math.min(1, (wy - (q.y - half)) / (2 * half))); if (!sub) continue;
        if (o.kind === 'ice' && !o.gone) { this.later.push(() => { if (o.gone) return; const c = o.cost, x = Math.max(wx + 2.2, Math.min(wx + ww - 2.2, q.x)); this.remove(o, 'freeze'); const f = this.add('floe', ww < 4.4 ? wx + ww / 2 : x, wy - .1); f.user = true; f.cost = c; f.word = 'جليد'; }); continue; }
        const m = b.getMass(), v = b.getLinearVelocity(), light = o.mat === 'wood' || o.mat === 'rubber' || o.mat === 'ink';
        b.applyForceToCenter(V(-v.x * m * 2 * sub, m * G * sub * (light ? 1.9 : .5) - v.y * m * 4 * sub), true); b.applyTorque(-b.getAngularVelocity() * b.getInertia() * 3 * sub, true);
        if (!o.wet) { o.wet = true; this.emit('splash', { x: q.x, y: wy }); }
      }
    }
    for (const w of this.winds) {
      w.t -= dt;
      const push = (b, k) => { const q = b.getPosition(), dx = (q.x - w.x) * w.dir; if (dx > -1.5 && dx < 7 && Math.abs(q.y - w.y) < 2.5) b.applyForceToCenter(V(w.dir * k, 0), true); };
      for (const o of this.objs) if (o.body.isDynamic() && o.kind !== 'umbrella') push(o.body, Math.min(11, o.body.getMass() * 26));
      for (const p of this.ps) if (!p.dead && (p.balloon || p.umbrella)) push(p.body, 14);
    }
    this.winds = this.winds.filter(w => w.t > 0);
  }
  rules(dt) {
    const live = this.ps.filter(p => !p.dead).map(p => ({ p, q: p.body.getPosition() }));
    for (const r of this.rains) { r.t -= dt; if (r.t <= 0) { r.t = r.every; r.n++; const x = r.x0 + (r.n * .618034 % 1) * (r.x1 - r.x0); const o = this.add('stone', x, r.y); o.life = 3.4; o.preset = 1; } }
    const near = (o, x, y, d) => { const q = o.body.getPosition(); if (o.r) return Math.hypot(q.x - x, q.y - y) - o.r < d; if (o.kind === 'gate' || o.w) { const a = o.body.getAngle(), c = Math.cos(-a), s = Math.sin(-a), dx = x - q.x, dy = y - q.y, lx = dx * c - dy * s, ly = dx * s + dy * c; return Math.hypot(Math.max(0, Math.abs(lx) - o.w / 2), Math.max(0, Math.abs(ly) - o.h / 2)) < d; } return Math.hypot(q.x - x, q.y - y) < d + .5; };
    for (const o of this.objs.slice()) {
      if (o.gone) continue; const q = o.body.getPosition();
      o.life -= dt; if (o.life <= 0) { this.remove(o, 'fade'); continue; }
      if (q.y < -12 || q.y > 38) { this.remove(o, 'out'); continue; }
      if (o.trap && live.some(l => l.q.x > o.trap[0] && l.q.x < o.trap[1])) { o.trap = null; o.body.setType('dynamic'); o.body.setAwake(true); this.emit('crack', { x: q.x, y: q.y }); }
      if (o.burn) { o.burn -= dt; if (o.burn <= 0) { this.remove(o, 'burn'); continue; } if (o.burn < 1) for (const z of this.objs) if (z !== o && !z.burn && !z.noBurn && FLAMMABLE[z.mat] && this.touching(o, z)) { z.burn = 1.6; this.emit('ignite', { o: z }); } }
      if (o.kind === 'bomb') { o.fuse -= dt; if (o.fuse <= 0) { this.explode(o); continue; } }
      if (o.kind === 'flame') {
        for (const z of this.objs) if (z !== o && !z.burn && !z.noBurn && FLAMMABLE[z.mat] && near(z, q.x, q.y, .75)) { z.burn = 1.6; this.emit('ignite', { o: z }); }
        for (const r of this.ropes) { const e = r.obj.body.getPosition(); if (!r.burn && segDist(q.x, q.y, r.a, [e.x, e.y]) < .8) { r.burn = .9; this.emit('ignite', { rope: r }); } }
        for (const z of this.objs.slice()) if (z.kind === 'balloon' && near(z, q.x, q.y, .5)) this.remove(z, 'pop');
        for (const { p, q: c } of live) if (Math.abs(q.x - c.x) < .62 && q.y > c.y - 1.3 && q.y < c.y + 1.1) this.die('fire', p);
        const bl = this.objs.find(z => z.kind === 'blob' && near(z, q.x, q.y, .25)); if (bl) this.remove(bl, 'splat');
      }
      if (o.kind === 'drop') {
        for (const z of this.objs) {
          if (z.kind === 'flame' && near(z, q.x, q.y, .45)) { this.remove(z, 'douse'); this.remove(o, 'fade'); break; }
          if (z.burn && near(z, q.x, q.y, .25)) { z.burn = 0; this.emit('doused', { o: z }); }
        }
        if (o.gone) continue;
      }
      if (o.kind === 'key') {
        if (!o.on || o.on.dead || o.on.gone) { o.on = null; o.body.setGravityScale(1); const l = !this.held(o) && live.find(l => !l.p.keyObj && Math.hypot(q.x - l.q.x, q.y - l.q.y) < .9); if (l) { o.on = l.p; l.p.keyObj = o; this.emit('take'); } }
        if (o.on) { const c = o.on.body.getPosition(); o.body.setGravityScale(0); o.body.setLinearVelocity(V((c.x - o.on.face * .5 - q.x) * 8, (c.y + 1.1 - q.y) * 8)); }
        const g = this.objs.find(z => z.gate === 'lock' && near(z, q.x, q.y, 1.1)); if (g) { this.remove(g, 'unlock'); this.remove(o, 'fade'); continue; }
      }
      if (o.kind === 'button') {
        let m = 0; const seen = new Set(), walk = body => { for (let e = body.getContactList(); e; e = e.next) { const z = e.other; if (!e.contact.isTouching() || seen.has(z) || !z.isDynamic()) continue; const zq = z.getPosition(); if (zq.y < q.y) continue; seen.add(z); m += z.getMass(); if (seen.size < 12) walk(z); } }; walk(o.body);
        for (const p of this.ps) if (p.grabbed && seen.has(p.grabbed.o.body)) m -= p.grabbed.o.body.getMass();
        if (m >= o.need - .05) o.till = this.t + o.hold; const on = m >= o.need - .05 || this.t < (o.till || 0); if (on !== o.on) { o.on = on; this.emit('button', { o, on }); }
        for (const g of this.objs) if (g.gate === 'button' && g.gid === o.gid) {
const B = this.objs.filter(z => z.kind === 'button' && z.gid === o.gid), open = o.or ? B.some(z => z.on) : B.every(z => z.on);
          const gy = g.body.getPosition().y, under = live.some(l => Math.abs(l.q.x - g.body.getPosition().x) < g.w / 2 + .5 && l.q.y < gy), want = open ? g.y0 + g.h - .15 : under ? gy : g.y0;
          g.body.setLinearVelocity(V(0, Math.max(-3, Math.min(3, (want - gy) * 6))));
        }
      }
    }
    for (const r of this.ropes.slice()) if (r.burn) { r.burn -= dt; if (r.burn <= 0) { this.world.destroyJoint(r.j); this.ropes.splice(this.ropes.indexOf(r), 1); r.obj.body.setAwake(true); this.emit('snap', { x: r.a[0], y: r.a[1] }); } }
    if (this.won) return;
    for (const { p, q: pp } of live) {
      if (p.dead) continue; const feet = pp.y - P.hh; let out = false;
      for (const [wx, ww, wy] of this.L.water || []) if (pp.x > wx && pp.x < wx + ww && pp.y < wy && pp.y > wy - 6) { this.emit('splash', { x: pp.x, y: wy }); this.die('water', p); out = true; }
      for (const [sx, sw, sy] of this.L.spikes || []) if (pp.x > sx - .15 && pp.x < sx + sw + .15 && feet < sy + .3 && feet > sy - .5) { this.die('spikes', p); out = true; }
      if (pp.y < -7) { this.die('fall', p); out = true; }
      const g = this.L.goal; if (!out && g && Math.abs(pp.x - g[0]) < .6 && Math.abs(feet - g[1]) < 1.2) this.reach(p);
    }
    for (const o of this.objs.slice()) if (o.kind === 'blob') { const q = o.body.getPosition(); if ((this.L.water || []).some(w => q.x > w[0] && q.x < w[0] + w[1] && q.y < w[2]) || (this.L.spikes || []).some(z => q.x > z[0] && q.x < z[0] + z[1] && q.y < z[2] + .8)) this.remove(o, 'splat'); }
  }
  touching(a, b) { for (let e = a.body.getContactList(); e; e = e.next) if (e.other === b.body && e.contact.isTouching()) return true; const p = a.body.getPosition(), q = b.body.getPosition(); if (a.kind === 'gate' || b.kind === 'gate') { const [g, o] = a.kind === 'gate' ? [p, q] : [q, p], G = a.kind === 'gate' ? a : b, O = G === a ? b : a; return Math.abs(g.x - o.x) < G.w / 2 + (O.w || 1) / 2 + .3 && Math.abs(g.y - o.y) < G.h / 2 + .4; } return false; }
  reach(p) { if (this.multi) { this.onReach && this.onReach(p); return; } this.won = true; p.target = null; if (p.balloon) this.remove(p.balloon, 'pop'); this.emit('win'); }
  dots() { const u = this.inkUsed, p = this.L.par; return u <= p ? 3 : u <= p * 1.6 + 4 ? 2 : 1; }
}
Sim.P = P; Sim.KINDS = KINDS; Sim.DT = DT;
root.Sim = Sim; if (typeof module !== 'undefined') module.exports = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
