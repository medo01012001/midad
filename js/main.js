/* الواجهة وحلقة اللعب */
(async () => {
const $ = id => document.getElementById(id), read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const player = read('dounia_player_v1', { name: '', avatar: null }), prog = read('dounia_v3', { dots: {}, words: read('dounia_v2', {}).words || [], mute: false });
const save = () => { write('dounia_player_v1', player); write('dounia_v3', prog); acct.touch(); };
prog.cups = prog.cups || {}; prog.stars = prog.stars || { r: 0, l: [] };
const STARS = ARENAS.world.stars.length, cups = () => Object.values(prog.cups).reduce((a, b) => a + b, 0), bag = () => ({ s: prog.stars.l, r: prog.stars.r, c: cups() });
const acct = Account(player, prog, { store: () => { write('dounia_player_v1', player); write('dounia_v3', prog); }, kinds: WORDS.map(w => w.kind), levels: LEVELS.length, stars: STARS, changed: full => account(full), reload: () => location.reload(), recover: (s, mail) => recover(s, mail) });
let sim, idx = 0, screen = 'name', mode = 'hand', acc = 0, last = 0, stroke = null, down = null, wordAt = null, overT = 0, tipT = 0;

/* ---------- الصوت ---------- */
let ac; const audio = () => { if (!ac) try { ac = new AudioContext(); } catch {} if (ac && ac.state === 'suspended') ac.resume(); };
function tone(f, t = .12, type = 'sine', v = .14, to = f, at = 0) { if (!ac || prog.mute) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), s + t); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + t); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + t); }
function noise(t = .2, f = 900, v = .2) { if (!ac || prog.mute) return; const n = ac.sampleRate * t | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(ac.destination); s.start(); }
let thudAt = 0;
const SFX = {
  add: e => { if (e.o.user) { noise(.12, 2600, .12); tone(330, .16, 'triangle', .13, 700); } }, thud: e => { const n = performance.now(); if (n - thudAt < 70) return; thudAt = n; const m = Math.min(1, e.m / 8); tone(150 - m * 80, .16 + m * .2, 'sine', .12 + m * .22, 40); noise(.1, 500 + (1 - m) * 700, .12); },
  boom: () => { noise(.7, 500, .6); tone(110, .6, 'sine', .4, 28); }, splash: () => noise(.35, 1500, .22), spring: () => tone(180, .32, 'triangle', .2, 760), hop: () => tone(300, .1, 'sine', .07, 430), die: () => { tone(420, .45, 'triangle', .18, 90); noise(.25, 1800, .16); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .32, 'triangle', .15, f, i * .11)), remove: e => { if (e.why === 'pop') { noise(.08, 4000, .3); } else if (e.why === 'erase') noise(.18, 3000, .12); else if (e.why === 'unlock') { tone(700, .1, 'square', .06); tone(1050, .2, 'square', .06, 1050, .1); } else if (e.why === 'douse') noise(.4, 5000, .1); },
  zap: e => tone(e.on ? 1200 : 500, .07, 'sawtooth', .025, e.on ? 700 : 300), port: () => tone(300, .28, 'sine', .14, 1100),
  button: e => tone(e.on ? 440 : 330, .12, 'square', .06, e.on ? 660 : 220), ignite: () => noise(.5, 1200, .16), wind: () => noise(1.6, 700, .3), snap: () => tone(900, .08, 'square', .08, 200), take: () => tone(880, .18, 'triangle', .12, 1320), crack: () => noise(.12, 2400, .25),
};

