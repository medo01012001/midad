// المراحل 21–100: node test/solve2.js [من] [إلى]
const { LEVELS } = require('../js/levels.js'); require('../js/levels2.js'); const { solve, Sim } = require('./solver.js');
const a = +process.argv[2] || 21, z = +process.argv[3] || 100; let bad = 0;
for (let i = a; i <= z; i++) {
  const L = LEVELS[i - 1], t = Date.now(), q = solve(L), m = new Sim(L); m.key = 1; for (let k = 0; k < 2400 && !m.dead && !m.won; k++) m.step();
  const ok = q.won && !m.won && q.s.inkUsed <= L.par + .01; if (!ok) bad++;
  console.log(ok ? 'OK ' : 'BAD', i, L.name, `w${L.w.toFixed(0)} ink ${q.s.inkUsed}/${L.par}/${L.ink} t${q.s.t.toFixed(0)}s runs ${q.n} ${Date.now() - t}ms`, m.won ? 'WALK WINS' : '', process.argv[4] ? q.picks.join() : '', q.won ? '' : `dead=${q.s.dead} ${L.rooms}\n     ${q.log.slice(-9).join(' ')}`);
}
process.exit(bad ? 1 : 0);
