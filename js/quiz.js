/* خمّن الرسمة: الأدوار والكلمات والنقاط (عند صاحب العالم) */
(function (root) {
const LIST = `قطة كلب أسد فيل زرافة أرنب سمكة حوت سلحفاة ثعبان فراشة نحلة عنكبوت بقرة حصان جمل خروف دجاجة بطة بومة قرد دب تمساح ضفدع نملة عقرب أخطبوط بطريق
تفاحة موزة برتقالة عنب بطيخ فراولة أناناس جزرة بصلة طماطم ليمون خبز جبن بيضة كعكة مثلجات بيتزا عسل شاي قهوة
بيت باب نافذة كرسي طاولة سرير مصباح مفتاح ساعة مرآة سجادة هاتف حاسوب تلفاز ثلاجة مكنسة ملعقة شوكة سكين إبريق صابون مشط
شمس قمر نجمة سحابة مطر ثلج قوس نار جبل بحر نهر جزيرة شجرة زهرة وردة نخلة صبار ورقة
سيارة دراجة حافلة قطار طائرة سفينة قارب صاروخ شاحنة منطاد مروحية جرار
كتاب قلم حقيبة مقص مسطرة نظارة قبعة حذاء قميص سروال جورب قفاز معطف خاتم تاج مظلة
كرة طبل قيثارة هدية بالون شمعة كاميرا مطرقة منشار سلم حبل دلو شبكة خيمة مسبح أرجوحة
طبيب شرطي طباخ ملك فارس مهرج رجل طفل عين أنف أذن يد قدم أسنان قلب عظم شارب
مسجد مدرسة مستشفى قلعة جسر هرم منارة نافورة طاحونة بئر
سيف درع كنز خريطة قرصان تنين شبح ساحر هيكل روبوت وحش`.split(/\s+/);
const norm = s => { s = String(s).replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/[^\u0621-\u064a]/g, ''); return s.length > 4 && s.startsWith('ال') ? s.slice(2) : s; };
const near = (a, b) => { if (Math.abs(a.length - b.length) > 1 || b.length < 3) return false; let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = n; } return p[b.length] === 1; };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const DRAW = 75;

class Quiz {
  constructor(w) { this.w = w; const o = shuffle([...w.pl.keys()]); this.turns = o.length <= 4 ? o.concat(o) : o; this.i = -1; this.bag = shuffle(LIST.slice()); this.next(); }
  get drawer() { return this.w.pl.get(this.turns[this.i]); }
  next() {
    const W = this.w; do this.i++; while (this.i < this.turns.length && !this.drawer); if (this.i >= this.turns.length || W.pl.size < 2) return this.finish();
    this.s = 'pick'; this.word = ''; this.hits = []; if (this.bag.length < 3) this.bag = shuffle(LIST.slice()); this.opts = this.bag.splice(0, 3); W.left = 12; W.out.all({ t: 'board' }); W.out.one(this.drawer.pid, { t: 'pick', l: this.opts }); W.state();
  }
  pick(q, i) { if (this.s !== 'pick' || q !== this.drawer || !this.opts[i]) return; this.word = this.opts[i]; this.s = 'draw'; this.w.left = DRAW; this.hint = shuffle([...this.word].map((_, k) => k)); this.w.out.one(q.pid, { t: 'word', w: this.word }); this.w.state(); }
  // يُعيد true إن كان الكلام لا يجوز أن يظهر للجميع
  say(q, s) {
    if (this.s !== 'draw') return false; const w = norm(this.word); let g = norm(s); if (g === 'ال' + w) g = w; if (q === this.drawer) { this.w.u.tip(q, 'أنت الرسّام الآن، دع الرسم يتكلّم!'); return true; }
    if (this.hits.includes(q.pid)) return g.includes(w); if (g !== w) { if (near(g, w)) this.w.u.tip(q, `«${s}» قريبة جدًّا!`); return false; }
    this.hits.push(q.pid); q.score += 30 + Math.round(70 * Math.max(0, this.w.left) / DRAW); const n = this.w.pl.size - 1; this.drawer.score += Math.round(80 / n); this.w.fan({ t: 'hit', pid: q.pid }); if (this.hits.length >= n) this.reveal(); else this.w.state(); return true;
  }
  ink(q, d) {
    if (this.s !== 'draw' || q !== this.drawer) return; let m;
    if (d.t === 'board') m = { t: 'board', u: d.u ? 1 : 0 }; else { if (!Array.isArray(d.p) || d.p.length > 400 || d.p.length % 2 || !d.p.every(v => Number.isInteger(v) && v >= -60 && v <= 1060) || !/^#[0-9a-f]{6}$/.test(d.c) || !(d.w >= 1 && d.w <= 80)) return; m = { t: 'ink', n: d.n ? 1 : 0, c: d.c, w: d.w, p: d.p }; }
    for (const z of this.w.pl.values()) if (z !== q) this.w.u.send(z, m);
  }
  reveal() { this.s = 'show'; this.w.left = 5; this.w.state(); }
  tick() {
    if (!this.drawer && this.s !== 'show') return this.s === 'draw' ? this.reveal() : this.next(); if (this.w.pl.size < 2) return this.finish(); if (this.s === 'draw' && this.hits.filter(i => this.w.pl.has(i)).length >= this.w.pl.size - 1) return this.reveal();
    if (this.w.left > 0) return; if (this.s === 'pick') this.pick(this.drawer, Math.random() * 3 | 0); else if (this.s === 'draw') this.reveal(); else this.next();
  }
  view() { const L = [...this.word], k = this.s !== 'draw' ? 0 : L.length > 3 && this.w.left < 20 ? 2 : L.length > 2 && this.w.left < 42 ? 1 : 0; return { s: this.s, d: this.turns[this.i], i: this.i + 1, n: this.turns.length, h: this.hits, m: L.map((c, i) => this.hint.indexOf(i) < k ? c : '_').join(' '), w: this.s === 'show' ? this.word : undefined }; }
  finish() { const a = [...this.w.pl.values()], m = Math.max(0, ...a.map(q => q.score)), W = m ? a.filter(q => q.score === m) : []; this.w.quiz = null; this.w.end(W.length ? `${W.map(q => q.name).join(' و')}: ${m} نقطة!` : 'لم يخمّن أحد هذه المرّة!', W); }
}
root.Quiz = Quiz; if (typeof module !== 'undefined') module.exports = { Quiz, LIST, norm };
})(typeof window !== 'undefined' ? window : globalThis);
