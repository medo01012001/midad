/* غرف المراحل المتقدّمة: كلّ غرفة عقبة، والمرحلة سلسلة غرف تتقاسم الحبر والأدوات.
   كلّ غرفة تكتب أرضها وأشياءها، ومعها خطوات حلّها (للاختبار الآليّ فقط) */
(function (root) {
const COST = { plank: 20, ladder: 20, rock: 15, box: 12, ball: 10, tree: 18, cloud: 30, balloon: 25, spring: 25, flame: 15, water: 15, ice: 20, wind: 12, bomb: 25, key: 15, umbrella: 20 };
const AR = { ladder: 'سلم', rock: 'صخرة', spring: 'نابض', flame: 'نار', water: 'ماء', ice: 'جليد', bomb: 'قنبلة', key: 'مفتاح', umbrella: 'مظلة', balloon: 'بالون' };
class B {
  constructor() { this.x = 0; this.y = 0; this.g = []; this.o = []; this.water = []; this.spikes = []; this.rain = []; this.sol = []; this.ink = 0; this.use = new Set(); this.n = 0; this.nid = 1; this.pen = false; this.ice = false; this.dry = false; }
  floor(w) { const l = this.g[this.g.length - 1]; if (l && !l.slab && l[1] === this.y && Math.abs(l[0] + l[2] - this.x) < 1e-6) l[2] += w; else this.g.push([this.x, this.y, w, this.y + 6]); this.x += w; }
  slab(x, y, w, h, thin) { const s = [x, y + h, w, h]; if (thin) s.push(1); Object.defineProperty(s, 'slab', { value: 1 }); this.g.push(s); }
  lintel(x, w = 3) { this.slab(x - w / 2, this.y + 3, w, 7); }
  pit(w, d = 2.2) { const y = this.y; this.g.push([this.x, y - d, w, y - d + 6]); this.spikes.push([this.x, w, y - d]); this.x += w; }
  sea(w, s = -.8) { this.water.push([this.x, w, this.y + s]); this.x += w; }
  put(k, dx, dy, o = {}) { const t = o.tag || k + ++this.n; this.o.push({ k, x: this.x + dx, y: this.y + dy, ...o, tag: t }); return '#' + t; }
  do(...s) { this.sol.push(...s); }
  word(k, x, y) { this.ink += COST[k]; this.use.add(k); const t = 'w' + ++this.n; this.do(['word', AR[k], x, y, t]); return '#' + t; }
  // زرّ في حفرة ضحلة: يستقرّ فيها الثقل ويمرّ اللاعب فوقه
  nest(id, need = 2) { this.g.push([this.x, this.y - 1.3, 1.6, this.y + 4.7]); this.o.push({ k: 'button', x: this.x + .8, y: this.y - 1.3, id, need }); this.x += 1.6; }
  gate(t, dx, o = {}) { this.o.push({ k: 'gate', t, x: this.x + dx - .3, y: this.y, w: .6, h: 3, ...o }); this.lintel(this.x + dx); }
  walk(dx) { this.do(['walk', this.x + dx]); }
}
/* o: خيارات الغرفة. b.x هو بداية الغرفة، وفي نهايتها يقف اللاعب على أرض آمنة */
const R = {
  // جسر مرسوم
  bridge(b, w = 3.5, wet = 1) { b.floor(1.5); b.walk(-1.6); b.pen = true; const y = b.y, c = Math.ceil((w + .7) * 4) + 1; b.do(['draw', [[b.x - .3, y + .1], [b.x + w + .3, y + .1]]]); b.ink += c; wet ? b.sea(w) : b.pit(w); b.floor(2.5); b.walk(-1.2); },
  // لوح موجود: ارفعه وضعه
  plank(b, w = 3.6) { b.floor(8); const t = b.put('plank', -3.6, .2); b.walk(-7.2); b.pit(w); b.do(['drag', t, 0, b.x - w / 2, b.y + 2.4], ['drag', t, 0, b.x - w / 2, b.y + .25]); b.floor(2.5); b.walk(-1); },
  // جدار بسلّم
  ladder(b, h = 3.3) { b.floor(2.5); b.word('ladder', b.x - .7, b.y + 2.4); b.last = [b.x - .7, b.y]; b.y += h; b.floor(3); b.walk(-1.4); },
  // السلّم نفسه من جديد
  again(b, h = 3.3) { b.floor(3.5); const [lx, ly] = b.last, top = Math.max(ly, b.y) + 13.5; b.walk(-3.2); b.do(['drag', '@ladder', 0, lx, top], ['drag', '@ladder', 0, b.x - .7, top], ['drag', '@ladder', 0, b.x - .7, b.y + 2.2]); b.last = [b.x - .7, b.y]; b.y += h; b.floor(3); b.walk(-1.4); },
  down(b, h = 2.6) { b.y -= h; b.floor(3); b.walk(-1.2); },
  spring(b, h = 5) { b.floor(3.6); b.word('spring', b.x - 1.4, b.y + .6); b.y += h; b.floor(3.4); b.walk(-1.4); },
  // حجر يسدّ حفرة
  block(b) { b.floor(6.5); const t = b.put('block', -3, 1.1); b.walk(-5.6); b.pit(2.3); b.do(['drag', t, 0, b.x - 1.15, b.y + 2.9], ['drag', t, 0, b.x - 1.15, b.y - .8]); b.floor(2.2); b.walk(-1); },
  trap(b) { b.floor(7.5); const t = b.put('boulder', -3.4, 5.6, { trap: [b.x - 5.2, b.x - 2.8] }); b.walk(-6.6); b.pit(2.3); b.do(['drag', t, 0, b.x - 1.15, b.y + 4], ['drag', t, 0, b.x - 1.15, b.y - 1]); b.floor(2.2); b.walk(-1); },
  // صخرة ثقيلة معلّقة: احرق الحبل
  rope(b) { b.floor(3); b.walk(-1.7); b.pit(2.4); const x = b.x - 1.2; b.o.push({ k: 'boulder', x, y: b.y + 4.6, rope: 3.2, heavy: 1, tag: 'h' + ++b.n }); b.slab(x - 1.5, b.y + 7.8, 3, .8); b.word('flame', x - .4, b.y + 6.8); b.do(['wait', 9]); b.floor(2.4); b.walk(-1); },
  wood(b) { b.floor(6); b.gate('wood', -1.6); b.walk(-5); b.word('flame', b.x - 2.3, b.y + 1); b.do(['wait', 7.5]); b.floor(1); b.walk(-.6); },
  crack(b, two) { b.floor(6.2); b.gate('crack', -1, { w: 1.2 }); b.walk(-5.6); b.word('bomb', b.x + (two ? .75 : -1.9), b.y + .6); if (two) { b.floor(4); b.gate('crack', -1, { w: 1.2 }); } b.do(['wait', 3.6]); b.floor(1.5); b.walk(-.6); },
  lock(b) { b.floor(4.4); b.gate('lock', -1.2, { w: .8 }); b.walk(-3.4); b.word('key', b.x - 2.8, b.y + 1.1); b.do(['wait', 1]); b.floor(1); b.walk(-.6); },
  // زرّ يحتاج ثقلًا، وبوّابة بعده
  button(b, own) { const id = b.nid++; b.floor(3); b.walk(-2.2); b.nest(id); const x = b.x - .8; if (own) { b.do(['drag', b.R, 0, x, b.y + 5], ['drag', b.R, 0, x, b.y + .3]); b.R = null; } else b.word('rock', x, b.y + 1.6); b.floor(5); b.gate('button', -1.2, { id }); b.do(['wait', 1.6]); b.floor(1.2); b.walk(-.6); },
  flames(b, n = 1) { b.floor(3); b.walk(-1.8); for (let i = 0; i < n; i++) { b.floor(3); for (const d of [-2.1, -1.1]) b.o.push({ k: 'flame', x: b.x + d, y: b.y + .3, fixed: 1 }); b.word('water', b.x - 1.6, b.y + 1.4); b.do(['wait', 1.5]); b.lintel(b.x - 1.6, 3); b.floor(1.8); b.walk(-1); } },
  // مخلوق حبر تسقط عليه صخرة
  blob(b, own) { b.floor(9); b.put('blob', -2.6, .5, { range: 1.4, see: 5 }); if (own) b.rock = b.R; if (!b.rock) { b.walk(-8.4); b.rock = b.word('rock', b.x - 9.8, b.y + 2.4); b.do(['wait', 1]); } b.do(['resmash', b.rock, b.y + 5.5], ['drag', b.rock, 0, b.x - (b.near ? 13.2 : 11), b.y + 5], ['drag', b.rock, 0, b.x - (b.near ? 13.2 : 11), b.y + .9]); b.near = 0; b.floor(1); b.walk(-.6); },
  // صخرة تُعطى للّاعب، ومكبس عريض تُسنده بها
  give(b) { b.floor(3.4); b.o.push({ k: 'rock', x: b.x - 1.2, y: b.y + .7, tag: 'R' + ++b.n }); b.R = '#R' + b.n; b.near = 1; b.walk(-2.4); },
  jam(b, w = 6, T = 2.6) { b.near = 0; b.floor(w + 7.2); const c = b.x - w / 2 - 4; b.o.push({ k: 'crusher', x: c, y: b.y + 5, w, h: 2, drop: 4, T, wait: .5, ph: b.n++ * .37 % 1 }); b.do(['holddash', b.R, c - w / 2 - 1.3, c - w / 2 + 1, b.y + 2.75, b.x - .8, T]); },
  // مكبس يُعبر في لحظته
  press(b, T = 2.5, w = 2, wait = .35) { b.floor(1.6 + w + 1.8); const c = b.x - 1.8 - w / 2; b.do(['walk', c - w / 2 - .8]); b.o.push({ k: 'crusher', x: c, y: b.y + 4.6, w, h: 2, drop: 3.6, T, wait, ph: b.n++ * .37 % 1 }); b.do(['dash', b.x - .8, T]); },
  mover(b, w = 8, T = 7) { b.floor(1); b.walk(-1); const m = 2.2; b.o.push({ k: 'mover', x: b.x + 1.3, y: b.y - .2, w: m, h: .4, dx: w - 2.6, T, ph: b.n++ * .29 % 1 }); b.do(['dash', b.x + 1.3, T, 1]); b.x += w; b.floor(2.4); b.do(['dash', b.x - 1.2, T, 1]); },
  lift(b, h = 3.8, T = 6) { b.floor(1); b.walk(-1); b.o.push({ k: 'mover', x: b.x + 1.9, y: b.y - .2, w: 3.4, h: .4, dy: h, T, ph: b.n++ * .23 % 1 }); b.do(['dash', b.x + 1.9, T, 1]); b.x += 3.8; b.y += h; b.floor(2.6); b.do(['dash', b.x - 1.2, T, 1]); },
  frost(b, n = 1) { b.dry = true; for (let i = 0; i < n; i++) { b.floor(2.4); b.walk(-1.4); b.word('ice', b.x + 2.1, b.y + .8); b.sea(4.2, -.15); b.floor(2.4); b.walk(-1.2); } },
  seesaw(b, h = 6.2) { b.floor(12); const x = b.x; b.o.push({ k: 'seesaw', x: x - 3.6, y: b.y, w: 7, a: .32 }); const t = b.put('boulder', -9.4, 7.5, { r: .95, trap: [-99, -98] }), y = b.y; b.y += h; b.floor(3.4); b.do(['push', x - .6], ['drag', t, 0, x - 6.2, y + 9.2], ['walk', b.x - 1.4]); },
  lure(b) { b.floor(2.6); const x = b.x, id = b.nid++; b.g.push([x, b.y - 2.2, 2.4, b.y + 3.8]); b.o.push({ k: 'button', x: x + 1.2, y: b.y - 2.2, id, need: .8 }, { k: 'blob', x: x + 6.4, y: b.y + .5, range: 1.5, see: 8, tag: 'L' }); b.x += 2.4; b.floor(12); b.gate('button', -1.6, { id }); b.do(['walk', x - 1.6], ['until', s => { const o = s.objs.find(o => o.tag === 'L'); return !o || o.body.getPosition().y < b.y0 - 1; }], ['wait', .6], ['draw', [[x - .3, b.y + .1], [x + 2.75, b.y + .1]]]); b.pen = true; b.ink += 14; b.y0 = b.y; b.walk(-.6); },
  // ---- الريح: المظلّة تبقى معك
  brolly(b) { b.floor(3); b.walk(-1.6); b.word('umbrella', b.x - 1.6, b.y + 2); },
  shaft(b, h = 5) { b.floor(4.4); b.put('fan', -1.4, 0, { w: 2.6, h: h + 1 }); b.y += h; b.floor(3); b.do(['fly', b.x - 1.4]); },
  drift(b, w = 8) { b.floor(2.6); const x = b.x; b.o.push({ k: 'fan', x: x + w / 2 - .4, y: b.y - 1.2, w: w + 2.4, h: 3.2, tag: 'f' + ++b.n }); b.pit(w, 1.2); b.floor(3); b.do(['fly', b.x - 1.2]); },
  storm(b, w = 10) { const x = b.x; b.floor(w); b.rain.push({ x0: x + .5, x1: b.x - .5, y: b.y + 13, every: .22 }); b.walk(-.6); },
  // ---- المصنع
  belt(b, v = -1.6, w = 6) { b.o.push({ k: 'belt', x: b.x, y: b.y, w, v }); b.g.push([b.x, b.y - .3, w, b.y + 5.7]); b.x += w; b.floor(1.6); b.walk(-.7); },
  mill(b, v = -1.2, T = 3.4) { b.floor(1.2); b.walk(-.7); const w = 7; b.o.push({ k: 'belt', x: b.x, y: b.y, w, v }, { k: 'crusher', x: b.x + 3.5, y: b.y + 4.6, w: 2, h: 2, drop: 3.6, T, wait: 1.1, ph: b.n++ * .31 % 1 }); b.g.push([b.x, b.y - .3, w, b.y + 5.7]); b.x += w; b.floor(1.8); b.do(['dash', b.x - .8, T]); },
  feed(b) { const id = b.nid++; b.floor(3.4); b.walk(-2.6); const x = b.x; b.g.push([x, b.y - .3, 6, b.y + 5.7]); b.o.push({ k: 'belt', x, y: b.y, w: 6, v: 2.2 }); b.x += 6; b.nest(id); b.slab(x + 2.2, b.y + 3, 6.7, 7); b.floor(5); b.gate('button', -1.6, { id }); b.word('rock', x + 1, b.y + 1); b.do(['wait', 5]); b.walk(-.6); },
  // ---- الأبواب
  door(b, c) { b.floor(3.4); const x = b.x; b.slab(x, b.y - 6, 2, 22); b.x += 2; b.floor(4); b.o.push({ k: 'portal', x: x - 1.2, y: b.y + .85, x2: x + 3.4, y2: b.y + .85, c, tag: 'p' + ++b.n }); b.do(['port', x - 1.2]); b.walk(-.8); },
  attic(b, c) { b.floor(3); b.word('ladder', b.x - .7, b.y + 2.4); b.last = [b.x - .7, b.y]; const y = b.y; b.y += 3.3; b.floor(3.6); const x = b.x; b.slab(x, y - 6, 2, 26); b.x += 2; b.y = y; b.floor(4); b.o.push({ k: 'portal', x: x - 1, y: y + 4.15, x2: x + 3.4, y2: y + .85, c, tag: 'p' + ++b.n }); b.do(['port', x - 1]); b.walk(-.8); },
  vault(b, own, c = '#ffce3a') { const id = b.nid++; b.floor(5.4); b.walk(-4.6); const x = b.x - 1.9; b.o.push({ k: 'portal', x, y: b.y + 3.3, x2: x + 5, y2: b.y + 7, c, tag: 'p' + ++b.n }); b.floor(8.6); b.slab(x + 3, b.y + 3.6, 4, .6); b.slab(x + 3, b.y + 4.2, .5, 5.4); b.slab(x + 6.5, b.y + 4.2, .5, 5.4); b.slab(x + 3, b.y + 9.6, 4, .6); b.o.push({ k: 'button', x: x + 5, y: b.y + 4.2, id, need: 2 }); let t = b.R; if (own) b.R = null; else { t = b.word('rock', b.x - 9.6, b.y + 3.4); b.do(['wait', 1]); } b.do(['drag', t, 0, x, b.y + 5.4], ['drag', t, 0, x, b.y + 3.3], ['wait', 1.4]); b.gate('button', -.9, { id }); b.floor(1.4); b.walk(-.6); },
  // ---- النور
  ray(b, T = 2.4, on = .5) { b.floor(3.6); b.o.push({ k: 'beam', x: b.x - 1.6, y: b.y + 5.6, T, on, ph: b.n++ * .43 % 1, tag: 'b' + b.n }); b.slab(b.x - 2.4, b.y + 5.9, 1.6, 1); b.do(['walk', b.x - 2.9]); b.do(['dash', b.x - .7, T]); },
  roof(b) { b.floor(7.6); const t = b.put('box', -6, .65); b.o.push({ k: 'beam', x: b.x - 2, y: b.y + 6.6, tag: 'b' + ++b.n }); b.slab(b.x - 2.8, b.y + 6.9, 1.6, 1); b.do(['walk', b.x - 7.3]); b.do(['holdwalk', t, b.x - 2, b.y + 2.7, b.x - .6]); },
  comb(b, n = 3, T = 3) { b.floor(1.4); b.walk(-.8); const x = b.x, p = b.n * .3; b.floor(n * 1.7 + 1.6); for (let i = 0; i < n; i++) b.o.push({ k: 'beam', x: x + .6 + i * 1.7, y: b.y + 5.6, T, on: .55, ph: (3 - i * .515 / T + p) % 1, tag: 'b' + ++b.n }); b.slab(x, b.y + 5.9, n * 1.7 - .4, 1); b.do(['dash', b.x - .7, T]); },
  // ---- الورق الهشّ
  flake(b, n = 4) { b.floor(1.2); for (let i = 0; i < n; i++) { b.o.push({ k: 'crumble', x: b.x + .03, y: b.y, w: 1.44, delay: .55, tag: 'c' + ++b.n }); b.x += 1.5; } b.spikes.push([b.x - n * 1.5, n * 1.5, b.y - 5]); b.g.push([b.x - n * 1.5, b.y - 5, n * 1.5, b.y + 1]); b.floor(2.2); b.walk(-1); },
  rush(b, T = 3) { b.floor(1.4); b.walk(-.9); const x = b.x; for (let i = 0; i < 5; i++) b.o.push({ k: 'crumble', x: x + i * 1.5 + .03, y: b.y, w: 1.44, delay: .5, tag: 'c' + ++b.n }); b.o.push({ k: 'beam', x: x + 3.75, y: b.y + 5.6, T, on: .55, ph: b.n * .3 % 1, tag: 'b' + ++b.n }); b.slab(x + 2.9, b.y + 5.9, 1.7, 1); b.spikes.push([x, 7.5, b.y - 5]); b.g.push([x, b.y - 5, 7.5, b.y + 1]); b.x += 7.5; b.floor(2); b.do(['dash', b.x - .8, T]); },
  // سير أسرع من خطوتك: ارسم فوقه طريقًا
  fast(b, w = 5) { b.floor(1.6); b.walk(-1.6); b.pen = true; const y = b.y; b.do(['draw', [[b.x - .3, y + .12], [b.x + w + .3, y + .12]]]); b.ink += Math.ceil((w + .7) * 4) + 1; b.o.push({ k: 'belt', x: b.x, y, w, v: -4.4 }); b.g.push([b.x, y - .3, w, y + 5.7]); b.x += w; b.floor(2.4); b.walk(-1.1); },
  stamp(b, T = 2.8) { b.floor(1.4); b.walk(-.9); const x = b.x; for (let i = 0; i < 4; i++) b.o.push({ k: 'crumble', x: x + i * 1.5 + .03, y: b.y, w: 1.44, delay: .5, tag: 'c' + ++b.n }); b.o.push({ k: 'crusher', x: x + 3, y: b.y + 4.8, w: 2.2, h: 2, drop: 3.4, T, wait: .7, ph: b.n * .3 % 1 }); b.spikes.push([x, 6, b.y - 5]); b.g.push([x, b.y - 5, 6, b.y + 1]); b.x += 6; b.floor(2); b.do(['dash', b.x - .8, T]); },
  sky(b, w = 13, rain) { b.floor(5.4); b.slab(b.x - 4.6, b.y + 3, 1, 22); b.walk(-1.6); const x = b.x; b.word('balloon', x - 1.6, b.y + 2.4); if (rain) b.rain.push({ x0: x + 1, x1: x + w - 1, y: b.y + 14, every: .3 }); b.spikes.push([x, w, b.y - 5]); b.g.push([x, b.y - 5, w, b.y + 1]); b.x += w; b.floor(5); b.do(['float', b.x - 3], ['pop']); b.walk(-.8); },
  race(b, hold = 4.4) { const id = b.nid++; b.floor(3); b.o.push({ k: 'button', x: b.x - 1.4, y: b.y, id, need: 1, hold }); b.floor(1.6); const x0 = b.x - 3; b.walk(-.7); b.pen = true; b.do(['draw', [[b.x - .3, b.y + .1], [b.x + 3.8, b.y + .1]]]); b.ink += 18; b.sea(3.5); b.floor(5); b.gate('button', -1.4, { id }); b.do(['walk', x0 - .2], ['walk', b.x - .5]); },
};
function make(ch, name, tip, rooms, o = {}) {
  const b = new B(); b.floor(4); b.start = [2.4, 0]; b.y0 = 0;
  for (const r of rooms) { const [f, ...a] = Array.isArray(r) ? r : [r]; R[f](b, ...a); }
  b.floor(3.6); const goal = [b.x - 2.4, b.y]; b.do(['walk', goal[0]]);
  const keep = new Set([...b.use, ...(o.also || [])]), ban = Object.keys(COST).filter(k => !keep.has(k)), top = Math.max(0, ...b.g.filter(g => !g.slab).map(g => g[1]));
  const ink = b.ink ? b.ink + (o.spare || 0) : 0;
  return { ch, name, tip, ink, par: b.ink, w: b.x, start: b.start, goal, g: b.g.map(g => g.slice()), water: b.water, spikes: b.spikes, rain: b.rain, o: b.o, ban, nodraw: b.pen ? 0 : 1, top: top + 6, carry: rooms.some(r => /jam|roof/.test(r)), minH: rooms.some(r => /vault|roof|sky|rope|seesaw|trap|jam/.test(r)) ? 14 : 12.5, sol: b.sol, rooms: rooms.map(r => Array.isArray(r) ? r[0] : r) };
}
root.ROOMS = { R, make, COST }; if (typeof module !== 'undefined') module.exports = root.ROOMS;
})(typeof window !== 'undefined' ? window : globalThis);
