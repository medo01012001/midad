/* ساحات العالم المشترك */
(function (root) {
const ARENAS = {
  plaza: { multi: 1, grabPlayers: 1, see: 14, ch: 0, name: 'الساحة', ink: 60, par: 0, w: 64, start: [6, 0], spread: 6, top: 9, tip: 'تمشّوا، ارسموا، اكتبوا، واحملوا بعضكم بعضًا. افتحوا 🏆 لتبدأ لعبة جماعيّة',
    g: [[0, 0, 23, 6], [23, -3.4, 5, 2.6], [28, 0, 36, 6], [9, 2.6, 4, .5], [14, 4.9, 4, .5], [53, 3, 11, 3], [44, 6.5, 5, .5]], water: [[23, 5, -.8]],
    o: [{ k: 'ball', x: 12, y: 4, r: .6 }, { k: 'ball', x: 32, y: 3 }, { k: 'box', x: 18, y: .7 }, { k: 'box', x: 19.5, y: .7 }, { k: 'box', x: 18.7, y: 2.1 }, { k: 'seesaw', x: 35, y: 0, w: 7, a: .3 }, { k: 'spring', x: 47, y: .26 }, { k: 'plank', x: 20, y: 3.6 }, { k: 'boulder', x: 41.5, y: 1, r: .8 }, { k: 'tree', x: 30, y: 1.6 }, { k: 'ladder', x: 52.4, y: 2 }, { k: 'mover', x: 57, y: 5.6, w: 3, h: .4, dx: -9, T: 9 }] },

  /* تعاون: على الجميع الوصول إلى المحبرة معًا */
  coop1: { multi: 1, see: 14, ghosts: 1, ch: 2, name: 'واحد يبقى وواحد يعبر', ink: 0, par: 0, w: 34, start: [3, 0], spread: 3, goal: [31, 0], tip: 'من يفتح الباب يبقى خلفه... إلا إذا فُتح له من الجهة الأخرى',
    g: [[0, 0, 34, 6], [11, 9, 3, 6], [21, 9, 3, 6]],
    o: [{ k: 'button', x: 8, y: 0, id: 1, need: 1, or: 1 }, { k: 'gate', t: 'button', id: 1, x: 12, y: 0, w: .6, h: 3 }, { k: 'button', x: 16.5, y: 0, id: 1, need: 1, or: 1 }, { k: 'button', x: 19, y: 0, id: 2, need: 1, or: 1 }, { k: 'gate', t: 'button', id: 2, x: 22, y: 0, w: .6, h: 3 }, { k: 'button', x: 26, y: 0, id: 2, need: 1, or: 1 }] },
  coop2: { multi: 1, see: 14, ch: 1, name: 'البرج البشريّ', ink: 0, par: 0, w: 34, start: [3, 0], spread: 3, goal: [31, 0], tip: 'لا أحد يقفز وحده فوق البوّابة. قف على رأس صديقك ثم اقفز',
    g: [[0, 0, 34, 6]],
    o: [{ k: 'gate', t: 'button', id: 1, x: 12, y: 0, w: 1, h: 2.9 }, { k: 'button', x: 16, y: 0, id: 1, need: 1 }, { k: 'gate', t: 'button', id: 2, x: 23, y: 0, w: 1, h: 2.9 }, { k: 'button', x: 27, y: 0, id: 2, need: 1 }, { k: 'blob', x: 19.5, y: .5, range: 1, see: 0 }] },
  coop3: { multi: 1, see: 14, ch: 3, name: 'أمسك لأعبر', ink: 0, par: 0, w: 44, start: [3, 0], spread: 3, goal: [41, 0], tip: 'واحد يرفع الصخرة تحت المكبس بيده، والباقون يعبرون. ثم تبادلوا الأدوار',
    g: [[0, 0, 27, 6], [27, -2.2, 2.3, 3.8], [29.3, 0, 14.7, 6]], spikes: [[27, 2.3, -2.2]],
    o: [{ k: 'rock', x: 6, y: .7 }, { k: 'crusher', x: 14, y: 5, w: 7, h: 2, drop: 4, T: 2.3, wait: .3 }, { k: 'block', x: 22, y: 1.1 }, { k: 'gate', t: 'button', id: 1, x: 34, y: 0, w: 1, h: 2.9 }, { k: 'button', x: 37.5, y: 0, id: 1, need: 1 }] },

  ball: { multi: 1, ch: 2, name: 'كرة القدم', ink: 0, par: 0, w: 28, start: [14, 0], spread: 7, see: 20, nets: [[1.7, '#ffce3a'], [26.3, '#ff8fb0']], tip: 'ادفع الكرة 👊 إلى مرمى الخصم. ⤒ للقفز', nodraw: 1,
    g: [[0, 0, 28, 6], [0, 3.5, 2, .4], [26, 3.5, 2, .4]], o: [{ k: 'ball', x: 14, y: 5, r: .62 }] },
  rain: { multi: 1, ch: 1, name: 'آخر الناجين', ink: 45, par: 0, w: 24, start: [12, 0], spread: 8, see: 17, tip: 'الحجارة تزداد كلّ لحظة. آخر من يبقى واقفًا يفوز', nodraw: 1, ban: ['umbrella', 'cloud', 'balloon', 'ladder'],
    g: [[0, 0, 24, 6]], rain: [{ x0: 1, x1: 23, y: 12, every: 1.1 }] },
  race: { multi: 1, see: 14, ghosts: 1, ch: 0, name: 'السباق', ink: 60, par: 0, w: 96, start: [3, 0], spread: 2, goal: [93, 0], cp: [16, 30, 46, 60, 74], tip: 'حبرك يتجدّد مع الوقت. ارسم واكتب واركض!', ban: ['balloon', 'cloud'],
    g: [[0, 0, 10, 6], [13.5, 0, 14, 6], [27.5, 3.2, 14, 9.2], [41.5, 0, 14, 6], [55.5, -2.2, 3, 3.8], [58.5, 0, 9, 6], [72, 0, 24, 6]], water: [[10, 3.5, -.8]], spikes: [[55.5, 3, -2.2]],
    o: [{ k: 'boulder', x: 21, y: 5.6, trap: [19.2, 21.6], r: .9 }, { k: 'crusher', x: 35, y: 7.8, w: 2.2, h: 2, drop: 3.6, T: 2.6, wait: .5 }, { k: 'blob', x: 50, y: .5, range: 2.5, see: 4 }, { k: 'mover', x: 69, y: -.2, w: 2.4, h: .4, dx: 1.6, T: 4 }, { k: 'gate', t: 'wood', x: 79, y: 0, w: .7, h: 6 }, { k: 'crusher', x: 86, y: 4.6, w: 2.4, h: 2, drop: 3.6, T: 2.3, wait: .4 }] },
  king: { multi: 1, ch: 3, name: 'ملك القمّة', ink: 30, par: 0, w: 26, start: [13, 0], spread: 9, see: 19, tip: 'ابقَ وحدك فوق المنصّة لتجمع النقاط. ادفع البقيّة 👊', ban: ['cloud', 'balloon', 'flame'],
    g: [[0, 0, 26, 6], [10, 3.2, 6, .5], [5.5, 1.6, 2.8, .4], [17.7, 1.6, 2.8, .4]], o: [{ k: 'spring', x: 1.5, y: .26 }, { k: 'spring', x: 24.5, y: .26 }] },
};
const GAMES = {
  coop: { name: 'مغامرة جماعيّة', icon: '🤝', min: 2, desc: 'ثلاث صفحات لا يحلّها لاعب وحده', arenas: ['coop1', 'coop2', 'coop3'], time: 420 },
  ball: { name: 'كرة القدم', icon: '⚽', min: 2, desc: 'فريقان، والفائز من يسجّل 5 أهداف', arenas: ['ball'], time: 150 },
  rain: { name: 'آخر الناجين', icon: '☄️', min: 2, desc: 'مطر من الحجارة لا يتوقّف', arenas: ['rain'], time: 120 },
  race: { name: 'السباق', icon: '🏁', min: 1, desc: 'ارسم طريقك واسبق الجميع', arenas: ['race'], time: 180 },
  king: { name: 'ملك القمّة', icon: '👑', min: 2, desc: 'ابقَ وحدك في الأعلى 20 ثانية', arenas: ['king'], time: 120 },
};
root.ARENAS = ARENAS; root.GAMES = GAMES; if (typeof module !== 'undefined') module.exports = { ARENAS, GAMES };
})(typeof window !== 'undefined' ? window : globalThis);
