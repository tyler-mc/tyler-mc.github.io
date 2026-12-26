/* Type on the desktop while nothing wants the keyboard: each letter drops from above, bounces and stands on the ground. Three seconds after the last one they
   crumble. Letters that spell seed, grow or bloom take root instead, flower, and leave their flowers behind. Letters only: the arrows are the mascot's (walk.js) */
(() => {
  if (!window.BITS || !window.FLORA || !OS.canHover) return;
  const { wait } = BITS, desk = OS.desk, P = OS.plants, K = 3, MOST = 12, STAND = 3000, WORDS = ['seed', 'grow', 'bloom'], PH = 44;
  const LEAF = { G: '#3DD16F', g: '#1F9D55', e: '#157A41', Y: '#FFD94A' };

  function free(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || e.isComposing || e.repeat || OS.phone() || OS.busy) return false;
    const a = document.activeElement;
    // an icon keeps the focus after its window has closed, and an open window has it as a whole: neither does anything with a letter
    return !a || a === document.body || a === document.documentElement || a.matches('.win') || !!a.closest('#icons');
  }

  /* ---------- a letter as blocks: the site's pixel face, two art px to each of its own ---------- */
  const cache = new Map();
  function shape(ch) {
    if (cache.has(ch)) return cache.get(ch);
    const U = 8, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    c.width = 12 * U; c.height = 12 * U;
    x.font = `${8 * U}px Tiny5, monospace`;
    x.fillText(ch, U, 9 * U);
    const d = x.getImageData(0, 0, c.width, c.height).data, on = [];
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) if (d[((j * U + U / 2) * c.width + i * U + U / 2) * 4 + 3] > 127) on.push([i, j]);
    if (!on.length) return null;
    const l = Math.min(...on.map(p => p[0])), r = Math.max(...on.map(p => p[0])), t = Math.min(...on.map(p => p[1])), b = Math.max(...on.map(p => p[1])), w = (r - l + 1) * 2 + 2, h = (b - t + 1) * 2 + 2;
    const g = Array.from({ length: h }, () => Array(w).fill('.')), ink = (i, j) => { if (g[j] && g[j][i] === '.') g[j][i] = 'k'; };
    on.forEach(([i, j]) => { const X = (i - l) * 2 + 1, Y = (j - t) * 2 + 1; for (const [a, z, v] of [[0, 0, 'w'], [1, 0, 'c'], [0, 1, 'c'], [1, 1, 's']]) g[Y + z][X + a] = v; });
    on.forEach(([i, j]) => { const X = (i - l) * 2 + 1, Y = (j - t) * 2 + 1; for (let a = -1; a < 3; a++) for (let z = -1; z < 3; z++) ink(X + a, Y + z); });
    const s = { rows: g.map(q => q.join('')), w, h, mid: { r: [h >> 1, (h >> 1) - 2], c: [w >> 1] } };
    if (document.fonts.check('8px Tiny5')) cache.set(ch, s);
    return s;
  }
  const pal = { w: '#FFFFFF', c: '#F7F0DE', s: '#CDBF9F', ...LEAF };

  /* ---------- where the line stands: the widest free stretch of ground ---------- */
  const ground = () => desk.clientHeight - 10;
  function stretch() {
    const D = desk.getBoundingClientRect(), y1 = ground(), y0 = y1 - PH, W = D.width, no = [];
    document.querySelectorAll('.win,.icon,#strip,#buddy,.phid').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.bottom - D.top > y0 && r.top - D.top < y1) no.push([r.left - D.left - 10, r.right - D.left + 10]); });
    no.sort((a, b) => a[0] - b[0]);
    let x = 12, best = null;
    for (const [l, r] of [...no, [W - 12, W]]) { if (l - x > (best ? best.w : 0)) best = { l: x, w: l - x, r: l }; x = Math.max(x, r); }
    return best;
  }

  let line = [], room = null, next = 0, tEnd = 0, busy = false;
  document.addEventListener('keydown', e => {
    if (!/^[a-z]$/i.test(e.key) || !free(e) || busy || line.length >= MOST) return;
    const s = shape(e.key);
    if (!s) return;
    const w = s.w * K;
    if (!line.length) { room = stretch(); if (!room || room.w < w + 20) return; next = Math.max(room.l + 6, Math.min(room.l + room.w / 2 - 150, room.r - 330)); }
    if (next + w > room.r) return;
    const L = { ch: e.key.toLowerCase(), s, x: next + w / 2, up: false, art: { f: s } };
    next += w + 2;
    line.push(L);
    fall(L).catch(console.error);
  });

  async function fall(L) {
    clearTimeout(tEnd);
    const y = ground();
    const a = L.a = new BITS.Sprite(desk, L.art, pal, { f: 'f', k: K, x: L.x, y: OS.reduce ? y : -6, z: 4 });
    if (!OS.reduce) {
      await a.leap({ y, h: 0, ms: 430 });
      a.set({ q: 2 });
      BITS.fx(desk, 'dust', L.x - L.s.w, y, { z: 4 }); BITS.fx(desk, 'dust', L.x + L.s.w, y, { z: 4, flip: true });
      line.forEach(o => { if (o !== L && o.up && Math.abs(o.x - L.x) < 60) { o.a.set({ y: y - 3 }); setTimeout(() => { if (o.a.alive && !busy) o.a.set({ y }); }, 70); } });
      await wait(50);
      a.set({ q: 0 });
      await a.leap({ y, h: 20, ms: 230 });
      a.set({ q: 1 }); await wait(45); a.set({ q: 0 });
      await a.leap({ y, h: 6, ms: 120 });
    }
    L.up = true;
    FINDS.found('type');
    settle();
  }

  /* every time one comes to rest: is it a word? If not, three seconds from now they go */
  function settle() {
    if (busy) return;
    clearTimeout(tEnd);
    if (line.every(o => o.up)) {
      const said = line.map(o => o.ch).join(''), word = WORDS.find(w => said.endsWith(w));
      if (word) { busy = true; const own = line.slice(-word.length), rest = line.slice(0, -word.length); Promise.all([crumble(rest), root(own)]).catch(console.error).finally(() => { line.forEach(o => o.a.remove()); line = []; busy = false; }); return; }
    }
    tEnd = setTimeout(async () => { if (line.some(o => !o.up)) { settle(); return; } busy = true; try { await crumble(line); } finally { line = []; busy = false; } }, STAND);
  }

  async function crumble(list) {
    await Promise.all(list.map(async (L, i) => {
      if (OS.reduce) { L.a.remove(); return; }
      await wait(i * 60);
      const g = L.s.rows.map(r => [...r]), h = L.s.h, w = L.s.w;
      // a little is missing, then a lot, then there is only a heap, lower every time
      for (const [gone, sink] of [[.14, 0], [.3, .35], [.45, .65], [.62, .85]]) {
        const n = Array.from({ length: h }, () => Array(w).fill('.'));
        for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) {
          if (g[y][x] === '.' || Math.random() < gone) continue;
          const X = Math.max(0, Math.min(w - 1, x + (sink ? Math.round((Math.random() - .5) * 3 * sink) : 0)));
          n[Math.min(h - 1, Math.round(y + (h - 1 - y) * sink))][X] = g[y][x];
        }
        L.art.f = { rows: n.map(r => r.join('')) };
        L.a.set({ q: 0 });
        await wait(110);
      }
      L.a.remove();
    }));
  }

  /* ---------- a word that grows ---------- */
  const STALK = ['...g...', '.GGg...', '...gGG.', '...g...'];
  const BUD = [['.eGe.', '..g..'], ['G...G', '.GgG.', '..g..'], ['...C...', '..CCC..', '...C...', ...STALK],
    ['..CCC..', '.CCCCC.', 'CCYYYCC', 'CCYYYCC', 'CCYYYCC', '.CCCCC.', '..CCC..', ...STALK]];
  /* the letter with this on top of it, and roots at its foot */
  function wear(L, top) {
    const b = L.s.rows, tw = top[0].length, w = Math.max(tw, L.s.w), pad = (r, n) => { const l = Math.floor((w - n) / 2); return '.'.repeat(l) + r + '.'.repeat(w - n - l); };
    L.art.f = { rows: [...top.map(r => pad(r, tw)), ...b.map(r => pad(r, L.s.w))], mid: { r: [top.length + 4], c: [w >> 1] } };
    L.a.set({});
  }
  async function root(list) {
    const y = ground(), cols = P.colours.slice().sort(() => Math.random() - .5);
    list.forEach((L, i) => { L.col = cols[i % cols.length]; L.a.pal = { ...L.a.pal, C: L.col }; });
    FINDS.found('word');
    const plant = L => P.regrow('bloom', L.x, y - 3, L.col);
    if (OS.reduce) { list.forEach(L => wear(L, BUD[3])); await wait(1800); list.forEach(L => { L.a.remove(); plant(L); }); return; }
    await wait(160);
    list.forEach(L => { L.earth = new BITS.Sprite(desk, {}, null, { f: 'mound', k: K, x: L.x, y: y + 3, z: 5 }); });
    await Promise.all(list.map(async (L, i) => {
      await wait(i * 90);
      for (const [n, ms, q] of [[0, 90, 1], [1, 110, 0], [2, 120, 1], [3, 110, 0]]) { wear(L, BUD[n]); L.a.set({ q }); await wait(ms); }
      L.a.set({ q: 1 }); await wait(70); L.a.set({ q: 0 });
    }));
    await wait(200);
    for (const n of [1, 2, 1, 0, -1, -2, -1, 0]) { list.forEach(L => L.a.set({ lean: n })); await wait(95); }
    await wait(900);
    // the letters go down into the ground, and the flowers stay
    const deep = L => (L.s.h + BUD[3].length - 4 - 10) * K;                        // until the flower is as high as a flower is
    for (let q = 1; q <= 7; q++) { list.forEach(L => L.a.set({ y: y + deep(L) * q / 7, clip: y })); await wait(65); }
    list.forEach(L => { L.a.remove(); L.earth.remove(); plant(L); });
  }
})();
