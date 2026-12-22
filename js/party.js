/* العالم المشترك: الربط بين World/Mirror والشبكة والواجهة */
const Party = (() => {
  const $ = id => document.getElementById(id), cid = Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3), EMO = ['👋', '😂', '❤️', '😮', '💃', '😢'], TEAM = ['#ffce3a', '#ff8fb0'];
  let net = null, U = null, uni = null, M = null, me = null, meta = new Map(), code = '', hooks = {}, gs = null, inp = { dir: 0, j: 0, s: 0, gx: NaN, gy: NaN, tx: NaN }, sentAt = 0, frameAt = 0, holding = false, alive = false, tags = new Map(), av = null, name = '', bag = () => ({}), busy = false, toastT = 0;
  const sim = () => (U ? U.mine && U.mine.sim : M), nameOf = pid => meta.get(pid)?.name || '';

  function shrink(src) { return new Promise(ok => { const im = new Image(); im.onload = () => { const h = 170, w = Math.max(24, Math.min(260, Math.round(im.width / im.height * h))), c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); const a = c.toDataURL('image/webp', .85); ok(a.length < 69000 ? a : null); }; im.onerror = () => ok(null); im.src = src; }); }
  const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from({ length: 4 }, () => A[Math.random() * A.length | 0]).join(''); };

  /* ---------- صاحب العالم ---------- */
  async function host(c, epoch, fresh) {
    const pids = new Map(), n = new Net.Host(c, cid, epoch, {
      input: (id, b) => { const pid = pids.get(id); if (pid && U && b.byteLength === 24) U.input(pid, new Float32Array(b)); },
      joined: () => {}, left: id => { const pid = pids.get(id); pids.delete(id); if (pid && U) U.leave(pid); },
      msg: (id, d) => { if (!U) return; const pid = pids.get(id); if (pid) U.command(pid, d); else if (d.t === 'hi') { const q = U.join(id, d.name, d.av, d.bag); if (q) pids.set(id, q.pid); else n.send(id, { t: 'full' }); } },
      demote: () => { if (!alive) return; const k = code; drop(); alive = true; status('نعود إلى العالم...'); enter(() => client(k, 9000)); },
    });
    await n.open(fresh); if (!alive) { n.close(); return; } net = n; code = c; meta.clear();
    U = new Universe({ local: got, send: (id, d) => n.send(id, d), snap: (ids, b) => ids.length && n.snapTo(ids.filter(x => x !== cid), b) }, cid); U.join(cid, name, av, bag());
  }

  /* ---------- ضيف في العالم ---------- */
  async function client(c, timeout) {
    let C; C = new Net.Client(c, cid, name, { snap: b => { if (M) M.snap(b, performance.now()); }, msg: d => got(d), lost: () => { if (alive && net === C) migrate(); } });
    await C.open(timeout); if (!alive) { C.close(); return; } net = C; code = c; U = null; meta.clear(); C.send({ t: 'hi', name, av, bag: bag() });
  }
  // الرسائل نفسها تصل إلى الجميع، وصاحب العالم يتجاهل ما يملكه أصلًا
  let mem = [], stars = new Set(), strokes = [], word = '';
  function inkAdd(d) { if (d.n || !strokes.length) strokes.push({ c: d.c, w: d.w, p: [] }); const s = strokes[strokes.length - 1], n = s.p.length; s.p.push(...d.p); View.boardInk(s, n); }
  function boardSet(u) { if (u) strokes.pop(); else strokes = []; View.boardAll(strokes); }
  function got(d) {
    if (d.t === 'you') me = d.pid;
    else if (d.t === 'join') { meta.set(d.p.pid, d.p); if (d.fresh) { toast(`انضمّ ${d.p.name} إلى العالم`); hooks.sound && hooks.sound('take'); } }
    else if (d.t === 'left') { const c = meta.get(d.pid); meta.delete(d.pid); if (c) toast(`غادر ${c.name}`); }
    else if (d.t === 'mem') mem = d.l;
    else if (d.t === 'arena') { gs = null; strokes = []; word = ''; if (U) { U.mine.sim.p = U.host.p; reload(); return; } M = new Mirror(d.key, d.n); M.delay = net && net.relay ? 240 : 95; for (const i of mem) if (meta.has(i)) M.addPlayer(meta.get(i)); M.p = M.ps.find(p => p.id === me) || M.ps[0]; }
    else if (d.t === 'cup') { hooks.cup(); toast('🏆 كأس جديدة لك!'); }
    else if (d.t === 'full') { leave(); hooks.gate('هذا العالم ممتلئ (16 لاعبًا)'); }
    else if (d.t === 'tip') hooks.tip(d.s); else if (d.t === 'uni') { uni = d; $('wCount').textContent = d.n; hooks.uni(d); } else if (d.t === 'pro') hooks.pro(d.p, d.s, me);
    else if (!U && !M) return;
    else if (d.t === 'in') { if (U) { const p = player(d.pid); if (p) View.addHero(p, p.av); } else if (M.ready && meta.has(d.pid)) { const p = M.addPlayer(meta.get(d.pid)); if (p) View.addHero(p, p.av); } }
    else if (d.t === 'out') { const p = player(d.pid); if (p) { View.dropHero(p); if (!U) M.ps.splice(M.ps.indexOf(p), 1); } }
    else if (d.t === 'say' || d.t === 'emo') fan(d); else if (d.t === 'gs') state(d);
    else if (d.t === 'ink') inkAdd(d); else if (d.t === 'board') boardSet(d.u); else if (d.t === 'pick') { word = ''; hooks.pick(d.l); } else if (d.t === 'word') { word = d.w; if (gs) state(gs); }
    else if (d.t === 'hit') { toast(`✅ إجابة صحيحة: ${nameOf(d.pid)}`); hooks.sound && hooks.sound('take'); }
    else if (d.t === 'stars') { stars = new Set(d.l); View.setStars(stars); hooks.stars(stars.size, sim().L.stars.length, d.r); }
    else if (d.t === 'star') { const N = sim().L.stars.length, mine = d.pid === me; if (mine) { stars.add(d.i); View.setStars(stars); hooks.star(d.i, N); hooks.stars(d.n, N); } toast(mine ? (d.n === N ? 'جمعت كلّ النجوم! ⭐' : `⭐ نجمة لك: ${d.n}/${N}`) : d.n === N ? `⭐ ${nameOf(d.pid)} جمع كلّ النجوم!` : `⭐ ${nameOf(d.pid)} وجد نجمة`); hooks.sound && hooks.sound('take'); }
    else if (U) return;
    else if (d.t === 'objs') d.l.forEach(o => M.addObj(o, M.ready));
    else if (d.t === 'ropes') M.ropes = d.l.map(([a, id]) => ({ a, obj: M.map.get(id), burn: 0 })).filter(r => r.obj);
    else if (d.t === 'go') { if (!M.ready) { M.ready = true; reload(); } }
    else if (d.t === 'ev') d.l.forEach(e => M.event(e));
  }
  // خرج صاحب العالم: أقدم لاعب يتولّى مكانه، والبقيّة يلحقون به
  async function migrate() {
    const hostCid = net.hostId, k = code; drop(); alive = true; status('خرج صاحب العالم، لحظة...'); const order = [...meta.values()].filter(c => c.cid !== hostCid).sort((a, b) => a.pid - b.pid).map(c => c.cid), rank = Math.max(0, order.indexOf(cid));
    enter(async () => { for (let i = 0; i < 6; i++) { try { if (i >= rank) return await host(k, Date.now(), false); await client(k, 5000); return; } catch (e) { if (!alive) return; } } throw new Error('net'); });
  }
  function drop() { const n = net; net = null; U = null; M = null; hooks.pro && hooks.pro(null); me = null; holding = false; if (n) n.close(); }
  function leave() { alive = false; drop(); gs = null; for (const t of tags.values()) t.remove(); tags.clear(); $('tags').innerHTML = ''; status(''); $('banner').className = 'banner'; }
  async function enter(f) { if (busy) return; busy = true; try { await f(); status(''); if (alive) hooks.entered(code); } catch (e) { if (!['nf','net','taken'].includes(e.message)) console.error(e); leave(); hooks.gate({ nf: 'لا يوجد عالم بهذا الرمز الآن', taken: 'الرمز مستعمل، حاول مرّة أخرى' }[e.message] || 'تعذّر الاتصال. تحقّق من الإنترنت ثم حاول من جديد'); } finally { busy = false; } }
  async function start(kind, c, who, own) { name = who.name; if (own) bag = own; av = who.avatar ? await shrink(who.avatar.sprite) : null; alive = true; status(kind === 'new' ? 'نصنع عالمك...' : 'ندخل إلى العالم...'); await enter(async () => { if (kind === 'new') { for (let i = 0; ; i++) try { return await host(newCode(), Date.now(), true); } catch (e) { if (e.message !== 'taken' || i > 3) throw e; } } await client(c, 8000); }); }

  /* ---------- الواجهة ---------- */
  function reload() { for (const t of tags.values()) t.remove(); tags.clear(); View.load(sim()); inp.tx = NaN; inp.gx = inp.gy = NaN; holding = false; hooks.arena(sim().L); }
  function status(s) { $('netMsg').textContent = s; $('netMsg').classList.toggle('on', !!s); }
  function toast(s) { $('toast').textContent = s; $('toast').classList.add('on'); toastT = 2.6; }
  const player = pid => sim() && sim().ps.find(p => p.id === pid);
  function tag(p) { let t = tags.get(p.id); if (!t) { t = document.createElement('div'); t.className = 'tag'; t.innerHTML = '<q></q><em></em><b></b>'; t.lastChild.textContent = p.name; if (p.id === me) t.classList.add('me'); $('tags').append(t); tags.set(p.id, t); } return t; }
  function fan(d) { const p = player(d.pid); if (!p) return; const t = tag(p); if (d.t === 'say') { t.firstChild.textContent = d.s; t.said = 5; } else { const e = t.children[1]; e.textContent = EMO[d.e] || '👋'; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); } hooks.sound && hooks.sound('hop'); }
  function state(d) {
    gs = d; const G = GAMES[d.g], b = $('banner'); b.className = 'banner' + (d.phase === 'free' ? '' : ' on ' + d.phase); const nm = nameOf;
    if (d.phase === 'end') { b.innerHTML = '<strong></strong><span></span>'; b.firstChild.textContent = d.text || ''; b.lastChild.textContent = 'نعود إلى العالم...'; if (d.left > 5) hooks.sound && hooks.sound('win'); }
    else if (d.phase === 'play') { const T = `${Math.floor(d.left / 60)}:${String(d.left % 60).padStart(2, '0')}`; let s = ''; if (d.q) { const q = d.q, mine = q.d === me; s = q.s === 'pick' ? (mine ? 'اختر كلمة لترسمها' : `${nm(q.d)} يختار كلمة...`) : q.s === 'show' ? `الكلمة: ${q.w}` : mine ? `ارسم: ${word}` : q.m; } else if (d.g === 'ball') s = `أصفر ${d.goals[0]} : ${d.goals[1]} ورديّ`; else if (d.g === 'king') s = d.rows.slice().sort((a, b) => b[1] - a[1]).slice(0, 3).map(r => `${nm(r[0])} ${r[1]}`).join('  •  '); else if (d.g === 'rain') s = `الباقون: ${d.rows.filter(r => !r[3]).length}`; else if (d.g === 'race') s = d.rows.filter(r => r[4]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(r => `${r[1]}. ${nm(r[0])}`).join('  ') || 'إلى المحبرة!'; else s = `عند المحبرة: ${d.rows.filter(r => r[4]).length}/${d.rows.length}`; b.innerHTML = '<strong></strong><span></span>'; b.firstChild.textContent = T; b.lastChild.textContent = s; }
    for (const r of d.rows) { const p = player(r[0]); if (p) { p.team = r[2]; const t = tag(p); t.style.setProperty('--c', d.g === 'ball' ? TEAM[r[2]] : ''); t.lastChild.textContent = (d.q && d.q.d === r[0] ? '🎨 ' : r[5] ? '🏆' + r[5] + ' ' : '') + p.name + (d.g === 'guess' ? ' ' + r[1] : ''); if (d.q && d.q.h.includes(r[0])) t.style.setProperty('--c', '#9df0c6'); } }
    b.classList.toggle('mask', !!(d.q && d.q.s === 'draw' && d.q.d !== me)); hooks.quiz(d.phase === 'play' ? d.q : null, me);
  }
  function overlay(dt) {
    const S = sim(); if (!S) return; for (const [id, t] of tags) if (!S.ps.some(p => p.id === id)) { t.remove(); tags.delete(id); }
    for (const p of S.ps) { const t = tag(p), q = p.body.getPosition(), [x, y] = View.toScreen(q.x, q.y + (p.umbrella ? 2.3 : 1.15)); t.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; t.style.display = p.dead || x < -80 || x > innerWidth + 80 ? 'none' : ''; if (t.said > 0) { t.said -= dt; t.classList.toggle('talk', t.said > 0); } }
    if (toastT > 0 && (toastT -= dt) <= 0) $('toast').classList.remove('on');
  }
  /* ---------- الأوامر: نفس الواجهة للمضيف والضيف ---------- */
  const cmd = d => { if (U) return U.command(me, d); if (net) net.send(d); return { ok: true, sent: true }; };
  const act = {
    grab(x, y) { if (U) { const S = sim(), g = S.grab(x, y, S.p); holding = !!(g && g.o); return g; } if (!M || !M.hitTest(x, y)) return null; cmd({ t: 'grab', x, y }); holding = true; inp.gx = x; inp.gy = y; return { o: true, msg: '' }; },
    move(x, y) { if (U) sim().moveGrab(x, y, sim().p); inp.gx = x; inp.gy = y; }, release() { if (!holding) return; holding = false; inp.gx = inp.gy = NaN; cmd({ t: 'rel' }); }, holding: () => holding,
    draw(p) { return cmd({ t: 'draw', p: p.map(q => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]) }); }, word(w, x, y) { return cmd({ t: 'word', k: w.kind, x, y }); }, erase(x, y) { return cmd({ t: 'erase', x, y }); },
    walk(x) { inp.tx = x + Math.random() * .001; if (U) sim().p.target = x; }, pick: i => cmd({ t: 'pick', i }), ink(d) { inkAdd(d); cmd({ t: 'ink', ...d }); }, wipe(u) { boardSet(u); cmd({ t: 'board', u }); }, say: s => cmd({ t: 'say', s }), emo: e => cmd({ t: 'emo', e }), jump() { inp.j++; if (U) sim().jump(sim().p); }, shove() { inp.s++; if (U) sim().shove(sim().p); }, propose: g => cmd({ t: 'pro', g }), vote: v => cmd({ t: 'vote', v }), now: () => cmd({ t: 'now' }), back: () => cmd({ t: 'back' }), go: i => cmd({ t: 'go', i }), to: pid => cmd({ t: 'to', pid }),
  };
  function tick(dt, dir) {
    let ev = []; inp.dir = dir; frameAt = performance.now();
    if (U) { sim().p.key = dir; ev = U.tick(dt); }
    else if (M && M.ready) { M.tick(dt, performance.now()); ev = M.events.splice(0); const n = performance.now(); if (net && n - sentAt > 45) { sentAt = n; const s = `${inp.dir},${inp.j},${inp.s}`, urgent = s !== inp.last; inp.last = s; net.input(new Float32Array([inp.dir, inp.j % 1e6, inp.s % 1e6, inp.gx, inp.gy, inp.tx]).buffer, urgent); } }
    return ev;
  }
  // المتصفّح يوقف الرسم حين تُخفى الصفحة، فنُبقي العالم حيًّا بمؤقّت مستقلّ
  try { let t0 = performance.now(); const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); w.onmessage = () => { const n = performance.now(), d = (n - t0) / 1000; t0 = n; if (n - frameAt < 300 || !(U || M && M.ready)) return; const f = frameAt; tick(Math.min(.25, d), 0).forEach(e => View.event(e)); frameAt = f; }; } catch (e) {}
  addEventListener('pagehide', () => { if (net) net.close(); });
  return { start, leave, tick, overlay, act, EMO, get sim() { const s = sim(); return U || (M && M.ready) ? s : null; }, get on() { return alive; }, get code() { return code; }, get isHost() { return !!U; }, get uni() { return uni; }, get me() { return me; }, names: nameOf, get meta() { return meta; }, get gs() { return gs; }, get world() { return U; }, get net() { return net; }, set hooks(h) { hooks = h; } };
})();
