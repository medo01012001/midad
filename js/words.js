/* القاموس: كلّ كلمة تصير شيئًا */
(function (root) {
const WORDS = [
  { kind: 'plank',    cost: 20, icon: '🌉', names: ['جسر', 'لوح', 'خشبة', 'قنطرة', 'معبر'] },
  { kind: 'ladder',   cost: 20, icon: '🪜', names: ['سلّم', 'درج', 'سلالم'] },
  { kind: 'rock',     cost: 15, icon: '🪨', names: ['صخرة', 'حجر', 'حجرة', 'حصاة'] },
  { kind: 'box',      cost: 12, icon: '📦', names: ['صندوق', 'علبة', 'خزانة'] },
  { kind: 'ball',     cost: 10, icon: '⚽', names: ['كرة'] },
  { kind: 'tree',     cost: 18, icon: '🌳', names: ['شجرة', 'نخلة', 'جذع'] },
  { kind: 'cloud',    cost: 30, icon: '☁️', names: ['سحابة', 'غيمة', 'غيم', 'سحاب'] },
  { kind: 'balloon',  cost: 25, icon: '🎈', names: ['بالون', 'منطاد', 'بالونة'] },
  { kind: 'spring',   cost: 25, icon: '🌀', names: ['نابض', 'زنبرك', 'ترامبولين'] },
  { kind: 'flame',    cost: 15, icon: '🔥', names: ['نار', 'لهب', 'شعلة', 'حريق'] },
  { kind: 'water',    cost: 15, icon: '💧', names: ['ماء', 'مطر', 'مياه'] },
  { kind: 'ice',      cost: 20, icon: '🧊', names: ['جليد', 'ثلج'] },
  { kind: 'wind',     cost: 12, icon: '💨', names: ['ريح', 'رياح', 'هواء', 'عاصفة'] },
  { kind: 'bomb',     cost: 25, icon: '💣', names: ['قنبلة', 'متفجرات', 'انفجار'] },
  { kind: 'key',      cost: 15, icon: '🗝️', names: ['مفتاح'] },
  { kind: 'umbrella', cost: 20, icon: '☂️', names: ['مظلّة', 'شمسية'] },
];
const norm = s => s.trim().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/^ال(?=..)/, '');
root.WORDS = WORDS; root.findWord = t => WORDS.find(w => w.names.some(n => norm(n) === norm(t)));
if (typeof module !== 'undefined') module.exports = { WORDS, findWord: root.findWord };
})(typeof window !== 'undefined' ? window : globalThis);
