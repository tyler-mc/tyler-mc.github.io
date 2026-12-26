/* Three flowers open at the same time and a bee comes: a round seed with two leaves for wings. It visits them all. If they are not one colour, the last is striped when it leaves */
(() => {
  if (!window.FLORA) return;
  const { wait } = BITS, P = OS.plants;
  const body = [
    '.....kkkkkkk......', '...kkyykkyyykk....', '..kkyYYkkYYYYYk...', '.kkkYYYkkYYYYYYk..', '.kkkYYYkkYYYYYYYk.', 'kkkkYYYkkYYYYYYYk.', 'kkkkYYYkkYYYYYYYk.', '.kkkYYYkkYYYYYYYk.', '.kkkOOOkkOYYYYYk..', '..kkOOkkkOOOOkk...', '....kkkkkkkkk.....',
  ];
  const up = ['...hhh............', '..hTTTh..hhh......', '..hTTTh.hTTh......', '..hnTTThTTTh......', '...hnTThTTnh......', '....hnThTnh.......', '.....hnhnh........'];
  const dn = ['..................', '..................', '..................', '..................', '.hhhh.............', 'hTTTThhhh.........', 'hnnTTTTTnh........'];
  const f = wing => ({ rows: [...wing, ...body], eyes: [[8, 9], [12, 9]], eye: 's', mouth: [13, 15], mid: { r: [14, 12], c: [10, 14] } });
  const art = { up: f(up), down: f(dn) };

  FLORA.kind('striped', {
    keep: ['col2'],
    draw(e) {
      e.base();
      if (e.st !== 'bloom' || !e.p.col2) return;
      // every second line of the petals, on the slant
      const im = e.x.getImageData(0, 0, 16, 22), d = im.data, hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), [r, g, b] = hex(e.col), to = hex(e.p.col2);
      for (let y = 0; y < 22; y++) for (let x = 0; x < 16; x++) { const k = (y * 16 + x) * 4; if (d[k + 3] && d[k] === r && d[k + 1] === g && d[k + 2] === b && x % 2) { d[k] = to[0]; d[k + 1] = to[1]; d[k + 2] = to[2]; } }
      e.x.putImageData(im, 0, 0);
    },
  });

  let here = false, next = 0;
  OS.on('plant:bloom', async () => {
    await wait(900);
    if (here || BITS.alone() || performance.now() < next || FLORA.open().length < 3 || document.hidden) return;
    here = true;
    try { await come(); } catch (e) { console.error(e); } finally { here = false; next = performance.now() + 45000; }
  });

  async function come() {
    const all = FLORA.open(), W = OS.desk.clientWidth, mid = all.reduce((n, p) => n + p.x, 0) / all.length, side = mid < W / 2 ? -1 : 1;
    // from the nearer side, along the row, each flower once
    const row = all.sort((p, q) => side * (q.x - p.x)).slice(0, 7), opt = { flap: ['up', 'down'], speed: 260, arc: 38, bob: 8 };
    const ok = p => () => P.all.has(p) && !p.pulled && (p.st === 'bloom' || p.st === 'glow');
    const a = new BITS.Sprite(OS.desk, art, null, { f: 'up', k: 2, x: side < 0 ? -30 : W + 30, y: FLORA.head(row[0]).y - 60, z: 5 });
    FINDS.found('bee');
    // the flowers wait for it
    row.forEach(p => { if (p.w) { clearTimeout(p.w); p.w = setTimeout(() => P.wither(p), 9000 + Math.random() * 8000); } });
    let was = null, last = null;
    if (OS.reduce) { last = row[row.length - 1]; const h = FLORA.head(last); a.set({ x: h.x, y: h.y, eye: 'happy' }); stripe(last, row.find(p => p.col !== last.col)); await wait(2600); a.remove(); return; }
    for (const p of row) {
      if (!await FLORA.fly(a, () => ok(p)() && FLORA.head(p), { ...opt, ok: ok(p) })) continue;
      if (last && last.col !== p.col) was = last;
      last = p;
      if (p === row[row.length - 1]) stripe(p, was);
      await FLORA.sip(a, p, { flap: opt.flap, rest: 'down' });
    }
    // round once, and off
    const x = side < 0 ? W + 40 : -40;
    await FLORA.fly(a, () => ({ x, y: Math.max(40, a.y - 1) }), { ...opt, speed: 330, arc: 90 });
    a.remove();
  }
  /* it has the other flower's pollen on its feet */
  function stripe(p, from) {
    if (!from || p.st !== 'bloom' || p.skin || from.col === p.col) return;
    clearTimeout(p.w); p.w = 0;
    FLORA.set(p, 'striped', { col2: from.col });
    if (!OS.reduce) P.burst(p.x, FLORA.head(p).y, 20);
  }
})();
