/* What the garden discoveries share: window.FLORA. Plants that are drawn in their own way (a kind), and one order of answer when several modules
   have something to say about the same new seed or the same heap. Loaded before the modules that use it (alphabetical order). */
(() => {
  if (!window.BITS || !window.FINDS) return;
  const P = OS.plants, kinds = {}, of = new WeakMap(), PX = P.PX;
  const LAST = { seed: 4, sprout: 3, bloom: 2, glow: 3, heap: 0, house: 3 };

  /* ---------- kinds ---------- */
  /* draw(e): e is the plant:draw event with p (the plant), x (its context) and base(col), which draws the ordinary plant to work from. Return false to leave the plant ordinary.
     w, h: its canvas in art px, gr: the ground line in it (default 16, 22, 16). keep: names of its own properties the garden must save */
  let raw = false;
  const base = (e, col) => { raw = true; try { P.draw(e.cv, e.st, e.fr, col || e.col, e.pulled, e.kind); } finally { raw = false; } };
  OS.on('plant:draw', e => {
    const p = !raw && of.get(e.cv);
    return p ? kinds[p.skin].draw({ ...e, p, x: e.cv.getContext('2d'), base: col => base(e, col) }) !== false : undefined;
  });
  const redraw = p => { if (p.st in LAST) P.draw(p.el, p.st, LAST[p.st], p.col, !!p.pulled); };
  /* p is this kind from now on */
  function set(p, name, own) {
    const K = kinds[name];
    if (!K) return p;
    p.skin = name;
    Object.assign(p, own);
    of.set(p.el, p);
    if (K.w) {
      const k = K.k || PX;   // screen px per px of its canvas; w, h and gr are in plant px all the same
      p.el.width = K.w * PX / k; p.el.height = K.h * PX / k;
      p.el.style.width = K.w * PX + 'px'; p.el.style.height = K.h * PX + 'px';
      p.pw = K.w; p.gr = K.gr;
      P.place(p);
    }
    if (K.init) K.init(p);
    redraw(p);
    return p;
  }
  /* the ordinary plant in other colours: { '#from': '#to' } */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function recolour(cv, map) {
    const c = cv.getContext('2d'), im = c.getImageData(0, 0, cv.width, cv.height), d = im.data, to = new Map(Object.entries(map).map(([a, b]) => { const [r, g, l] = rgb(a); return [r << 16 | g << 8 | l, rgb(b)]; }));
    for (let i = 0; i < d.length; i += 4) { const t = d[i + 3] && to.get(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); if (t) { d[i] = t[0]; d[i + 1] = t[1]; d[i + 2] = t[2]; } }
    c.putImageData(im, 0, 0);
  }

  /* ---------- whose turn it is: the first that returns true has it ---------- */
  const lists = { fall: [], sow: [] };
  const first = (n, e) => lists[n].some(([, fn]) => fn(e) === true);
  const on = (n, order, fn) => { lists[n].push([order, fn]); lists[n].sort((a, b) => a[0] - b[0]); };
  /* fall: only a seed the visitor has just planted by hand. One that flew in from somewhere has landed already */
  let byHand = false, landed = false;
  OS.on('desk:click', () => { byHand = true; setTimeout(() => { byHand = false; }, 0); });
  OS.on('plant:fall', e => {
    if (landed) { P.draw(e.p.el, 'seed', 4, e.p.col); e.p.el.classList.add('act'); return true; }
    return byHand ? first('fall', e) : undefined;
  });
  OS.on('heap:sow', e => first('sow', e));
  /* a seed that is already on the ground */
  const land = (x, y) => { landed = true; try { return P.add(x, y); } finally { landed = false; } };

  /* bare desktop here: no window, icon, name card, bar or mascot in the box around it. under: a window may be over it */
  function bare(x, y, { w = 24, up = 50, dn = 6, under } = {}) {
    const D = OS.desk.getBoundingClientRect();
    if (x < w || x > D.width - w || y - up < 0 || y + dn > D.height) return false;
    return ![...document.querySelectorAll(`.icon,.phid,#strip,#buddy${under ? '' : ',.win'}`)].some(e => { const r = e.getBoundingClientRect(); return r.width && x + w > r.left - D.left && x - w < r.right - D.left && y + dn > r.top - D.top && y - up < r.bottom - D.top; });
  }
  /* where a flower's middle is, in desktop px */
  const head = p => ({ x: p.x, y: p.y - (p.st === 'glow' ? 22 * PX : p.skin === 'grown' ? 21 * PX : 11 * PX) });
  const open = () => [...P.all].filter(p => (p.st === 'bloom' || p.st === 'glow') && !p.pulled);
  const sym = half => half.map(r => r + [...r.slice(0, -1)].reverse().join(''));   // the left half with the middle column: the whole

  /* ---------- a visitor on wings: the moon's moth and the bee ---------- */
  const { wait, frame } = BITS;
  /* a: a Sprite. to(): where it goes now (a flower can be moved). flap: its frames. Comes in on a curve, slowing down */
  async function fly(a, to, { flap, speed = 230, arc = 46, bob = 7, ok = () => true } = {}) {
    const x0 = a.x, y0 = a.y, e0 = to();
    if (!e0) return false;
    const T = Math.max(420, Math.hypot(e0.x - x0, e0.y - y0) / speed * 1000), t0 = performance.now();
    let last = e0;
    for (let q = 0; q < 1;) {
      if (!a.alive) return false;
      const t = Math.max(0, await frame() - t0);
      q = Math.min(1, t / T);
      const e = ok() && to() || last, k = 1 - (1 - q) ** 1.7;
      last = e;
      const nx = x0 + (e.x - x0) * k, ny = y0 + (e.y - y0) * k - Math.sin(k * Math.PI) * arc + Math.sin(t / 95) * bob * (1 - k);
      a.set({ x: nx, y: ny, f: flap[Math.floor(t / 60) % flap.length], flip: e.x < x0, look: [e.x < x0 ? -1 : 1, 0] });
    }
    return ok();
  }
  async function glint(x, y, props) { const s = new BITS.Sprite(OS.desk, {}, null, { f: 'spark0', k: 2, x, y, z: 5, ...props }); await s.steps([['spark0', 90], ['spark1', 100], ['spark0', 80]].map(([f, ms]) => [{ f }, ms])); s.remove(); }
  /* on a flower: it dips, and there is pollen */
  async function sip(a, p, { flap, rest, happy = true }) {
    const h = head(p), nod = q => { p.el.style.transform = q ? `translateY(${q}px)` : ''; };
    a.set({ f: rest, q: 1, y: h.y, look: [0, 1] }); nod(3); await wait(90);
    a.set({ q: 0 }); nod(0); await wait(110);
    for (let i = 0; i < 3; i++) { a.set({ q: 1, eye: happy ? 'happy' : 'shut' }); nod(3); if (i === 1) glint(h.x + 15, h.y - 12); await wait(130); a.set({ q: 0 }); nod(0); await wait(120); }
    a.set({ eye: '', f: flap[0] }); await wait(80);
  }

  window.FLORA = { kinds, kind: (name, K) => { kinds[name] = K; }, set, redraw, recolour, on, land, bare, head, open, sym, fly, sip, glint };
})();