/* ---------- الشاشات ---------- */
let online = false;
function show(s) { screen = s; document.body.classList.toggle('online', online); document.querySelectorAll('.screen').forEach(e => e.classList.toggle('on', e.id === s)); if (s === 'draw') $('drawName').textContent = player.name; if (s === 'map') buildMap(); }
$('nameInput').value = player.name;
$('nameForm').onsubmit = e => { e.preventDefault(); audio(); const n = $('nameInput').value.trim().replace(/\s+/g, ' '); if (n.length < 2) { $('nameErr').textContent = 'اكتب اسمًا من حرفين على الأقل'; return; } player.name = n; player.at = Math.max(Date.now(), (player.at || 0) + 1); save(); $('nameErr').textContent = ''; $('nameInput').blur(); show('draw'); Avatar.load(player.avatar && player.avatar.full); };
$('drawBack').onclick = () => show('name');
$('drawGo').onclick = () => { audio(); const a = Avatar.save(); if (!a) { $('drawErr').textContent = 'اللوحة فارغة! ارسم شخصيتك أوّلًا'; return; } $('drawErr').textContent = ''; const first = !player.avatar; player.avatar = a; player.at = Math.max(Date.now(), (player.at || 0) + 1); save(); if (invited.length === 4 && first) { gate(); $('gCode').value = invited; } else if (first && !Object.keys(prog.dots).length) start(0); else show('map'); };
$('editHero').onclick = () => { show('draw'); Avatar.load(player.avatar && player.avatar.full); };
const open = i => i === 0 || prog.dots[i - 1] || prog.dots[i];
const dotsHtml = n => [1, 2, 3].map(k => `<i class="${k <= n ? 'f' : ''}"></i>`).join('');
// لون فاتح يُقرأ فوقه الحبر
const pale = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, k = l < .62 ? (.72 - l) / (1 - l) : 0; return `rgb(${c.map(v => Math.round(v + (255 - v) * k))})`; };
function buildMap() {
  $('mapHero').src = player.avatar.sprite; $('mapName').textContent = player.name; $('mapBag').textContent = [cups() && `🏆 ${cups()}`, (prog.stars.r || prog.stars.l.length) && `⭐ ${prog.stars.l.length}/${STARS}`, prog.stars.r && `🌟 ${prog.stars.r}`].filter(Boolean).join('   '); $('mapBag').title = 'كؤوسك ونجومك في العالم المشترك'; const box = $('chapters'); box.innerHTML = '';
  let now = null; CHAPTERS.forEach((c, k) => { const s = document.createElement('section'); const mine = LEVELS.map((L, i) => L.ch === k ? prog.dots[i] || 0 : -1).filter(d => d >= 0); s.className = 'chap'; s.innerHTML = `<h2>${c} <small>${mine.reduce((a, d) => a + d, 0)}/${mine.length * 3}</small></h2><div class="pages"></div>`; LEVELS.forEach((L, i) => { if (L.ch !== k) return; const b = document.createElement('button'), t = View.THEMES[k]; b.className = 'page'; b.disabled = !open(i); b.style.background = pale([t.accent, t.strata[1], t.water[2], t.cloud, t.strata[0]][i % 5]); if (open(i) && !prog.dots[i]) now = b; b.innerHTML = `<b>${i + 1}</b><span>${L.name}</span><div class="dots">${dotsHtml(prog.dots[i] || 0)}</div>`; b.onclick = () => { audio(); start(i); }; s.lastChild.append(b); }); box.append(s); });
  if (now) { now.classList.add('now'); requestAnimationFrame(() => now.scrollIntoView({ block: 'center' })); }
}

