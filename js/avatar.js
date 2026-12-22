/* رسم الشخصية */
const Avatar = (() => {
  const $ = id => document.getElementById(id), paint = $('paint'), c = paint.getContext('2d', { willReadFrequently: true }), W = 512, undo = [];
  const COLORS = ['#1b1236', '#ffffff', '#f6cda6', '#c68642', '#7a4a26', '#e63946', '#ff8c42', '#ffd23f', '#3ee0a1', '#12908a', '#4d96ff', '#7b2ff7', '#ff6b9a'];
  let tool = 'pen', color = COLORS[0], size = 14, last = null;
  const pal = $('palette'), pick = (q, el) => { color = q; pal.querySelectorAll('.sw').forEach(s => s.classList.toggle('on', s === el)); if (tool === 'eraser') setTool('pen'); };
  COLORS.forEach((q, i) => { const b = document.createElement('button'); b.className = 'sw' + (i ? '' : ' on'); b.style.background = q; b.setAttribute('aria-label', 'لون ' + (i + 1)); b.onclick = () => pick(q, b); pal.append(b); });
  const cu = document.createElement('input'); cu.type = 'color'; cu.value = '#00bcd4'; cu.setAttribute('aria-label', 'لون آخر'); cu.oninput = () => pick(cu.value, null); pal.append(cu);
  const setTool = t => { tool = t; document.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t)); };
  document.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => setTool(b.dataset.tool));
  document.querySelectorAll('[data-size]').forEach(b => b.onclick = () => { size = +b.dataset.size; document.querySelectorAll('[data-size]').forEach(x => x.classList.toggle('on', x === b)); });
  const g = $('guide').getContext('2d'); g.strokeStyle = '#1b123640'; g.lineWidth = 3; g.setLineDash([9, 10]);
  g.beginPath(); g.arc(256, 135, 85, 0, 7); g.stroke(); [[171, 228, 170, 160, 40], [108, 240, 52, 120, 24], [352, 240, 52, 120, 24], [182, 390, 62, 105, 22], [268, 390, 62, 105, 22]].forEach(r => { g.beginPath(); g.roundRect(...r); g.stroke(); });
  const snap = () => { undo.push(c.getImageData(0, 0, W, W)); if (undo.length > 25) undo.shift(); };
  $('undo').onclick = () => undo.length && c.putImageData(undo.pop(), 0, 0); $('clear').onclick = () => { snap(); c.clearRect(0, 0, W, W); };
  const pos = e => { const r = paint.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * W / r.height]; };
  const line = (a, b) => { c.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'; c.strokeStyle = color; c.lineWidth = tool === 'eraser' ? size * 1.6 : size; c.lineCap = 'round'; c.beginPath(); c.moveTo(...a); c.lineTo(b[0] + .01, b[1]); c.stroke(); c.globalCompositeOperation = 'source-over'; };
  paint.onpointerdown = e => { e.preventDefault(); paint.setPointerCapture(e.pointerId); snap(); const p = pos(e); if (tool === 'fill') return fill(p[0] | 0, p[1] | 0); last = p; line(p, p); };
  paint.onpointermove = e => { if (!last) return; const p = pos(e); line(last, p); last = p; }; paint.onpointerup = paint.onpointercancel = () => last = null;
  function fill(x, y) {
    const im = c.getImageData(0, 0, W, W), d = im.data, n = parseInt(color.slice(1), 16), F = [n >> 16, n >> 8 & 255, n & 255], i0 = (y * W + x) * 4, S = [...d.slice(i0, i0 + 4)];
    if (S[3] === 255 && F.every((v, i) => v === S[i])) return; const seen = new Uint8Array(W * W), st = [y * W + x];
    const near = i => Math.abs(d[i] - S[0]) + Math.abs(d[i + 1] - S[1]) + Math.abs(d[i + 2] - S[2]) + Math.abs(d[i + 3] - S[3]) <= 200;
    while (st.length) {
      const k = st.pop(), i = k * 4, px = k % W; if (seen[k] || !near(i)) continue; seen[k] = 1;
      d[i] = F[0]; d[i + 1] = F[1]; d[i + 2] = F[2]; d[i + 3] = 255;
      if (px) st.push(k - 1); if (px < W - 1) st.push(k + 1); if (k >= W) st.push(k - W); if (k < W * (W - 1)) st.push(k + W);
    }
    c.putImageData(im, 0, 0);
  }
  return {
    load(src) { undo.length = 0; if (!src) return; const im = new Image(); im.onload = () => { c.clearRect(0, 0, W, W); c.drawImage(im, 0, 0); }; im.src = src; },
    save() {
      const d = c.getImageData(0, 0, W, W).data; let a = W, b = W, x = -1, y = -1; for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 10) { if (i < a) a = i; if (i > x) x = i; if (j < b) b = j; if (j > y) y = j; }
      if (x - a < 20 || y - b < 20) return null; const o = document.createElement('canvas'); o.width = x - a + 1; o.height = y - b + 1; o.getContext('2d').drawImage(paint, -a, -b); return { sprite: o.toDataURL(), full: paint.toDataURL() };
    },
  };
})();
