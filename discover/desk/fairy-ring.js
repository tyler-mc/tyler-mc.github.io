/* Toadstools stay for the visit: drag one to the mascot and he eats it (or drop it in the Trash). A new ring replaces the old one.
   Plant six seeds or more in a rough circle and toadstools come up between them, one after the other. In the middle somebody rises, turns round once, and sinks */
(() => {
  if (!window.FLORA) return;
  const { wait } = BITS, desk = OS.desk;
  const CAPS = [{ C: '#D9A05B', c: '#F3CF96', D: '#9C6630' }, { C: '#B7A1E4', c: '#E2D8F8', D: '#7A63AE' }, { C: '#7FC9BC', c: '#CDEFE7', D: '#3F8C82' }];
  const stool = { bud: ['...........', '...........', '...........', '...........', '...........', '....kkk....', '...kcCDk...', '..2232232..', '.112111211.'],
    up: ['...........', '....kkk....', '...kcCCk...', '..kcCcCDk..', '..kkkkkkk..', '....kBk....', '....kBk....', '..2232232..', '.112111211.'],
    full: ['...kkkkk...', '..kccCCCk..', '.kcCCCcCDk.', '.kCCcCCCDk.', '.kDCCCDDDk.', '..kkkkkkk..', '....kBbk...', '..2232232..', '.112111211.'] };
  stool.pulled = [...stool.full.slice(0, 7), '....kkk....', '...........'];
  const LINE = 'Mmm. Earthy.';
  document.head.insertAdjacentHTML('beforeend', '<style>.bit.food{pointer-events:auto;cursor:grab;touch-action:none}.bit.food:active{cursor:grabbing}</style>');
  const covers = cv => { const a = cv.getBoundingClientRect(); return [...document.querySelectorAll('#icons .icon')].some(i => { const b = i.getBoundingClientRect(); return b.width && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom; }); };
  /* a grown toadstool can be picked up and carried: to the mascot, to the Trash, or just somewhere else */
  function pickable(m) {
    m.cv.classList.add('food');
    m.cv.addEventListener('pointerdown', e => {
      if (e.button || (m.f !== 'full') || OS.busy) return;
      e.preventDefault(); e.stopPropagation();
      try { m.cv.setPointerCapture(e.pointerId); } catch (err) { /* already up */ }
      const sx = e.clientX, sy = e.clientY, ox = m.x, oy = m.y;
      let moved = false;
      m.held = true;
      const mv = ev => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
        moved = true;
        m.set({ f: 'pulled', z: 8000, x: Math.min(Math.max(ox + ev.clientX - sx, 16), desk.clientWidth - 16), y: Math.min(Math.max(oy + ev.clientY - sy, 56), desk.clientHeight - 4) });
        OS.food.carry(ev);
      };
      const up = ev => {
        m.cv.removeEventListener('pointermove', mv); m.cv.removeEventListener('pointerup', up); m.cv.removeEventListener('pointercancel', up);
        m.held = false;
        if (!moved) return;
        const took = ev.type === 'pointerup' && OS.food.drop(ev, m.cv, 'toadstool', LINE);
        if (took) m.remove(); else {
          OS.food.carry(null); m.set({ f: 'full', z: 2 });
          if (covers(m.cv)) m.set({ x: ox, y: oy });   // left on an icon it would hide the icon or itself: it goes back where it was
        }
      };
      m.cv.addEventListener('pointermove', mv); m.cv.addEventListener('pointerup', up); m.cv.addEventListener('pointercancel', up);
    });
  }
  const S = FLORA.sym;
  const cap = ['.....kkkk', '...kkLLLL', '..kLLwwLL', '.kLLLwwLL', '.kLLLLLLL', 'kLLLLLLww', 'kLwwLLLww', 'kMwwLLLLL', 'kMMMMMMMM', '.kkkkkkkk'];
  const stalk = ['...kBBBBB', '...kBBBBB', '...kBBBBB', '...kBBBBB', '...kBBBBB', '...kBBBBB', '...kbBBBB', '...kbbBBB', '....kbbbb', '.....kkkk'];
  const rows = S([...cap, ...stalk]), mid = { r: [17, 4], c: [8, 7] };
  const art = { front: { rows, eyes: [[4, 11], [9, 11]], eye: 's', mouth: [8, 16], mid }, side: { rows, eyes: [[7, 11], [10, 11]], eye: 's', mouth: [11, 16], mid }, back: { rows, eyes: [], mid } };
  const pal = { L: '#9FB7F0', M: '#6177BE', B: '#F1E9D2' };

  let sown = [], busy = false, ringUp = [];
  OS.on('plant:add', ({ p }) => {
    const now = performance.now();
    sown = sown.filter(s => now - s.t < 90000).slice(-11);
    sown.push({ x: p.x, y: p.y, t: now });   // half the seeds crumble before the ring is closed: where they were is enough
    if (busy) return;
    for (let n = sown.length; n >= 6; n--) { const c = ring(sown.slice(-n)); if (c) { sown = []; raise(c).catch(console.error).finally(() => { busy = false; }); return; } }
  });

  /* a rough circle, seen a little from above if you like: nobody far off the line, and no wide gap */
  function ring(at) {
    const xs = at.map(s => s.x), ys = at.map(s => s.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, x = (x0 + x1) / 2, y = (y0 + y1) / 2;
    if (rx < 45 || ry < 32 || rx > 330 || ry > 330 || rx / ry > 2.6 || ry / rx > 2) return null;
    const pts = at.map(s => ({ a: Math.atan2((s.y - y) / ry, (s.x - x) / rx), r: Math.hypot((s.x - x) / rx, (s.y - y) / ry) })).sort((p, q) => p.a - q.a);
    if (pts.some(p => p.r < .62 || p.r > 1.42)) return null;
    const gaps = pts.map((p, i) => (i + 1 < pts.length ? pts[i + 1].a : pts[0].a + 2 * Math.PI) - p.a);
    return Math.max(...gaps) > 1.95 ? null : { x, y, rx, ry, pts, gaps };
  }

  async function raise({ x, y, rx, ry, pts, gaps }) {
    busy = true;
    await wait(OS.reduce ? 100 : 900);
    FINDS.found('fairy-ring');
    const all = pts.map((p, i) => { const a = p.a + gaps[i] / 2; return { x: x + Math.cos(a) * rx, y: y + Math.sin(a) * ry, i }; }).filter(s => s.y > 40 && s.y < desk.clientHeight - 4 && s.x > 16 && s.x < desk.clientWidth - 16);
    ringUp.forEach(m => { if (!m.held) m.remove(); });
    const up = ringUp = [];
    for (const s of all) {
      const m = new BITS.Sprite(desk, stool, CAPS[s.i % 3], { f: OS.reduce ? 'full' : 'bud', k: 3, x: s.x, y: s.y + 4, z: 1 });
      up.push(m);
      pickable(m);
      if (!OS.reduce) { m.steps([[{ f: 'bud' }, 90], [{ f: 'up' }, 90], [{ f: 'full' }, 0]]); await wait(170); }
    }
    if (!BITS.alone()) {
      const F = Math.round(y + 24), a = new BITS.Sprite(desk, art, pal, { f: 'front', k: 3, x, y: F + 60, clip: F, z: 2, eye: 'shut' }), earth = new BITS.Sprite(desk, { m: ['....2232232....', '..32222322232..', '.1111121111111.'] }, null, { f: 'm', k: 3, x, y: F + 5, z: 3 });
      if (OS.reduce) { a.set({ y: F, eye: 'happy', mouth: 'smile' }); await wait(2600); }
      else {
        await wait(260);
        for (const d of [54, 42, 30, 20, 11, 4, 0]) { a.set({ y: F + d }); await wait(75); }
        await a.steps([[{ q: 1 }, 80], [{ q: 0 }, 260], [{ eye: 'open', mouth: 'smile', look: [0, 0] }, 520]]);
        // round once, a quarter at a time, with its toes in the earth
        const go = [['side', false], ['back', false], ['side', true], ['front', false]];
        for (const [f, flip] of go) { a.set({ f, flip, eye: f === 'back' ? 'none' : 'happy', mouth: f === 'back' ? 'none' : 'smile', q: -1 }); await wait(80); a.set({ q: 0 }); await wait(150); }
        FLORA.glint(x - 34, F - 44, { k: 3 }); FLORA.glint(x + 34, F - 30, { k: 3 });
        await a.steps([[{ eye: 'open' }, 520], [{ eye: 'shut' }, 220]]);
        for (const d of [4, 12, 22, 34, 46, 60]) { a.set({ y: F + d }); await wait(70); }
      }
      a.remove(); earth.remove();
    }
  }
})();
