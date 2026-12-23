// node test/monkey.js [محاولات] [من] [إلى] — لاعب عشوائيّ: كم مرّة ينجح بالصدفة؟ مقياس تقريبيّ للصعوبة وكاشف للطرق المختصرة
require('../js/levels.js'); require('../js/levels2.js');
const Sim = require('../js/sim.js'), { WORDS } = require('../js/words.js'), { LEVELS } = require('../js/levels.js');
const N = +process.argv[2] || 60, only = +process.argv[3], to = +process.argv[4] || only; let seed = 11; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647;
LEVELS.forEach((L, i) => {
  if (only && (i + 1 < only || i + 1 > to)) return; let win = 0, best = null;
  for (let n = 0; n < N; n++) {
    const s = new Sim(L), log = []; const run = t => { for (let k = 0; k < t * 60 && !s.dead && !s.won; k++) s.step(); };
    run(.3);
    for (let a = 0; a < 14 && !s.dead && !s.won; a++) {
      const p = s.p.body.getPosition(), x = p.x + (R() - .25) * 9, y = p.y + R() * 5 - .5, k = R();
      if (k < .3) { const w = WORDS.filter(w => w.cost <= s.inkLeft() && !(L.ban || []).includes(w.kind)); if (w.length) { const q = w[R() * w.length | 0]; if (s.word(q, x, y).ok) log.push(`${q.names[0]}@${x.toFixed(1)},${y.toFixed(1)}`); } }
      else if (k < .5) { const x2 = p.x + 2 + R() * 8, y1 = p.y - .7, y2 = p.y - .7 + (R() < .5 ? 0 : R() * 5), q = []; for (let j = 0; j <= 10; j++) q.push([p.x + .7 + (x2 - p.x - .7) * j / 10, y1 + (y2 - y1) * j / 10]); if (s.draw(q).ok) log.push(`draw→${x2.toFixed(1)},${y2.toFixed(1)}`); }
      else if (k < .7) { const o = s.objs.filter(o => o.body.isDynamic() || o.trap)[R() * s.objs.length | 0]; if (o) { const c = o.body.getPosition().clone(), g = s.grab(c.x, c.y); if (g && g.o) { for (let j = 0; j < 70 && !s.dead; j++) { s.moveGrab(c.x + (x - c.x) * j / 60, c.y + (y - c.y) * j / 60); s.step(); } s.release(); log.push(`drag ${o.kind}→${x.toFixed(1)},${y.toFixed(1)}`); } } }
      s.target = L.goal[0]; run(1 + R() * 5);
    }
    s.target = L.goal[0]; run(8); if (s.won) { win++; if (!best || log.length < best.length) best = log; }
  }
  console.log(`${i + 1} ${L.name}: ${(win / N * 100).toFixed(0)}%${best ? '  ' + best.join(' | ') : ''}`);
});
