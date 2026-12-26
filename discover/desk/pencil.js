/* Plant on the graph paper and the plant is a drawing: guide lines first, then the strokes, one by one. On any other wallpaper the same drawing is in chalk.
   It withers under an eraser. Feed one to the mascot and it comes off on his face */
(() => {
  if (!window.FLORA || !window.ACT) return;
  const { frame, wait } = BITS, M = OS.mascot, G = window.MASCOT, SPEED = 260;   // px of line a second
  const TOOL = ['.........kk..', '........kook.', '.......kgkook', '......kYygkok', '.....kYyYOkk.', '....kYyYOk...', '...kYyYOk....', '..kYyYOk.....', '..kBYOk......', '.kBBbk.......', '.kBbk........', 'kkkk.........', 'kk...........'];

  /* ---------- the drawings: lists of strokes in screen px, the ground at y 48 ---------- */
  const line = (...p) => p;
  const oval = (cx, cy, rx, ry, a = 0, b = 360) => Array.from({ length: 19 }, (_, i) => { const t = (a + (b - a) * i / 18) * Math.PI / 180; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; });
  const hatch = (x, y, n, dx, len) => Array.from({ length: n }, (_, i) => line([x + i * dx, y], [x + i * dx - len, y + len]));
  const guide = p => ({ p, guide: true }), ink = p => ({ p });
  const ground = [ink(line([7, 49], [13, 46], [20, 45], [29, 45], [36, 47], [42, 49])), ...hatch(18, 49, 5, 5, 5).map(ink)].map(s => ({ ...s, ground: true }));
  const stem = [ink(line([23, 45], [22, 38], [23, 30], [24, 25])), ink(line([26, 45], [25, 38], [26, 30], [26, 25]))];
  const leaves = y => [
    ink(line([22, y + 12], [17, y + 5], [10, y + 2], [4, y + 4], [9, y + 10], [15, y + 13], [22, y + 13])), ink(line([22, y + 12], [14, y + 8], [8, y + 5])),
    ink(line([26, y + 7], [30, y + 1], [37, y - 2], [44, y - 1], [40, y + 5], [33, y + 8], [26, y + 8])), ink(line([26, y + 7], [34, y + 3], [40, y + 1])),
  ];
  const petals = Array.from({ length: 6 }, (_, i) => { const a = (i * 60 - 90) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (r, w) => [24 + c * r - s * w, 14 + s * r + c * w]; return ink([at(4, -2), at(8, -4.5), at(12, -3.5), at(13.4, 0), at(12, 3.5), at(8, 4.5), at(4, 2)]); });
  const SHAPE = {
    seed: [guide(line([3, 48], [45, 48])), guide(line([24, 22], [24, 56])), guide(oval(24, 37, 11, 13)), ...ground, ink(oval(24, 38, 8, 9, 130, 410)), ink(line([20, 33], [19, 36], [19, 39])), ...hatch(31, 34, 3, 0, 4).map((s, i) => ink(s.map(([x, y]) => [x, y + i * 4])))],
    sprout: [...ground, guide(line([24, 14], [24, 56])), guide(oval(13, 31, 11, 7)), guide(oval(36, 25, 11, 7)), ...stem, ...leaves(22)],
    bloom: [...ground, ...stem, ...leaves(27), guide(oval(24, 14, 14, 13.5)), guide(line([7, 14], [41, 14])), guide(line([24, 0], [24, 28])), ...petals, ink(oval(24, 14, 4, 4)), ink(line([22, 13], [26, 13], [22, 15], [26, 16]))],
  };
  const PRE = { seed: 0, sprout: ground.length, bloom: ground.length + stem.length };   // already on the paper
  const len = s => s.p.reduce((n, b, i) => i ? n + Math.hypot(b[0] - s.p[i - 1][0], b[1] - s.p[i - 1][1]) : 0, 0);
  const total = st => SHAPE[st].reduce((n, s, i) => i < PRE[st] ? n : n + len(s), 0);

  /* at: px of new line so far. rub: 0 to 1, how much the eraser has taken. Gives the point of the pencil */
  function sketch(e, st, at, rub, pulled) {
    const x = e.x, chalk = OS.wall.key !== 'paper', dark = chalk ? '#F2F6EE' : '#3A3D49', light = chalk ? '#8CC3BC' : '#8FA0C0';
    let tip = null, h = 7;
    const rnd = () => (h = (h * 16807) % 2147483647) / 2147483647;
    x.clearRect(0, 0, 48, 66);
    SHAPE[st].forEach((s, i) => {
      if (pulled && s.ground) return;
      let left = i < PRE[st] ? 1e9 : at;
      if (i >= PRE[st]) at -= len(s);
      for (let j = 1; j < s.p.length && left > 0; j++) {
        const [ax, ay] = s.p[j - 1], [bx, by] = s.p[j], L = Math.hypot(bx - ax, by - ay);
        for (let d = 0; d < Math.min(L, left); d += .8) {
          const px = Math.round(ax + (bx - ax) * d / L), py = Math.round(ay + (by - ay) * d / L), g = rnd(), r = rnd();
          if (i >= PRE[st]) tip = [px, py];
          if (r < rub) continue;
          if (s.guide) { if (g < .62) { x.fillStyle = light; x.fillRect(px, py, 1, 1); } continue; }
          x.fillStyle = dark;
          x.fillRect(px, py, g < .34 ? 2 : 1, g > .8 ? 2 : 1);
        }
        left -= L;
      }
    });
    if (rub) { x.fillStyle = light; for (let i = 0; i < 46 * rub; i++) x.fillRect(Math.round(4 + rnd() * 34), Math.round(10 + rnd() * 40), 3 + rnd() * 6, 1); }   // what an eraser leaves
    return tip;
  }

  FLORA.kind('pencil', {
    w: 16, h: 22, gr: 16, k: 1, keep: ['done'],
    draw(e) {
      const p = e.p;
      if (e.st === 'wither' || e.st === 'crumble') { sketch(e, p.shape || 'seed', 1e9, e.st === 'wither' ? .2 + e.fr * .15 : .55 + e.fr * .1, false); return; }
      if (!SHAPE[e.st]) return false;
      p.shape = e.st;
      if (e.pulled || OS.reduce || p.done === e.st) { p.done = e.st; sketch(e, e.st, 1e9, 0, e.pulled); return; }
      if (p.sketching !== e.st) stroke(p, e).catch(console.error);
    },
  });

  async function stroke(p, e) {
    const st = p.sketching = e.st, all = total(st), t0 = performance.now(), fast = st === 'seed' ? 1.5 : 1.8;
    const pen = new BITS.Sprite(OS.desk, { f: TOOL }, { o: '#F29B9B', g: '#B9BEC8', O: '#C77F0E' }, { f: 'f', k: 2, z: 5, x: -99, y: -99 });
    const on = () => p.sketching === st && p.done !== st && p.st === st && !p.pulled && OS.plants.all.has(p);
    while (on()) {
      const at = (performance.now() - t0) / 1000 * SPEED * fast, tip = sketch(e, st, at, 0, false);
      if (at >= all) { p.done = st; break; }
      if (tip) { const l = parseFloat(p.el.style.left), t = parseFloat(p.el.style.top); pen.set({ x: l + tip[0] + 12, y: t + tip[1] + 2 }); }
      await wait(34);
      await frame();
    }
    if (p.sketching === st) p.sketching = '';
    // up off the paper
    for (let i = 0; i < 4; i++) { pen.set({ x: pen.x + 5, y: pen.y - 7 }); await wait(45); }
    pen.remove();
  }

  FLORA.on('fall', 10, ({ p }) => {
    if (OS.wall.key !== 'paper') return;
    FINDS.found('pencil');
    FLORA.set(p, 'pencil');
    p.el.classList.add('act');
    return true;
  });
  // a seed that came another way
  OS.on('plant:add', ({ p }) => { if (OS.wall.key === 'paper' && !p.skin) FLORA.set(p, 'pencil'); });
  OS.on('wall', () => { for (const p of OS.plants.all) if (p.skin === 'pencil') { p.done = p.st; FLORA.redraw(p); } });

  /* ---------- on his face ---------- */
  Object.assign(G.MB, { 8: '#34363F', 9: '#7A4148' });
  const SMUDGE = ['89.............', '.89.........98.', '..8........989.', '...............', '....98898889...', '...8898889888..', '..98..9..8..89.', '..8..........9.'];
  let on = null;
  OS.on('plant:eat', async ({ p, kind }) => {
    if (p.skin !== 'pencil' || (kind !== 'bloom' && kind !== 'sprout')) return;
    if (on) on.remove();
    await wait(OS.reduce ? 60 : 380);
    if (M.hidden) return;
    const s = on = ACT.thing(SMUDGE, {}).ride(0, 22);
    FINDS.found('graphite');
    await wait(OS.reduce ? 2600 : 5200);
    if (!s.alive) return;
    if (OS.reduce || !await ACT.until(() => !s.alive || ACT.free(), 20000) || !s.alive) { s.remove(); return; }
    // he notices, and rubs it off
    ACT.scene(async a => {
      await a.steps([[{ face: 'huh', dir: [0, 1] }, 420], [{ dir: [0, 0], face: 'worry' }, 320]]);
      for (let i = 0; i < 6; i++) { a.pose({ lv: 'S1', face: 'strain', lean: i % 2 ? 2 : -2, fx: M.dust(i % 3) }); if (i === 3) s.remove(); await a.wait(75); }
      await a.steps([[{ lv: 'T1', face: 'relief' }, 500]]);
    }, () => s.remove());
  });
})();