/* ---------- الحساب ---------- */
const SAVED = { sync: 'يُحفظ الآن...', ok: '✅ تقدّمك محفوظ في حسابك', off: '⚠️ لا اتّصال بالحفظ الآن. تقدّمك على هذا الجهاز، وسيُحفظ حين يعود الاتّصال', '': '' };
const AERR = e => { const m = String(e && e.message || ''); return /invalid login/i.test(m) ? 'البريد أو كلمة المرور غير صحيحة' : /already registered|already exists/i.test(m) ? 'لهذا البريد حساب. اضغط «ادخل»' : /not confirmed/i.test(m) ? 'أكّد بريدك أوّلًا من الرسالة التي وصلتك' : /invalid.*email|email.*invalid/i.test(m) ? 'هذا البريد غير صالح' : /different from the old/i.test(m) ? 'هذه كلمة مرورك القديمة، اختر غيرها' : /not authorized|sending/i.test(m) ? 'تعذّر إرسال الرسالة الآن، حاول لاحقًا' : /password/i.test(m) ? 'كلمة المرور ضعيفة، اختر أطول منها' : /rate|too many|security purposes/i.test(m) ? 'محاولات كثيرة، انتظر قليلًا' : 'تعذّر الاتّصال، حاول بعد قليل'; };
let acctFrom = 'map';
function account(full) {
  const u = acct.user; $('acIn').hidden = !!u; $('acOut').hidden = !u; $('acWho').textContent = u ? u.email : ''; $('acState').textContent = SAVED[acct.state]; $('toAcct').textContent = u ? (acct.state === 'off' ? '⚠️ حسابي' : '☁️ حسابي') : '👤 حفظ بالبريد';
  if (!full) return; $('nameInput').value = player.name; if (screen === 'map') { if (player.avatar) buildMap(); else show('name'); } else if (screen === 'name' && u && player.name && player.avatar) show('map');
}
function openAcct() { acctFrom = screen; $('acErr').textContent = $('acMsg').textContent = ''; $('acPass').value = ''; account(); show('account'); }
$('toAcct').hidden = $('haveAcct').hidden = !acct.on; $('toAcct').onclick = $('haveAcct').onclick = openAcct; $('acBack').onclick = () => show(acctFrom === 'map' && player.avatar ? 'map' : player.name && player.avatar ? 'map' : 'name');
$('acForm').onsubmit = async e => {
  e.preventDefault(); const kind = e.submitter && e.submitter.id === 'acNew' ? 'new' : 'in', m = $('acMail').value.trim(), p = $('acPass').value, err = $('acErr'), B = $('acForm').querySelectorAll('button'); if (!/^\S+@\S+\.\S+$/.test(m)) { err.textContent = 'اكتب بريدًا صحيحًا'; return; } if (p.length < 8) { err.textContent = 'كلمة المرور ثمانية أحرف على الأقلّ'; return; }
  B.forEach(b => b.disabled = true); err.textContent = 'لحظة...'; try { const r = await acct.enter(kind, m, p); err.textContent = r === 'confirm' ? 'أرسلنا إليك رسالة. أكّد بريدك ثمّ ادخل' : ''; if (r === 'ok') { $('acPass').value = ''; if (document.activeElement) document.activeElement.blur(); account(); if (screen === 'account') show(player.name && player.avatar ? 'map' : 'name'); } } catch (x) { err.textContent = AERR(x); } B.forEach(b => b.disabled = false);
};
const mailMe = async (b, m, out) => { b.disabled = true; out.textContent = 'لحظة...'; try { await acct.forgot(m); out.textContent = '📩 إن كان لهذا البريد حساب فستصلك رسالة خلال دقائق. افتح الرابط الذي فيها'; } catch (x) { out.textContent = AERR(x); } setTimeout(() => { b.disabled = false; }, 60000); };
$('acForgot').onclick = () => { const m = $('acMail').value.trim(); if (!/^\S+@\S+\.\S+$/.test(m)) { $('acErr').textContent = 'اكتب بريدك أوّلًا، ثمّ اضغط هنا'; $('acMail').focus(); return; } mailMe($('acForgot'), m, $('acErr')); };
$('acChange').onclick = () => mailMe($('acChange'), acct.user.email, $('acMsg'));
function recover(s, mail) { if (s === 'ok') { $('rsWho').textContent = mail; $('rsPass').value = $('rsErr').textContent = ''; show('reset'); } else { openAcct(); $(acct.user ? 'acMsg' : 'acErr').textContent = 'انتهت صلاحيّة الرابط أو استُعمل من قبل. اطلب رابطًا جديدًا'; } }
$('rsForm').onsubmit = async e => { e.preventDefault(); const p = $('rsPass').value, err = $('rsErr'), b = $('rsGo'); if (p.length < 8) { err.textContent = 'كلمة المرور ثمانية أحرف على الأقلّ'; return; } b.disabled = true; err.textContent = 'لحظة...'; try { await acct.renew(p); $('rsPass').value = ''; openAcct(); $('acMsg').textContent = '✅ تغيّرت كلمة المرور'; } catch (x) { err.textContent = AERR(x); } b.disabled = false; };
$('rsBack').onclick = async () => { await acct.abandon(); account(); show(player.name && player.avatar ? 'map' : 'name'); };
$('acLeave').onclick = async () => { const b = $('acLeave'); b.disabled = true; try { await acct.leave(); account(); $('nameInput').value = player.name; show(player.name && player.avatar ? 'map' : 'name'); } finally { b.disabled = false; } };

/* ---------- المرحلة ---------- */
function start(i, quiet) {
  idx = i; sim = new Sim(LEVELS[i]); View.load(sim, player.avatar && player.avatar.sprite); acc = 0; overT = 0; stroke = null; down = null; $('over').classList.remove('on'); keys.clear(); setMode('hand');
  if (quiet) return; show('play'); tip(LEVELS[i].tip, 0); const t = $('title'); t.textContent = LEVELS[i].name; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); ink();
}
function tip(t, hold = 3.6) { if (!t) return; $('tip').textContent = t; tipT = hold; $('tip').classList.remove('off'); }
function ink(no) { const L = sim.L, l = sim.inkLeft(); $('inkBar').style.width = (L.ink ? l / L.ink * 100 : 0) + '%'; $('inkNum').textContent = Math.floor(l); $('inkPar').style.right = `calc(${L.ink ? (1 - L.par / L.ink) * 100 : 0}% - 1px)`; $('inkPar').style.display = L.ink && !online ? '' : 'none'; if (no) { const b = $('inkBox'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); tone(160, .15, 'square', .06, 110); } }
const HELP = { hand: '', draw: 'خطّ يصل بين أرضين يثبت مكانه، والشكل المغلق يصير جسمًا له وزن', write: 'المس المكان الذي تريد أن تظهر فيه الكلمة', erase: 'المس ما صنعته لتمحوه وتستعيد حبره' };
function setMode(m) { mode = m; stroke = null; View.setPreview(null); if (m !== 'write') closeWord(); document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m)); if (HELP[m]) tip(HELP[m], 6); else if (sim) tip(sim.L.tip, 0); $('stage').style.cursor = m === 'hand' ? 'grab' : 'crosshair'; }
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { audio(); setMode(b.dataset.mode); });
$('toMap').onclick = () => { if (online) { if (!sim.L.hub) { Party.act.back(); return; } quit(); } show('map'); }; $('restart').onclick = $('again').onclick = () => start(idx); $('next').onclick = () => idx + 1 < LEVELS.length ? start(idx + 1) : show('map');
$('sound').textContent = prog.mute ? '🔇' : '🔊'; $('sound').onclick = () => { prog.mute = !prog.mute; $('sound').textContent = prog.mute ? '🔇' : '🔊'; save(); };

