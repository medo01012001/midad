/* العالم المشترك: الربط بين World/Mirror والشبكة والواجهة */
const Party = (() => {
  const $ = id => document.getElementById(id), cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3), EMO = ['👋', '😂', '❤️', '😮', '💃', '😢'], TEAM = ['#ffce3a', '#ff8fb0'];
  let net = null, W = null, M = null, me = null, meta = new Map(), code = '', hooks = {}, gs = null, inp = { dir: 0, j: 0, s: 0, gx: NaN, gy: NaN, tx: NaN }, sentAt = 0, frameAt = 0, holding = false, alive = false, tags = new Map(), av = null, name = '', busy = false, toastT = 0;
  const sim = () => (W ? W.sim : M);

  function shrink(src) { return new Promise(ok => { const im = new Image(); im.onload = () => { const h = 170, w = Math.max(24, Math.min(260, Math.round(im.width / im.height * h))), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); const a = c.toDataURL('image/webp', .85); ok(a.length < 69000 ? a : null); }; im.onerror = () => ok(null); im.src = src; }); }
  const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from({ length: 4 }, () => A[Math.random() * A.length | 0]).join(''); };

  /* ---------- صاحب العالم ---------- */
  async function host(c, epoch, fresh) {
    const pids = new Map(), byPid = pid => [...pids].find(x => x[1] === pid)?.[0];
    const n = new Net.Host(c, cid, epoch, {
      input: (id, b) => { const pid = pids.get(id); if (pid && W && b.byteLength === 24) W.input(pid, new Float32Array(b)); },
      joined: () => {}, left: id => { const pid = pids.get(id); pids.delete(id); if (pid && W) { const q = W.pl.get(pid); if (q) toast(`غادر ${q.name}`); W.leave(pid); } roster(); },
      msg: (id, d) => { if (!W) return; if (d.t === 'hi' && !pids.has(id)) { pids.set(id, 0); const q = W.join(id, d.name, d.av); if (!q) { pids.delete(id); n.send(id, { t: 'full' }); return; } View.addHero(q.p, q.av); toast(`انضمّ ${q.name}`); roster(); hooks.sound && hooks.sound('take'); return; } const pid = pids.get(id); if (pid) W.command(pid, d); },
      demote: () => { if (!alive) return; const k = code; drop(); alive = true; status('نعود إلى العالم...'); enter(() => client(k, 9000)); },
    });
    await n.open(fresh); if (!alive) { n.close(); return; } net = n; code = c;
    // ترتيب الرسائل: من لم يستلم رقمه بعد لا يصله شيء قبل "you"
    const pidOf = id => pids.get(id); W = new World({ all: d => { for (const [id] of pids) if (pidOf(id)) n.send(id, d); }, one: (pid, d) => { const id = [...pids].find(x => x[1] === pid)?.[0] || W && W.pl.get(pid)?.cid; if (id && id !== cid) { if (pids.get(id) === 0) pids.set(id, pid); n.send(id, d); } }, snap: b => pids.size && n.snap(b) });
    const q = W.join(cid, name, av); W.hostPid = q.pid; me = q.pid; W.sim.p = q.p; W.onTip = s => hooks.tip(s); W.onState = d => state(d); W.onFan = fan; W.onLoad = () => { W.sim.p = W.pl.get(me).p; reload(); }; reload(); W.state(); roster();
  }
  function roster() { if (W && net) { const r = [...W.pl.values()].map(q => [q.pid, q.cid]); net.all({ t: 'roster', r }); } }

  /* ---------- ضيف في العالم ---------- */
  let ros = [];
  async function client(c, timeout) {
    let C; C = new Net.Client(c, cid, name, { snap: b => { if (M) M.snap(b, performance.now()); }, msg: d => got(d), lost: () => { if (alive && net === C) migrate(); } });
    await C.open(timeout); if (!alive) { C.close(); return; } net = C; code = c; W = null; meta.clear(); C.send({ t: 'hi', name, av });
  }
  function got(d) {
    if (d.t === 'you') me = d.pid;
    else if (d.t === 'join') { const isNew = !meta.has(d.p.pid); meta.set(d.p.pid, d.p); if (M && M.ready) { const p = M.addPlayer(d.p); if (p) { View.addHero(p, p.av); if (isNew) toast(`انضمّ ${p.name}`); } } }
    else if (d.t === 'left') { const c = meta.get(d.pid); meta.delete(d.pid); if (M) { const p = M.ps.find(p => p.id === d.pid); if (p) { View.dropHero(p); M.ps.splice(M.ps.indexOf(p), 1); } } if (c) toast(`غادر ${c.name}`); }
    else if (d.t === 'arena') { M = new Mirror(d.key, d.n); M.delay = net && net.relay ? 240 : 95; for (const c of meta.values()) M.addPlayer(c); M.p = M.ps.find(p => p.id === me) || M.ps[0]; }
    else if (!M) return;
    else if (d.t === 'objs') d.l.forEach(o => M.addObj(o, M.ready));
    else if (d.t === 'ropes') M.ropes = d.l.map(([a, id]) => ({ a, obj: M.map.get(id), burn: 0 })).filter(r => r.obj);
    else if (d.t === 'go') { if (!M.ready) { M.ready = true; reload(); } }
    else if (d.t === 'ev') d.l.forEach(e => M.event(e));
    else if (d.t === 'gs') state(d); else if (d.t === 'tip') hooks.tip(d.s); else if (d.t === 'say' || d.t === 'emo') fan(d); else if (d.t === 'roster') ros = d.r;
    else if (d.t === 'full') { hooks.tip(''); leave(); hooks.gate('هذا العالم ممتلئ (16 لاعبًا)'); }
  }
  // خرج صاحب العالم: أقدم لاعب يتولّى مكانه، والبقيّة يلحقون به
  async function migrate() {
    const hostCid = net.hostId, k = code; drop(); alive = true; status('خرج صاحب العالم، لحظة...'); const order = ros.filter(r => r[1] !== hostCid).sort((a, b) => a[0] - b[0]).map(r => r[1]), rank = Math.max(0, order.indexOf(cid));
    enter(async () => { for (let i = 0; i < 6; i++) { try { if (i >= rank) return await host(k, Date.now(), false); await client(k, 5000); return; } catch (e) { if (!alive) return; } } throw new Error('net'); });
  }
  function drop() { const n = net; net = null; W = null; M = null; me = null; holding = false; if (n) n.close(); }
  function leave() { alive = false; drop(); gs = null; for (const t of tags.values()) t.remove(); tags.clear(); $('tags').innerHTML = ''; status(''); $('banner').className = 'banner'; }
  async function enter(f) { if (busy) return; busy = true; try { await f(); status(''); if (alive) hooks.entered(code); } catch (e) { if (!['nf','net','taken'].includes(e.message)) console.error(e); leave(); hooks.gate({ nf: 'لا يوجد عالم بهذا الرمز الآن', taken: 'الرمز مستعمل، حاول مرّة أخرى' }[e.message] || 'تعذّر الاتصال. تحقّق من الإنترنت ثم حاول من جديد'); } finally { busy = false; } }
  async function start(kind, c, who) { name = who.name; av = who.avatar ? await shrink(who.avatar.sprite) : null; alive = true; status(kind === 'new' ? 'نصنع عالمك...' : 'ندخل إلى العالم...'); await enter(async () => { if (kind === 'new') { for (let i = 0; ; i++) try { return await host(newCode(), Date.now(), true); } catch (e) { if (e.message !== 'taken' || i > 3) throw e; } } await client(c, 8000); }); }

  /* ---------- الواجهة ---------- */
  function reload() { for (const t of tags.values()) t.remove(); tags.clear(); View.load(sim()); inp.tx = NaN; inp.gx = inp.gy = NaN; holding = false; hooks.arena(sim().L); }
  function status(s) { $('netMsg').textContent = s; $('netMsg').classList.toggle('on', !!s); }
  function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); toastT = 2.6; }
  const player = pid => sim() && sim().ps.find(p => p.id === pid);
  function tag(p) { let t = tags.get(p.id); if (!t) { t = document.createElement('div'); t.className = 'tag'; t.innerHTML = '<q></q><em></em><b></b>'; t.lastChild.textContent = p.name; if (p.id === me) t.classList.add('me'); $('tags').append(t); tags.set(p.id, t); } return t; }
  function fan(d) { const p = player(d.pid); if (!p) return; const t = tag(p); if (d.t === 'say') { t.firstChild.textContent = d.s; t.said = 5; } else { const e = t.children[1]; e.textContent = EMO[d.e] || '👋'; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } hooks.sound && hooks.sound('hop'); }
  function state(d) {
    gs = d; const G = GAMES[d.g], b = $('banner'); b.className = 'banner' + (d.phase === 'free' ? '' : ' on ' + d.phase); const nm = pid => player(pid)?.name || meta.get(pid)?.name || '';
    if (d.phase === 'count') b.innerHTML = `<strong>${d.left}</strong><span></span>`, b.lastChild.textContent = `${d.by || ''} بدأ: ${G.name}`;
    else if (d.phase === 'end') { b.innerHTML = '<strong></strong><span></span>'; b.firstChild.textContent = d.text || ''; b.lastChild.textContent = 'نعود إلى الساحة...'; if (d.left > 5) hooks.sound && hooks.sound('win'); }
    else if (d.phase === 'play') { const T = `${Math.floor(d.left / 60)}:${String(d.left % 60).padStart(2, '0')}`; let s = ''; if (d.g === 'ball') s = `أصفر ${d.goals[0]} : ${d.goals[1]} ورديّ`; else if (d.g === 'king') s = d.rows.slice().sort((a, b) => b[1] - a[1]).slice(0, 3).map(r => `${nm(r[0])} ${r[1]}`).join('  •  '); else if (d.g === 'rain') s = `الباقون: ${d.rows.filter(r => !r[3]).length}`; else if (d.g === 'race') s = d.rows.filter(r => r[4]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(r => `${r[1]}. ${nm(r[0])}`).join('  ') || 'إلى المحبرة!'; else s = `عند المحبرة: ${d.rows.filter(r => r[4]).length}/${d.rows.length}`; b.innerHTML = '<strong></strong><span></span>'; b.firstChild.textContent = T; b.lastChild.textContent = s; }
    for (const r of d.rows) { const p = player(r[0]); if (p) { p.team = r[2]; const t = tag(p); t.style.setProperty('--c', d.g === 'ball' && d.phase !== 'count' ? TEAM[r[2]] : ''); t.lastChild.textContent = (r[5] ? '🏆' + r[5] + ' ' : '') + p.name; } }
    $('wCount').textContent = d.rows.length; hooks.free(d.phase === 'free', d.rows.length);
  }
  function overlay(dt) {
    const S = sim(); if (!S) return; for (const [id, t] of tags) if (!S.ps.some(p => p.id === id)) { t.remove(); tags.delete(id); }
    for (const p of S.ps) { const t = tag(p), q = p.body.getPosition(), [x, y] = View.toScreen(q.x, q.y + (p.umbrella ? 2.3 : 1.15)); t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; t.style.display = p.dead || x < -80 || x > innerWidth + 80 ? 'none' : ''; if (t.said > 0) { t.said -= dt; t.classList.toggle('talk', t.said > 0); } }
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  }
  /* ---------- الأوامر: نفس الواجهة للمضيف والضيف ---------- */
  const cmd = d => { if (W) return W.command(me, d); if (net) net.send(d); return { ok: true, sent: true }; };
  const act = {
    grab(x, y) { if (W) { const g = W.sim.grab(x, y, W.sim.p); holding = !!(g && g.o); return g; } if (!M || !M.hitTest(x, y)) return null; cmd({ t: 'grab', x, y }); holding = true; inp.gx = x; inp.gy = y; return { o: true, msg: '' }; },
    move(x, y) { if (W) W.sim.moveGrab(x, y, W.sim.p); inp.gx = x; inp.gy = y; }, release() { if (!holding) return; holding = false; inp.gx = inp.gy = NaN; cmd({ t: 'rel' }); }, holding: () => holding,
    draw(p) { return cmd({ t: 'draw', p: p.map(q => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]) }); }, word(w, x, y) { return cmd({ t: 'word', k: w.kind, x, y }); }, erase(x, y) { return cmd({ t: 'erase', x, y }); },
    walk(x) { inp.tx = x + Math.random() * .001; if (W) W.sim.p.target = x; }, say: s => cmd({ t: 'say', s }), emo: e => cmd({ t: 'emo', e }), jump() { inp.j++; if (W) W.sim.jump(W.sim.p); }, shove() { inp.s++; if (W) W.sim.shove(W.sim.p); }, start: g => cmd({ t: 'start', g }), stop: () => cmd({ t: 'stop' }),
  };
  function tick(dt, dir) {
    let ev = []; inp.dir = dir; frameAt = performance.now();
    if (W) { W.sim.p.key = dir; ev = W.tick(dt); }
    else if (M && M.ready) { M.tick(dt, performance.now()); ev = M.events.splice(0); const n = performance.now(); if (net && n - sentAt > 45) { sentAt = n; const s = `${inp.dir},${inp.j},${inp.s}`, urgent = s !== inp.last; inp.last = s; net.input(new Float32Array([inp.dir, inp.j % 1e6, inp.s % 1e6, inp.gx, inp.gy, inp.tx]).buffer, urgent); } }
    return ev;
  }
  // المتصفّح يوقف الرسم حين تُخفى الصفحة، فنُبقي العالم حيًّا بمؤقّت مستقلّ
  try { let t0 = performance.now(); const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); w.onmessage = () => { const n = performance.now(), d = (n - t0) / 1000; t0 = n; if (n - frameAt < 300 || !(W || M && M.ready)) return; const f = frameAt; tick(Math.min(.25, d), 0).forEach(e => View.event(e)); frameAt = f; }; } catch (e) {}
  addEventListener('pagehide', () => { if (net) net.close(); });
  return { start, leave, tick, overlay, act, EMO, get sim() { const s = sim(); return W || (M && M.ready) ? s : null; }, get on() { return alive; }, get code() { return code; }, get isHost() { return !!W; }, get gs() { return gs; }, get world() { return W; }, get net() { return net; }, set hooks(h) { hooks = h; } };
})();
