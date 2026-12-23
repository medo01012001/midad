/* مسرح الورق والحبر: عالم مجسّم من ورق مقصوص، ولاعب مرسوم مسطّح يمشي فيه */
(function () {
const T = THREE, INK = '#1b1236', D = 4.2, ZF = 1.3;      // عمق الأرض وحافتها الأمامية
const THEMES = [
  { sky: ['#ff8f8a', '#ffd9b5'], hills: ['#f2738c', '#c9548f', '#8a4796'], top: '#12b5a2', strata: ['#fff4e2', '#ffd29c', '#ff9470', '#e4577f', '#7c3f8e'], accent: '#ffce3a', water: ['#2f6fe0', '#4a93f5', '#7cc0ff'], letter: '#ffb59c', disc: '#fff1c9', cloud: '#fff6ea' },
  { sky: ['#1f0f3d', '#a02a55'], hills: ['#7a2459', '#54205f', '#371850'], top: '#ffa526', strata: ['#ffe4b5', '#ff8143', '#de3f4c', '#97275c', '#4b1a58'], accent: '#5ff0c9', water: ['#5b2bb0', '#7a45d8', '#a274ff'], letter: '#d8476f', disc: '#ffe9a8', cloud: '#6a2a68' },
  { sky: ['#129cc4', '#c5f5df'], hills: ['#9be6cf', '#4fc6c4', '#2a9fbd'], top: '#ffd233', strata: ['#ffffff', '#d4ecff', '#92c6f4', '#5c80dc', '#3d419f'], accent: '#ff5d8f', water: ['#1c62c4', '#2f86e0', '#6bb5ff'], letter: '#f4fff2', disc: '#fff7b8', cloud: '#ffffff' },
  { sky: ['#0d0a1c', '#4b4470'], hills: ['#38315c', '#2a2449', '#1b1736'], top: '#c6f432', strata: ['#f3f0ff', '#8c84b8', '#5d5490', '#3c3468', '#262046'], accent: '#c6f432', water: ['#1f8f8a', '#2fc0b2', '#6ff0dc'], letter: '#8f83d6', disc: '#c6f432', cloud: '#453c70' },
  { sky: ['#5b8def', '#ffe3ec'], hills: ['#c9d8ff', '#93aef0', '#6d86d6'], top: '#ff8a5c', strata: ['#ffffff', '#ffe1d2', '#ffb59a', '#d97a8c', '#7a5a9c'], accent: '#39d0c0', water: ['#2a58c8', '#4a82ea', '#8ab6ff'], letter: '#eaf1ff', disc: '#fff3c4', cloud: '#ffffff' },
  { sky: ['#3a2a1e', '#e08a3c'], hills: ['#a85a2c', '#743c28', '#4c2822'], top: '#e8b23a', strata: ['#ffe9c2', '#d8a05a', '#a86a3e', '#75452f', '#432a28'], accent: '#54d6e8', water: ['#4b7a2a', '#6ea33a', '#a2cf5a'], letter: '#ffcf8a', disc: '#ffd98a', cloud: '#8a5a3c' },
  { sky: ['#24104f', '#7a4be0'], hills: ['#5e35b8', '#44248e', '#2e1768'], top: '#ff66c4', strata: ['#f6e8ff', '#cfa6ff', '#9a6cf0', '#6240b8', '#3a2478'], accent: '#6df2ff', water: ['#12709a', '#1fa3c4', '#6fe3f0'], letter: '#b99aff', disc: '#ff9de0', cloud: '#5c3aa8' },
  { sky: ['#fff0b8', '#ffb8a0'], hills: ['#ffcf7a', '#f59a62', '#d56a5a'], top: '#3aa06a', strata: ['#fffdf0', '#f4e3a0', '#c9c46a', '#7c9c56', '#3f6b4c'], accent: '#ff4f6a', water: ['#2a7f9c', '#46a8bc', '#90d8dc'], letter: '#fff8dc', disc: '#ffffff', cloud: '#fffaf0' },
  { sky: ['#0f4a4a', '#8fd6b0'], hills: ['#4fa88c', '#2f7f72', '#1c5c5a'], top: '#f4ead0', strata: ['#ffffff', '#f0dcc0', '#d6b08c', '#a67c68', '#665058'], accent: '#ff9f43', water: ['#113a5c', '#1f5f86', '#4d9cbc'], letter: '#c8f0d8', disc: '#fdf6c0', cloud: '#d8f4e4' },
  { sky: ['#2b0a1e', '#c02a4a'], hills: ['#8a1c40', '#5e1434', '#3c0e28'], top: '#8d8aa8', strata: ['#eee9f4', '#b4aecb', '#7f7898', '#564f70', '#332d4a'], accent: '#ffd23f', water: ['#7a1230', '#a81e42', '#e0486a'], letter: '#ff7a92', disc: '#ffb0a0', cloud: '#5a1a38' },
  { sky: ['#05324a', '#2fb0a0'], hills: ['#1f8a8c', '#146474', '#0c445a'], top: '#b48cff', strata: ['#eafff8', '#a6ecd6', '#5ec4b4', '#2f8a94', '#1c5068'], accent: '#ffe14d', water: ['#4a1f8a', '#6a38b8', '#a276e8'], letter: '#8df0dc', disc: '#eaffb0', cloud: '#1f7080' },
  { sky: ['#0a0a12', '#3a3a52'], hills: ['#34344a', '#242436', '#161622'], top: '#ffffff', strata: ['#ffffff', '#c8c8d8', '#8e8ea6', '#5a5a72', '#2e2e42'], accent: '#ff3d6e', water: ['#8a6a10', '#c49a1c', '#ffd75a'], letter: '#8888a8', disc: '#ffffff', cloud: '#44445c' },
];
const FONT = '"Rakkas", "Amiri", serif';
let R, scene, cam, sun, hemi, root, fx, theme, sim, meshes = new Map(), anim = [], hero, heroes = new Map(), view = { cx: 6, cy: 3, w: 16, h: 11, pan: 0, dist: 20 }, tilt = { x: 0, y: 0 }, clock = 0, shake = 0, preview, ropes = [], waters = [], swing = [], bits = [], marker;
const seedRnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const col = c => new T.Color(c);

/* ---------- خامات ---------- */
const cache = {};
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
function paperTex() {
  return cache.paper || (cache.paper = (() => {
    const t = canvasTex(512, 512, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = seedRnd(7);
      for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(60,30,70,${r() * .07})`; c.fillRect(r() * w, r() * h, 1 + r() * 7, 1); }
      c.fillStyle = 'rgba(40,20,70,.13)'; c.textAlign = 'center';
      const words = ['كان يا ما كان', 'حبر وورق', 'اكتب عالمك', 'نقطة ثم سطر', 'في البدء كلمة'];
      for (let i = 0; i < 8; i++) { c.font = `34px ${FONT}`; c.fillText(words[i % 5], (i % 2 ? .3 : .72) * w, 45 + i * 62); }
    }); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  })());
}
const mat = (c, o = {}) => new T.MeshLambertMaterial({ color: col(c), ...o });
const paper = c => mat(c, { map: paperTex() });
const INKM = new T.MeshBasicMaterial({ color: col(INK), side: T.BackSide });
const WET = new T.MeshStandardMaterial({ color: col(INK), roughness: .22, metalness: .1 });
function boxGeo(w, h, d, s = .28) {                   // إحداثيات الخامة بحجم العالم
  const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]], ox = Math.random(), oy = Math.random();
  for (let i = 0; i < 24; i++) { const [a, b] = dims[i >> 2]; uv.setXY(i, uv.getX(i) * a * s + ox, uv.getY(i) * b * s + oy); } return g;
}
function outlined(mesh, t = .055) {                   // خطّ حبر حول المجسّم
  const g = mesh.geometry; g.computeBoundingBox(); const s = new T.Vector3(), c = new T.Vector3(); g.boundingBox.getSize(s); g.boundingBox.getCenter(c);
  const o = new T.Mesh(g, INKM), k = ['x', 'y', 'z'].map(a => (s[a] + 2 * t) / Math.max(s[a], .01)); o.scale.set(...k); o.position.set(c.x * (1 - k[0]), c.y * (1 - k[1]), c.z * (1 - k[2])); mesh.add(o); return mesh;
}
const put = (m, x, y, z, sh = true) => { m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; return m; };
function glyph(text, color, px = 256) {
  const k = text + color + px; if (cache[k]) return cache[k];
  const c = document.createElement('canvas').getContext('2d'); c.font = `${px * .62}px ${FONT}`; const w = Math.ceil(c.measureText(text).width + px * .3);
  const t = canvasTex(w, px, (g) => { g.font = c.font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.fillText(text, w / 2, px * .5); });
  t.ratio = w / px; return cache[k] = t;
}
function label(text, maxW, maxH, z, color = INK) {
  const t = glyph(text, color), h = Math.min(maxH * 1.25, maxW / t.ratio * 1.15);
  const m = new T.Mesh(new T.PlaneGeometry(h * t.ratio, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.z = z; m.renderOrder = 2; return m;
}

/* ---------- البداية ---------- */
function init(canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, 1, 120);
  hemi = new T.HemisphereLight('#ffffff', '#b9a0d8', 2.1); sun = new T.DirectionalLight('#fff3dc', 2.3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 16, bottom: -12, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  scene.add(hemi, sun, sun.target); resize(); addEventListener('resize', resize);
}
function resize() {
  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.8)); R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  view.h = Math.max(sim && sim.L.minH || 12, Math.min(sim && sim.L.maxH || 26, (sim && sim.L.see || 10.5) / cam.aspect)); view.w = view.h * cam.aspect; view.dist = view.h / 2 / Math.tan(Math.PI / 12);
}

/* ---------- بناء المرحلة ---------- */
function load(s, avatar) {
  sim = s; resize(); if (root) { scene.remove(root); root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  meshes.clear(); anim = []; ropes = []; waters = []; swing = []; bits = []; preview = null; marker = null; shake = 0; view.pan = 0;
  root = new T.Group(); scene.add(root); const L = s.L; theme = THEMES[L.ch];
  scene.background = canvasTex(4, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, theme.sky[0]); g.addColorStop(.75, theme.sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, h); });
  hemi.intensity = L.ch === 1 ? 1.7 : 2.1;
  const zone = x => { if (L.zones) theme = THEMES[zoneAt(L, x)]; };
  backdrop(L, zone); L.g.forEach((g, i) => { zone(g[0] + g[2] / 2); ground(g, i, L); }); (L.water || []).forEach(w => { zone(w[0] + w[1] / 2); water(w); }); (L.decor || []).forEach(d => { zone(d[1]); decor(d); }); const n0 = root.children.length; (L.gates || []).forEach(gameGate); if (L.zones) bake(new Set([...root.children.slice(n0), ...swing.map(s => s.g), ...alive])); alive = []; stars = (L.stars || []).map(star); skyK = -1; zone(L.start[0]); (L.spikes || []).forEach(spikes); if (L.goal) goal(L.goal); board = null; if (L.board) makeBoard(L.board); if (L.nets) L.nets.forEach(([x, c]) => { const g = new T.Group(); root.add(g); g.position.set(x, 0, 0); for (const z of [-1.3, 1.3]) g.add(put(new T.Mesh(new T.CylinderGeometry(.11, .11, 3.5, 8), mat(c)), 0, 1.75, z)); for (let i = 0; i < 7; i++) { g.add(put(new T.Mesh(new T.BoxGeometry(.05, 3.5, .05), mat('#fff')), i * .3 * (x < 9 ? -1 : 1), 1.75, -1.2)); g.add(put(new T.Mesh(new T.BoxGeometry(2, .05, .05), mat('#fff')), .95 * (x < 9 ? -1 : 1), i * .5 + .2, -1.2)); } });
  s.objs.forEach(add); s.ropes.forEach(r => { const m = put(new T.Mesh(new T.CylinderGeometry(.05, .05, 1, 6), mat('#c98f4e')), 0, 0, 0); root.add(m); ropes.push({ r, m }); });
  heroes.clear(); for (const p of s.ps) addHero(p, s.multi ? p.av : avatar); fx = new T.Group(); root.add(fx);
  const p = (s.p || s.ps[0]).body.getPosition(); view.cx = camX(p.x); view.cy = camY(p.y); s.events.length = 0;
}
// ---- العالم المفتوح: مناطق تذوب ألوانها بعضها في بعض
const zoneAt = (L, x) => { let c = L.ch; for (const [a, k] of L.zones || []) if (x >= a) c = k; return c; };
function zoneMix(L, x) { const Z = L.zones; for (let i = 1; i < Z.length; i++) { const d = x - Z[i][0]; if (Math.abs(d) < 9) return [Z[i - 1][1], Z[i][1], (d + 9) / 18]; } const c = zoneAt(L, x); return [c, c, 0]; }
let stars = [], skyK = -1, alive = [];
// دمج الورق الثابت في قطع كبيرة: مئات المجسّمات تصير عشرات، فيخفّ العالم على الهواتف
function bake(skip) {
  root.updateMatrixWorld(true); const B = new Map(), dead = [], v = new T.Vector3(), nm = new T.Matrix3();
  for (const c of root.children) if (!skip.has(c)) c.traverse(m => {
    const M = m.material; if (!m.isMesh || M.transparent || M.alphaTest || M.vertexColors || !(M.isMeshLambertMaterial || M.isMeshBasicMaterial)) return;
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry; if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox.getCenter(v).applyMatrix4(m.matrixWorld); const key = [M.type, M.map ? M.map.uuid : '', M.side, M.flatShading, m.castShadow, Math.floor(v.x / 24)].join();
    if (!B.has(key)) B.set(key, { M, cast: m.castShadow, p: [], n: [], u: [], c: [] }); const b = B.get(key), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); b.p.push(v.x, v.y, v.z); if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else v.set(0, 0, 1); b.n.push(v.x, v.y, v.z); b.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); b.c.push(M.color.r, M.color.g, M.color.b); } dead.push(m);
  });
  for (const m of dead) { m.parent.remove(m); m.geometry.dispose(); }
  for (const b of B.values()) { const g = new T.BufferGeometry(); [['position', b.p, 3], ['normal', b.n, 3], ['uv', b.u, 2], ['color', b.c, 3]].forEach(([k, a, n]) => g.setAttribute(k, new T.Float32BufferAttribute(a, n))); const M = b.M.clone(); M.color.set('#fff'); M.vertexColors = true; const m = new T.Mesh(g, M); m.castShadow = b.cast; m.receiveShadow = true; m.matrixAutoUpdate = false; root.add(m); }
}
function skyFrame() {
  const L = sim.L; if (!L.zones) return; const [a, b, k] = zoneMix(L, view.cx), key = a * 100 + b * 10 + Math.round(k * 24) / 24; if (key === skyK) return; skyK = key; theme = THEMES[k > .5 ? b : a];
  const t = scene.background, c = t.image.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 256), m = i => '#' + col(THEMES[a].sky[i]).lerp(col(THEMES[b].sky[i]), k).getHexString(); g.addColorStop(0, m(0)); g.addColorStop(.75, m(1)); c.fillStyle = g; c.fillRect(0, 0, 4, 256); t.needsUpdate = true;
}
// لوحة «خمّن الرسمة»: ورقة عملاقة، إحداثيّاتها 1000×625
let board = null; const BZ = -1.2;
function makeBoard(b) {
  const tex = canvasTex(1000, 625, c => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, 1000, 625); }), g = new T.Group(); g.position.set(b.x, b.y + b.h / 2, 0); root.add(g);
  for (const s of [-1, 1]) g.add(put(outlined(new T.Mesh(boxGeo(.4, b.y + b.h / 2 + 1, .4), paper('#8a5230')), .05), s * (b.w / 2 - 1), -(b.y + b.h / 2) / 2 + .3, BZ - .5));
  g.add(put(outlined(new T.Mesh(boxGeo(b.w + .5, b.h + .5, .3), paper('#ffce3a')), .07), 0, 0, BZ - .2)); const m = new T.Mesh(new T.PlaneGeometry(b.w, b.h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); m.position.z = BZ; g.add(m); board = { b, tex, c: tex.image.getContext('2d') };
}
function boardInk(s, from = 0) {                 // يرسم ما استجدّ من الخطّ فقط
  if (!board) return; const c = board.c, p = s.p; c.strokeStyle = s.c; c.lineWidth = s.w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); const i = Math.max(0, from - 2); c.moveTo(p[i], p[i + 1]); if (p.length === 2) c.lineTo(p[0] + .1, p[1]); for (let k = i + 2; k < p.length; k += 2) c.lineTo(p[k], p[k + 1]); c.stroke(); board.tex.needsUpdate = true;
}
function boardAll(list) { if (!board) return; board.c.fillStyle = '#fffdf6'; board.c.fillRect(0, 0, 1000, 625); list.forEach(s => boardInk(s)); board.tex.needsUpdate = true; }
function atBoard(cx, cy) { if (!board) return null; rc.setFromCamera(new T.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), cam); const o = rc.ray.origin, d = rc.ray.direction, t = (BZ - o.z) / d.z, b = board.b; return [Math.round((o.x + d.x * t - b.x + b.w / 2) / b.w * 1000), Math.round((b.y + b.h - o.y - d.y * t) / b.h * 625)]; }
function star([x, y]) {
  const s = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? .2 : .46; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath();
  const g = new T.ExtrudeGeometry(s, { depth: .14, bevelEnabled: false }); g.translate(0, 0, -.07); const m = outlined(new T.Mesh(g, mat('#ffd233', { emissive: col('#ffae00'), emissiveIntensity: .5 })), .05); m.position.set(x, y, .1); root.add(m); anim.push(t => { m.rotation.y = t * 1.8 + x; m.position.y = y + Math.sin(t * 2 + x) * .1; }); return m;
}
const setStars = taken => stars.forEach((m, i) => { m.visible = !taken.has(i); });
function decor([k, x, y, a]) {
  const g = new T.Group(), box = (w, h, d, c, px, py, pz) => { const m = put(outlined(new T.Mesh(boxGeo(w, h, d), paper(c)), .05), px, py, pz); g.add(m); return m; }, glow = c => new T.MeshBasicMaterial({ color: col(c) }); g.position.set(x, y, 0); root.add(g); if (['flag', 'fountain', 'mill', 'light'].includes(k)) alive.push(g);
  if (k === 'house') { const w = 4.4; box(w, y, 1.1, theme.strata[0], 0, -y / 2, -2.15); g.add(put(poly([[-w / 2 - .5, 0], [0, 2], [w / 2 + .5, 0]], 1.4, paper(a)), 0, 0, -2.2)); box(.95, 1.9, .1, '#7a4a2c', -.9, -y + .95, -1.6); for (const q of [.55, 1.5]) { const m = put(outlined(new T.Mesh(new T.BoxGeometry(.7, .8, .08), glow('#ffe58a')), .05), q, -y + 1.75, -1.58); g.add(m); } box(.5, 1.3, .5, theme.strata[3], 1.2, 1.4, -2.5); }
  if (k === 'lamp') { box(.14, 3, .14, '#3a2d63', 0, 1.5, -1.5); g.add(put(outlined(new T.Mesh(new T.OctahedronGeometry(.34), glow('#ffe58a')), .06), 0, 3.25, -1.5)); }
  if (k === 'pine') { box(.3, 1.2, .3, '#8a5230', 0, .6, -1.9); [[1.35, 1], [1.1, 1.9], [.8, 2.8]].forEach(([w, h], i) => g.add(put(poly([[-w, 0], [0, 1.6], [w, 0]], .3, paper(theme.hills[i])), 0, h, -1.9 + i * .06))); }
  if (k === 'sign') { box(.16, 2.9, .16, '#8a5230', 0, 1.45, -1.3); box(3.1, .95, .16, '#fff6ea', 0, 3.3, -1.25); const l = label(a, 2.8, .72, -1.15); l.position.y = 3.3; g.add(l); }
  if (k === 'flag') { box(.12, 4, .12, '#fff', 0, 2, -1); const m = put(poly([[0, 0], [1.7, .5], [0, 1]], .06, paper('#ff4f79')), .05, 2.9, -1); g.add(m); anim.push(t => { m.rotation.y = Math.sin(t * 3) * .35; }); }
  if (k === 'fountain') { [[1.7, .5, 0], [.9, .4, .5], [.35, 1, .9]].forEach(([r, h, b]) => { const m = cyl(r, h, paper(theme.strata[0]), 20); m.position.set(0, b + h / 2, -1.5); m.scale.z = .7; g.add(m); }); const D = []; for (let i = 0; i < 14; i++) { const m = new T.Mesh(new T.SphereGeometry(.1, 6, 6), glow('#7cc0ff')); g.add(m); D.push(m); } anim.push(t => D.forEach((m, i) => { const q = (t * .8 + i / 14) % 1, s = i % 2 ? 1 : -1; m.position.set(s * q * (1 + i % 3 * .25), 1.9 + q * 2.6 - q * q * 4, -1.5 + (i % 4 - 1.5) * .15); })); }
  if (k === 'mill') { g.add(put(poly([[-1.3, 0], [-.8, 5], [.8, 5], [1.3, 0]], 1, paper('#fff4e2')), 0, 0, -2.2)); g.add(put(poly([[-1.1, 0], [0, 1.2], [1.1, 0]], 1.1, paper('#e4577f')), 0, 5, -2.2)); const f = new T.Group(); f.position.set(0, 5, -1.5); g.add(f); for (let i = 0; i < 4; i++) { const m = put(outlined(new T.Mesh(boxGeo(.7, 2.7, .08), paper('#ffce3a')), .04), 0, 1.6, 0), h = new T.Group(); h.rotation.z = i * Math.PI / 2; h.add(m); f.add(h); } anim.push(t => { f.rotation.z = t * .7; }); }
  if (k === 'light') { for (let i = 0; i < 5; i++) box(1.7 - i * .2, 1.1, 1, i % 2 ? '#fff' : '#ff4f79', 0, .55 + i * 1.1, -2); const m = put(outlined(new T.Mesh(new T.BoxGeometry(.9, .8, .8), glow('#ffe58a')), .06), 0, 5.9, -2); g.add(m); g.add(put(poly([[-.8, 0], [0, .9], [.8, 0]], .9, paper('#ff4f79')), 0, 6.3, -2)); const b = new T.Mesh(new T.PlaneGeometry(9, .9), new T.MeshBasicMaterial({ color: col('#fff3b0'), transparent: true, opacity: .3, side: T.DoubleSide, depthWrite: false })); b.geometry.translate(4.5, 0, 0); b.position.set(0, 5.9, -1.9); g.add(b); anim.push(t => { b.rotation.y = t * .9; }); }
}
function gameGate([k, x]) {
  const G = window.GAMES[k], c = { coop: '#35d99a', ball: '#ffce3a', rain: '#ff7a4d', race: '#3fb6ff', king: '#c58bff', guess: '#ff7fb0' }[k], g = new T.Group(); g.position.set(x, 0, 0); root.add(g);
  for (const s of [-1.9, 1.9]) { g.add(put(outlined(new T.Mesh(boxGeo(.7, 4, .9), paper(c)), .06), s, 2, -1.7)); g.add(put(outlined(new T.Mesh(boxGeo(1, .35, 1.2), paper('#fff6ea')), .05), s, .18, -1.7)); }
  g.add(put(outlined(new T.Mesh(boxGeo(5.4, 1.15, 1), paper('#fff6ea')), .06), 0, 4.5, -1.7)); const l = label(G.name, 4.9, .85, -1.15); l.position.y = 4.5; g.add(l);
  const v = new T.Mesh(new T.PlaneGeometry(3.1, 3.9), new T.MeshBasicMaterial({ color: col(c), transparent: true, opacity: .4, side: T.DoubleSide, depthWrite: false })); v.position.set(0, 1.95, -1.8); g.add(v);
  const ic = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: canvasTex(128, 128, q => { q.font = '96px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(G.icon, 64, 70); }), transparent: true, depthWrite: false })); ic.position.set(0, 2.2, -1.5); g.add(ic); anim.push(t => { v.material.opacity = .34 + Math.sin(t * 2.2 + x) * .12; ic.position.y = 2.2 + Math.sin(t * 1.8 + x) * .15; });
}
function ground([x, y, w, h, slab], i, L) {
  const r = seedRnd(i * 97 + 13 + L.ch * 7), hang = !slab && y > 6 && y - h > .5, zc = ZF - D / 2;
  const cx = Math.max(x, -8) , W = w;
  root.add(put(outlined(new T.Mesh(boxGeo(W, .24, D + .24), paper(theme.top)), .04), cx + W / 2, y - .12, zc));
  let yy = y - .24, k = 0; const end = y - h <= -5 ? -14 : y - Math.min(h, 13);
  while (yy > end + .02) {
    const t = Math.min(.34 + r() * .5, yy - end), sh = r() * .3, side = .02 + r() * .1;
    root.add(put(new T.Mesh(boxGeo(W - side * 2, t - .035, D - sh), paper(theme.strata[k % 5])), cx + W / 2, yy - t / 2, zc + (r() - .5) * .22 + (sh ? -.05 : 0)));
    yy -= t; k++;
  }
  root.add(put(new T.Mesh(new T.BoxGeometry(W - .3, y - .3 - end, D - .7), mat(INK)), cx + W / 2, (y - .3 + end) / 2, zc, false));
  if (hang) { for (const sx of [.2, .8]) string(cx + W * sx, y, -.6, 14); return; }
  // عشب من ورق
  for (const [z, c, hh] of [[ZF + .14, theme.top, .3], [ZF - D + .1, theme.hills[1], .7]]) {
    const v = []; for (let q = cx; q < cx + W - .1; q += .13 + r() * .1) { const a = .1 + r() * hh, b = q + .08 + (r() - .5) * .16; v.push(q, y - .04, z, q + .17, y - .04, z, b, y + a, z + (r() - .3) * .12); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); const m = new T.Mesh(g, mat(c, { side: T.DoubleSide, flatShading: true })); m.castShadow = true; root.add(m);
  }
  // حروف عملاقة كالأشجار خلف الطريق
  const set = 'نعقسشلمكوجحضبهـ'.replace('ـ', '');
  if (!slab) for (let q = cx + 1.5 + r() * 2; q < cx + W - 1; q += (L.zones ? 7.5 : 4.2) + r() * 3.2) if (!(L.decor || []).some(d => Math.abs(d[1] - q) < 4) && !(L.gates || []).some(d => Math.abs(d[1] - q) < 4.2)) letter(set[Math.floor(r() * set.length)], q, y, -2.15 - r() * .4, 4.6 + r() * 2.2, r);
}
function letter(ch, x, y, z, h, r) {
  const g = new T.Group(), a = glyph(ch, '#ffffff', 256), geo = new T.PlaneGeometry(h * a.ratio, h);
  for (let i = 0; i < 6; i++) { const m = new T.Mesh(geo, mat(i === 5 ? theme.letter : INK, { map: a, alphaTest: .5, side: T.DoubleSide })); m.position.z = i * .035; m.castShadow = i === 5; m.receiveShadow = true; g.add(m); }
  g.position.set(x, y + h * .27, z); g.rotation.y = (r() - .5) * .5; g.rotation.z = (r() - .5) * .16; root.add(g); swing.push({ g, a: .012, s: .6 + r(), p: r() * 6, z0: g.rotation.z });
}
function string(x, y, z, len) { const m = new T.Mesh(new T.CylinderGeometry(.018, .018, len, 4), new T.MeshBasicMaterial({ color: col(INK) })); m.position.set(x, y + len / 2, z); root.add(m); return m; }
function backdrop(L, zone) {
  const r = seedRnd(L.name.length * 31 + 5), W = L.w + 70;
  theme.hills.slice().reverse().forEach((c, i) => {
    const z = -20 + i * 6, base = 5.8 - i * 2.3, p = r() * 9, f = .13 + i * .06;
    for (const rim of [1, 0]) {
      const s = new T.Shape(); s.moveTo(0, -16); for (let q = 0; q <= W; q += .7) s.lineTo(q, base + rim * .28 + Math.sin(q * f + p) * 1.5 + Math.sin(q * f * 2.7 + p) * .6 + (i === 1 ? Math.abs(Math.sin(q * .45)) * .8 : 0)); s.lineTo(W, -16);
      const geo = new T.ShapeGeometry(s); let mt = rim ? mat(col(c).lerp(col('#fff'), .45)) : mat(c);
      if (L.zones) { const P = geo.attributes.position, C = new Float32Array(P.count * 3), H = 2 - i, W0 = col('#fff'); for (let q = 0; q < P.count; q++) { const [za, zb, k] = zoneMix(L, P.getX(q) - 35), v = col(THEMES[za].hills[H]).lerp(col(THEMES[zb].hills[H]), k); if (rim) v.lerp(W0, .45); v.toArray(C, q * 3); } geo.setAttribute('color', new T.BufferAttribute(C, 3)); mt = new T.MeshLambertMaterial({ vertexColors: true }); }
      const m = new T.Mesh(geo, mt); m.position.set(-35, 0, z - rim * .15); m.receiveShadow = !rim; root.add(m);
    }
  });
  const sunG = new T.Group(), disc = new T.Shape(); if (L.ch === 1) { disc.absarc(0, 0, 2.3, .6, 5.68); disc.absarc(1.3, 0, 1.45, 4.9, 1.38, true); } else disc.absarc(0, 0, 2.3, 0, 7);
  const dm = new T.Mesh(new T.ExtrudeGeometry(disc, { depth: .2, bevelEnabled: false, curveSegments: 40 }), new T.MeshBasicMaterial({ color: col(theme.disc) })); sunG.add(dm);
  const st = new T.Mesh(new T.CylinderGeometry(.03, .03, 20, 4), new T.MeshBasicMaterial({ color: col(INK) })); st.position.y = 12.2; sunG.add(st); sunG.position.set(L.w * .62, 10.5, -21.5); root.add(sunG); swing.push({ g: sunG, a: .03, s: .4, p: 0, z0: 0 });
  for (let i = 0; i < L.w / 5; i++) {
    zone(-6 + i * 6.5); const g = new T.Group(), s = .7 + r() * .8, y = 8 + r() * (L.zones ? 15 : 4), m = mat(theme.cloud);
    [[-1, 0, .6], [0, .3, .9], [1, 0, .65], [.3, -.15, .7]].forEach(([a, b, q], k) => { const c = put(new T.Mesh(new T.CylinderGeometry(q * s, q * s, .12, 24), m), a * s, b * s, k * .05); c.rotation.x = Math.PI / 2; c.castShadow = false; g.add(c); });
    const q = new T.Mesh(new T.CylinderGeometry(.02, .02, 14, 4), new T.MeshBasicMaterial({ color: col(INK) })); q.position.y = 7.5; g.add(q);
    g.position.set(-6 + i * 6.5 + r() * 3, y, -5 - r() * 6); root.add(g); swing.push({ g, a: .03, s: .5 + r() * .5, p: r() * 6, z0: 0 });
  }
}
function water([x, w, y]) {
  [[-2.2, 0], [-.7, 1], [.9, 2]].forEach(([z, i]) => {
    const n = Math.max(8, Math.round(w * 6)), g = new T.PlaneGeometry(w - .02, 6, n, 1), m = new T.Mesh(g, mat(theme.water[i], { transparent: i === 2, opacity: .86, side: T.DoubleSide })); m.position.set(x + w / 2, y - 3, z); m.receiveShadow = true; root.add(m); waters.push({ g, n, i });
  });
}
function spikes([x, w, y]) { for (const z of [-1.4, -.3, .8]) for (let q = x + .25; q < x + w; q += .42) { const m = put(new T.Mesh(new T.ConeGeometry(.16, .75, 4), WET), q, y + .36, z); root.add(m); } }
function goal([x, y]) {
  const g = new T.Group(), glass = put(outlined(new T.Mesh(new T.CylinderGeometry(.62, .72, .95, 8), mat(theme.accent, { flatShading: true }))), 0, .48, 0), neck = put(outlined(new T.Mesh(new T.CylinderGeometry(.36, .36, .28, 8), mat('#fff'))), 0, 1.08, 0), lab = label('حبر', .9, .6, .73);
  lab.position.y = .45; const s = new T.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-.65, .8, -.6, 2, .1, 2.8); s.bezierCurveTo(.65, 1.9, .5, .8, 0, 0);
  const f = put(outlined(new T.Mesh(new T.ExtrudeGeometry(s, { depth: .05, bevelEnabled: false }), mat('#fff', { side: T.DoubleSide })), .05), 0, 1.1, 0); f.rotation.z = -.28;
  const dot = put(outlined(new T.Mesh(new T.BoxGeometry(.42, .42, .2), new T.MeshBasicMaterial({ color: col(theme.accent) }))), 0, 4.5, 0); dot.rotation.z = Math.PI / 4;
  g.add(glass, neck, lab, f, dot); g.position.set(x + .5, y, -.5); root.add(g); anim.push(t => { f.rotation.z = -.28 + Math.sin(t * 1.6) * .05; dot.position.y = 4.4 + Math.sin(t * 2.4) * .16; dot.rotation.y = t * 1.5; });
}

/* ---------- الأشياء ---------- */
const poly = (pts, d, m) => { const s = new T.Shape(pts.map(q => new T.Vector2(q[0], q[1]))); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return put(outlined(new T.Mesh(g, m)), 0, 0, 0); };
const cyl = (r, h, m, s = 8) => put(outlined(new T.Mesh(new T.CylinderGeometry(r, r, h, s), m), .04), 0, 0, 0);
function rockMesh(r, c) { const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + Math.sin(x * 7.1 + y * 5.3 + z * 9.7) * .05; p.setXYZ(i, x * k, y * k, z * k * .9); } g.computeVertexNormals(); return put(outlined(new T.Mesh(g, mat(c, { flatShading: true })), .06), 0, 0, 0); }
function tube(pts, r = .12, m = WET) {
  if (pts.length < 2) return new T.Group(); const v = pts.map(q => new T.Vector3(q[0], q[1], 0)), c = new T.CatmullRomCurve3(v, false, 'centripetal'), g = new T.Group();
  g.add(put(new T.Mesh(new T.TubeGeometry(c, Math.min(160, pts.length * 4), r, 8), m), 0, 0, 0)); for (const e of [v[0], v[v.length - 1]]) g.add(put(new T.Mesh(new T.SphereGeometry(r * 1.25, 10, 8), m), e.x, e.y, 0)); return g;
}
const BUILD = {
  plank(o, g) { g.add(put(outlined(new T.Mesh(boxGeo(o.w, o.h, 1.7), paper('#f0a35c'))), 0, 0, 0)); g.userData.lab = [o.seesaw ? 'أرجوحة' : 'جسر', 2, .3, .87]; },
  ladder(o, g) { const m = paper('#f0a35c'); for (const x of [-1, 1]) g.add(put(outlined(new T.Mesh(boxGeo(.13, o.h, .16), m), .035), x * .38, 0, -.55)); for (let y = -o.h / 2 + .3; y < o.h / 2; y += .46) g.add(put(outlined(new T.Mesh(boxGeo(.76, .1, .12), paper('#ffcf8f')), .03), 0, y, -.55)); },
  rock(o, g) { g.add(poly(o.poly, .95, mat('#9a93b8', { flatShading: true }))); g.userData.lab = ['صخرة', .95, .5, .5]; },
  stone(o, g) { g.add(poly(o.poly, .6, mat('#8b84ab'))); },
  boulder(o, g) { g.add(rockMesh(o.r, o.heavy ? '#6a5f8d' : '#9a93b8')); g.userData.lab = [o.heavy ? 'ثقيل' : 'صخرة', o.r * 1.3, .7, o.r * .97, '#fff']; },
  block(o, g) { g.add(put(outlined(new T.Mesh(boxGeo(o.w, o.h, 1.8), paper('#9a93b8')), .06), 0, 0, 0)); g.userData.lab = ['صخرة', 1.6, 1, .92, '#fff']; },
  box(o, g) { g.add(put(outlined(new T.Mesh(boxGeo(1.3, 1.3, 1.3), paper('#ffb35e'))), 0, 0, 0)); for (const y of [-.52, .52]) g.add(put(new T.Mesh(boxGeo(1.32, .14, 1.36), paper('#d9803a')), 0, y, 0)); g.userData.lab = ['صندوق', 1.15, .7, .67]; },
  ball(o, g) { const t = canvasTex(256, 128, c => { ['#ff4f79', '#fff', '#ffd233', '#fff', '#3fb6ff', '#fff'].forEach((q, i) => { c.fillStyle = q; c.fillRect(i * 43, 0, 43, 128); }); }); g.add(put(outlined(new T.Mesh(new T.SphereGeometry(o.r, 20, 14), mat('#fff', { map: t })), .05), 0, 0, 0)); },
  tree(o, g) { g.add(put(outlined(new T.Mesh(boxGeo(.45, 3, .45), paper('#b8693a'))), 0, 0, 0)); [[0, 2, .85, 0, '#17b38a'], [-.45, 1.75, .6, .22, '#2ed3a2'], [.45, 1.8, .55, .3, '#0f9a78'], [0, 2.4, .5, .36, '#66e8bd']].forEach(([x, y, r, z, c]) => { const m = cyl(r, .22, mat(c), 20); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); g.add(m); }); g.userData.lab = ['شجرة', 1.2, .6, .5]; g.userData.ly = 2; },
  cloud(o, g) { const m = mat('#ffffff', { emissive: col('#8fb4e8'), emissiveIntensity: .25 }); [[-1, 0, .42], [-.4, .12, .55], [.35, .1, .6], [1, 0, .42], [0, -.08, .5]].forEach(([x, y, r]) => { const q = put(new T.Mesh(new T.SphereGeometry(r, 16, 12), m), x, y - .16, 0); q.scale.y = .66; g.add(outlined(q, .05)); }); g.userData.lab = ['سحابة', 1.6, .5, .66]; },
  balloon(o, g) { const b = put(outlined(new T.Mesh(new T.SphereGeometry(.62, 20, 16), mat('#ff4f79', { emissive: col('#ff4f79'), emissiveIntensity: .15 }))), 0, 0, 0); b.scale.y = 1.15; g.add(b); const s = new T.Mesh(new T.CylinderGeometry(.02, .02, 1, 4), new T.MeshBasicMaterial({ color: col(INK) })); s.position.y = -1.2; g.add(s); g.userData.lab = ['بالون', .95, .5, .66, '#fff']; },
  spring(o, g) { const m = mat('#ff5d8f'); g.add(put(outlined(new T.Mesh(boxGeo(1.3, .12, 1.2), paper('#5a50a0'))), 0, -.19, 0)); const top = put(outlined(new T.Mesh(boxGeo(1.3, .12, 1.2), paper('#ffd233'))), 0, .19, 0); g.add(top); const coils = []; for (let i = 0; i < 4; i++) { const t = put(new T.Mesh(new T.TorusGeometry(.34, .05, 6, 18), m), 0, -.12 + i * .08, 0); t.rotation.x = Math.PI / 2; g.add(t); coils.push(t); } g.userData.upd = t => { const e = sim.t - (o.squash ?? -9), k = e < .7 ? 1 + Math.sin(e * 18) * (1 - e / .7) * 1.6 : 1; top.position.y = -.19 + .38 * k; coils.forEach((c, i) => c.position.y = -.12 + i * .08 * k); }; },
  flame(o, g) { const f = (s, c, z) => { const q = new T.Shape(); q.moveTo(0, -.3); q.bezierCurveTo(-.5, -.3, -.45, .2, -.2, .45); q.bezierCurveTo(-.18, .25, -.05, .3, 0, .85); q.bezierCurveTo(.1, .5, .45, .35, .4, 0); q.bezierCurveTo(.38, -.25, .2, -.3, 0, -.3); const m = new T.Mesh(new T.ShapeGeometry(q), new T.MeshBasicMaterial({ color: col(c), side: T.DoubleSide })); m.scale.setScalar(s); m.position.set(0, -.3 * (1 - s), z); g.add(m); return m; }; const a = [f(1.42, INK, -.02), f(1.25, '#ff4a2e', .02), f(.9, '#ff9d1f', .08), f(.52, '#ffe96b', .14)], p = o.id; g.userData.upd = t => a.forEach((m, i) => { m.scale.y = [1.42, 1.25, .9, .52][i] * (1 + Math.sin(t * 13 + p + i * .5) * .14); m.rotation.z = Math.sin(t * 9 + p + i) * .09; }); },
  drop(o, g) { g.add(put(new T.Mesh(new T.SphereGeometry(.17, 10, 8), new T.MeshStandardMaterial({ color: col('#4fb4ff'), roughness: .15, emissive: col('#1b6fd6'), emissiveIntensity: .35 })), 0, 0, 0)); },
  ice(o, g) { g.add(put(outlined(new T.Mesh(new T.BoxGeometry(o.w, o.h, 1.3), new T.MeshStandardMaterial({ color: col('#bdf0ff'), roughness: .1, transparent: true, opacity: .85 }))), 0, 0, 0)); g.userData.lab = ['جليد', 1.1, .7, .67]; },
  floe(o, g) { g.add(put(outlined(new T.Mesh(new T.BoxGeometry(o.w, o.h, 2.6), new T.MeshStandardMaterial({ color: col('#d2f6ff'), roughness: .1 }))), 0, 0, -.3)); g.userData.lab = ['جليد', 2, .34, 1.02]; },
  bomb(o, g) { g.add(put(new T.Mesh(new T.SphereGeometry(o.r, 18, 14), WET), 0, 0, 0)); const n = cyl(.1, .2, mat('#8a84a8')); n.position.y = .46; g.add(n); const s = new T.Mesh(new T.OctahedronGeometry(.16), new T.MeshBasicMaterial({ color: col('#ffd233') })); s.position.y = .72; g.add(s); g.userData.lab = ['قنبلة', .62, .4, .44, '#fff']; g.userData.upd = t => { s.scale.setScalar(.7 + Math.random() * .8); s.rotation.y = t * 9; g.scale.setScalar(1 + Math.max(0, Math.sin((3 - o.fuse) * (3 - o.fuse) * 5)) * .13); }; },
  key(o, g) { const m = mat('#ffd233', { emissive: col('#ffae00'), emissiveIntensity: .25 }), r = put(outlined(new T.Mesh(new T.TorusGeometry(.2, .07, 8, 18), m), .04), -.3, 0, 0); g.add(r); for (const [x, y, w, h] of [[.14, 0, .6, .1], [.36, -.13, .09, .2], [.2, -.11, .09, .16]]) g.add(put(outlined(new T.Mesh(new T.BoxGeometry(w, h, .1), m), .035), x, y, 0)); },
  umbrella(o, g) { const d = new T.SphereGeometry(1.12, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), a = d.toNonIndexed(), n = a.attributes.position.count, c = new Float32Array(n * 3), A = col('#ff4f79'), B = col('#fff6ea'); for (let i = 0; i < n; i += 3) { const x = (a.attributes.position.getX(i) + a.attributes.position.getX(i + 1) + a.attributes.position.getX(i + 2)), z = (a.attributes.position.getZ(i) + a.attributes.position.getZ(i + 1) + a.attributes.position.getZ(i + 2)), k = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 4)) % 2 ? A : B; for (let j = 0; j < 3; j++) k.toArray(c, (i + j) * 3); } a.setAttribute('color', new T.BufferAttribute(c, 3)); a.computeVertexNormals(); const m = put(new T.Mesh(a, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, flatShading: true })), 0, -.12, 0); m.scale.y = .6; g.add(m); const s = cyl(.035, 1.3, mat('#5a3a20')); s.position.set(.0, -.6, .25); g.add(s); },
  ink(o, g) {
    if (o.closed && o.ring) { const m = poly(o.ring, 1.1, paper(theme.accent)); g.add(m); const t = tube(o.ring.concat([o.ring[0]]), .075); t.position.z = .56; g.add(t); }
    else for (const z of o.fixed ? [-.7, -.25, .2, .65] : [-.15, .15]) { const t = tube(o.raw.length > 60 ? o.raw.filter((_, i) => i % 2 === 0 || i === o.raw.length - 1) : o.raw, .11); t.position.z = z; g.add(t); }
  },
  gate(o, g) {
    const c = { wood: '#e08a45', ice: '#bdf0ff', crack: '#a79fc6', lock: '#ffd233', button: '#ff5d8f' }[o.gate], m = put(outlined(new T.Mesh(boxGeo(o.w, o.h, 2.9), paper(c)), .06), 0, 0, -.2); g.add(m);
    const z = 1.27, bar = (x, y, w, h, q, r = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, .05), mat(q)); b.position.set(x, y, z); b.rotation.z = r; g.add(b); };
    if (o.gate === 'wood') for (let y = -o.h / 2 + .4; y < o.h / 2; y += .55) bar(0, y, o.w * .96, .05, INK);
    if (o.gate === 'button') for (let y = -o.h / 2 + .3; y < o.h / 2; y += .5) bar(0, y, .3, .3, '#fff', Math.PI / 4);
    if (o.gate === 'crack') { const t = tube([[-.5, 1.3], [-.1, .8], [-.35, .35], [.2, 0], [-.05, -.5], [.35, -.9], [.15, -1.4]], .05); t.position.z = z; g.add(t); const u = tube([[.55, .7], [.2, .3], [.2, 0], [.5, -.3]], .035); u.position.z = z; g.add(u); }
    if (o.gate === 'lock') { bar(0, 0, .5, .5, INK); const r = new T.Mesh(new T.TorusGeometry(.17, .055, 8, 16), WET); r.position.set(0, .3, z); g.add(r); bar(0, 0, .1, .22, '#ffd233'); }
  },
  blob(o, g) {
    const m = put(new T.Mesh(new T.SphereGeometry(.56, 18, 14), WET), 0, -.02, 0); g.add(m); const eyes = [];
    for (const x of [-.2, .2]) { const e = new T.Mesh(new T.SphereGeometry(.15, 12, 10), new T.MeshBasicMaterial({ color: col('#fff') })), q = new T.Mesh(new T.SphereGeometry(.07, 8, 8), new T.MeshBasicMaterial({ color: col('#e0144c') })); e.position.set(x, .14, .45); q.position.set(0, 0, .11); e.add(q); g.add(e); eyes.push(e, q); }
    const sp = []; for (let i = 0; i < 5; i++) { const s = put(new T.Mesh(new T.ConeGeometry(.11, .34, 5), WET), Math.cos(.5 + i * .53) * .5, Math.sin(.5 + i * .53) * .5, 0); s.rotation.z = -Math.PI / 2 + .5 + i * .53; g.add(s); sp.push(s); }
    let lx = 0, dir = 1; g.userData.upd = t => { const x = o.body.getPosition().x, d = x - lx; lx = x; if (Math.abs(d) > .002) dir += (Math.sign(d) - dir) * .2; const k = Math.sin(t * 9) * .1; m.scale.set(1 + k, 1 - k, 1); eyes.forEach((e, i) => { if (i % 2) e.position.x = dir * .06; else e.position.x = (i ? .2 : -.2) + dir * .12; }); };
  },
  crusher(o, g) {
    g.add(put(outlined(new T.Mesh(boxGeo(o.w, o.h, 2.8), paper('#8c84b8')), .06), 0, 0, -.2)); g.add(put(new T.Mesh(boxGeo(o.w + .06, .3, 2.86), paper('#ff3f6c')), 0, -o.h / 2 + .16, -.2)); for (let x = -o.w / 2 + .3; x < o.w / 2 - .1; x += .5) { const c = put(new T.Mesh(new T.ConeGeometry(.2, .26, 4), WET), x, -o.h / 2 - .06, .9); c.rotation.x = Math.PI; g.add(c); }
    for (const x of [-.3, .3]) g.add(put(new T.Mesh(new T.CylinderGeometry(.12, .12, 14, 6), WET), x * o.w, 7 + o.h / 2, -.2)); g.userData.lab = ['مكبس', Math.min(3, o.w * .8), .9, 1.24, '#fff'];
  },
  mover(o, g) { g.add(put(outlined(new T.Mesh(boxGeo(o.w, o.h, 2.2), paper(theme.accent)), .05), 0, 0, 0)); for (let x = -o.w / 2 + .35; x < o.w / 2; x += .6) { const b = new T.Mesh(new T.BoxGeometry(.2, .2, .05), mat(INK)); b.position.set(x, 0, 1.12); b.rotation.z = Math.PI / 4; g.add(b); } },
  fan(o, g) {
    const H = o.def.h, c = theme.accent; g.add(put(outlined(new T.Mesh(boxGeo(o.w, .24, 1.9), paper('#8c84b8'))), 0, .06, 0)); const nb = Math.max(1, Math.round(o.w / 2.4)), bl = []; for (let i = 0; i < nb; i++) { const m = put(new T.Mesh(new T.BoxGeometry(1.8, .07, .3), mat(INK)), (i + .5) / nb * o.w - o.w / 2, .24, .3); g.add(m); bl.push(m); }
    const col0 = new T.Mesh(new T.PlaneGeometry(o.w, H), new T.MeshBasicMaterial({ color: col(c), transparent: true, opacity: .13, depthWrite: false })); col0.position.set(0, H / 2, -.6); g.add(col0); const L = [];
    for (let i = 0; i < Math.round(o.w * 3); i++) { const m = new T.Mesh(new T.BoxGeometry(.06, .7, .02), new T.MeshBasicMaterial({ color: col('#fff'), transparent: true, opacity: .75 })); m.position.set((i + .5) / Math.round(o.w * 3) * o.w - o.w / 2, 0, -.4 + i % 3 * .5); g.add(m); L.push([m, i * 1.7 % 1]); }
    g.userData.upd = t => { for (const m of bl) m.rotation.y = t * 16; for (const [m, p] of L) { const k = (t * .55 + p) % 1; m.position.y = .3 + k * (H - .5); m.material.opacity = Math.sin(k * Math.PI) * .75; } };
  },
  belt(o, g) {
    g.add(put(outlined(new T.Mesh(boxGeo(o.w, .3, 2.6), paper('#5a50a0')), .05), 0, 0, 0)); const s = Math.sign(o.def.v), A = []; for (let x = 0; x < o.w; x += 1.1) { const m = new T.Mesh(new T.ShapeGeometry(new T.Shape([[-.2, -.12], [.05, -.12], [.25, 0], [.05, .12], [-.2, .12], [0, 0]].map(q => new T.Vector2(q[0] * s, q[1])))), new T.MeshBasicMaterial({ color: col(theme.accent), side: T.DoubleSide })); m.position.z = 1.33; const n = m.clone(); n.rotation.x = -Math.PI / 2; n.position.set(0, .165, .5); n.scale.set(1.6, 3, 1); g.add(m, n); A.push([m, n, x]); }
    g.userData.upd = t => { for (const [m, n, x] of A) { const k = ((x + t * o.def.v) % o.w + o.w) % o.w - o.w / 2; m.position.x = n.position.x = Math.max(-o.w / 2 + .3, Math.min(o.w / 2 - .3, k)); } };
  },
  portal(o, g) {
    const c = o.def.c || '#6df2ff', mk = () => { const q = new T.Group(); q.add(put(outlined(new T.Mesh(new T.TorusGeometry(.85, .16, 10, 28), mat(c)), .05), 0, 0, 0)); const d = new T.Mesh(new T.CircleGeometry(.75, 28), new T.MeshBasicMaterial({ color: col(INK) })); d.position.z = -.05; q.add(d); const sp = []; for (let i = 0; i < 3; i++) { const m = new T.Mesh(new T.TorusGeometry(.55 - i * .16, .035, 6, 22, 4.2), new T.MeshBasicMaterial({ color: col(c) })); m.position.z = .02; q.add(m); sp.push(m); } q.scale.y = 1.3; q.userData.sp = sp; return q; };
    const a = mk(), b = mk(); b.position.set(o.def.x2 - o.def.x, o.def.y2 - o.def.y, 0); a.position.z = b.position.z = -.5; g.add(a, b); g.userData.upd = t => { for (const q of [a, b]) q.userData.sp.forEach((m, i) => { m.rotation.z = t * (2 + i) * (i % 2 ? -1 : 1); }); };
  },
  beam(o, g) {
    g.add(put(outlined(new T.Mesh(boxGeo(.8, .5, .9), paper('#8c84b8')), .05), 0, .1, 0)); const eye = put(new T.Mesh(new T.SphereGeometry(.2, 12, 10), new T.MeshBasicMaterial({ color: col('#fff') })), 0, -.18, 0); g.add(eye);
    const r = new T.Mesh(new T.CylinderGeometry(.13, .13, 1, 10), new T.MeshBasicMaterial({ color: col('#ff2d55') })), h = new T.Mesh(new T.CylinderGeometry(.3, .3, 1, 12), new T.MeshBasicMaterial({ color: col('#ff2d55'), transparent: true, opacity: .28, depthWrite: false })), w = new T.Mesh(new T.CylinderGeometry(.05, .05, 1, 8), new T.MeshBasicMaterial({ color: col('#fff') })), e = new T.Mesh(new T.SphereGeometry(.28, 12, 8), new T.MeshBasicMaterial({ color: col('#ffb0c0') })); g.add(h, r, w, e);
    g.userData.upd = t => { const l = Math.max(.05, o.def.y - (o.end ?? o.def.y - 5)); for (const m of [r, h, w]) { m.visible = !!o.on; m.scale.y = l; m.position.y = -l / 2; } h.scale.x = h.scale.z = 1 + Math.sin(t * 30) * .15; e.visible = !!o.on; e.position.y = -l; eye.material.color.set(o.on ? '#ff2d55' : o.soon ? '#ffce3a' : '#ffffff'); };
  },
  crumble(o, g) { const m = put(outlined(new T.Mesh(boxGeo(o.w - .06, .3, 2.2), paper('#fff4e2'))), 0, 0, 0); g.add(m); for (let i = -1; i < 2; i++) { const c = new T.Mesh(new T.BoxGeometry(.04, .3, .02), mat(INK)); c.position.set(i * o.w * .27, 0, 1.12); c.rotation.z = .5 - i * .4; g.add(c); } g.userData.upd = t => { m.position.x = o.left > 0 ? Math.sin(t * 60) * .05 : 0; }; },
  button(o, g) { g.add(put(outlined(new T.Mesh(boxGeo(1.9, .12, 1.7), paper('#5a50a0'))), 0, -.05, 0)); const t = put(outlined(new T.Mesh(new T.CylinderGeometry(.62, .68, .2, 20), mat('#ff3f6c'))), 0, .1, 0); g.add(t); g.userData.upd = () => { t.position.y += ((o.on ? 0 : .1) - t.position.y) * .3; t.material.color.set(o.on ? '#35d99a' : '#ff3f6c'); }; },
};
function add(o) {
  const g = new T.Group(); (BUILD[o.kind] || BUILD.box)(o, g); const l = g.userData.lab;
  if (l) { const m = label(l[0], l[1], l[2], l[3], l[4]); m.position.y = g.userData.ly || 0; g.add(m); }
  if (o.seesaw) { const f = put(outlined(new T.Mesh(new T.ConeGeometry(.7, 1, 4), paper(theme.accent))), o.seesaw.x, o.seesaw.y + .42, 0); root.add(f); }
  if (o.trap) { g.userData.string = string(o.body.getPosition().x, o.body.getPosition().y + .8, 0, 12); }
  root.add(g); const e = { o, g, born: clock }; meshes.set(o.id, e); place(e);
  if (o.user && o.word) { const w = label(o.word, 5, 1.6, 0, INK); w.material.depthTest = false; w.renderOrder = 9; const p = o.body.getPosition(); w.position.set(p.x, p.y + .4, 2); root.add(w); bits.push({ m: w, life: .8, max: .8, word: 1 }); }
  return e;
}
function place(e) {
  const p = e.o.body.getPosition(); e.g.position.set(p.x, p.y, e.o.kind === 'umbrella' ? .1 : 0); e.g.rotation.z = e.o.body.getAngle();
  if (e.o.kind === 'balloon') e.g.rotation.z = Math.sin(clock * 2) * .05;
  if (e.o.user && e.o.kind !== 'ink' && e.o.kind !== 'bomb' && e.o.kind !== 'blob') { const a = Math.min(1, (clock - e.born) / .4), s = a < 1 ? 1 - Math.pow(2, -9 * a) * Math.cos(a * 9) : 1; e.g.scale.setScalar(Math.max(.02, s)); }
  if (e.o.life < 3 && isFinite(e.o.life) && ['cloud', 'floe'].includes(e.o.kind)) e.g.visible = e.o.life > 1.5 ? Math.sin(clock * 14) > -.6 : Math.sin(clock * 26) > -.2;
  if (e.g.userData.string && !e.o.trap) { root.remove(e.g.userData.string); e.g.userData.string = null; }
  if (e.o.trap && sim.ps.some(z => Math.abs(p.x - z.body.getPosition().x) < 5)) e.g.rotation.z = Math.sin(clock * 34) * .025;
  if (e.o.burn && Math.random() < .5) burst(p.x + (Math.random() - .5) * (e.o.w || 1), p.y + (Math.random() - .5) * (e.o.h || 1), 1, ['#ff4a2e', '#ff9d1f', '#ffe96b'], 1.5, .9);
  if (e.g.userData.upd) e.g.userData.upd(clock);
}

/* ---------- اللاعب: رسمة لاصقة مسطّحة ---------- */
const BLANK = (() => { let u; return () => { if (u) return u; const c = document.createElement('canvas'); c.width = 120; c.height = 210; const g = c.getContext('2d'); g.fillStyle = '#b9aee0'; g.beginPath(); g.arc(60, 45, 42, 0, 7); g.fill(); g.beginPath(); g.roundRect(22, 84, 76, 78, 22); g.fill(); g.fillRect(30, 155, 24, 52); g.fillRect(66, 155, 24, 52); g.fillStyle = INK; g.beginPath(); g.arc(46, 42, 6, 0, 7); g.arc(76, 42, 6, 0, 7); g.fill(); return u = c.toDataURL(); }; })();
function addHero(p, src) { if (heroes.has(p)) return; makeHero(src || (sim.multi ? BLANK() : '')); heroes.set(p, hero); }
function dropHero(p) { const h = heroes.get(p); if (h) { root.remove(h); heroes.delete(p); } }
function makeHero(src) {
  const hero0 = hero = new T.Group(); root.add(hero); hero.userData = { rot: 0 }; const im = new Image();
  im.onload = () => {
    const hero = hero0; if (!hero.parent) return; const H = 300, pad = 16, w = Math.max(40, Math.round(im.width / im.height * H)), c = document.createElement('canvas'); c.width = w + pad * 2; c.height = H + pad * 2; const g = c.getContext('2d');
    const s = document.createElement('canvas'); s.width = w; s.height = H; const q = s.getContext('2d'); q.drawImage(im, 0, 0, w, H); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, w, H);
    for (let k = 0; k < 28; k++) g.drawImage(s, pad + Math.cos(k / 28 * 6.283) * 11, pad + Math.sin(k / 28 * 6.283) * 11);
    const back = document.createElement('canvas'); back.width = c.width; back.height = c.height; back.getContext('2d').drawImage(c, 0, 0); g.drawImage(im, pad, pad, w, H);
    const mk = q => { const t = new T.CanvasTexture(q); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
    let ph = 1.82, pw = ph * c.width / c.height; if (pw > 1.7) { ph *= 1.7 / pw; pw = 1.7; } const geo = new T.PlaneGeometry(pw, ph); geo.translate(0, ph / 2 - .06, 0);
    const tb = mk(back), tf = mk(c); for (let k = 0; k < 4; k++) { const m = new T.Mesh(geo, mat(k ? '#d8cfe6' : '#ffffff', { map: tb, alphaTest: .5, side: T.DoubleSide })); m.position.z = -.02 * (k + 1); m.castShadow = k === 0; hero.add(m); }
    for (const z of [.004, -.09]) { const f = new T.Mesh(geo, mat('#fff', { map: tf, alphaTest: .5, side: T.DoubleSide, emissive: col('#ffffff'), emissiveMap: tf, emissiveIntensity: .22 })); f.position.z = z; hero.add(f); }
  }; if (src) im.src = src;
}
function heroFrame(p, hero, dt) {
  const q = p.body.getPosition(), v = p.body.getLinearVelocity(), u = hero.userData, want = p.face > 0 ? 0 : Math.PI;
  hero.position.set(q.x, q.y - .8, .12); u.rot += (want - u.rot) * Math.min(1, dt * 11); hero.rotation.y = u.rot + tilt.x * .25;
  if (p.dead) { if (sim.multi && (u.d || 0) >= 1) { u.gone = (u.gone || 0) + dt; hero.visible = u.gone < .5; } u.d = Math.min(1, (u.d || 0) + dt * 4); hero.rotation.x = -u.d * 1.45; hero.scale.set(1 + u.d * .25, 1 - u.d * .15, 1); hero.position.y += .06; return; } u.d = u.gone = 0; hero.rotation.x = 0; hero.visible = !(p.shield && Math.sin(clock * 22) > .4);
  if (p.heldBy) { hero.rotation.z = Math.sin(clock * 15) * .3; return; }
  const walk = p.moving && !p.air; u.w = (u.w || 0) + (walk ? dt * 13 : 0);
  hero.rotation.z = p.climbing ? Math.sin(clock * 12) * .12 : walk ? Math.sin(u.w) * .1 : p.air ? Math.max(-.2, Math.min(.2, -v.x * .04)) : Math.sin(clock * 2) * .015;
  if (walk) hero.position.y += Math.abs(Math.sin(u.w)) * .1; const s = p.air ? Math.max(.9, Math.min(1.16, 1 + Math.abs(v.y) * .012)) : 1 + Math.sin(clock * 2.6) * .012; hero.scale.set(1 / s, s, 1);
  if (sim.won) { hero.position.y += Math.abs(Math.sin(clock * 7)) * .5; hero.rotation.y = clock * 5; }
}

/* ---------- مؤثّرات ---------- */
const bitGeo = new T.PlaneGeometry(.17, .17), bitM = {};
function burst(x, y, n, colors, sp = 4, life = .8) {
  for (let i = 0; i < n && bits.length < 260; i++) { const c = colors[i % colors.length], m = new T.Mesh(bitGeo, bitM[c] || (bitM[c] = new T.MeshBasicMaterial({ color: col(c), side: T.DoubleSide }))); m.position.set(x, y, .3 + Math.random() * .8); const a = Math.random() * 6.283, v = sp * (.3 + Math.random()); root.add(m); bits.push({ m, vx: Math.cos(a) * v, vy: Math.sin(a) * v + sp * .5, vz: (Math.random() - .3) * sp * .5, rx: Math.random() * 14, rz: Math.random() * 14, life: life * (.6 + Math.random() * .7) }); }
}
function event(e) {
  const c = [theme.accent, theme.top, '#ffffff'];
  if (e.type === 'add') { add(e.o); if (e.o.user) { const p = e.o.body.getPosition(); burst(p.x, p.y, 16, [INK, theme.accent, '#fff'], 4); } }
  if (e.type === 'remove') { const m = meshes.get(e.o.id); if (m) { root.remove(m.g); if (m.g.userData.string) root.remove(m.g.userData.string); meshes.delete(e.o.id); } const pal = { burn: ['#2b2036', '#ff7a2e'], pop: ['#ff4f79', '#fff'], break: ['#a79fc6', '#7a7299'], unlock: ['#ffd233', '#fff'], douse: ['#fff', '#cfd8e8'], splat: [INK, '#e0144c'], erase: ['#fff', INK] }[e.why]; if (pal) burst(e.x, e.y, e.why === 'break' ? 40 : 18, pal, 5); }
  if (e.type === 'boom') { burst(e.x, e.y, 60, ['#ff4a2e', '#ffb02e', '#ffe96b', INK], 10, 1); shake = .6; }
  if (e.type === 'thud') { const h = Math.min(1, e.m / 8); burst(e.x, e.y - .4, 5 + h * 14, [theme.strata[1], '#fff'], 2.5 + h * 3, .5); shake = Math.max(shake, h * .35); }
  if (e.type === 'splash') burst(e.x, e.y, 26, theme.water, 6);
  if (e.type === 'die') { burst(e.x, e.y, 30, ['#fff', INK, '#ff4f79'], 6); shake = .35; }
  if (e.type === 'five') burst(e.x, e.y, 30, ['#ffd233', '#ff4f79', '#fff'], 6, 1);
  if (e.type === 'shove') burst(e.x, e.y, 6, ['#fff'], 3, .35);
  if (e.type === 'spark' || e.type === 'party') { const p = sim.p && sim.p.body.getPosition(), x = e.x ?? (p ? p.x : view.cx), y = e.y ?? (p ? p.y + 2 : 4); for (let i = -1; i < 2; i++) burst(x + i * 1.5, y, 26, ['#ff4f79', '#ffd233', '#3fb6ff', '#35d99a'], 7, 1.5); }
  if (e.type === 'win') for (let i = -2; i < 3; i++) burst(sim.L.goal[0] + i, sim.L.goal[1] + 3, 24, ['#ff4f79', '#ffd233', '#3fb6ff', '#35d99a'], 7, 1.6);
  if (e.type === 'wind') anim.push(Object.assign(() => { if (Math.random() < .6) { burst(e.x - e.dir, e.y + (Math.random() - .5) * 4, 1, ['#fff'], .5, 1); const b = bits[bits.length - 1]; if (b) { b.vx = e.dir * 11; b.vy = 0; b.flat = 1; b.m.scale.x = 5; } } }, { until: clock + 3.4 }));
}
function setPreview(pts) {
  if (preview) { root.remove(preview); preview.traverse(o => o.geometry && o.geometry.dispose()); preview = null; }
  if (pts && pts.length > 1) { preview = tube(pts, .1); preview.position.z = .3; root.add(preview); }
}
function setMarker(p, c) { if (marker) { root.remove(marker); marker = null; } if (p) { marker = new T.Mesh(new T.RingGeometry(.3, .42, 4), new T.MeshBasicMaterial({ color: col(c || INK), depthTest: false, transparent: true })); marker.renderOrder = 8; marker.position.set(p.x, p.y, .6); root.add(marker); } }

/* ---------- الكاميرا والإطار ---------- */
const camX = x => { if (sim.L.cam) return sim.L.cam[0]; const L = sim.L, half = view.w / 2, c = x + view.w * .1 + view.pan; return L.w < view.w - 2 ? L.w / 2 : Math.max(half - 1, Math.min(L.w - half + 1, c)); };
const camY = y => sim.L.cam ? sim.L.cam[1] : y - .8 + view.h * (innerWidth < innerHeight ? .15 : .095);
function frame(dt) {
  clock += dt; const p = (sim.p || sim.ps[0]).body.getPosition(), k = Math.min(1, dt * 4);
  view.cx += (camX(p.x) - view.cx) * k; view.cy += (camY(Math.max(-1.5, p.y)) - view.cy) * k * .8; shake = Math.max(0, shake - dt * 1.4);
  const sx = Math.sin(clock * 61) * shake * .3, sy = Math.cos(clock * 53) * shake * .3;
  cam.position.set(view.cx + tilt.x * 1.6 + sx, view.cy + view.dist * .13 + tilt.y * .7 + sy, view.dist); cam.lookAt(view.cx + sx * .5, view.cy, 0);
  sun.position.set(view.cx - 7, view.cy + 15, 14); sun.target.position.set(view.cx, view.cy - 1, 0);
  skyFrame(); for (const e of meshes.values()) place(e); for (const [p, h] of heroes) heroFrame(p, h, dt);
  for (const { r, m } of ropes) { m.visible = sim.ropes.includes(r); if (!m.visible) continue; const q = r.obj.body.getPosition(), dx = q.x - r.a[0], dy = q.y - r.a[1]; m.position.set((q.x + r.a[0]) / 2, (q.y + r.a[1]) / 2, 0); m.scale.y = Math.hypot(dx, dy); m.rotation.z = Math.atan2(dx, -dy); if (r.burn) burst(r.a[0], (q.y + r.a[1]) / 2, 1, ['#ff9d1f'], 1.5, .5); }
  for (const w of waters) { const a = w.g.attributes.position; for (let i = 0; i <= w.n; i++) a.setY(i, 3 + Math.sin(i * .62 + clock * (1.4 + w.i * .5) + w.i * 2) * .11 + (2 - w.i) * .12); a.needsUpdate = true; }
  for (const s of swing) s.g.rotation.z = s.z0 + Math.sin(clock * s.s + s.p) * s.a;
  anim = anim.filter(f => !f.until || f.until > clock); anim.forEach(f => f(clock));
  if (marker) { marker.rotation.z = clock * 2; marker.scale.setScalar(1 + Math.sin(clock * 6) * .12); }
  bits = bits.filter(b => { b.life -= dt; if (b.life <= 0) { root.remove(b.m); return false; } if (b.word) { b.m.position.y += dt * .9; b.m.scale.setScalar(1.25 - b.life / b.max * .5); b.m.material.opacity = Math.min(1, b.life * 2.5); return true; } b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += (b.vz || 0) * dt; if (!b.flat) { b.vy -= 11 * dt; b.m.rotation.x += b.rx * dt; b.m.rotation.z += b.rz * dt; } return true; });
  R.render(scene, cam);
}
const rc = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 0, 1), 0), hitV = new T.Vector3();
function at(cx, cy) { rc.setFromCamera(new T.Vector2(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2), cam); rc.ray.intersectPlane(plane, hitV); return { x: hitV.x, y: hitV.y }; }
function toScreen(x, y) { const v = new T.Vector3(x, y, 0).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
window.View = { get info() { return R.info.render; }, setStars, boardInk, boardAll, atBoard, addHero, dropHero, init, load, frame, event, at, toScreen, setPreview, setMarker, view, tilt, THEMES, resize };
})();
