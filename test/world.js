// node test/world.js — لاعبون آليّون في العالم المشترك، مع مرآة تستقبل كلّ شيء كما تستقبله الشبكة
const { World, Mirror } = require('../js/world.js'), assert = require('assert');
let mir = null, cards = [], bytes = 0; const wire = d => JSON.parse(JSON.stringify(d));
const recv = d => { d = wire(d); bytes += JSON.stringify(d).length; if (d.t === 'arena') { mir = new Mirror(d.key, d.n); cards.forEach(c => mir.addPlayer(c)); mir.p = mir.ps[0]; } if (d.t === 'join') { if (!cards.some(c => c.pid === d.p.pid)) cards.push(d.p); mir && mir.addPlayer(d.p); } if (d.t === 'left') cards = cards.filter(c => c.pid !== d.pid); if (d.t === 'objs') d.l.forEach(o => mir.addObj(o)); if (d.t === 'ev') d.l.forEach(e => mir.event(e)); };
let now = 0; const W = new World({ all: recv, one: (p, d) => p === 1 && recv(d), snap: b => { bytes += b.byteLength; mir && mir.snap(b, now); } });
const A = W.join('a', 'أحمد', null), B = W.join('b', 'سلمى<b>', 'javascript:alert(1)'); assert.equal(B.av, null); assert.equal(B.name, 'سلمىb');
const run = (s, f) => { for (let i = 0; i < s * 60; i++) { now += 1000 / 60; f && f(); W.tick(1 / 60); mir.tick(1 / 60, now); mir.events.length = 0; } };
const X = q => q.p.body.getPosition().x, go = (q, x) => { q.p.target = x; }, F = q => q.p.body.getPosition().y - .8;
run(1); W.command(1, { t: 'word', k: 'box', x: 10, y: 5 }); W.command(2, { t: 'draw', p: [[22.7, .1], [25, .4], [28.3, .1]] }); W.command(1, { t: 'word', k: 'zzz', x: NaN, y: 0 }); W.command(1, { t: 'draw', p: 'bad' }); run(2);
assert.equal(mir.objs.length, W.sim.objs.length, 'المرآة تطابق'); for (const o of W.sim.objs) { const m = mir.map.get(o.id), p = o.body.getPosition(); assert(Math.hypot(m.body.x - p.x, m.body.y - p.y) < .5, 'موضع ' + o.kind); }
// حمل صديق
const b0 = B.p.body.getPosition(); W.command(1, { t: 'grab', x: b0.x, y: b0.y }); assert(A.p.grabbed); for (let i = 0; i < 60; i++) { W.input(1, [0, 0, 0, b0.x, 5, NaN]); W.tick(1 / 60); now += 16.7; } assert(F(B) > 2, 'رُفع'); W.command(1, { t: 'rel' }); run(1.5); assert(!B.p.dead);
// دفع
W.sim.place(A.p, 5, 0); W.sim.place(B.p, 5.9, 0); run(.3); A.p.face = 1; W.input(1, [0, 0, 1]); run(1); assert(X(B) > 7, 'دُفع ' + X(B));
// تعاون
W.command(1, { t: 'start', g: 'coop' }); run(5.2); assert.equal(W.key, 'coop1');
go(A, 8); run(3); go(B, 16.5); run(5); assert(X(B) > 15, 'عبر B'); go(A, 19); run(5); assert(X(A) > 18, 'عبر A ' + X(A)); go(B, 26); run(4); assert(X(B) > 25); go(A, 31); run(5); go(B, 31); run(3); assert.equal(W.key, 'coop2', 'المرحلة 2');
go(A, 11); run(4); go(B, 9.4); run(3.5); // B يصعد على رأس A
W.sim.place(B.p, X(A) - 1.6, 0); run(.3); W.sim.jump(B.p); B.p.key = 1; run(3, () => { if (F(B) > 1.5 && Math.abs(X(B) - X(A)) < .25) B.p.key = 0; }); assert(F(B) > 1.4, 'على الرأس ' + F(B)); B.p.key = 1; W.sim.jump(B.p); run(1.1); B.p.key = 0; run(.6); assert(X(B) > 13, 'تجاوز البوّابة ' + X(B)); go(B, 16); run(2); go(A, 15); run(3); assert(X(A) > 13.2, 'فُتحت'); console.log('coop1+tower OK');
W.home(); run(1);
// كرة القدم
W.command(2, { t: 'start', g: 'ball' }); run(5.3); assert.equal(W.key, 'ball'); { const b = W.sim.objs.find(o => o.kind === 'ball'); b.body.setTransform({ x: 26.6, y: 1 }, 0); } run(.3); assert.deepEqual(W.goals, [1, 0]); run(160); assert.equal(W.phase, 'free'); console.log('ball OK', W.cups);
// نجاة
W.command(2, { t: 'start', g: 'rain' }); run(5.3); let t = 0; while (W.phase === 'play' && t < 125) { run(1); t++; } console.log('rain ended after', t, 's:', W.gs.text); run(7);
// سباق وملك
W.command(1, { t: 'start', g: 'race' }); run(5.3); assert.equal(W.key, 'race'); W.sim.place(A.p, 91.5, 0); go(A, 93); run(2); assert(A.done); W.sim.place(B.p, 91.5, 0); go(B, 93); run(2); assert.equal(W.phase, 'end'); console.log(W.gs.text); run(7);
W.command(1, { t: 'start', g: 'king' }); run(5.3); W.sim.place(A.p, 13, 3.3); run(21); assert.equal(W.phase, 'end'); console.log(W.gs.text); run(7);
W.leave(2); run(1); assert.equal(W.pl.size, 1); assert.equal(W.sim.ps.length, 1);
bytes = 0; run(10); console.log('plaza idle KB/s', (bytes / 10240).toFixed(2)); console.log('ALL OK');
