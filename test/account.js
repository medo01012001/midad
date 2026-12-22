// حساب اللاعب مع خادم وهميّ في الذاكرة: node test/account.js
const assert = require('assert'); require('../js/account.js'); const G = globalThis;
const users = {}, rows = {}; let net = true, seq = 0;
G.ACCOUNT_CONFIG = { url: 'x', key: 'y' };
const clone = x => x === undefined ? x : JSON.parse(JSON.stringify(x)), bad = m => ({ data: null, error: new Error(m) });
function device() {
  const m = new Map(), LS = { getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
  const supabase = { createClient: () => { let me = m.has('midad-auth-v1') ? JSON.parse(m.get('midad-auth-v1')) : null; const inS = u => { me = u; LS.setItem('midad-auth-v1', JSON.stringify(u)); return { data: { session: { user: u } }, error: null }; };
    return { auth: { onAuthStateChange() {}, signUp: async ({ email, password }) => !net ? bad('net') : users[email] ? bad('User already registered') : inS((users[email] = { id: 'u' + ++seq, email, password })), signInWithPassword: async ({ email, password }) => !net ? bad('net') : users[email] && users[email].password === password ? inS(users[email]) : bad('Invalid login credentials'), signOut: async () => { me = null; return {}; }, getSession: async () => ({ data: { session: me ? { user: me } : null }, error: null }) },
      from: () => ({ select: cols => ({ eq: (_, id) => ({ maybeSingle: async () => { if (!net) return bad('net'); assert.equal(id, me.id); const r = rows[id]; return { data: r ? clone(Object.fromEntries(cols.split(',').map(c => [c, r[c]]))) : null, error: null }; } }) }), upsert: async u => { if (!net) return bad('net'); assert.equal(u.user_id, me.id); rows[me.id] = { progress: {}, player: null, player_at: 0, ...rows[me.id], ...clone(u) }; return { error: null }; } }) }; } };
  const d = { m, open() { G.localStorage = LS; G.supabase = supabase; const get = (k, v) => JSON.parse(LS.getItem(k) || 'null') || v; d.pl = get('p', { name: '', avatar: null }); d.pr = get('g', { dots: {}, words: [] }); d.a = G.Account(d.pl, d.pr, { store: () => { LS.setItem('p', JSON.stringify(d.pl)); LS.setItem('g', JSON.stringify(d.pr)); }, kinds: ['fire', 'rain', 'box'], levels: 20, changed() {}, reload() { d.reloaded = 1; } }); return d; }, use() { G.localStorage = LS; G.supabase = supabase; return d; } }; return d.open();
}
const face = n => ({ sprite: 'data:image/png;base64,' + n, full: 'data:image/png;base64,F' + n });
(async () => {
  const A = device(); Object.assign(A.pl, { name: 'أحمد', avatar: face('a') }); A.pr.dots = { 0: 3, 1: 1 }; A.pr.words = ['fire'];
  assert.equal(await A.a.enter('new', 'a@x.y', 'password'), 'ok'); assert.deepEqual(rows.u1.progress.dots, { 0: 3, 1: 1 }); assert.equal(rows.u1.player.name, 'أحمد'); console.log('تقدّم الضيف انتقل إلى الحساب');
  const B = device(); B.pl.name = 'مؤقّت'; B.pl.avatar = face('t'); B.pl.at = Date.now() + 1e6; B.pr.dots = { 1: 3, 2: 2 }; B.pr.words = ['rain']; await assert.rejects(B.a.enter('in', 'a@x.y', 'wrong')); assert.deepEqual(B.pr.dots, { 1: 3, 2: 2 });
  assert.equal(await B.a.enter('in', 'a@x.y', 'password'), 'ok'); assert.deepEqual(B.pr.dots, { 0: 3, 1: 3, 2: 2 }); assert.deepEqual(B.pr.words.slice().sort(), ['fire', 'rain']); assert.equal(B.pl.name, 'أحمد'); console.log('جهاز ثانٍ: دمج كامل');
  A.use(); await A.a.sync(); assert.deepEqual(A.pr.dots, { 0: 3, 1: 3, 2: 2 });
  B.use(); B.pl.name = 'حمّودة'; B.pl.at = Math.max(Date.now(), B.pl.at + 1); await B.a.sync(); A.use(); await A.a.sync(); assert.equal(A.pl.name, 'حمّودة'); console.log('تغيير الشخصيّة يصل');
  net = false; A.pr.dots[3] = 3; assert.equal(await A.a.sync(), false); assert.equal(A.a.state, 'off'); await A.a.leave(); assert.deepEqual(A.pr.dots, {}); assert.equal(A.pl.avatar, null); net = true;
  A.pl.name = 'ليلى'; A.pl.avatar = face('l'); A.pr.dots = { 0: 1 }; await A.a.enter('new', 'b@x.y', 'password'); assert.deepEqual(rows.u2.progress.dots, { 0: 1 }); assert.equal(rows.u1.progress.dots[3], undefined); await A.a.leave();
  await A.a.enter('in', 'a@x.y', 'password'); assert.equal(A.pr.dots[3], 3); assert.equal(rows.u1.progress.dots[3], 3); assert.equal(A.pl.name, 'حمّودة'); assert.equal(rows.u2.player.name, 'ليلى'); console.log('خروج بلا اتّصال ثمّ لاعب آخر: لا ضياع ولا خلط');
  A.m.delete('midad-auth-v1'); A.pr.dots[4] = 2; A.m.set('g', JSON.stringify(A.pr)); A.open(); await A.a.resume(); assert.equal(A.a.user, null); await A.a.enter('in', 'b@x.y', 'password'); assert.deepEqual(A.pr.dots, { 0: 1 }); assert.equal(A.pl.name, 'ليلى'); await A.a.leave(); await A.a.enter('in', 'a@x.y', 'password'); assert.equal(A.pr.dots[4], 2); console.log('جلسة منتهية: حُفظ تقدّم صاحبها');
  A.open(); await A.a.resume(); assert.equal(A.a.user.id, 'u1'); assert.equal(A.a.state, 'ok');
  rows.u1.progress = { dots: { 0: 99, 5: '<b>', 77: 3 }, words: ['fire', '<img>', 'box'] }; await A.a.sync(); assert.equal(A.pr.dots[0], 3); assert(!A.pr.dots[5] && !A.pr.dots[77]); assert(!A.pr.words.includes('<img>') && A.pr.words.includes('box')); console.log('ALL OK');
})().catch(e => { console.error(e); process.exit(1); });