/* ---------- الكلمات ---------- */
function openWord(p) {
  wordAt = p; View.setMarker(p, View.THEMES[sim.L.ch].accent); $('wordForm').classList.add('on'); $('wordInput').value = ''; const c = $('chips'); c.innerHTML = '';
  WORDS.filter(w => prog.words.includes(w.kind)).forEach(w => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `${w.icon} ${w.names[0]} ${w.cost}`; b.disabled = (sim.L.ban || []).includes(w.kind) || w.cost > sim.inkLeft(); b.onclick = () => make(w); c.append(b); });
  const n = WORDS.length - prog.words.length; if (n) { const e = document.createElement('em'); e.textContent = prog.words.length ? `بقيت ${n} كلمة لم تكتشفها` : `في هذا العالم ${n} كلمة. خمّنها!`; c.append(e); } $('wordInput').focus();
}
function closeWord() { wordAt = null; View.setMarker(null); $('wordForm').classList.remove('on'); $('wordInput').blur(); }
$('wordForm').onsubmit = e => { e.preventDefault(); const t = $('wordInput').value; if (!t.trim()) return; const w = findWord(t); if (!w && online) { Party.act.say(t.trim()); setMode('hand'); return; } if (!w) { tip(`لا أعرف «${t.trim()}» بعد. جرّب كلمة أخرى`); $('wordInput').select(); tone(200, .15, 'square', .05, 140); return; } make(w); };
function make(w) {
  const r = online ? Party.act.word(w, wordAt.x, wordAt.y) : sim.word(w, wordAt.x, wordAt.y); if (!r.ok) { tip(r.msg); ink(1); return; } const fresh = !prog.words.includes(w.kind); if (fresh) { prog.words.push(w.kind); save(); }
  setMode('hand'); if (fresh) tip(`كلمة جديدة في قاموسك: ${w.names[0]}`, 4); if (w.kind === 'balloon') tip('المس البالون بيدك لتفرقعه وتنزل', 6); ink();
}

