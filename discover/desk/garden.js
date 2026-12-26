/* The garden is still there after a reload, and has moved on after a longer time away: everything a stage further, up to three flowers taller than any here,
   each with a petal beside it. After two weeks a small tree has come up, with a root like a seat, and the mascot is asleep against it.
   Clear Seeds and Reset Memory clear it: an empty garden is not saved */
(() => {
  if (!window.FLORA || !window.ACT) return;
  const KEY = 'tos_garden', P = OS.plants, HOUR = 3600e3, NEXT = 12 * HOUR, LONG = 14 * 24 * HOUR, M = OS.mascot;
  const KEEP = ['seed', 'sprout', 'bloom', 'glow', 'house'];

  /* ---------- save ---------- */
  let ready = false, over = false, t = 0;
  function save() {
    t = 0;
    if (!ready || over) return;
    try {
      const p = [...P.all].filter(q => KEEP.includes(q.st)).slice(-60).map(q => {
        const own = {};
        for (const k of (FLORA.kinds[q.skin] || {}).keep || []) own[k] = q[k];
        return { x: Math.round(q.x), y: Math.round(q.y), s: q.st, c: q.col, k: q.skin, o: own };
      });
      if (p.length || P.count) localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), n: P.count, p }));
      else localStorage.removeItem(KEY);
    } catch (e) { /* storage blocked */ }
  }
  const soon = () => { if (!t) t = setTimeout(save, 400); };
  ['plant:add', 'plant:sprout', 'plant:bloom', 'plant:gone'].forEach(n => OS.on(n, soon));
  OS.on('quit', () => { over = true; });
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  /* ---------- a flower that has had time: 22 x 38, two leaves more and a head half as large again ---------- */
  FLORA.kind('grown', {
    w: 26, h: 38, gr: 32, keep: ['petal'],
    draw({ x, col, st, pulled, p }) {
      if (st !== 'bloom') return false;
      x.clearRect(0, 0, 26, 38);
      const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
      if (pulled) { R(12, 31, 2, 3, '#E8D6A8'); R(9, 32, 3, 1, '#E8D6A8'); R(14, 32, 3, 1, '#E8D6A8'); R(8, 33, 1, 3, '#E8D6A8'); R(17, 33, 1, 3, '#B79F6E'); R(12, 34, 1, 3, '#B79F6E'); }
      else { R(6, 32, 14, 2, '#3A2414'); R(7, 31, 12, 1, '#5A3A1E'); R(9, 30, 8, 1, '#5A3A1E'); R(10, 30, 2, 1, '#7A5230'); }
      R(12, 13, 2, 18, '#1F9D55'); R(13, 13, 1, 18, '#157A41');
      const leaf = (s, y) => { const a = s < 0 ? 7 : 14; R(a, y, 5, 2, '#3DD16F'); R(s < 0 ? 5 : 18, y - 1, 3, 2, '#3DD16F'); R(s < 0 ? 8 : 14, y + 2, 4, 1, '#2BB05A'); };
      leaf(-1, 25); leaf(1, 22); leaf(-1, 18);
      const cx = 13, cy = 9;
      R(cx - 6, cy - 2, 13, 5, col); R(cx - 2, cy - 6, 5, 13, col); R(cx - 4, cy - 4, 9, 9, col);
      R(cx - 5, cy - 3, 1, 1, col); R(cx - 3, cy - 5, 1, 1, col);
      x.globalAlpha = .18; for (const [a, b, w, h] of [[-4, 0, 3, 1], [2, 0, 3, 1], [0, -4, 1, 3], [0, 2, 1, 3]]) R(cx + a, cy + b, w, h, '#1A1716'); x.globalAlpha = 1;
      R(cx - 2, cy - 1, 5, 3, '#FFD94A'); R(cx - 1, cy - 2, 3, 5, '#FFD94A'); R(cx - 1, cy + 1, 3, 1, '#E0A92B'); R(cx - 1, cy - 1, 1, 1, '#FFF1B0');
      // the petal that fell
      if (!pulled && p.petal) { const a = p.petal > 0 ? 20 : 1; R(a, 32, 4, 1, col); R(a + 1, 31, 3, 1, col); R(a, 33, 4, 1, '#0A4A4A'); }
    },
  });

  /* ---------- the tree: 46 x 52 at the mascot's scale ---------- */
  function tree() {
    const W = 46, H = 52, cv = document.createElement('canvas'), x = cv.getContext('2d'), B = OS.art.B4;
    cv.width = W; cv.height = H;
    cv.className = 'bit';
    cv.setAttribute('aria-hidden', 'true');
    const g = Array.from({ length: H }, () => Array(W).fill(null));
    const put = (a, b, c) => { if (g[b] && a >= 0 && a < W) g[b][a] = c; };
    // the trunk leans a little, and one root comes out, dips and rises again: the seat
    for (let y = 24; y < 50; y++) { const m = 17 + Math.round(Math.sin(y * .16) * 1.2), h = 3 + (y > 42 ? (y - 42) >> 1 : 0); for (let a = m - h; a <= m + h; a++) put(a, y, a < m - 1 ? '#A2744A' : a < m + 2 ? '#7A5030' : '#5A3A22'); }
    const seat = [45, 46, 46, 47, 47, 47, 47, 47, 46, 46, 45, 44, 44, 45, 46, 47, 48];
    seat.forEach((top, i) => { for (let y = top; y < 50; y++) put(22 + i, y, y === top ? '#A2744A' : y < 48 ? '#7A5030' : '#5A3A22'); });
    [[8, 47], [9, 46], [10, 46], [11, 45], [12, 44]].forEach(([a, top]) => { for (let y = top; y < 50; y++) put(a, y, y === top ? '#A2744A' : '#7A5030'); });
    // the crown: rounds of leaf, light from the upper left
    for (const [cx, cy, r] of [[12, 18, 10], [29, 17, 11], [21, 10, 10], [20, 21, 9]]) for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) {
      const dx = a + .5 - cx, dy = y + .5 - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const l = (-dx * .5 - dy * .8) / r + (B[(y & 3) * 4 + (a & 3)] - 8) / 40;
      put(a, y, l > .42 ? '#7FE0A0' : l > -.05 ? '#3DD16F' : l > -.5 ? '#1F9D55' : '#157A41');
    }
    const ink = [];
    for (let y = 0; y < H; y++) for (let a = 0; a < W; a++) if (!g[y][a] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([p, q]) => (g[y + q] || [])[a + p])) ink.push([a, y]);
    ink.forEach(([a, y]) => put(a, y, '#1A1716'));
    g.forEach((r, y) => r.forEach((c, a) => { if (c) { x.fillStyle = c; x.fillRect(a, y, 1, 1); } }));
    return cv;
  }

  /* ---------- put it back ---------- */
  function restore() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* nothing saved */ }
    if (!s || !Array.isArray(s.p)) { ready = true; return; }
    const away = Date.now() - s.t, later = away > NEXT, W = OS.desk.clientWidth, H = OS.desk.clientHeight;
    let tall = 0, n = 0;
    const room = 3 - s.p.filter(q => q.k === 'grown').length, flowers = room > 0 ? s.p.filter(q => q.s === 'bloom' && !q.k).slice(-room) : [];
    for (const q of s.p) {
      if (!KEEP.includes(q.s) || !(q.x >= 0) || !(q.y >= 0)) continue;
      const st = !later ? q.s : { seed: 'sprout', sprout: 'bloom' }[q.s] || q.s;
      // a smaller screen than last time: still on it, but not on top of each other
      const x = Math.max(14, Math.min(W - 14, q.x)), y = Math.max(60, Math.min(H - 8, q.y));
      if ((x !== q.x || y !== q.y) && P.crowd(x, y)) continue;
      const p = P.regrow(st, x, y, /^#[0-9a-f]{6}$/i.test(q.c) ? q.c : P.colours[0]);
      if (q.k && FLORA.kinds[q.k]) FLORA.set(p, q.k, q.o);
      else if (later && flowers.includes(q)) FLORA.set(p, 'grown', { petal: tall++ % 2 ? -1 : 1 });
      n++;
    }
    if (s.n > 0) P.count = s.n;
    ready = true;
    if (n) FINDS.found('garden');
    if (away > LONG && n && !BITS.alone()) asleep();
  }

  async function asleep() {
    if (!await ACT.until(() => ACT.free() && !document.hidden, 15000) || M.perch) return;
    const k = ACT.px(), w = ACT.where(), cv = tree(), x = Math.max(24 * k, w.x - 24 * k);
    cv.style.cssText = `width:${46 * k}px;height:${52 * k}px;left:${Math.round(x - 18 * k)}px;top:${Math.round(w.y - 50 * k)}px;z-index:1`;
    OS.desk.appendChild(cv);
    const off = OS.on('plant:gone', () => setTimeout(() => { if (!P.all.size && !P.count) { cv.remove(); off(); } }, 0));   // Clear Seeds takes the tree too
    M.hush();
    const nap = { lv: 'S1', ft: 'splay', blink: 1, flip: 1, lean: 2, arms: [180, 0] };
    ACT.scene(async s => {
      if (OS.reduce) { s.pose({ ...nap, fx: [M.fx('z', 1)] }); await s.wait(6000); return; }
      for (let i = 0; i < 28; i++) { s.pose({ ...nap, lv: i & 2 ? 'S2' : 'S1', fx: [M.fx('z', (i >> 1) % 3)] }); await s.wait(400); }
      // the lids come up, a stretch, and he sees what he was leaning on
      await s.steps([[{ ...nap, blink: 0, lid: 4 }, 180], [{ ...nap, blink: 0, lid: 3 }, 160], [{ ...nap, blink: 0, lid: 2 }, 160], [{ blink: 1 }, 90], [{ lv: 'T2', face: 'relief', arms: [150, 30] }, 700], [{ lv: 'S1' }, 90], [{ dir: [-1, 0] }, 500], [{ dir: [-1, -1], face: 'awe', lv: 'T1' }, 1100]]);
    });
  }

  // once every kind of plant is known: the modules after this one bring some (the list in index.html says when all have run)
  if (window.__discover) restore(); else addEventListener('discover:ready', restore, { once: true });
})();
