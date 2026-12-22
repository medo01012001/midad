/* حساب اختياريّ بالبريد: التقدّم يُحفظ محلّيًّا دائمًا، ومن دخل بحسابه يُدمج تقدّمه مع نسخته على الخادم */
(function (G) {
const TB = 'midad_saves', OWNER = 'dounia_owner', STASH = 'dounia_stash_', AUTH = 'midad-auth-v1';
const check = r => { if (r.error) throw r.error; return r.data; };
G.Account = (player, prog, { store, kinds, levels, stars, changed, reload, recover = () => {} }) => {
  const C = G.ACCOUNT_CONFIG || {}, on = !!(C.url && C.key), L = G.localStorage;
  // رابط «كلمة مرور جديدة» يعود إلى اللعبة وفي آخره رمز مؤقّت أو خطأ
  const link = new URLSearchParams(on && G.location ? G.location.hash.slice(1) : ''), fresh = link.get('type') === 'recovery' && !!link.get('access_token'), dead = !fresh && !!link.get('error_code');
  let sb = null, user = null, guestOf = null, busy = false, timer = 0, running = null, again = false, state = '';
  const owner = () => L.getItem(OWNER), own = id => id ? L.setItem(OWNER, id) : L.removeItem(OWNER);
  const set = s => { state = s; changed(false); };

  /* ---------- الدمج: لا ينقص تقدّم أبدًا ---------- */
  function merge(p) {
    if (!p || typeof p !== 'object') return; const d = p.dots || {};
    for (let i = 0; i < levels; i++) { const n = Math.min(3, Math.max(0, d[i] | 0)); if (n > (prog.dots[i] || 0)) prog.dots[i] = n; }
    if (Array.isArray(p.words)) for (const k of p.words) if (kinds.includes(k) && !prog.words.includes(k)) prog.words.push(k);
    // الكؤوس: عدّاد لكلّ جهاز، والمجموع هو الحصيلة، فلا تضيع كأس ولا تُحسب مرّتين
    for (const [k, v] of Object.entries(p.cups && typeof p.cups === 'object' ? p.cups : {})) if (/^[a-z0-9]{1,8}$/.test(k) && Number.isInteger(v) && v > 0 && v < 1e5) prog.cups[k] = Math.max(prog.cups[k] || 0, v);
    const s = p.stars; if (s && Array.isArray(s.l)) { const r = Number.isInteger(s.r) && s.r > 0 ? Math.min(s.r, 99999) : 0, l = s.l.filter(i => Number.isInteger(i) && i >= 0 && i < stars), me = prog.stars; if (r > me.r) prog.stars = { r, l: [...new Set(l)] }; else if (r === me.r) { me.l = [...new Set([...me.l, ...l])]; if (me.l.length >= stars) prog.stars = { r: r + 1, l: [] }; } }
  }
  const img = s => typeof s === 'string' && s.startsWith('data:image/png;base64,');
  function wear(p, at) { if (!p || !p.avatar || !img(p.avatar.sprite) || !img(p.avatar.full)) return; player.name = String(p.name || '').slice(0, 14); player.avatar = { sprite: p.avatar.sprite, full: p.avatar.full }; player.at = at; }
  function wipe() { player.name = ''; player.avatar = null; delete player.at; prog.dots = {}; prog.words = []; prog.cups = {}; prog.stars = { r: 0, l: [] }; delete prog.dev; store(); }
  const pack = () => ({ dots: { ...prog.dots }, words: prog.words.slice(), cups: { ...prog.cups }, stars: { r: prog.stars.r, l: prog.stars.l.slice() } });
  function stash(id) { L.setItem(STASH + id, JSON.stringify({ player, ...pack() })); }
  function unstash(id) { let s; try { s = JSON.parse(L.getItem(STASH + id)); } catch {} if (!s) return; merge(s); if (!player.avatar) wear(s.player, s.player.at || 0); store(); L.removeItem(STASH + id); }

  /* ---------- المزامنة ---------- */
  const same = (a, b) => { const f = p => JSON.stringify([Array.from({ length: levels }, (_, i) => p && p.dots && p.dots[i] || 0), (p && p.words || []).slice().sort(), Object.entries(p && p.cups || {}).sort(), p && p.stars && p.stars.r || 0, (p && p.stars && p.stars.l || []).slice().sort()]); return f(a) === f(b); };
  async function once() {
    const id = user.id, live = () => { if (!user || user.id !== id) throw new Error('changed'); };
    const row = check(await sb.from(TB).select('progress,player_at').eq('user_id', id).maybeSingle()); live();
    const guest = owner() !== id, at = row ? +row.player_at : 0; let look = null;
    if (at && (guest || !player.avatar || at > (player.at || 0))) { look = check(await sb.from(TB).select('player,player_at').eq('user_id', id).maybeSingle()); live(); }
    if (row) merge(row.progress); if (look) wear(look.player, +look.player_at); own(id); store();
    const up = { user_id: id }; let push = !row || !same(prog, row.progress); up.progress = pack();
    if (player.avatar && !look && (!at || (player.at || 0) > at)) { if (!player.at) { player.at = Date.now(); store(); } up.player = { name: player.name, avatar: player.avatar }; up.player_at = player.at; push = true; }
    if (push) check(await sb.from(TB).upsert(up)); live(); changed(true);
  }
  function sync() {
    if (!user || !sb) return Promise.resolve(false); if (running) { again = true; return running; } clearTimeout(timer); set('sync');
    return running = (async () => { try { do { again = false; await once(); } while (again && user); set('ok'); return true; } catch (e) { if (user) set('off'); return false; } finally { running = null; } })();
  }
  function touch() { if (!user) return; clearTimeout(timer); timer = setTimeout(sync, 1500); }

  function adopt(u) {
    user = u; const o = owner(); if (o && o !== u.id) { stash(o); wipe(); own(u.id); } unstash(u.id); return sync();
  }
  /* ---------- الدخول والخروج ---------- */
  let boot = null;
  const client = () => boot || (boot = (async () => {
    if (!G.supabase) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/supabase.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    sb = G.supabase.createClient(C.url, C.key, { auth: { storageKey: AUTH, detectSessionInUrl: fresh } });
    sb.auth.onAuthStateChange((ev, s) => setTimeout(() => {      // تغيير جاء من نافذة أخرى أو انتهت الجلسة
      if (busy || guestOf || ev === 'INITIAL_SESSION') return; const id = s && s.user.id; if (id ? !user || id !== user.id : user && owner() !== user.id) return reload(); if (!id && user) { user = null; set(''); }
    }, 0));
  })().catch(e => { boot = null; throw e; }));
  async function enter(kind, email, password) {
    busy = true; try { await client(); const d = check(await (kind === 'new' ? sb.auth.signUp({ email, password }) : sb.auth.signInWithPassword({ email, password }))); if (!d.session) return 'confirm'; await adopt(d.session.user); return 'ok'; } finally { busy = false; }
  }
  async function leave() {
    if (!user) return; busy = true; const id = user.id;
    try { clearTimeout(timer); if (running) await running; const ok = await sync(); if (owner() === id) { if (!ok) stash(id); own(null); wipe(); } user = null; state = ''; try { await sb.auth.signOut({ scope: 'local' }); } catch {} L.removeItem(AUTH); changed(true); } finally { busy = false; }
  }
  /* ---------- كلمة مرور جديدة بالبريد ---------- */
  async function forgot(email) { await client(); check(await sb.auth.resetPasswordForEmail(email, { redirectTo: G.location.origin + G.location.pathname })); }
  async function land() {
    busy = true; try { await client(); const s = check(await sb.auth.getSession()).session; clean(); if (!s) throw new Error('expired'); guestOf = s.user; recover('ok', s.user.email); } catch { clean(); recover('dead'); } finally { busy = false; }
  }
  const clean = () => G.history && G.history.replaceState(null, '', G.location.pathname + G.location.search);
  async function renew(password) { busy = true; try { const d = check(await sb.auth.updateUser({ password })); guestOf = null; await adopt(d.user); } finally { busy = false; } }
  async function abandon() { const g = guestOf; guestOf = null; if (!g) return; busy = true; try { if (owner() === g.id) await adopt(g); else { try { await sb.auth.signOut({ scope: 'local' }); } catch {} L.removeItem(AUTH); } } finally { busy = false; } }
  async function resume() { if (fresh) return land(); if (dead) { clean(); recover('dead'); } if (!on || !L.getItem(AUTH)) return; busy = true; try { await client(); const s = check(await sb.auth.getSession()).session; if (s) await adopt(s.user); } catch { set('off'); } finally { busy = false; } }
  if (on && G.addEventListener) { G.addEventListener('online', () => user ? sync() : resume()); document.addEventListener('visibilitychange', () => { if (user && document.hidden) sync(); }); }
  return { on, forgot, renew, abandon, enter, leave, resume, sync, touch, get user() { return user; }, get state() { return state; } };
};
})(typeof window !== 'undefined' ? window : globalThis);