/* ---------- لمس العالم ---------- */
const stage = $('stage');
stage.onpointerdown = e => {
  audio(); if (screen !== 'play' || !sim || sim.dead || sim.won) return;
  if (down) { if (down.grab && down.grab !== 'no' && e.pointerId !== down.id) { const x = Math.max(.6, Math.min(sim.L.w - .6, View.at(e.clientX, e.clientY).x)); online ? Party.act.walk(x) : sim.target = x; } return; }   /* إصبع يحمل، وإصبع ثانٍ يمشي */
  stage.setPointerCapture(e.pointerId); if (drawing) { const q = View.atBoard(e.clientX, e.clientY); if (inside(q)) { down = { id: e.pointerId, board: 1 }; bs = { n: 1, q: [...q], l: q }; boardFlush(); } return; } const p = View.at(e.clientX, e.clientY); down = { id: e.pointerId, x: e.clientX, y: e.clientY, pan: View.view.pan, p };
  if (sim.L.board) return;
  if (mode === 'hand') { const g = online ? Party.act.grab(p.x, p.y) : sim.grab(p.x, p.y); if (g) { down.grab = g.o || 'no'; tip(g.msg); if (g.o) { stage.style.cursor = 'grabbing'; if (sim.L.carry) tip(e.pointerType === 'touch' ? 'أبقِ إصبعك عليه، والمس الأرض بإصبع ثانٍ لتمشي' : 'أبقه مرفوعًا بالفأرة، وامشِ بالأسهم', 5); } } }
  else if (mode === 'draw') stroke = [[p.x, p.y]]; else if (mode === 'write') { e.preventDefault(); openWord(p); down = null; }
  else { const r = online ? Party.act.erase(p.x, p.y) : sim.erase(p.x, p.y); if (r.msg) tip(r.msg); ink(); }
};
stage.onpointermove = e => {
  View.tilt.tx = (e.clientX / innerWidth - .5) * 2; View.tilt.ty = (e.clientY / innerHeight - .5) * -2; if (sim && sim.L.board) View.tilt.tx = View.tilt.ty = 0; if (!down || e.pointerId !== down.id) return;
  if (down.board) { if (bs) for (const z of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) { const q = View.atBoard(z.clientX, z.clientY); if (Math.hypot(q[0] - bs.l[0], q[1] - bs.l[1]) < 3) continue; const c = [Math.max(-20, Math.min(1020, q[0])), Math.max(-20, Math.min(645, q[1]))]; bs.q.push(...c); bs.l = q; } return; }
  const p = View.at(e.clientX, e.clientY); down.cx = e.clientX; down.cy = e.clientY;
  if (down.grab) return; if (stroke) { const l = stroke[stroke.length - 1]; if (Math.hypot(p.x - l[0], p.y - l[1]) > .1) { stroke.push([p.x, p.y]); View.setPreview(stroke); const c = Math.ceil(Sim.length(stroke) * 4); $('inkNum').textContent = Math.max(0, sim.inkLeft() - c); $('inkBar').style.width = Math.max(0, (sim.inkLeft() - c) / (sim.L.ink || 1) * 100) + '%'; } }
  else if (mode === 'hand' && (down.moved || Math.abs(e.clientX - down.x) > 12)) { down.moved = true; View.view.pan = Math.max(-40, Math.min(40, down.pan - (e.clientX - down.x) / innerWidth * View.view.w)); }
};
stage.onpointerup = stage.onpointercancel = e => {
  if (!down || e.pointerId !== down.id) return; const d = down; down = null; if (d.board) { boardFlush(); bs = null; return; }
  if (d.grab) { online ? Party.act.release() : sim.release(); stage.style.cursor = 'grab'; return; }
  if (stroke) { const s = stroke; stroke = null; View.setPreview(null); const r = online ? Party.act.draw(s) : sim.draw(s); if (r.msg) tip(r.msg); ink(!!r.msg); return; }
  if (mode === 'hand' && !d.moved && e.type === 'pointerup') { const x = Math.max(.6, Math.min(sim.L.w - .6, d.p.x)); online ? Party.act.walk(x) : sim.target = x; View.view.pan = 0; }
};
const keys = new Set(), typing = () => document.activeElement && document.activeElement.tagName === 'INPUT';
addEventListener('keydown', e => { if (screen !== 'play') return; if (e.key === 'Escape') return setMode('hand'); if (typing()) return; const m = { Digit1: 'hand', Digit2: 'draw', Digit3: 'write', Digit4: 'erase' }[e.code]; if (m) setMode(m); if (e.code === 'KeyR' && !online) start(idx); if (online && !e.repeat) { if (drawing) return; if (['Space', 'ArrowUp', 'KeyW'].includes(e.code)) { Party.act.jump(); e.preventDefault(); } if (e.code === 'KeyE') Party.act.shove(); if (e.code === 'KeyT' && !sim.L.board) { e.preventDefault(); talk(); } } if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) { keys.add(e.code); View.view.pan = 0; e.preventDefault(); } if (e.code === 'Enter' && $('over').classList.contains('on') && document.activeElement === document.body) $('next').click(); });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

