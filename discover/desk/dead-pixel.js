/* Plain teal has one red pixel in it. It steps aside when you come near; corner it, or tap it, and it unfolds: a scrap of paper, red on the back, with
   eyes and no patience. Then it folds itself up again */
(() => {
  if (!window.FLORA) return;
  const { wait } = BITS, desk = OS.desk, NEAR = 44;
  /* cream paper, creased where it was folded, one corner still turned over */
  const sheet = foot => ({ rows: [
    '......hThh.......', '......hTnh.......', '.......n.........',
    'kkkkkkkkkkkk.....', 'kBBBBBBbBBrkk....', 'kBBBBBBbBBrrkk...', 'kBBBBBBbBBrrrkk..', 'kBBBBBBbBBrrrrkk.', 'kBBBBBBbBBkkkkkk.', 'kbbbbbbbbbbbbbbk.', 'kBBBBBBbBBBBBBBk.', 'kBBBBBBbBBBBBBBk.', 'kBBBBBBbBBBBBBbk.', 'kBBBBBBbBBBBBbbk.', 'kkkkkkkkkkkkkkkk.',
    ...foot,
  ], eyes: [[2, 5], [7, 5]], eye: 'm', mouth: [7, 12], skin: 'B', mid: { r: [13, 11], c: [13, 4] } });
  const tile = n => Array.from({ length: n + 2 }, (_, j) => Array.from({ length: n + 2 }, (_, i) => !i || !j || i > n || j > n ? 'k' : i + j < n / 2 + 2 ? 'p' : j === n ? 'R' : 'r').join(''));
  const art = {
    one: ['r'], two: ['rr'], four: ['rr', 'rr'], fold: tile(4), half: ['kkkkkkkkkkkkkkkk', 'kpprrrrkrrrrrrRk', 'kprrrrrkrrrrrrRk', 'kRRRRRRkRRRRRRRk', 'kkkkkkkkkkkkkkkk'],
    open: sheet(['...kUUk..kUUk....', '...kkkk..kkkk....']), stampA: sheet(['...kUUk..kkkk....', '...kkkk..........']), stampB: sheet(['...kkkk..kUUk....', '.........kkkk....']),
  };
  const pal = { r: '#FF3333', p: '#FF9A8E', R: '#B3121B' };
  let px = null, hit = null, taps = 0, steps = 0, busy = false, last = 0;

  /* bare desktop, and in sight: between Read Me and the icons, or on a phone under the name */
  const HOME = () => (OS.phone() ? [[.3, .72], [.62, .66], [.2, .84]] : [[.74, .46], [.72, .66], [.4, .82], [.2, .5], [.5, .4]]).map(([a, b]) => [Math.round(desk.clientWidth * a), Math.round(desk.clientHeight * b)]);
  const free = (x, y) => FLORA.bare(x, y, { w: 20, up: 44, dn: 8 }) && !OS.plants.crowd(x, y);
  const place = (x, y) => { px.set({ x, y }); hit.style.left = x - 17 + 'px'; hit.style.top = y - 18 + 'px'; };

  function show() {
    const on = OS.wall.key === 'plain' && !BITS.alone();
    if (!on) { if (px) { px.remove(); hit.remove(); px = hit = null; } return; }
    if (px) return;
    const [x, y] = HOME().find(p => free(...p)) || HOME()[0];
    px = new BITS.Sprite(desk, art, pal, { f: 'one', k: 2, z: 1 });
    // a finger needs something larger than a pixel
    hit = document.createElement('i');
    hit.setAttribute('aria-hidden', 'true');
    hit.style.cssText = 'position:absolute;width:34px;height:34px;z-index:1';
    hit.addEventListener('pointerdown', e => { if (e.button) return; e.stopPropagation(); e.preventDefault(); poke(e); });
    desk.appendChild(hit);
    taps = steps = 0;
    place(x, y);
  }
  OS.on('wall', show);
  OS.on('mascot:hide', show);
  OS.on('mascot:show', show);
  show();

  /* near: a step aside, away from the pointer, never under a window. No room, or the fourth time: that is enough */
  desk.addEventListener('pointermove', e => {
    if (!px || busy || e.pointerType === 'touch' || performance.now() - last < 260) return;
    const D = desk.getBoundingClientRect(), dx = px.x - (e.clientX - D.left), dy = px.y - (e.clientY - D.top), n = Math.hypot(dx, dy);
    if (n > NEAR || e.target.closest('.win')) return;
    last = performance.now();
    if (++steps > 3) { enough(); return; }
    if (!aside(dx / (n || 1), dy / (n || 1))) enough();
  });
  function aside(ux, uy) {
    for (const t of [0, .7, -.7, 1.3, -1.3]) {
      const c = Math.cos(t), s = Math.sin(t), x = Math.round(px.x + (ux * c - uy * s) * 74), y = Math.round(px.y + (ux * s + uy * c) * 74);
      if (free(x, y)) { hop(x, y); return true; }
    }
    return false;
  }
  async function hop(x, y) {
    if (OS.reduce) { place(x, y); return; }
    const a = px.x, b = px.y, me = px;
    for (let i = 1; i < 5 && me.alive; i++) { place(Math.round(a + (x - a) * i / 4), Math.round(b + (y - b) * i / 4)); await wait(35); }
  }
  function poke(e) {
    if (busy) return;
    last = performance.now();
    if (++taps >= 3 || steps > 3) { enough(); return; }
    const D = desk.getBoundingClientRect(), dx = px.x - (e.clientX - D.left) || 1, dy = px.y - (e.clientY - D.top), n = Math.hypot(dx, dy);
    if (!aside(dx / n, dy / n)) enough();
  }

  async function enough() {
    if (busy || !px) return;
    busy = true;
    const a = px, y = a.y;
    FINDS.found('pixel');
    hit.style.pointerEvents = 'none';
    try {
      if (OS.reduce) { a.set({ f: 'open', eye: 'half', mouth: 'grit', y: y + 8 }); await wait(2600); }
      else {
        // it shakes, and then: one, two, four, a square, a strip, a sheet
        for (let i = 0; i < 6; i++) { a.set({ x: a.x + (i % 2 ? 2 : -2) }); await wait(45); }
        await a.steps([[{ f: 'two' }, 110], [{ f: 'four' }, 110], [{ f: 'fold', y: y + 4 }, 130], [{ f: 'half', y: y + 5 }, 110], [{ f: 'open', q: 2, y: y + 8, eye: 'tight', mouth: 'grit' }, 80], [{ q: -2 }, 80], [{ q: 0 }, 160]]);
        await a.steps([[{ eye: 'half', mouth: 'flat', look: [0, 0] }, 620]]);
        // a stamp of the foot, twice
        for (let i = 0; i < 4; i++) { a.set({ f: i % 2 ? 'open' : 'stampA', mouth: 'grit', eye: 'tight' }); if (i % 2) BITS.fx(desk, 'dust', a.x - 12, a.y + 2, { k: 2, z: 1 }); await wait(95); }
        await a.steps([[{ eye: 'half', look: [-1, 0], mouth: 'wavy' }, 340], [{ look: [1, 0] }, 340], [{ look: [0, 0], mouth: 'flat' }, 700], [{ eye: 'shut' }, 160]]);
        await a.steps([[{ q: 2 }, 80], [{ f: 'half', q: 0, eye: '', mouth: '', y: y + 5 }, 100], [{ f: 'fold', y: y + 4 }, 100], [{ f: 'four', y }, 100], [{ f: 'two' }, 90]]);
      }
    } finally {
      if (a.alive) a.set({ f: 'one', q: 0, eye: '', mouth: '', y });
      busy = false; taps = steps = 0; last = performance.now() + 1500;
      if (hit) hit.style.pointerEvents = '';
    }
  }
})();
