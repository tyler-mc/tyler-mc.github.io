/* December to February: snow settles on a window that stands still, a little more every few seconds. Move the window and it slides off in lumps, drops
   behind it and melts. If the mascot is standing up there, some of it is his. Not on a phone, where windows do not move */
(() => {
  if (!window.FLORA || !window.ACT) return;
  const mo = new Date().getMonth();
  if (mo > 1 && mo < 11) return;
  const desk = OS.desk, K = 2, STEPS = [5000, 9000, 14000], M = OS.mascot, W0 = '#FFFFFF', W1 = '#DCE8F4', W2 = '#A9C1D8', { wait } = BITS;
  const slid = new Set();  // windows that have shed theirs: bare until rock.js has had its turn, so that a drag brings one surprise
  const all = new Map();   // window id -> { el, at, t, lv, cv, h: depth of snow per column, y: the edge per column }
  const place = el => el.style.left + ',' + el.style.top + ',' + el.offsetWidth;
  const drop = id => { const s = all.get(id); if (s && s.cv) s.cv.remove(); if (s) delete s.el.dataset.snow; all.delete(id); };

  /* once a second is enough: it only counts how long each window has stood */
  setInterval(() => {
    if (document.hidden || OS.phone() || OS.busy) return;
    const now = performance.now();
    for (const id of OS.win.order) {
      const w = OS.win.all[id], el = w.el;
      if (!w.open || w.min || el.style.visibility === 'hidden' || el.classList.contains('dragging')) continue;
      const at = place(el), s = all.get(id);
      if (!s || s.at !== at) { if (!s || !s.going) { drop(id); all.set(id, { el, at, t: now, lv: 0 }); } continue; }
      const lv = STEPS.filter(t => now - s.t >= t).length;
      if (lv > s.lv && !(slid.has(id) && !FINDS.has('rock'))) { s.lv = lv; settle(s); }
    }
  }, 1000);
  ['window:close', 'window:min'].forEach(n => OS.on(n, ({ id }) => drop(id)));

  /* the window's own top edge: its tab stands higher than the frame. Deeper at the corners and against the tab */
  function settle(s) {
    const el = s.el, r = el.getBoundingClientRect(), n = Math.round(r.width / K), tab = el.querySelector('.tab'), q = tab && tab.getBoundingClientRect(), up = 14;
    if (!s.cv) {
      s.cv = document.createElement('canvas');
      s.cv.setAttribute('aria-hidden', 'true');
      s.cv.className = 'bit';
      let seed = Math.round(r.width) || 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      s.y = Array.from({ length: n }, (_, i) => { const x = i * K + 1; return q && q.width && x >= q.left - r.left + 3 && x < q.right - r.left - 3 ? Math.round((q.top - r.top) / K) : 0; });
      let a = 0, v = rnd();
      s.rough = Array.from({ length: n }, () => { if (a-- <= 0) { a = 5 + rnd() * 16; v = rnd(); } return v; });
      el.appendChild(s.cv);
    }
    el.dataset.snow = '1';   // rock.js waits its turn: one surprise to a drag
    s.h = s.y.map((y, i) => {
      const end = Math.min(i, n - 1 - i), corner = Math.max(0, 1 - end / 16), foot = Math.min(...[1, 2, 3, 4, 5].map(d => s.y[i - d] < y || s.y[i + d] < y ? d : 9));
      if (end < 1 || foot > 9) return 0;
      return Math.max(0, Math.round([0, 1, 2.2, 3.6][s.lv] + s.rough[i] * 1.3 - .5 + corner * s.lv * 1.1 + (foot < 6 ? (6 - foot) * .3 * s.lv / 3 : 0)));
    });
    s.up = up;
    draw(s);
  }
  function draw(s) {
    const n = s.h.length, H = s.up - Math.min(...s.y), top = s.up - Math.min(...s.y), c = s.cv.getContext('2d');
    s.cv.width = n; s.cv.height = H + 1;
    s.cv.style.cssText = `left:0;top:${-top * K}px;width:${n * K}px;height:${(H + 1) * K}px;z-index:2`;
    s.h.forEach((h, i) => {
      if (h < 1) return;
      const y = top + s.y[i], l = s.h[i - 1] || 0, r = s.h[i + 1] || 0;
      for (let j = 1; j <= h; j++) { c.fillStyle = j === 1 && h > 1 ? W1 : W0; c.fillRect(i, y - j, 1, 1); }
      if (l < h || r < h) { c.fillStyle = W1; c.fillRect(i, y - h, 1, 1); }
      c.fillStyle = W2; if (h > 2 && (i * 7) % 11 < 2) c.fillRect(i, y - 1, 1, 1);
    });
  }

  /* ---------- it moves ---------- */
  OS.on('window:drag', ({ id, el, x, y }) => {
    const s = all.get(id);
    if (!s || !s.cv || OS.phone()) { drop(id); return; }
    s.going = true;
    delete el.dataset.snow;
    if (s.lv > 2) { slid.add(id); FINDS.found('first-snow'); }
    go(id, s, el, x, y).catch(console.error);
  });

  async function go(id, s, el, x0, y0) {
    const cap = s.lv > 1 && M.perch && M.perch.host === id && M.perch.kind === 'top' && !M.away;
    if (OS.reduce) { s.cv.remove(); all.delete(id); const p = puddles(); const n = s.h.length * K; [.15, .4, .7].forEach(q => p.wet(x0 + n * q, y0 + 14, 9)); await wait(1800); p.remove(); return; }
    /* lumps: a stretch of the line each, 5 to 15 px wide, let go one after the other from the far end */
    const lumps = [], n = s.h.length;
    for (let i = 0; i < n;) { const w = 5 + Math.floor(Math.random() * 11), a = i; i = Math.min(n, i + w); const h = s.h.slice(a, i); if (Math.max(...h) < 1) continue; lumps.push({ a, w: h.length, h, y: s.y[a], off: 0, v: 0 }); }
    const p = puddles();
    if (cap) snowed();
    let lx = parseFloat(el.style.left), ly = parseFloat(el.style.top), last = performance.now(), dir = 0;
    const t0 = last, free = [];
    s.cv.remove();
    // the same line, as lumps on the window; what has gone over the edge belongs to the desktop, behind it
    const on = document.createElement('canvas'), c = on.getContext('2d'), top = s.up - Math.min(...s.y);
    on.className = 'bit'; on.setAttribute('aria-hidden', 'true'); on.width = n + 40; on.height = top + 1;
    on.style.cssText = `left:${-20 * K}px;top:${-top * K}px;width:${(n + 40) * K}px;height:${(top + 1) * K}px;z-index:2`;
    el.appendChild(on);
    for (;;) {
      const t = await BITS.frame(), dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t;
      const x = parseFloat(el.style.left), y = parseFloat(el.style.top), dx = (x - lx) / K, dy = (y - ly) / K; lx = x; ly = y;
      if (dx) dir = Math.sign(dx);
      const late = (t - t0) / 1000;
      for (const q of [...lumps]) {
        // it stays behind while the window goes, and slides on when the window stops
        q.v += (-dx / dt * .55 - q.v) * Math.min(1, dt * 7);
        q.off += q.v * dt;
        const mid = q.a + q.off + q.w / 2, out = mid < 2 || mid > n - 2, tip = late > .12 + (dir >= 0 ? mid / n : 1 - mid / n) * .75 || Math.abs(dy) > 5;
        if (!out && !tip) continue;
        lumps.splice(lumps.indexOf(q), 1);
        free.push({ x: x / K + q.a + q.off, y: y / K + q.y, w: q.w, h: q.h, vx: q.v * .5 + (Math.random() - .5) * 24, vy: out ? -10 : -34 - Math.random() * 46, end: y / K + 40 + Math.random() * 110, out });
      }
      c.clearRect(0, 0, on.width, on.height);
      for (const q of lumps) lump(c, Math.round(20 + q.a + q.off), top + q.y, q.h);
      p.step(dt, free, el);
      if (!lumps.length) on.remove();
      if (!lumps.length && !free.length && !p.wetness()) break;
      if (late > 8) break;
    }
    on.remove(); p.remove();
    if (all.get(id) === s) all.delete(id);
  }
  function lump(c, x, y, h) { h.forEach((v, i) => { for (let j = 1; j <= v; j++) { c.fillStyle = j === 1 && v > 1 ? W1 : W0; c.fillRect(x + i, y - j, 1, 1); } }); }

  /* the ground behind the windows: lumps fall on it, lie for a moment, and melt */
  function puddles() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), wet = [], B = OS.art.B4;
    cv.className = 'bit'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.ceil(desk.clientWidth / K); cv.height = Math.ceil(desk.clientHeight / K);
    cv.style.cssText = `left:0;top:0;width:${cv.width * K}px;height:${cv.height * K}px;z-index:2`;
    desk.appendChild(cv);
    const splat = (w, q) => { const r = w.r * (q < .12 ? .7 : 1), f = q < .45 ? 1 : 1 - (q - .45) / .55; for (let y = -3; y <= 1; y++) for (let x = -Math.ceil(r); x <= r; x++) { const d = Math.hypot(x / r, y / (y < 0 ? 3 : 1.5)); if (d > 1 || B[((y + 8) & 3) * 4 + ((x + 64) & 3)] >= f * 16) continue; c.fillStyle = q > .6 ? '#8FC6CF' : y > 0 ? W2 : y === 0 ? W1 : W0; c.fillRect(Math.round(w.x + x), Math.round(w.y + y), 1, 1); } };
    return {
      wet(x, y, r) { splat({ x: x / K, y: y / K, r }, .3); },
      wetness: () => wet.length,
      remove() { cv.remove(); },
      step(dt, free) {
        c.clearRect(0, 0, cv.width, cv.height);
        for (const q of [...free]) {
          q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.y >= Math.min(q.end, cv.height - 5) && q.vy > 0) { free.splice(free.indexOf(q), 1); wet.push({ x: q.x + q.w / 2, y: Math.min(q.end, cv.height - 5), r: Math.max(3, q.w * .62), t: 0, T: 1.1 + Math.random() * .8 }); continue; }
          lump(c, Math.round(q.x), Math.round(q.y), q.h);
        }
        for (const w of [...wet]) { w.t += dt / w.T; if (w.t >= 1) wet.splice(wet.indexOf(w), 1); else splat(w, w.t); }
      },
    };
  }

  /* ---------- on his head ---------- */
  const CAP = ['.....1ww......', '...wwwwwww....', '..wwwwwwwww1..', '.wwwwwwwwwww1.', '.1wwwwwwwww11.', '..1w.1ww..1...'];
  async function snowed() {
    Object.assign(window.MASCOT.MB, { 1: '#C4D6E6' });
    const cap = ACT.thing(CAP, {}).ride(0, 6);
    await ACT.until(() => !document.querySelector('.win.dragging'), 15000);
    if (!await ACT.until(() => !cap.alive || ACT.free(), 8000) || !cap.alive) { cap.remove(); return; }
    ACT.scene(async s => {
      await s.steps([[{ lv: 'S1', face: 'huh', dir: [0, -1] }, 520], [{ dir: [0, -1] }, 320], [{ dir: [0, 0], blink: 1 }, 110], [{ dir: [0, 0] }, 260]]);
      for (let i = 0; i < 6; i++) { s.pose({ lv: i % 2 ? 'S1' : 'rest', face: 'strain', lean: i % 2 ? 2 : -2 }); if (i === 2) { const k = ACT.px(); cap.off(); for (const d of [-1, 1]) { const b = ACT.thing(['.ww.', 'wwww', '.11.'], { x: cap.x + d * 4 * k, y: cap.y, z: 5000 }), g = ACT.where(); b.leap({ x: cap.x + d * (16 + Math.random() * 8) * k, y: g.y, h: 6 }).then(async () => { await wait(260); b.remove(); }); } cap.remove(); } await s.wait(75); }
      await s.steps([[{ lv: 'T1', face: 'relief' }, 520]]);
    }, () => cap.remove());
  }
})();
