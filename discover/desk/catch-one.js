/* Wake the Flying seeds screen saver and the one nearest to your pointer does not go with the rest: it folds its wings, drops, and plants */
(() => {
  if (!window.FLORA) return;
  const { wait, frame } = BITS, REACH = 160;
  const pal = { e: '#A4A4A4', K: '#1A1716', S: '#7A4A1E', s: '#5A3410', y: '#C99A5A', r: '#FF3333', Y: '#F6B92B', G: '#CDCDCD' };
  const nut = ['.....kkkk.....', '....kySSSk....', '....kySSsk....', '....kSSSsk....', '....kSSssk....', '.....kssk.....', '......kk......'], bud = ['.....kkkk.....', '....krrrrk....', '...krrYYrrk...', '...krrYYrrk...', '....krrrrk....', '.....kkkk.....', '..............'];
  const wing = { up: ['kkkkk....kkkkk', 'kwwwwk..kwwwwk', '.kwwGk..kGwwk.', '..kkGk..kGkk..'], down: ['kkkk......kkkk', 'kwwwk....kwwwk', '.kwwGk..kGwwk.', '..kkkk..kkkk..'], shut: ['..............', '......kk......', '....kkwwkk....', '....kwGGwk....'] };
  const over = (a, b, at) => a.map((r, j) => [...r].map((c, i) => { const w = (b[j - at] || '')[i]; return w && w !== '.' ? w : c; }).join(''));
  const make = body => ({ up: [...wing.up, ...body], down: over(['..............', '..............', '..............', '..............', ...body], wing.down, 5), shut: over(['..............', '..............', ...body.slice(0, 7), '..............', '..............'], wing.shut, 1), bare: ['..............', '..............', '..............', '..............', ...body] });
  const art = [make(nut), make(bud)];

  let at = null;
  // after os.js has had the event and stopped the saver
  ['pointermove', 'pointerdown'].forEach(n => addEventListener(n, e => { at = { x: e.clientX, y: e.clientY }; }, true));
  OS.on('saver:stop', async ({ kind, seeds, x, y }) => {
    if (kind !== 'seeds' || !seeds.length) return;
    at = null;
    await frame();
    const p = at || { x, y }, near = seeds.map(e => ({ e, cx: e.x + 8 * e.s, cy: e.y + 6 * e.s })).filter(s => s.cx > 20 && s.cx < innerWidth - 20 && s.cy > 0).sort((a, b) => Math.hypot(a.cx - p.x, a.cy - p.y) - Math.hypot(b.cx - p.x, b.cy - p.y))[0];
    if (near && Math.hypot(near.cx - p.x, near.cy - p.y) < REACH) stay(near).catch(console.error);
  });

  /* straight down to bare ground; if a window is there it goes behind it, to the nearest place that is free */
  function ground(x, y) {
    const D = OS.desk.getBoundingClientRect(), X = x - D.left, Y = y - D.top, H = D.height;
    for (const dx of [0, 24, -24, 60, -60, 110, -110, 170, -170, 240, -240, 330, -330, 450, -450, 600, -600]) for (let dy = 70; Y + dy < H - 12; dy += 40) if (FLORA.bare(X + dx, Y + dy) && !OS.plants.crowd(X + dx, Y + dy)) return { x: X + dx, y: Y + dy };
    // under: a window has the whole screen (a phone): it goes down behind it, and is there when the window is shut
    for (const under of [false, true]) for (let q = H - 14; q > 80; q -= 40) for (let dx = 0; dx < D.width; dx += 48) for (const s of [1, -1]) if (FLORA.bare(X + s * dx, q, { under }) && !OS.plants.crowd(X + s * dx, q)) return { x: X + s * dx, y: q, under };
    return null;
  }

  async function stay({ e, cx, cy }) {
    const to = ground(cx, cy), D = OS.desk.getBoundingClientRect(), a = art[e.k], k = 3;
    if (!to) return;
    FINDS.found('catch-one');
    const plant = async () => {
      const p = FLORA.land(to.x, to.y);
      if (!p || !e.k) return;
      // it was a flower already
      p.col = '#FF3333'; p.fate = 'sprout';
      await wait(500); clearTimeout(p.g); OS.plants.sprout(p); await wait(700); clearTimeout(p.w); if (p.st === 'sprout' && !p.pulled) OS.plants.bloom(p);
    };
    if (OS.reduce) { plant(); return; }
    // over the saver while it fades
    const s = new BITS.Sprite(document.body, a, pal, { f: 'up', k, x: cx, y: cy + 18, z: 9060, fixed: true });
    for (let i = 0; i < 6; i++) { s.set({ f: i % 2 ? 'up' : 'down', y: cy + 18 + (i % 2 ? -3 : 3) }); await wait(85); }
    // it sees that the others have gone
    s.set({ f: 'up' }); await wait(220);
    s.set({ f: 'shut' }); await wait(180);
    const X = to.x + D.left, Y = to.under ? innerHeight + 60 : to.y + D.top + 2, x0 = s.x, y0 = s.y, t0 = performance.now(), T = Math.max(260, Math.sqrt(2 * Math.max(40, Y - y0) / 2600) * 1000);
    s.z = 8000;
    for (let q = 0; q < 1;) { q = Math.min(1, Math.max(0, await frame() - t0) / T); s.set({ x: x0 + (X - x0) * q, y: y0 + (Y - y0) * q * q }); }
    if (!to.under) BITS.fx(OS.desk, 'crumbs', to.x, to.y + 2, { k: 3, z: 5 });
    s.remove();
    await plant();
  }
})();
