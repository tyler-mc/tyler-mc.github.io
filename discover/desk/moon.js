/* Night garden: click the moon. The dark side lights up and there is somebody in it: one eye opens, sees you, and shuts. If a flower is open, a moth leaves the moon and visits it */
(() => {
  if (!window.FLORA) return;
  const { wait } = BITS, R = 14;
  /* the whole disc, in the wallpaper's own shape: lit where it was lit, faint where it was dark. on: 0 to 2, how faint */
  const disc = lv => Array.from({ length: 2 * R + 1 }, (_, j) => Array.from({ length: 2 * R + 1 }, (_, i) => {
    const x = i - R, y = j - R;
    if (x * x + y * y >= 204) return '.';
    if ((x + 6) ** 2 + (y - 3) ** 2 >= 150) return 'L';
    if (!lv) return '.';
    const crater = [[-8, -6, 2.4], [-4, 9, 2.2], [2, -9, 1.5], [-11, 3, 1.4]].some(([a, b, r]) => Math.hypot(x - a, y - b) < r);
    return lv === 1 ? ((x + y) & 1 ? 'd' : '.') : crater ? 'd' : 'D';
  }).join(''));
  const face = lv => ({ rows: disc(lv), eyes: [[5, 11], [13, 11]], eye: 'm', mouth: [11, 20], skin: 'D' });
  const art = { dim: { rows: disc(1) }, face: face(2) }, pal = { L: '#FFF3C0', D: '#5B6AA6', d: '#475591' };
  /* the moth: a dusty seed, the leaf on its head a feeler */
  const half = { open: [
    '..........hTh', '.kkkk......nn', 'kLLLLkk....kk', 'kLlLLLLk.kkWW', 'kLLyLLLLkWWWW', '.kLyYyLLkWWWW', '.kLLyLLLkWWWW', '..kLLLLLkWWWW', '...kLlLLkWWWW', '..kLLLLLkVWWW', '..kLLyLLkVVWW', '...kLLLk.kVVV', '....kkk...kkk',
  ], mid: [
    '..........hTh', '...........nn', '...kkk.....kk', '...kLLkk.kkWW', '...kLLLLkWWWW', '....kLyLkWWWW', '....kYyLkWWWW', '....kLLLkWWWW', '....kLLLkWWWW', '....kLLLkVWWW', '....kLyLkVVWW', '.....kLk.kVVV', '......k...kkk',
  ] };
  const moth = {}, mpal = { L: '#C9BDE8', l: '#E6DFF6', y: '#8E7FC0', Y: '#4C3F7D', W: '#F4EEDC', V: '#CFC4A6' };
  for (const k in half) moth[k] = { rows: FLORA.sym(half[k]), eyes: [[8, 4], [13, 4]], eye: 's', mouth: [12, 9], mid: { r: [9, 7], c: [12, 12] } };
  let busy = false, out = false;

  OS.on('desk:click', ({ x, y }) => {
    if (OS.wall.key !== 'night') return;
    const m = OS.wall.moon;
    if (Math.hypot(x - m.x, y - m.y) > (OS.phone() ? 44 : 34)) return;
    wake(m, x, y).catch(console.error);
    return true;
  });

  async function wake(m, px, py) {
    if (busy) return;
    busy = true;
    FINDS.found('moon');
    const a = new BITS.Sprite(OS.desk, art, pal, { f: 'dim', k: 2, x: m.x, y: m.y + 2 * R + 2, z: 1, eye: 'none' });
    a.cv.style.transform = 'none';
    const at = e => { const D = OS.desk.getBoundingClientRect(), dx = e.clientX - D.left - m.x, dy = e.clientY - D.top - m.y; return [Math.abs(dx) < 22 ? 0 : Math.sign(dx), Math.abs(dy) < 22 ? 0 : Math.sign(dy)]; };
    const mv = e => { if (a.eyeOpen) { a.look = at(e); eyes(a.eyeOpen); } };
    /* one eye shut, one doing as it is told: the engine gives both eyes the same state, so the shut one is a second face over the first */
    const eyes = st => { a.eyeOpen = st; a.set({ f: 'one', eye: st }); };
    art.one = { ...face(2), rows: art.face.rows.map((r, j) => j === 14 ? r.slice(0, 5) + 'kkkkk' + r.slice(10) : r), eyes: [[13, 11]], mouth: [11, 20] };
    addEventListener('pointermove', mv);
    if (OS.reduce) { eyes('open'); await wait(1600); a.eyeOpen = ''; a.remove(); }
    else {
      await wait(110);
      a.set({ f: 'face', eye: 'shut', mouth: 'flat' }); await wait(380);
      eyes('half'); await wait(140);
      eyes('open'); await wait(1300);
      // so it is you
      a.set({ mouth: 'smile' }); await wait(700);
      eyes('half'); await wait(150);
      a.eyeOpen = ''; a.set({ f: 'face', eye: 'shut' }); await wait(420);
      a.set({ f: 'dim', eye: 'none' }); await wait(120);
      a.remove();
    }
    removeEventListener('pointermove', mv);
    busy = false;
    if (!out && !BITS.alone() && FLORA.open().length) { out = true; try { await visit(m); } finally { out = false; } }
  }

  async function visit(m) {
    const opt = { flap: ['open', 'mid'], speed: 170, arc: 54, bob: 11 };
    const a = new BITS.Sprite(OS.desk, moth, mpal, { f: 'mid', k: 2, x: m.x + 8, y: m.y + 14, z: 5 });
    FINDS.found('moth');
    if (OS.reduce) { const h = FLORA.head(FLORA.open()[0]); a.set({ f: 'open', x: h.x, y: h.y, eye: 'happy' }); await wait(2600); a.remove(); return; }
    await wait(320);
    const seen = new Set();
    for (let n = 0; n < 6; n++) {
      const p = FLORA.open().filter(q => !seen.has(q)).sort((q, r) => Math.hypot(q.x - a.x, q.y - a.y) - Math.hypot(r.x - a.x, r.y - a.y))[0];
      if (!p) break;
      seen.add(p);
      const here = () => OS.plants.all.has(p) && !p.pulled && (p.st === 'bloom' || p.st === 'glow');
      if (await FLORA.fly(a, () => here() && FLORA.head(p), { ...opt, ok: here })) await FLORA.sip(a, p, { flap: opt.flap, rest: 'open' });
    }
    await FLORA.fly(a, () => ({ x: m.x, y: m.y + 14 }), opt);
    a.remove();
  }
})();
