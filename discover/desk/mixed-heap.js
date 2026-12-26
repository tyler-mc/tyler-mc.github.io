/* What else a heap can grow. Compost a seed, a sprout and a flower, then plant in the heap: a toadstool house comes up and a light goes on. Tap it and somebody
   looks out. And when both creatures from the cancelled projects are found, two seeds are asleep in the Trash beside Unreleased: compost them (or put them
   straight into the ground), plant there, and two pale flowers come up. (The site's own line: not all will bloom) */
(() => {
  if (!window.FLORA) return;
  const { wait } = BITS, P = OS.plants, PALE = 'tos_pale';
  const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
  const paint = (x, rows, pal, dx, dy) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { x.fillStyle = pal[r[i]]; x.fillRect(dx + i, dy + j, 1, 1); } });
  const SOIL = ['....2322232232322232....', '..22223222322322232222..', '.1111221112111221111211.'];
  /* out of the heap: it moves to the layer for tall plants and grows in four steps */
  async function grow(p, kind, fromSeed) {
    clearTimeout(p.t);
    p.st = 'glowgrow';
    p.el.classList.remove('act');
    p.el.style.zIndex = '';
    document.getElementById('glows').appendChild(p.el);
    FLORA.set(p, kind);
    if (!fromSeed) P.count++;
    for (let i = OS.reduce ? 3 : 0; i < 4; i++) { if (!P.all.has(p)) return false; P.draw(p.el, 'glowgrow', i, p.col); if (i < 3) await wait(i ? 420 : 520); }
    return true;
  }

  /* ---------- the house ---------- */
  const HP = { k: '#1A1716', C: '#E5A13A', c: '#F6CF7C', D: '#A9691E', w: '#FFF6DF', B: '#F1E9D2', b: '#CDBF9C', n: '#8A5A2B', N: '#6A421C', y: '#FFE38A', Y: '#FFD35A', o: '#F0A92E', q: '#2B2740', 1: '#2A180C', 2: '#3F2814', 3: '#5A3A1E' };
  const CAP = FLORA.sym([
    '.........kkkk', '......kkkcccc', '....kkccccCCC', '...kccwwCCCCC', '..kccwwwwCCCC', '.kcCCwwwwCCCC', '.kcCCCwwCCCCw', 'kcCCCCCCCCCww', 'kCCCCCCCCCCww', 'kCwwCCCCCCCCw', 'kDwwwCCCCCCCC', 'kDDwDCCCDDCCC', '.kDDDDDDDDDDD', '..kkkkkkkkkkk',
  ]);
  const WALL = ['....kBBBBBBBBBBBBBbk....', ...Array(11).fill('...kBBBBBBBBBBBBBBbbk...'), '...kbBBBBBBBBBBBBBbbk...'];
  const DOOR = ['..kkk..', '.knnNk.', 'knnnnNk', 'knNnnNk', 'knnnnNk', 'knnnyNk', 'knNnnNk', 'knnnnNk', 'knnnnNk'];
  const small = [
    ['...kkkkkk...', '..kcCCCCDk..', '.kcCwwCCCDk.', '.kDCwwCCDDk.', '..kkkkkkkk..', '....kBBk....'],
    ['......kkkkkk......', '....kkccCCCCkk....', '...kccwwCCCCCDk...', '..kcCCwwCCCwwCDk..', '..kCCCCCCCCwwCDk..', '..kDDCCCCCCCDDDk..', '...kkkkkkkkkkkk...', '.....kBBBBBbk.....', '.....kBBBBBbk.....', '.....kBBBBBbk.....', '.....kBBBBBbk.....'],
  ];
  FLORA.kind('house', {
    w: 25, h: 34, gr: 29,
    draw({ x, fr, p, st }) {
      x.clearRect(0, 0, 25, 34);
      const n = st === 'glowgrow' ? fr : 3;
      if (n < 2) { const a = small[n]; paint(x, a, HP, (25 - a[0].length) >> 1, 29 - a.length); }
      else {
        paint(x, WALL, HP, 0, n === 2 ? 16 : 14); paint(x, CAP, HP, 0, n === 2 ? 2 : 0);
        if (n === 3) {
          paint(x, DOOR, HP, 4, 19);
          // the window: a frame, the dark or the light, and whoever is at it
          const R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
          R(12, 16, 8, 8, HP.k); R(13, 17, 6, 6, p.lit ? HP.Y : HP.q);
          if (p.lit && !p.face) { R(13, 17, 6, 1, HP.y); R(15, 17, 1, 6, HP.o); R(13, 20, 6, 1, HP.o); }
          if (p.face) {
            const y = 23 - p.face.up, [lx, ly] = p.face.look;
            for (let j = Math.max(17, y); j < 23; j++) R(13, j, 6, 1, j === y ? '#D9B3F0' : '#A779CC');
            if (y + 1 < 21) for (const e of [13, 17]) { if (p.face.shut) R(e, y + 2, 2, 1, HP.k); else { R(e, y + 1, 2, 3, '#FFFFFF'); R(e + (lx ? (lx + 1) / 2 : e < 15 ? 1 : 0), y + 2 + Math.min(0, ly), 1, 2, HP.k); } }
          }
          R(12, 24, 8, 1, HP.n); R(11, 24, 1, 1, HP.k); R(20, 24, 1, 1, HP.k);
        }
      }
      paint(x, SOIL, { 1: HP[1], 2: HP[2], 3: HP[3] }, 0, 28);
      if (n === 3) { paint(x, ['Q.Q', '.Q.'], { Q: '#3DD16F' }, 1, 27); paint(x, ['Q.Q', '.Q.'], { Q: '#3DD16F' }, 21, 27); }
    },
    init(p) {
      if (p.house) return;
      p.house = true;
      p.lit = true;
      p.el.style.cursor = 'pointer';
      p.el.addEventListener('pointerdown', e => { if (e.button || p.st !== 'house') return; e.preventDefault(); e.stopPropagation(); look(p).catch(console.error); });
    },
  });
  const draw = (p, own) => { Object.assign(p, own); P.draw(p.el, 'house', 3, p.col); };
  async function look(p) {
    if (p.face) { p.again = true; return; }
    if (BITS.alone()) { draw(p, { lit: !p.lit }); return; }
    const f = p.face = { up: 0, look: [0, 0] }, to = async (own, ms) => { Object.assign(f, own); draw(p); await wait(ms); };
    FINDS.found('house-window');
    if (OS.reduce) { await to({ up: 5 }, 2200); draw(p, { face: null }); return; }
    p.el.style.transform = 'translateY(2px)'; await wait(60); p.el.style.transform = '';
    await wait(260);
    for (const u of [1, 3, 5]) await to({ up: u }, 85);
    await to({ look: [-1, 0] }, 420); await to({ look: [1, 0] }, 420);
    await to({ look: [0, 0] }, 240); await to({ shut: true }, 110); await to({ shut: false }, 800);
    // it has seen you: down, and then only the eyes come back up
    for (const u of [3, 0]) await to({ up: u }, 60);
    await wait(520);
    await to({ up: 3 }, 120); await to({ up: 4 }, 640); await to({ shut: true }, 100); await to({ shut: false }, 260);
    for (const u of [2, 0]) await to({ up: u }, 80);
    // and the light goes out for a moment
    draw(p, { face: null, lit: false }); await wait(1400);
    if (P.all.has(p)) draw(p, { lit: true });
  }
  const mix = new Set();
  OS.on('plant:compost', ({ p, kind }) => { mix.add(kind); if (p.skin === 'two') put(PALE, 'heap'); });
  FLORA.on('sow', 20, ({ p, fromSeed }) => {
    if (!['seed', 'sprout', 'flower'].every(k => mix.has(k))) return;
    mix.clear();
    (async () => {
      FINDS.found('mixed-heap');
      p.lit = false;
      const ok = grow(p, 'house', fromSeed);
      p.lit = false;
      if (!await ok) return;
      p.st = 'house'; p.el.classList.add('act');
      draw(p, { lit: OS.reduce });
      if (OS.reduce) return;
      await wait(900);
      // on, off, on
      for (const [lit, ms] of [[true, 70], [false, 110], [true, 0]]) { if (!P.all.has(p)) return; draw(p, { lit }); await wait(ms); }
      if (!BITS.alone()) { await wait(1300); if (P.all.has(p) && !p.face) look(p); }
    })().catch(console.error);
    return true;
  });

  /* ---------- the two that never bloomed ---------- */
  const ONE = ['....kkkkk....', '..kkpWpWWkk..', '.kWWWPPPpPQk.', '.kWPPPPPPPQk.', 'kWWPPPPPPPQQk', 'kWPPPPPPPPQQk', 'kWkkkPPkkkQQk', 'kWPPPPPPPPQQk', 'kWPPPPPPPQQQk', 'kWpPPkkPPQQQk', '.kPPPPPQQQQk.', '..kkQpQQQkk..', '....kkkkk....'];
  const TWO = ['.................kkkk.', '...............kkfffk.', '.....kkkk....kkffvFk..', '...kkaaaakkkkffvFFvk..', '..kaaaAAAAAkfvFFvvk...', '.kaaAAAAAAAAkvvvkk....', '.kaAAAAAAAAADkkk......', 'kaAAAAAAAAAADDk.......', 'kakkkAAkkkAADDk.......', 'kaAAAAAAAAAADDk.......', '.kAAAkkAAAADDk........', '.kDDAAAAADDDDk........', '..kkDDDDDDDkk.........', '....kkkkkkk...........'];
  const TP = { k: '#1A1716', W: '#E6EEF0', P: '#B7C6CB', Q: '#8799A1', p: '#93A5AC', A: '#B9763E', a: '#DDA066', D: '#814A22', F: '#EBCB8B', f: '#FFF0C6', v: '#B98F4C', w: '#FFFFFF', 1: '#2A180C', 2: '#3F2814', 3: '#5A3A1E' };
  function pair(x, peep) { x.clearRect(0, 0, 36, 22); paint(x, ONE, TP, 0, 5); paint(x, TWO, TP, 13, 4); if (peep) paint(x, peep === 1 ? ['kkk', 'wkw', '...'] : ['.k.', 'wkw', 'wkw'], TP, 2, 10); }
  /* pale, bell-shaped, hanging their heads: like no other flower here */
  FLORA.kind('pale', {
    w: 34, h: 40, gr: 35,
    draw({ x, fr, st, pulled, kind }) {
      x.clearRect(0, 0, 34, 40);
      const n = st === 'glowgrow' ? fr : 3, ph = kind | 0, R = (a, b, w, h, c) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
      if (pulled) { R(14, 34, 5, 2, '#E8D6A8'); R(12, 36, 2, 3, '#E8D6A8'); R(18, 36, 2, 3, '#B79F6E'); R(16, 36, 1, 4, '#B79F6E'); }
      else paint(x, SOIL, TP, 5, 34);
      const h = [5, 13, 21, 25][n], S = '#7FA79A', s = '#5C8478';
      // two stems from one place, leaning apart, bowed at the top
      for (let i = 0; i < h; i++) { const o = Math.round((i / 25) ** 1.6 * 6); R(15 - o, 33 - i, 2, 1, i % 5 ? S : s); if (n > 0 && i < h - 4) R(18 + Math.round((i / 21) ** 1.6 * 6), 33 - i, 2, 1, i % 5 ? S : s); }
      if (n > 0) { R(9, 27, 5, 2, '#A9CBBE'); R(8, 26, 3, 1, '#A9CBBE'); R(20, 24, 5, 2, '#A9CBBE'); R(23, 23, 3, 1, '#A9CBBE'); }
      if (n === 2) { R(7, 11, 4, 5, '#E9ECFB'); R(25, 15, 4, 5, '#FBE9F1'); R(8, 10, 2, 1, S); R(26, 14, 2, 1, S); }
      if (n === 3) {
        const bell = (a, b, A, B, C) => paint(x, ['...gggg...', '..gAAAAg..', '.AAAAAAAA.', '.ABAAAABA.', 'AABAAAABAA', 'AABAAAABAA', 'ACBAACABCA', 'A.CA..AC.A', '....yy....', '....yy....'], { g: S, A, B, C, y: '#FFE9A6' }, a, b);
        R(6, 7, 4, 1, S); R(6, 7, 1, 2, S); R(26, 11, 3, 1, S);
        bell(1, 8, '#EEF1FF', '#C6CFF2', '#9FAEE4'); bell(23, 12, '#FFF0F5', '#F0CBDB', '#DDA6BE');
        for (const [i, [a, b]] of [[2, 4], [13, 6], [20, 8], [32, 9], [4, 21], [28, 25], [12, 20], [17, 3]].entries()) if ((i + ph) % 2 === 0) R(a, b, 1, 1, i % 3 ? '#FFFFFF' : '#FFF3C0');
      }
    },
  });
  /* in the ground, still asleep: only the tops show */
  FLORA.kind('two', { w: 36, h: 22, gr: 18, draw({ x, st, pulled }) { if (st !== 'heap') return false; pair(x); if (!pulled) { x.clearRect(0, 14, 36, 8); paint(x, SOIL, TP, 5, 13); paint(x, SOIL, TP, 7, 14); } } });
  FLORA.on('sow', 10, ({ p, fromSeed }) => {
    if (p.skin !== 'two' && get(PALE) !== 'heap') return;
    put(PALE, 'done');
    (async () => {
      FINDS.found('pale-flowers');
      if (!await grow(p, 'pale', fromSeed)) return;
      p.st = 'glow'; p.el.classList.add('act');
      let ph = 0;
      if (!OS.reduce) p.gt = setInterval(() => { if (!p.pulled) P.draw(p.el, 'glow', 3, p.col, false, ph ^= 1); }, 520);
    })().catch(console.error);
    return true;
  });

  const shelf = OS.win.all.trash.el.querySelector('.tr');
  /* a window covers a phone, so there is nothing to drag to: a tap takes it out, on to bare ground */
  const ground = () => { const W = OS.desk.clientWidth, H = OS.desk.clientHeight; for (const [a, b] of [[.35, .8], [.2, .72], [.55, .74], [.4, .9], [.15, .88], [.7, .68]]) if (FLORA.bare(W * a, H * b, { under: true, up: 90 }) && !P.crowd(W * a, H * b)) return [W * a, H * b]; return [W * .3, H * .82]; };
  shelf.querySelector('#tr-compost').addEventListener('click', () => {
    const k = ['flower', 'sprout', 'seed'].find(q => P.compost[q]);
    if (!OS.phone() || !k) return;
    P.compost[k]--; P.syncCompost();
    OS.win.close('trash');
    P.heap(...ground(), k);
  });
  let item = null;
  const due = () => !get(PALE) && FINDS.has('critter:crowd') && FINDS.has('critter:maple-key');
  function lay() {
    if (item || !due()) return;
    item = document.createElement('button');
    item.type = 'button';
    item.className = 'item';
    item.style.cssText = 'width:112px;touch-action:none';
    item.dataset.info = '';
    item.setAttribute('aria-label', 'Two seeds, asleep');
    item.innerHTML = '<span class="cmp" aria-hidden="true" style="width:72px;height:64px;display:grid;align-items:end"><canvas width="36" height="22" style="display:block;width:72px;height:44px;image-rendering:pixelated"></canvas></span>';
    shelf.querySelector('.item').after(item);
    const x = item.querySelector('canvas').getContext('2d');
    pair(x);
    count();
    let quiet = false;
    // one looks up, and goes back to sleep
    item.addEventListener('click', async () => { if (quiet) return; quiet = true; for (const [p, ms] of [[1, 160], [2, OS.reduce ? 900 : 700], [1, 180]]) { pair(x, p); await wait(ms); } pair(x); quiet = false; if (OS.phone() && item) { const [a, b] = ground(); gone('out'); OS.win.close('trash'); FLORA.set(P.heap(a, b, 'seed'), 'two'); } });
    item.addEventListener('pointerdown', carry);
  }
  const count = () => { P.syncCompost(); const n = shelf.querySelectorAll('.item:not([hidden])').length, c = OS.win.all.trash.el.querySelector('.wfoot span'); c.textContent = c.dataset.rest = n + (n === 1 ? ' item' : ' items'); };
  function carry(e) {
    if (e.button) return;
    const it = item, sx = e.clientX, sy = e.clientY;
    let g = null;
    it.setPointerCapture(e.pointerId);
    const mv = ev => {
      if (!g) {
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
        g = document.createElement('canvas'); g.width = 36; g.height = 22;
        g.setAttribute('aria-hidden', 'true');
        pair(g.getContext('2d'));
        g.style.cssText = 'position:fixed;z-index:99990;pointer-events:none;width:108px;height:66px;image-rendering:pixelated';
        document.body.appendChild(g);
        it.style.visibility = 'hidden';
      }
      g.style.left = Math.round(ev.clientX - 54) + 'px'; g.style.top = Math.round(ev.clientY - 40) + 'px';
    };
    const up = ev => {
      it.removeEventListener('pointermove', mv); it.removeEventListener('pointerup', up); it.removeEventListener('pointercancel', up);
      if (!g) return;
      g.remove();
      it.style.visibility = '';
      it.addEventListener('click', c => c.stopImmediatePropagation(), { capture: true, once: true });
      if (ev.type === 'pointercancel') return;
      const D = OS.desk.getBoundingClientRect(), under = document.elementsFromPoint(ev.clientX, ev.clientY).filter(n => !n.closest('#buddy,#bub')), pl = under[0] && under[0].closest('.pl'), heap = pl && [...P.all].find(p => p.el === pl && p.st === 'heap');
      const x = ev.clientX - D.left, y = ev.clientY - D.top + 18;
      if (heap) { gone('heap'); P.sow(heap, true); return; }
      const t = under.find(n => !n.closest('.pl')), bin = t && t.closest('#ic-trash'), comp = t && t.closest('#tr-compost');
      if (bin || comp) { gone('heap'); P.compost.seed += 2; P.syncCompost(); count(); return; }
      if (t !== OS.desk) return;   // back on the shelf
      gone('out');
      const p = P.heap(x, Math.min(y, OS.desk.clientHeight - 10), 'seed');
      FLORA.set(p, 'two');
    };
    it.addEventListener('pointermove', mv); it.addEventListener('pointerup', up); it.addEventListener('pointercancel', up);
  }
  function gone(v) { put(PALE, v); item.remove(); item = null; count(); }
  // cleared away before anything grew: back to the shelf
  OS.on('plant:gone', ({ p }) => { if (p.skin === 'two' && p.st === 'heap') setTimeout(() => { if (get(PALE) === 'out') { put(PALE, ''); lay(); } }, 0); });
  // left asleep in the ground when the page closed: they are back on the shelf
  if (get(PALE) === 'out') { try { localStorage.removeItem(PALE); } catch (e) { /* storage blocked */ } }
  lay();
  FINDS.on(lay);
  OS.on('window:open', ({ id }) => { if (id === 'trash') lay(); });
  addEventListener('storage', () => setTimeout(lay, 50));
})();