/* ---------- الحلقة ---------- */
const DEATH = { crush: 'سُحقت تحت ثقل كبير!', fire: 'الورق والنار لا يجتمعان', water: 'ابتلّ الورق... الماء عميق هنا', fall: 'سقوط طويل جدًا', boom: 'كنت قريبًا من الانفجار!', spikes: 'رؤوس الأقلام حادّة', blob: 'التهمك مخلوق الحبر!', press: 'المكبس لا يرحم', beam: 'أحرقك الشعاع! لا يوقفه إلا شيء صلب' };
function events(list) {
  for (const e of list || sim.events.splice(0)) {
    View.event(e); if (screen !== 'play') continue; if (SFX[e.type]) SFX[e.type](e);
    if (online) { if (e.type === 'die' && e.p === sim.p) { tip(DEATH[e.why], 3); closeWord(); } continue; }
    if (e.type === 'die') { tip(DEATH[e.why], 3); overT = -1.7; closeWord(); stroke = null; View.setPreview(null); }
    if (e.type === 'scared') { tip('الطريق خطر! توقّفت قبل الحافة', 3); tone(500, .12, 'sine', .09, 380); }
    if (e.type === 'remove') ink();
    if (e.type === 'win') { const n = sim.dots(); prog.dots[idx] = Math.max(prog.dots[idx] || 0, n); save(); overT = 1.6; closeWord(); $('overT').textContent = idx === LEVELS.length - 1 ? 'اكتمل الكتاب!' : ['وصلت!', 'أحسنت!', 'ممتاز!'][n - 1]; $('overP').textContent = n === 3 ? 'حبر قليل وفكرة كبيرة.' : `استعملت ${sim.inkUsed} من الحبر. النقاط الثلاث تحتاج ${sim.L.par} أو أقلّ.`; $('overDots').innerHTML = dotsHtml(n); $('next').textContent = idx === LEVELS.length - 1 ? 'العودة إلى الكتاب' : 'المرحلة التالية'; }
  }
}
function tick(now) {
  requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (online) { const s = Party.sim; if (!s) return; sim = s; } if (!sim) return;
  const t = View.tilt; t.x += ((t.tx || 0) - t.x) * Math.min(1, dt * 3); t.y += ((t.ty || 0) - t.y) * Math.min(1, dt * 3);
  const dir = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
  if (down && down.cx != null && ((online ? Party.act.holding() : sim.grabbed) || stroke)) { const e = down.cx / innerWidth, v = e < .1 ? -1 : e > .9 ? 1 : 0; View.view.pan = Math.max(-40, Math.min(40, View.view.pan + v * dt * 9)); }   // الاقتراب من الحافة يحرّك المشهد
  if (online) { if (Party.act.holding() && down) { const p = View.at(down.cx ?? down.x, down.cy ?? down.y); Party.act.move(p.x, p.y); } const ev = Party.tick(dt, dir); if (!Party.sim) return; if (Party.sim !== sim) { sim = Party.sim; stroke = null; View.setPreview(null); } events(ev); View.frame(dt); Party.overlay(dt); roam(dt); if (!stroke) ink(); if (tipT > 0 && (tipT -= dt) <= 0) $('tip').classList.add('off'); return; }
  sim.key = dir;
  if (sim.grabbed && down && down.cx != null) { const p = View.at(down.cx, down.cy); sim.moveGrab(p.x, p.y); }
  acc += dt * (stroke || wordAt ? .1 : 1); let n = 0; while (acc >= Sim.DT && n++ < 4) { sim.step(); acc -= Sim.DT; } if (n > 4) acc = 0; events(); View.frame(dt);
  if (screen !== 'play') return;
  if (tipT > 0) { tipT -= dt; if (tipT <= 0) $('tip').textContent = sim.L.tip; }
  if (overT < 0) { overT += dt; if (overT >= 0) start(idx); } else if (overT > 0) { overT -= dt; if (overT <= 0) { overT = 0; $('over').classList.add('on'); } }
}
/* ---------- العالم المشترك ---------- */
function quit() { online = false; document.body.classList.remove('ingame', 'guess'); quiz(null); $('pro').classList.remove('on'); $('atlasBox').classList.remove('on'); $('near').classList.remove('on'); nearG = null; Party.leave(); sim = null; keys.clear(); down = null; history.replaceState(null, '', location.pathname + (Net.LOCAL ? '?local' : '')); start(0, true); }
function gate(err = '') { online = false; if (!sim || sim.multi) start(0, true); show('gate'); $('gErr').textContent = err; }
function talk() { if (!sim || !sim.p) return; setMode('write'); const q = sim.p.body.getPosition(); openWord({ x: q.x + sim.p.face * 2, y: q.y + 1.5 }); }
/* ---------- خمّن الرسمة ---------- */
let drawing = false, bs = null, bCol = '#1b1236', bW = 13, bErase = false;
function quiz(q, me) {
  const mine = !!q && q.d === me; drawing = mine && q.s === 'draw'; if (!drawing) bs = null; document.body.classList.toggle('drawing', drawing); $('drawBar').classList.toggle('on', drawing); if (!(mine && q.s === 'pick')) $('pickBox').classList.remove('on');
  const g = !!q && q.s !== 'pick' && !mine, was = $('guessBar').classList.contains('on'); $('guessBar').classList.toggle('on', g); if (g && !was) { $('guessIn').value = ''; if (matchMedia('(pointer:fine)').matches) $('guessIn').focus(); } if (!g && was) $('guessIn').blur(); $('guessIn').placeholder = q && q.h.includes(me) ? 'أحسنت! انتظر البقيّة' : 'ما هذه الرسمة؟';
}
const pen = (el, k) => { $('drawBar').querySelectorAll(k).forEach(x => x.classList.toggle('on', x === el)); };
['#1b1236', '#8a8399', '#e63946', '#ff8c42', '#ffd23f', '#2fb56a', '#4d96ff', '#7b2ff7', '#ff6b9a', '#8a5230', '#f6cda6'].forEach((c, i) => { const b = document.createElement('button'); b.className = 'sw' + (i ? '' : ' on'); b.style.background = c; b.setAttribute('aria-label', 'لون ' + (i + 1)); b.onclick = () => { bCol = c; bErase = false; $('dErase').classList.remove('on'); pen(b, '.sw'); }; $('dCols').append(b); });
$('drawBar').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { bW = +b.dataset.w; pen(b, '[data-w]'); }); $('dErase').onclick = () => { bErase = !bErase; $('dErase').classList.toggle('on', bErase); }; $('dUndo').onclick = () => Party.act.wipe(1); $('dClear').onclick = () => Party.act.wipe(0);
$('guessBar').onsubmit = e => { e.preventDefault(); const s = $('guessIn').value.trim(); if (s) Party.act.say(s); $('guessIn').value = ''; };
if (window.visualViewport) visualViewport.onresize = () => document.body.style.setProperty('--kb', Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px');   // لوحة مفاتيح الآيفون تغطّي الصفحة ولا تصغّرها
const inside = p => p && p[0] >= -20 && p[0] <= 1020 && p[1] >= -20 && p[1] <= 645;
function boardFlush() { if (!bs || !bs.q.length) return; Party.act.ink({ n: bs.n, c: bErase ? '#fffdf6' : bCol, w: bErase ? Math.min(80, bW * 2.2) : bW, p: bs.q.splice(0, 400) }); bs.n = 0; }
setInterval(boardFlush, 50);
let proNow = null, proKey = '', nearG = null, atlasT = 0;
function pals() { const b = $('pals'); b.innerHTML = ''; for (const c of Party.meta.values()) { if (c.pid === Party.me) continue; const e = document.createElement('button'); e.textContent = ((Party.uni || {}).away || []).includes(c.pid) ? `🎮 ${c.name}` : `👤 ${c.name}`; e.onclick = () => { $('atlasBox').classList.remove('on'); Party.act.to(c.pid); }; b.append(e); } }
function atlas() {
  const L = ARENAS.world, sp = $('spots'), y = v => 52 - v * 1.9; if (!sp.childElementCount) L.places.forEach((p, i) => { const b = document.createElement('button'); b.textContent = `${p.i} ${p.n}`; b.onclick = () => { $('atlasBox').classList.remove('on'); Party.act.go(i); }; sp.append(b); });
  $('strip').innerHTML = `<svg viewBox="0 0 ${L.w} 62" preserveAspectRatio="none">${L.g.map(g => `<rect x="${g[0]}" y="${y(g[1])}" width="${g[2]}" height="${g[1] ? 2.4 : 14}" fill="#1b1236"/>`).join('')}${L.water.map(g => `<rect x="${g[0]}" y="54" width="${g[1]}" height="10" fill="#4a93f5"/>`).join('')}</svg>`;
  for (const p of sim.ps) { const e = document.createElement('i'); e.title = p.name; e.dataset.p = p.id; if (p === sim.p) e.className = 'me'; $('strip').append(e); } pals(); dots(); $('atlasBox').classList.add('on');
}
function dots() { for (const e of $('strip').querySelectorAll('i')) { const p = sim.ps.find(p => p.id == e.dataset.p); if (!p) { e.remove(); continue; } const c = p.body.getPosition(); e.style.left = c.x / sim.L.w * 100 + '%'; e.style.top = Math.max(12, 52 - (c.y - .8) * 1.9) + 'px'; } }
function roam(dt) {                              // قرب البوّابات يظهر زرّ الاقتراح
  if (!sim.L.hub || !sim.p) return; const c = sim.p.body.getPosition(), g = c.y < 3 && !proNow && !(Party.uni && Party.uni.g) ? sim.L.gates.find(g => Math.abs(g[1] - c.x) < 2.2) : null, k = g ? g[0] : null; if (k !== nearG) { nearG = k; $('near').classList.toggle('on', !!k); if (k) $('near').textContent = `${GAMES[k].icon} اقترح: ${GAMES[k].name}`; }
  if ((atlasT += dt) > .25) { atlasT = 0; if ($('atlasBox').classList.contains('on')) dots(); }
}
$('near').onclick = () => { audio(); if (nearG) Party.act.propose(nearG); }; $('atlas').onclick = atlas; $('aClose').onclick = () => $('atlasBox').classList.remove('on');
$('proY').onclick = () => { audio(); Party.act.vote(true); }; $('proN').onclick = () => Party.act.vote(false); $('proGo').onclick = () => Party.act.now();
Party.hooks = {
  tip: s => tip(s), gate, sound: k => SFX[k] && SFX[k]({}),
  entered: c => { $('wCode').textContent = c; const u = new URL(location.href); u.searchParams.set('w', c); history.replaceState(null, '', u); },
  arena: L => { online = true; document.body.classList.toggle('ingame', !L.hub); document.body.classList.toggle('guess', !!L.board); quiz(null); for (const k of ['atlasBox', 'near']) $(k).classList.remove('on'); sim = Party.sim || sim; down = stroke = null; $('gamesBox').classList.remove('on'); $('over').classList.remove('on'); show('play'); setMode('hand'); tip(L.tip, 8); const t = $('title'); t.textContent = L.name; t.classList.remove('show'); void t.offsetWidth; t.classList.add('show'); },
  quiz, pick: l => { const b = $('picks'); b.innerHTML = ''; l.forEach((w, i) => { const e = document.createElement('button'); e.textContent = w; e.onclick = () => { audio(); Party.act.pick(i); $('pickBox').classList.remove('on'); }; b.append(e); }); $('pickBox').classList.add('on'); SFX.take && SFX.take({}); },
  uni: u => { $('gamesP').textContent = u.g ? `لعبة جارية الآن: ${GAMES[u.g].name}` : u.n - u.away.length < 2 ? 'ادعُ صديقًا لتفتح كلّ الألعاب' : 'اقترح لعبة، ولن يدخلها إلا من وافق'; $('glist').querySelectorAll('button').forEach(b => b.disabled = !!u.g || u.n - u.away.length < GAMES[b.dataset.g].min); pals(); },
  stars: (n, all) => { $('starN').textContent = `⭐ ${n}/${all}` + (prog.stars.r ? `  🌟 ${prog.stars.r}` : ''); },
  star: (i, all) => { const s = prog.stars; if (!s.l.includes(i)) s.l.push(i); if (s.l.length >= all) prog.stars = { r: s.r + 1, l: [] }; save(); },
  cup: () => { prog.dev = prog.dev || Math.random().toString(36).slice(2, 8); prog.cups[prog.dev] = (prog.cups[prog.dev] || 0) + 1; save(); },
  pro: (P, s, me) => {                          // بطاقة الاتّفاق
    proNow = P; $('pro').classList.toggle('on', !!P && !(sim && sim.multi && !sim.L.hub)); if (s) tip(s, 4); if (!P) return; const G = GAMES[P.g], go = P.phase === 'go', yes = P.yes.includes(me);
    $('proT').textContent = go ? `${G.icon} ${G.name} تبدأ بعد ${P.left}` : P.by === me ? `${G.icon} اقترحت: ${G.name} (${P.left})` : `${G.icon} ${Party.names(P.by)} يقترح: ${G.name} (${P.left})`;
    const w = $('proW'), away = (Party.uni || {}).away || []; w.innerHTML = ''; for (const c of Party.meta.values()) { if (away.includes(c.pid)) continue; const e = document.createElement('span'); e.className = P.yes.includes(c.pid) ? 'y' : P.no.includes(c.pid) ? 'n' : ''; e.textContent = (e.className === 'y' ? '✓ ' : '') + c.name; w.append(e); }
    $('proY').hidden = yes; $('proN').hidden = P.no.includes(me); $('proN').textContent = yes ? (P.by === me && P.yes.length < 2 ? 'ألغِ الاقتراح' : 'تراجعت') : 'ليس الآن'; $('proGo').hidden = go || P.by !== me || P.yes.length < P.min;
    const k = P.g + P.by; if (k !== proKey) { proKey = k; SFX.take && SFX.take({}); }
  },
};
for (const g in GAMES) { const G = GAMES[g], b = document.createElement('button'); b.dataset.g = g; b.innerHTML = `<span>${G.icon}</span><b>${G.name}</b><small>${G.desc}</small>`; b.onclick = () => { $('gamesBox').classList.remove('on'); Party.act.propose(g); }; $('glist').append(b); }
Party.EMO.forEach((e, i) => { const b = document.createElement('button'); b.textContent = e; b.onclick = () => { Party.act.emo(i); $('emos').classList.remove('on'); }; $('emos').append(b); });
$('games').onclick = () => $('gamesBox').classList.add('on'); $('gClose').onclick = () => $('gamesBox').classList.remove('on'); $('aEmo').onclick = () => $('emos').classList.toggle('on'); $('aSay').onclick = talk;
$('aJump').onpointerdown = e => { e.preventDefault(); audio(); Party.act.jump(); }; $('aShove').onpointerdown = e => { e.preventDefault(); audio(); Party.act.shove(); };
$('toGate').onclick = () => { audio(); gate(); }; $('gBack').onclick = () => show('map'); $('gNew').onclick = () => { audio(); $('gErr').textContent = ''; Party.start('new', '', player, bag); };
$('gForm').onsubmit = e => { e.preventDefault(); audio(); const c = $('gCode').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) { $('gErr').textContent = 'الرمز أربعة حروف لاتينيّة'; return; } $('gCode').blur(); $('gErr').textContent = ''; Party.start('join', c, player, bag); };
$('invite').onclick = async () => { const u = location.href; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) await navigator.share({ title: 'مِداد', text: 'تعال إلى عالمي في لعبة مِداد', url: u }); else { await navigator.clipboard.writeText(u); tip('نُسخ رابط الدعوة، أرسله إلى أصدقائك'); } } catch { tip('رمز العالم: ' + Party.code); } };
const invited = (new URLSearchParams(location.search).get('w') || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);

try { await Promise.race([Promise.all([document.fonts.load('40px Rakkas', 'مِداد'), document.fonts.load('16px "Readex Pro"', 'مِداد')]), new Promise(r => setTimeout(r, 2500))]); } catch {}
View.init(stage); start(0, true); if (player.name && player.avatar) { if (invited.length === 4) { gate(); $('gCode').value = invited; } else show('map'); } else show('name');
account(); acct.resume(); window.Dounia = { acct, get sim() { return sim; }, start, setMode, prog, player }; requestAnimationFrame(tick);
})();
