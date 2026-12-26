/* Everybody the visitor has met on the case studies, for the three things that show them together: the garden bed, the procession and the family portrait.
   window.CAST knows whose creature is whose page, how each one stands and how each one walks, and draws them from the art in discover/critters/ (fetched
   only for those already met). It also waits for a good moment: CAST.soon(test, fn) runs fn once nothing else is going on. Loaded before the modules that use it. */
(() => {
  if (!window.OS || !window.CRITTERS || !window.FINDS) return;

  /* id: [page, how it stands, how it walks]. A piece is [frame, dx, up, props]: its middle, how far its feet are off the ground, and sprite props
     (discover/README.md). Walking: i counts steps of about 50 ms; wide is the room it takes in a line. In the order of the Work window */
  const hop = (i, n, h) => { const k = (i % n) / n; return k > .8 ? 0 : Math.round(4 * h * (k / .8) * (1 - k / .8)); };
  const bob = i => i % 2, sq = (i, n) => { const k = i % n; return k === 0 ? 1 : k < n - 1 ? -1 : 0; };
  const WHO = {
    rattle: ['pistol-whip', [['pod', 0, 0]],
      i => [['pod', 0, hop(i, 8, 9), { q: sq(i, 8), lean: i % 16 < 8 ? 2 : -2, eye: 'happy', mouth: 'smile' }], ...(i % 16 < 7 ? [['note', -13 - (i % 16 >> 1), 14 + i % 16]] : [])], 24],
    nod: ['journey-to-foundation', [['seed', 0, 0]],
      i => { const w = Math.sin(i / 5); return [[w > .4 ? 'left' : 'right', 0, 7 + Math.round(4 * w), { eye: 'happy', mouth: 'smile' }]]; }, 24],
    breath: ['flourish', [['bean', 0, 0], ['shroomB', 16, 0, { z: 1 }]], i => [[i % 4 < 2 ? 'stepL' : 'stepR', 0, bob(i >> 1), { mouth: 'smile' }]], 22],
    near: ['proximity', [['back', 0, 10, { z: -2 }], ['kernel', 0, 9, { z: -1 }], ['can', 0, 0]],
      i => [['kernel', 0, hop(i, 6, 6), { q: sq(i, 6), look: [1, 0], mouth: 'smile' }]], 22],
    peas: ['horizon-worlds', [['a', -8, 0], ['b', 8, 0]],
      i => [['aW' + (1 + (i >> 1) % 2), -8, bob(i >> 1), { mouth: 'smile' }], [i % 40 > 26 ? 'bW' + (1 + (i >> 1) % 2) : 'bW' + (3 + (i >> 1) % 2), 8, bob(i >> 1), { look: [i % 40 > 26 ? -1 : 1, 0], mouth: 'smile' }]], 36],
    halves: ['marvel-dimension-of-heroes', [['leaf', 1, 18, { z: -1 }], ['whole', 0, 0]],
      i => [['leaf', 1, 18 + bob(i >> 1), { z: -1 }], [(i >> 1) % 2 ? 'walkL' : 'walkR', 0, bob(i >> 1), { mouth: 'smile' }]], 27],
    muddle: ['form', [['whole', 0, 0]], i => [[(i >> 1) % 2 ? 'walkL' : 'walkR', 0, bob(i >> 1), { mouth: 'smile' }]], 22],
    sofa: ['petras-planet', [['acorn', -7, 0], ['box', 13, 0, { z: 1 }]],
      i => [[(i >> 1) % 2 ? 'acornL' : 'acornR', 0, bob(i >> 1), { mouth: 'smile' }], ['box', (i >> 1) % 2 ? 1 : 0, 17 - bob(i >> 1), { z: 1 }]], 27],
    waves: ['citizen-grim', [['gourd', 0, 0]], i => [['gourd', 0, hop(i, 7, 6), { q: sq(i, 7), mouth: 'grin' }]], 22],
    crowd: ['whore-of-the-orient', [['seed', -13, 0, { eye: 'shut' }], ['up', 0, 0], ['seed', 13, 0, { eye: 'shut' }]],
      i => [0, 1, 2].map(n => [(i + n) % 4 < 2 ? 'upA' : 'upB', 15 - n * 15 - (n === 2 ? 5 : 0), bob((i + n) >> 1), n === 2 ? { eye: 'wide', mouth: 'o' } : {}]), 54],
    cover: ['resident-evil-orc', [['thistle', 0, 7, { z: -1 }], ['crate', 0, 0]],
      i => { const up = i % 34 > 24 ? 8 : 0; return [['thistle', 0, up, { z: -1, look: [1, 0], q: up ? 0 : 1 }], [(i >> 1) % 2 ? 'crateA' : 'crateB', 0, 1 + bob(i >> 1)]]; }, 30],
    'maple-key': ['star-wars-battlefront', [['right', 0, 0]],
      i => [[i % 2 ? 'spinB' : 'spinA', 0, 8 + Math.round(4 * Math.sin(i / 6)), { flip: i % 4 > 1, eye: 'happy', mouth: 'smile' }]], 30],
    'off-the-map': ['socom-fireteam-bravo-3', [['seed', 0, 0], ['pencil', 12, 5, { z: 1 }]],
      i => [...[0, 1, 2, 3, 4].map(n => ['dash', -14 - n * 6 - i % 2 * 3, -1, { z: -1 }]), [(i >> 1) % 2 ? 'stepA' : 'stepB', 0, bob(i >> 1), { mouth: 'smile' }], ['pencil', 14, -1 + bob(i), { z: 1 }]], 46],
    tunnels: ['socom-confrontation', [['truffle', 0, 0]],
      i => { const n = i % 44, out = n < 5 ? n * 5 - 22 : n < 24 ? 0 : n < 29 ? -(n - 23) * 5 : -30; return [['bump' + (i % 2 ? 'A' : 'B'), out > -20 ? 3 : 0, -1, { z: 1 }], ...(out > -22 ? [['truffle', 0, out, { mouth: 'smile', eye: out ? '' : 'happy', cut: true }]] : [])]; }, 26],
    'on-my-mark': ['socom-tactical-strike', [['seed', -14, 0], ['seed', 0, 0], ['seed', 14, 0]],
      i => [0, 1, 2, 3].map(n => [i % 4 < 2 ? 'runA' : 'runB', 24 - n * 16, bob(i >> 1), { look: [1, 0] }]), 66],
    token: ['bully', [['burr', 0, 0], ['gold', 0, 12, { z: 1 }]],
      i => [['burr', 0, hop(i, 6, 5), { q: sq(i, 6), look: [0, -1] }], ['gold', 0, 13 + hop(i + 5, 6, 11), { z: 1 }]], 20],
    'real-bug': ['max-payne-2', [['beetle', 0, 0], ['tag', 7, 9, { z: 1 }]],
      i => [[(i >> 1) % 2 ? 'walkA' : 'walkB', 0, bob(i >> 1), { mouth: 'smile' }], ['tag', 7, 9 + bob(i >> 1), { z: 1, lean: i % 8 < 4 ? 1 : 0 }]], 32],
  };
  const IDS = Object.keys(WHO), PRE = 'critter:';
  const def = id => CRITTERS.defs.find(d => d.id === id);
  /* who has been met, in the order they were, and, once load() is done, who can be drawn */
  const met = () => FINDS.list(PRE).map(f => f.slice(PRE.length)).filter(id => WHO[id]);
  const load = (ids = met()) => Promise.all(ids.map(id => CRITTERS.load(WHO[id][0]))).then(() => ids.filter(def));

  /* pieces of one creature on a canvas, 1 art px = 1 canvas px. x: its middle, y: the ground. pal changes a colour on the way (the portrait's old ink) */
  function paint(c, id, pieces, x, y, tint) {
    const d = def(id), pal = d.palette || (d.palette = { ...CRITTERS.PAL, ...d.pal });
    [...pieces].map((p, i) => [p, (p[3] && p[3].z) || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).forEach(([[f, dx, up, props]]) => {
      const g = CRITTERS.gridOf(d.art, { f, q: 0, eye: '', mouth: '', ...props }, (props && props.look) || [0, 0]), x0 = Math.round(x + dx) - (g[0].length >> 1), y0 = Math.round(y - up) - g.length;
      g.forEach((r, j) => { if (props && props.cut && y0 + j >= y) return; r.forEach((ch, i) => { if (ch !== '.') { const col = pal[ch] || '#F0F'; c.fillStyle = tint ? tint(col) : col; c.fillRect(x0 + i, y0 + j, 1, 1); } }); });
    });
  }
  /* the room they take: art px left and right of the middle, and up */
  function size(id, pieces) {
    const d = def(id), b = { l: 0, r: 0, h: 0 };
    pieces.forEach(([f, dx, up, props]) => { const F = d.art[f], rows = Array.isArray(F) ? F : F.rows, w = rows[0].length, k = ((props && props.lean) || 0); b.l = Math.max(b.l, (w >> 1) - dx + Math.abs(k)); b.r = Math.max(b.r, w - (w >> 1) + dx); b.h = Math.max(b.h, rows.length + up); });
    return b;
  }

  /* ---------- a good moment: the desktop is on screen, nothing has it, and it has been so for a second ---------- */
  const queue = [];
  let timer = 0, calm = 0, tries = 0, playing = false, over = false;
  // and not in the middle of something: a button held down (an icon, a plant, a lasso), the mascot at it, or a find a moment ago
  let press = false, found = -1e9;
  addEventListener('pointerdown', () => { press = true; }, true);
  ['pointerup', 'pointercancel', 'blur'].forEach(t => addEventListener(t, () => { press = false; }, true));
  FINDS.on(() => { found = performance.now(); });
  const quiet = () => !(OS.busy || press || OS.mascot.busy || performance.now() - found < 4000 || document.hidden || OS.mascot.carry || document.querySelector('.win.dragging'));
  async function look() {
    if (playing) return;
    const next = quiet() && queue.find(q => q.test());
    if (!next) { calm = 0; if (++tries > 30) rest(); return; }   // not for now: look again after the visitor has done something
    if (++calm < 3) return;
    calm = tries = 0;
    playing = true;
    queue.splice(queue.indexOf(next), 1);
    try { await next.fn(); } catch (e) { console.error(e); }
    playing = false;
    if (!queue.length) rest();
  }
  function rest() { clearInterval(timer); timer = 0; }
  function wake() { tries = 0; if (!timer && queue.length && !over) timer = setInterval(look, 400); }
  ['pointerup', 'keyup', 'visibilitychange'].forEach(t => document.addEventListener(t, wake, true));
  ['boot:end', 'mascot:show'].forEach(n => OS.on(n, wake));
  OS.on('quit', () => { over = true; queue.length = 0; rest(); });
  /* test: is it a good moment for this one too? key: the same thing never waits twice */
  function soon(key, test, fn) {
    if (over || queue.some(q => q.key === key)) return;
    queue.push({ key, test, fn });
    wake();
  }
  /* how much of a strip of the desktop, y0 to y1 in its px, is not under a window (0 to 1) */
  function open(y0, y1) {
    const D = OS.desk.getBoundingClientRect();
    let hidden = 0;
    for (let x = 5; x < 100; x += 10) if ([.2, .8].some(q => { const e = document.elementFromPoint(D.left + D.width * x / 100, D.top + y0 + (y1 - y0) * q); return e && e.closest('.win'); })) hidden++;
    return 1 - hidden / 10;
  }

  window.CAST = { ids: IDS, met, load, def, paint, size, soon, open, stand: id => WHO[id][1], walk: (id, i) => WHO[id][2](i), wide: id => WHO[id][3] };
})();
