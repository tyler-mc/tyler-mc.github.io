/* Drag away a window that has sat still for a while and there is a pale patch where it stood, with three pill bugs in it. They freeze, curl up and roll off.
   The third is not much of a roller. Once a visit; not on a phone, where windows do not move */
(() => {
  if (!window.BITS) return;
  const STILL = 15000, desk = OS.desk, wall = OS.wall.canvas, { wait } = BITS;
  const bug = feet => ({ rows: [
    '...hTTh.................',
    '..hTnnTh.kkkkk..........',
    '..h..nkkkgSkSSkkkkkk....',
    '....kkgSkgSkgSkFFfffkk..',
    '...kgkgSkgSkgSkFFFFFFfk.',
    '..kggkSSkSSkSSkFFFFFFFk.',
    '..kgSkSSkSSkSSkFFFFFFFFk',
    '.kgSSkSSkSSkSSkFFFFFFFFk',
    '.kSSDkSDkSDkSDkFFFFFFFFk',
    '.kSDDkDDkDDkDDkoFFFFFoVk',
    '..kkkkkkkkkkkkkkFFFFFVk.',
    ...feet,
  ], eyes: [[15, 3], [19, 3]], eye: 's', mouth: [19, 9], skin: 'F', mid: { r: [8, 5], c: [10, 7] } });
  const ball = [
    '....kkkkk....',
    '..kkgggkSkk..',
    '.kgggSkSSSkk.',
    '.kggSkSSSkSk.',
    'kggSkSSSkSSSk',
    'kkkkSSSkSSSDk',
    'kSSSSkkSSSDkk',
    'kSSkkSSSSkkDk',
    'kkkSSSSkkDDDk',
    '.kSSSkkSSDDk.',
    '.kkkkSSSDDkk.',
    '..kkSSDDDkk..',
    '....kkkkk....',
  ];
  const art = { bug: bug(['...kUk.kUk.kUk..kkkkkk..', '...kkk.kkk.kkk..........']), a: bug(['..kUk..kUk..kUk.kkkkkk..', '..kkk..kkk..kkk.........']), b: bug(['....kUkkUk.kUk..kkkkkk..', '....kkkkkk.kkk..........']), ball, peek: { rows: ball, eyes: [[5, 4]], eye: 's' } };
  const COAT = [{ S: '#8C96B8', g: '#C6CEE6', D: '#5C6486' }, { S: '#B39B62', g: '#E0CE98', D: '#7D693A' }, { S: '#A283B4', g: '#D3BEDF', D: '#705282' }];
  const FACE = { F: '#F0DDB6', f: '#FFF3D8', V: '#CBAE7C' };

  /* how long each window has stood in its place. A page that only grows longer has not moved */
  const since = new Map();
  const place = el => el.style.left + ',' + el.style.top + ',' + el.style.width;
  const reset = ({ id, el }) => since.set(id, { t: performance.now(), at: place(el) });
  ['window:open', 'window:restore', 'window:drop'].forEach(n => OS.on(n, reset));
  for (const id of OS.win.order) reset({ id, el: OS.win.all[id].el });
  OS.on('window:min', ({ id }) => since.delete(id));

  let done = false;
  OS.on('window:drag', ({ id, el, x, y }) => {
    const s = since.get(id);
    if (done || !s || s.at !== place(el) || performance.now() - s.t < STILL || OS.phone() || BITS.alone() || el.classList.contains('shaded')) return;
    if (el.dataset.snow) return;   // the snow has this drag; that window gets no more until the bugs have been out (snow.js)
    const old = { x, y, w: el.offsetWidth, h: Math.min(el.offsetHeight, desk.clientHeight - y) };
    const patch = lay(old);
    let was = '', rest = performance.now();
    const watch = () => {
      const held = el.classList.contains('dragging'), dx = parseFloat(el.style.left) - x, dy = parseFloat(el.style.top) - y;
      if (was !== (was = dx + ',' + dy)) rest = performance.now();
      const paused = !held || performance.now() - rest > 140, at = nest(old, dx, dy, paused);
      if (!held && !at) { patch.fade(); return; }
      if (at) { done = true; if (OS.emit('rock:under', { at, el, patch })) return; FINDS.found('rock'); scurry(at, Math.sign(dx) || 1, patch).catch(console.error); return; }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });

  /* the ground it stood on, not yet bleached by the sun: a pale dither with a damp edge */
  function lay(o) {
    const cv = document.createElement('canvas'), w = cv.width = o.w >> 1, h = cv.height = o.h >> 1, c = cv.getContext('2d');
    cv.className = 'bit';
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `width:${w * 2}px;height:${h * 2}px;left:${o.x}px;top:${o.y}px`;
    wall.after(cv);
    const B = OS.art.B8, rough = Array.from({ length: 2 * (w + h) }, () => 0);
    let v = 0;
    for (let i = 0; i < rough.length; i++) { if (i % 5 === 0) v = Math.max(0, Math.min(4, v + Math.round(Math.random() * 2 - 1))); rough[i] = v; }
    const draw = lv => {
      const im = c.createImageData(w, h), d = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const e = Math.min(x - rough[y], w - 1 - x - rough[h + y], y - rough[2 * h + x], h - 1 - y - rough[2 * h + w + x]);
        if (e < 0) continue;
        const b = B[(y & 7) * 8 + (x & 7)], damp = e < 3, k = (y * w + x) * 4;
        if (b >= (damp ? 40 : e < 8 ? 12 : 22) * lv) continue;
        const col = damp ? [0, 58, 60] : [158, 208, 192];
        d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
      }
      c.putImageData(im, 0, 0);
    };
    draw(1);
    return { async fade() { if (!OS.reduce) for (let l = .875; l > 0; l -= .125) { draw(l); await wait(150); } cv.remove(); } };
  }

  /* room for the three of them on ground that has just come to light: the middle of the group, or null */
  function nest(o, dx, dy, paused) {
    const side = Math.abs(dx) * o.h > Math.abs(dy) * o.w, D = desk.getBoundingClientRect(), n = Math.abs(side ? dx : dy);
    if (n < (paused ? 90 : 220)) return null;
    const wide = n >= 220, off = Math.min(n / 2, 150), tries = side ? [.3, .45, .6, .75, .18].map(q => [dx > 0 ? o.x + off : o.x + o.w - off, o.y + o.h * q]) : [.3, .5, .7, .15, .85].map(q => [o.x + o.w * q, dy > 0 ? o.y + off : o.y + o.h - off]);
    const bare = (a, b) => { const e = document.elementFromPoint(D.left + a, D.top + b); return e === desk; };
    const t = tries.find(([a, b]) => (wide ? [[0, 0], [-80, -50], [80, -50], [-80, 50], [80, 50]] : [[0, 0], [-34, -80], [34, -80], [-34, 60], [34, 60]]).every(([p, q]) => bare(a + p, b + q)));
    return t && { x: t[0], y: t[1], crew: wide ? [[-46, -14], [46, 4], [-4, 54]] : [[-4, -44], [6, 10], [-2, 62]] };
  }

  async function scurry(at, away, patch) {
    const D = desk.getBoundingClientRect(), W = D.width, H = D.height, crew = [];
    const add = (i, flip) => { const b = new BITS.Sprite(desk, art, { ...COAT[i], ...FACE }, { f: 'bug', x: at.x + at.crew[i][0], y: at.y + at.crew[i][1], k: 3, flip, z: 2, eye: 'tight', mouth: 'grit' }); crew.push(b); return b; };
    const one = add(0, true), two = add(1, false), three = add(2, true);
    if (OS.reduce) { crew.slice(0, 2).forEach(b => b.set({ f: 'ball', eye: '' })); three.set({ eye: 'wide' }); await wait(2600); crew.forEach(b => b.remove()); patch.fade(); return; }
    // light! Then nobody moves
    await wait(150);
    crew.forEach(b => b.set({ eye: 'wide', mouth: 'o', look: [0, -1] }));
    await wait(420);
    const curl = async b => { b.set({ q: 1, eye: 'tight', mouth: 'flat' }); await wait(60); b.set({ f: 'ball', q: 0, eye: '', y: b.y - 9 }); await wait(50); b.set({ y: b.y + 9 }); await wait(50); b.set({ y: b.y - 3 }); await wait(40); b.set({ y: b.y + 3 }); };
    const roll = async (b, vx, vy) => {
      let v = 2, gone = 0;
      for (let i = 0; b.x > -40 && b.x < W + 40 && b.y > -10 && b.y < H + 40; i++) {
        v = Math.min(14, v + .9); gone += v;
        b.set({ x: b.x + vx * v, y: b.y + vy * v, t: Math.floor(gone / 16) * (vx < 0 ? -1 : 1) });
        await wait(33);
      }
      b.remove();
    };
    const ends = [];
    ends.push((async () => { await curl(one); await wait(90); await roll(one, -1, -.12); })());
    await wait(110);
    ends.push((async () => { await curl(two); await wait(120); await roll(two, .94, .34); })());
    await wait(130);
    await curl(three);
    // it rocks, but there is no slope
    for (const [t, dx] of [[1, 9], [0, -9], [-1, -9], [0, 9], [1, 6], [0, -6]]) { three.set({ t, x: three.x + dx }); await wait(85); }
    await wait(170);
    three.set({ f: 'peek', look: [-1, 0] }); await wait(230);
    three.set({ look: [1, 0] }); await wait(230);
    three.set({ look: [0, -1] }); await wait(330);
    // on foot, then
    const d = at.x < W / 2 ? -1 : 1;
    three.set({ f: 'bug', q: 1, eye: 'wide', flip: d < 0, look: [d, 0] }); await wait(80);
    BITS.fx(desk, 'sweat', three.x - d * 9, three.y - 38, { z: 2, k: 3 });
    three.set({ q: 0, eye: 'tight', mouth: 'grit' });
    patch.fade();
    for (let i = 0; three.x > -40 && three.x < W + 40; i++) { three.set({ f: i % 2 ? 'a' : 'b', x: three.x + d * Math.min(15, 5 + i * 1.5) }); await wait(45); }
    three.remove();
    await Promise.all(ends);
  }
})();
