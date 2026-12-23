// حلّال المراحل: ينفّذ خطوات الحلّ، ويبحث وحده عن اللحظة المناسبة لكلّ عبور موقوت (dash) بالرجوع والإعادة
const Sim = require('../js/sim.js'), { findWord } = require('../js/words.js');
const slots = T => Math.max(14, Math.ceil(T / .2));
function play(L, picks, log) {                 // يُعيد {s, fail: رقم العبور الذي فشل}
  const s = new Sim(L); let di = -1;
  const run = (sec, stop) => { for (let k = 0; k < sec * 60; k++) { s.step(); if (s.dead || s.won || (stop && stop())) return; } };
  const px = () => s.p.body.getPosition().x, walk = (x, max = 24) => { s.target = x; let idle = 0; run(max, () => (idle = s.target === null ? idle + 1 : 0) > 24); };
  const get = n => n[0] === '#' ? s.objs.find(o => o.tag === n.slice(1)) : s.objs.find(o => o.kind === n.slice(1)), at = n => { const o = get(n); if (!o) return [NaN, NaN]; const p = o.body.getPosition(); return [p.x, p.y]; };
  const move = (x1, y1, x2, y2, T) => { T = T || .5 + Math.hypot(x2 - x1, y2 - y1) / 14; for (let k = 0; k <= T * 60; k++) { s.moveGrab(x1 + (x2 - x1) * k / T / 60, y1 + (y2 - y1) * k / T / 60); s.step(); } };
  run(.5);
  for (let i = 0; i < L.sol.length; i++) {
    if (s.dead || s.won) break; let [c, ...r] = L.sol[i], res = '';
    if (c === 'draw') { const q = []; for (let k = 1; k < r[0].length; k++) for (let j = 0; j < 12; j++) q.push([0, 1].map(d => r[0][k - 1][d] + (r[0][k][d] - r[0][k - 1][d]) * j / 11)); res = s.draw(q).msg || 'ok'; run(.3); }
    if (c === 'word') { const w = findWord(r[0]); const z = w ? s.word(w, r[1], r[2]) : { msg: 'UNKNOWN' }; res = z.msg || 'ok'; if (z.o) z.o.tag = r[3]; run(.8); }
    if (c === 'wait') run(r[0]);
    if (c === 'until') run(30, () => r[0](s));
    if (c === 'walk') { walk(r[0]); if (Math.abs(px() - r[0]) > .6 && !s.won) { res = 'SHORT'; } }
    if (c === 'fly') { s.target = null; const d = Math.sign(r[0] - px()); s.key = d; run(12, () => (r[0] - px()) * d < .15); s.key = 0; run(.8); if (Math.abs(px() - r[0]) > 1.2) res = 'SHORT'; }
    if (c === 'port') { s.target = r[0]; const x = px(); let was = x; run(8, () => { const j = Math.abs(px() - was) > 1.5; was = px(); return j; }); run(.3); }
    if (c === 'push') { s.key = 1; run(8, () => px() > r[0] - .2); s.key = 0; run(.4); s.target = r[0] + 2; run(1.3); }
    if (c === 'float') { s.key = 1; run(16, () => px() > r[0]); s.key = 0; run(.6); }
    if (c === 'pop') { if (s.p.balloon) s.remove(s.p.balloon, 'pop'); run(2.4); }
    if (c === 'drag') { const q = at(r[0]), g = s.grab(...q); res = g ? g.msg || 'ok' : 'miss'; if (g && g.o) { move(q[0], q[1], r[2], r[3]); run(.35); const n = L.sol[i + 1]; if (!(n && n[0] === 'drag' && n[1] === r[0])) { s.release(); run(.9); } else s.release(); } }
    if (c === 'resmash') { const b = s.objs.filter(o => o.kind === 'blob').sort((a, z) => Math.abs(a.body.getPosition().x - px()) - Math.abs(z.body.getPosition().x - px()))[0], h = r[1]; let q = at(r[0]); const g = b && s.grab(...q); if (g && g.o) { move(q[0], q[1], q[0], h); const c = b.body.getPosition().x; move(q[0], h, c, h); for (let k = 0; k < 240 && !b.gone; k++) { const z = b.body.getPosition(), v = b.body.getLinearVelocity(); s.moveGrab(z.x + v.x * .45, h); s.step(); if (k > 60 && s.grabbed && Math.abs(s.grabbed.o.body.getPosition().x - (z.x + v.x * .45)) < .15) break; } s.release(); run(1.2); } res = b && b.gone ? 'ok' : 'MISS'; }
    if (c === 'holdwalk') { const q = at(r[0]), g = s.grab(...q); res = g && g.o ? 'ok' : 'miss'; move(q[0], q[1], q[0], r[2] + .3); move(q[0], r[2] + .3, r[1], r[2]); run(.8); walk(r[3]); s.release(); run(.8); if (Math.abs(px() - r[3]) > .7) res += ' SHORT'; }
    if (c === 'holddash') { di++; if (picks[di] == null) picks[di] = 0; const q = at(r[0]), g = s.grab(...q); res = g && g.o ? 'ok' : 'miss'; move(q[0], q[1], q[0], r[3] + .5); move(q[0], r[3] + .5, r[1], r[3]); run(picks[di] * r[5] / slots(r[5])); move(r[1], r[3], r[2], r[3], .45); run(1); if (!s.dead) walk(r[4]); const bad = s.dead || Math.abs(px() - r[4]) > .7; const z = at(r[0]); if (!bad) { move(r[2], r[3], r[2] - 2.6, r[3], .4); move(r[2] - 2.6, r[3], r[2] - 2.6, r[3] + 6, .5); move(r[2] - 2.6, r[3] + 6, r[4] - 1.9, r[3] + 6, .9); move(r[4] - 1.9, r[3] + 6, r[4] - 1.9, r[3] - 1.6, .7); } s.release(); run(.8); if (bad) { if (log) log.push('hold FAIL ' + res + ' @' + px().toFixed(1)); return { s, fail: di }; } }
    if (c === 'dash') { di++; if (picks[di] == null) picks[di] = 0; run(picks[di] * r[1] / slots(r[1])); if (!s.dead) { const gn = s.p.body.getPosition().y; s.target = r[0]; let idle = 0; run(9, () => (idle = s.target === null ? idle + 1 : 0) > 12); if (r[2]) run(.1); } if (s.dead || (Math.abs(px() - r[0]) > .7 && !r[2] && !s.won) || (r[2] && s.p.body.getPosition().y < -3) || (r[2] && Math.abs(px() - r[0]) > 1.3 && !s.won && !onMover(s))) { if (log) log.push('dash FAIL'); return { s, fail: di }; } }
    if (log) { const p = s.p.body.getPosition(); log.push(`${c}${c === 'word' ? '(' + r[0] + ')' : ''}:${res}@${p.x.toFixed(1)},${(p.y - .8).toFixed(1)}`); }
  }
  run(1); return { s, fail: s.won ? -1 : di, end: 1 };
}
const onMover = s => s.p.ground && s.p.ground.kind === 'mover';
function solve(L, max = 400) {
  const picks = [], lim = L.sol.filter(s => /dash/.test(s[0])).map(s => slots(s[0] === 'dash' ? s[2] : s[6])); let r, n = 0;
  while (n++ < max) {
    r = play(L, picks); if (r.s.won) break; let i = r.fail; if (i < 0) break; picks.length = i + 1; picks[i]++;
    while (i >= 0 && picks[i] >= lim[i]) { picks.length = i; i--; if (i >= 0) picks[i]++; } if (i < 0) break;
  }
  const log = []; const f = play(L, r.s.won ? picks.slice() : picks.length ? picks : [], log); return { won: f.s.won, s: f.s, picks: picks.slice(), log, n };
}
module.exports = { solve, play, Sim };
