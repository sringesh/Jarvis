// The Liquid Glass card look shared by the Sidekick's own UI (bubbles, thinking tag, task tags, step list): smooth
// rounded glass corners, frosted obsidian plum fill, violet-lavender rim light, top specular glint, and crisp type.
(() => {
  const R = window.Jarvis;
  if (!R || typeof document === 'undefined') return;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ACC = '#b27bff', HOT = '#f6edff', MID = '#7c5cff', DEEP = '#241845', EDGE = 'rgba(255,255,255,0.28)';
  const GLASS = 'rgba(20,18,34,0.58)', TEXT = '#f4f0ff', DIM = '#b4acd0', CORAL = '#ff7eb6', NOTE = '#ff9ec7';
  const MONO = '"Martian Mono", "Jarvis Arabic", ui-monospace, monospace';
  const SANS = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", system-ui, sans-serif';
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgba = (h, a) => `rgba(${hex(h).join(',')},${a})`;

  // The outline, clockwise from the top-left; tail: { side: 'top'|'right'|'bottom'|'left', at, to: [x, y] } adds a
  // stepped tail on that side, centred at `at` along it and stepping toward the point `to`.
  function stepped(x, y, w, h, c = 8, tail = null) {
    const s = c / 2, b = y + h, r = x + w;
    const pts = [[x + c, y], [r - c, y], [r - c, y + s], [r - s, y + s], [r - s, y + c], [r, y + c], [r, b - c], [r - s, b - c], [r - s, b - s], [r - c, b - s], [r - c, b],
      [x + c, b], [x + c, b - s], [x + s, b - s], [x + s, b - c], [x, b - c], [x, y + c], [x + s, y + c], [x + s, y + s], [x + c, y + s]];
    if (!tail) return pts;
    // Each side as the path walks it: where it starts, its direction, its outward normal, and the point it follows.
    const SIDE = { top: [[x, y], [1, 0], [0, -1], 0], right: [[r, y], [0, 1], [1, 0], 5], bottom: [[r, b], [-1, 0], [0, 1], 10], left: [[x, b], [0, -1], [-1, 0], 15] }[tail.side];
    if (!SIDE) return pts;
    const [o, e, n, after] = SIDE, len = Math.abs(e[0]) ? w : h;
    // Position along the walked side, kept clear of the corners.
    const w0 = tail.w ?? 12, along = clamp(Math.abs(e[0]) ? (tail.at - o[0]) * e[0] : (tail.at - o[1]) * e[1], c + w0 / 2 + 2, len - c - w0 / 2 - 2);
    const base = [o[0] + e[0] * along, o[1] + e[1] * along];
    const to = tail.to ?? [base[0] + n[0] * 14, base[1] + n[1] * 14];
    const depth = clamp((to[0] - base[0]) * n[0] + (to[1] - base[1]) * n[1], 6, tail.max ?? 18), shift = (to[0] - base[0]) * e[0] + (to[1] - base[1]) * e[1];
    const hs = depth / 3, ws = [w0, w0 * 0.66, w0 * 0.33], ds = [0, shift * 0.45, shift * 0.8];
    const P = (a, d) => [base[0] + e[0] * a + n[0] * d, base[1] + e[1] * a + n[1] * d];
    const t = [P(-ws[0] / 2, 0), P(-ws[0] / 2, hs), P(ds[1] - ws[1] / 2, hs), P(ds[1] - ws[1] / 2, 2 * hs), P(ds[2] - ws[2] / 2, 2 * hs), P(ds[2] - ws[2] / 2, 3 * hs),
      P(ds[2] + ws[2] / 2, 3 * hs), P(ds[2] + ws[2] / 2, 2 * hs), P(ds[1] + ws[1] / 2, 2 * hs), P(ds[1] + ws[1] / 2, hs), P(ws[0] / 2, hs), P(ws[0] / 2, 0)];
    pts.splice(after + 1, 0, ...t);
    return pts;
  }
  const steppedPath = (x, y, w, h, c, tail) => { const p = new Path2D(); stepped(x, y, w, h, c, tail).forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); p.closePath(); return p; };

  // Smooth continuous rounded glass path (retaining steppedPath export for caller compatibility).
  function glassPath(x, y, w, h, r = 14) {
    const p = new Path2D();
    p.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    return p;
  }

  let opacity = 0.56;
  const setOpacity = (v) => { opacity = clamp(0.14 + Number(v || 0) * 0.72, 0.16, 0.86); };

  // Frosted Cosmic Violet Apple Liquid Glass with refractive purple tint, specular bevel glint, and lavender edge rim.
  function chrome(c, x, y, w, h, o = {}) {
    const rad = clamp(Math.min(w, h) * 0.28, 4, o.radius ?? 14);
    const path = o.path || glassPath(x, y, w, h, rad), hasEdge = !!o.edge;
    c.save();
    const gr = c.createLinearGradient(x, y, x, y + h);
    gr.addColorStop(0, `rgba(48, 24, 92, ${Math.max(0.14, opacity * 0.90)})`);
    gr.addColorStop(0.52, `rgba(22, 11, 48, ${opacity})`);
    gr.addColorStop(1, `rgba(12, 6, 28, ${Math.min(0.90, opacity * 1.12)})`);
    c.fillStyle = gr; c.shadowColor = 'rgba(10,2,26,0.46)'; c.shadowBlur = 22; c.shadowOffsetY = 6; c.fill(path);
    c.shadowColor = hasEdge ? rgba(o.edge, 0.48) : 'rgba(192,132,252,0.34)'; c.shadowBlur = 10; c.shadowOffsetY = 0;
    c.strokeStyle = hasEdge ? rgba(o.edge, 0.62) : 'rgba(220,188,255,0.40)'; c.lineWidth = 1.15; c.stroke(path);
    if (o.glint !== false && w > 28) {
      c.shadowBlur = 0; c.strokeStyle = 'rgba(248,232,255,0.44)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x + rad, y + 1); c.lineTo(x + w - rad, y + 1); c.stroke();
    }
    c.restore();
  }

  const meas = document.createElement('canvas').getContext('2d');
  const textW = (s, font) => { meas.font = font; return meas.measureText(String(s ?? '')).width; };
  // Words typing themselves in; the last couple land white. Returns the full width.
  function typed(c, str, x, y, font, color, u = 1, o = {}) {
    str = String(str ?? '');
    c.save(); c.font = R.rtlFont ? R.rtlFont(str, font) : font; c.textBaseline = o.baseline || 'middle'; c.textAlign = 'left';
    const full = c.measureText(str).width, x0 = o.anchor === 'middle' ? x - full / 2 : o.anchor === 'end' ? x - full : x;
    const n = Math.floor(str.length * clamp(u, 0, 1));
    if (n >= str.length) { c.fillStyle = color; c.fillText(str, x0, y); }
    else if (n > 0) { const head = str.slice(0, Math.max(0, n - 2)); c.fillStyle = color; c.fillText(head, x0, y); c.fillStyle = '#ffffff'; c.fillText(str.slice(head.length, n), x0 + c.measureText(head).width, y); }
    c.restore();
    return full;
  }
  // Lines of at most w px (a word wider than a line is broken); past max rows the last one ends in an ellipsis.
  function wrapRows(str, w, font, max = Infinity) {
    meas.font = font;
    const fits = (t) => meas.measureText(t).width <= w, rows = [];
    for (const para of String(str ?? '').split('\n')) {
      let row = '';
      for (let wd of para.split(/\s+/).filter(Boolean)) {
        const tr = row ? `${row} ${wd}` : wd;
        if (fits(tr)) { row = tr; continue; }
        if (row) { rows.push(row); row = ''; }
        while (!fits(wd)) { let k = wd.length - 1; while (k > 1 && !fits(wd.slice(0, k))) k--; rows.push(wd.slice(0, k)); wd = wd.slice(k); }
        row = wd;
      }
      rows.push(row);
    }
    if (rows.length > max) {
      const rest = rows.splice(max), full = `${rows[max - 1]} ${rest.join(' ')}`;
      let last = full;
      while (last && !fits(`${last}…`)) last = last.slice(0, -1);
      // End on a whole word when one is close, rather than mid-word.
      const sp = last.lastIndexOf(' ');
      if (full[last.length] !== ' ' && sp > last.length * 0.6) last = last.slice(0, sp);
      rows[max - 1] = `${last.trimEnd()}…`;
    }
    return rows;
  }
  // A hand-drawn ring: a slightly wobbly circle that overshoots where it closes, the same each time for one seed.
  const ringPts = (cx, cy, r, seed = 0) => Array.from({ length: 34 }, (_, i) => {
    const a = -2.2 + (i / 30) * Math.PI * 2, k = 1 + 0.06 * Math.sin(i * 1.7 + seed) + (i > 28 ? 0.08 : 0);
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k];
  });
  // The pen's stroke (a dark edge so it reads on white, then the colour with a soft glow), drawn up to u of its length.
  function pen(c, pts, color, w = 2.2, u = 1) {
    const n = Math.max(2, Math.ceil(pts.length * clamp(u, 0, 1)));
    if (u <= 0) return;
    const path = new Path2D(); pts.slice(0, n).forEach((q, i) => (i ? path.lineTo(q[0], q[1]) : path.moveTo(q[0], q[1])));
    c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = EDGE; c.lineWidth = w + 2; c.stroke(path);
    c.shadowColor = rgba(color, 0.7); c.shadowBlur = 6; c.strokeStyle = color; c.lineWidth = w; c.stroke(path);
    c.restore();
  }

  // A pixel button like the drawings' chips (ink.js): filled is teal with dark ink, otherwise dark glass with a teal
  // edge and light ink. focus adds a bright ring, so the keyboard's choice shows; down presses it into its shadow.
  const CHIP_F = `600 11px ${SANS}`, INK_DARK = '#ffffff';
  const mix = (a, b, k) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * k)).join(',')})`;
  const chipW = (label) => Math.round(textW(label, CHIP_F) + 24);
  function chip(c, x, y, w, h, label, o = {}) {
    c.save();
    if (o.focus) { c.strokeStyle = HOT; c.lineWidth = 2; c.stroke(glassPath(x - 3, y - 3, w + 6, h + 6, h / 2 + 3)); }
    if (o.down) c.translate(0, 1.5);
    const face = glassPath(x, y, w, h, h / 2);
    if (o.filled) {
      const fG = c.createLinearGradient(x, y, x, y + h);
      fG.addColorStop(0, o.hover ? 'rgba(255,255,255,0.34)' : 'rgba(255,255,255,0.24)');
      fG.addColorStop(0.52, o.hover ? 'rgba(192,132,252,0.34)' : 'rgba(168,85,247,0.26)');
      fG.addColorStop(1, 'rgba(124,58,237,0.32)');
      c.shadowColor = 'rgba(255,255,255,0.26)'; c.shadowBlur = 10; c.shadowOffsetY = 2;
      c.fillStyle = fG; c.fill(face);
      c.shadowBlur = 0; c.shadowOffsetY = 0;
      c.strokeStyle = 'rgba(255,255,255,0.58)'; c.lineWidth = 1; c.stroke(face);
    } else {
      const g2 = c.createLinearGradient(x, y, x, y + h);
      g2.addColorStop(0, o.hover ? 'rgba(255,255,255,0.24)' : 'rgba(255,255,255,0.14)');
      g2.addColorStop(1, o.hover ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.04)');
      c.fillStyle = g2; c.fill(face);
      c.strokeStyle = o.hover ? 'rgba(255,255,255,0.52)' : 'rgba(255,255,255,0.30)'; c.lineWidth = 1; c.stroke(face);
    }
    c.font = CHIP_F; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = o.filled ? INK_DARK : TEXT;
    c.fillText(String(label ?? ''), x + w / 2, y + h / 2 + 0.5);
    c.restore();
  }

  R.glass = { ACC, HOT, MID, DEEP, EDGE, GLASS, TEXT, DIM, CORAL, NOTE, MONO, SANS, rgba, stepped, steppedPath, glassPath, chrome, textW, typed, wrapRows, ringPts, pen, chip, chipW, setOpacity, CHIP_H: 24 };
})();
