// node test/solve.js [رقم] — يتأكّد أنّ لكلّ مرحلة حلًّا، وأنّ المشي وحده لا يكفي
const Sim = require('../js/sim.js'), { findWord } = require('../js/words.js'), { LEVELS } = require('../js/levels.js');
const only = process.argv[2]; let bad = 0;
const pos = s => { const p = s.p.body.getPosition(); return `${p.x.toFixed(1)},${(p.y - .8).toFixed(1)}`; };
LEVELS.forEach((L, i) => {
  if (only && +only !== i + 1) return;
  const s = new Sim(L), log = [];
  const step = () => { const c = s.objs.find(o => o.kind === 'crusher'); s._cy = c ? c.body.getPosition().y : 0; s.step(); };
  const run = (sec, stop) => { for (let k = 0; k < sec * 60; k++) { step(); if (s.dead || s.won || (stop && stop())) return; } };
  const walk = (x, max = 16) => { s.target = x; let idle = 0; run(max, () => (idle = s.target === null ? idle + 1 : 0) > 30); };
  const at = n => { const o = s.objs.find(o => o.kind === n.slice(1)); const p = o.body.getPosition(); return [p.x, p.y]; };
  const move = (x1, y1, x2, y2, T = 1) => { for (let k = 0; k <= T * 60; k++) { s.moveGrab(x1 + (x2 - x1) * k / T / 60, y1 + (y2 - y1) * k / T / 60); step(); } };
  const smash = h => { const b = s.objs.filter(o => o.kind === 'blob').sort((a, c) => a.body.getPosition().x - c.body.getPosition().x)[0]; const r = at('@rock'); const g = s.grab(...r); if (!g || !g.o) return 'nograb'; const n = s.objs.filter(o => o.kind === 'blob').length; move(r[0], r[1], r[0], h); let c = b.body.getPosition().x; move(r[0], h, c, h, .8 + Math.abs(c - r[0]) / 14); for (let k = 0; k < 240; k++) { const q = b.body.getPosition(), v = b.body.getLinearVelocity(); s.moveGrab(q.x + v.x * .45, h); step(); if (k > 60 && Math.abs(s.grabbed.o.body.getPosition().x - (q.x + v.x * .45)) < .15) break; } s.release(); run(1.2); return n - s.objs.filter(o => o.kind === 'blob').length; };
  run(.5);
  L.sol.forEach((a, ai) => {
    if (s.dead || s.won) return; let [c, ...r] = a, res = '';
    if (c === 'draw') { const q = []; for (let k = 1; k < r[0].length; k++) for (let j = 0; j < 12; j++) q.push([0, 1].map(d => r[0][k - 1][d] + (r[0][k][d] - r[0][k - 1][d]) * j / 11)); res = s.draw(q).msg || 'ok'; run(.3); }
    if (c === 'word') { const w = findWord(r[0]); res = w ? s.word(w, r[1], r[2]).msg || 'ok' : 'UNKNOWN'; run(.8); }
    if (c === 'smash') { const p = s.p.body.getPosition(); res = s.word(findWord(r[0]), p.x - 1.6, 3).msg || 'ok'; run(1); res += smash(r[1]); }
    if (c === 'resmash') res = smash(r[0]);
    if (c === 'wait') run(r[0]);
    if (c === 'until') { run(30, () => r[0](s)); }
    if (c === 'go') walk(r[0], 6);
    if (c === 'drag') { if (typeof r[0] === 'string') { const q = at(r[0]); r = [q[0], q[1], r[2], r[3]]; } const g = s.grab(r[0], r[1]); res = g ? g.msg || 'ok' : 'miss'; if (g && g.o) { move(r[0], r[1], r[2], r[3]); run(.4); const n = L.sol[ai + 1]; s.release(); if (!(n && n[0] === 'drag')) run(1); } }
    if (c === 'holdwalk') { const q = at(r[0]), g = s.grab(...q); res = g && g.o ? 'ok' : 'miss'; move(q[0], q[1], q[0], 3); move(q[0], 3, r[1], r[2], 1.6); run(.8); walk(r[3]); s.release(); run(.8); }
    if (c === 'walk') walk(r[0]);
    if (c === 'popAt') { if (s.p.balloon) s.remove(s.p.balloon, 'pop'); run(3); }
    log.push(`${c}:${res}@${pos(s)}`);
  });
  run(1);
  const n = new Sim(L); n.key = 1; for (let k = 0; k < 60 * 30 && !n.dead && !n.won; k++) n.step();
  const ok = s.won && !n.won; if (!ok) bad++;
  console.log(`${ok ? 'OK ' : 'BAD'} ${i + 1} ${L.name} dead=${s.dead} dots=${s.dots()} ink=${s.inkUsed}/${L.ink} | walk-only: ${n.won ? 'WON!' : n.dead || 'stuck'} @${pos(n)}${ok && !only ? '' : '\n    ' + log.join('  ')}`);
});
process.exit(bad ? 1 : 0);
