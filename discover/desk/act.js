/* The mascot as an actor, for the modules in this folder: window.ACT. It moves him, poses him, and puts small sprites beside or on top of him.
   Whatever the visitor does wins: a click, a drag, a window opening or a seed to eat ends a scene at once. Loaded first (alphabetical order). */
(() => {
  if (!window.OS || !window.MASCOT || !window.CRITTERS) return;
  const M = OS.mascot, B = M.look, G = window.MASCOT, el = M.el, desk = OS.desk;
  const STOP = { stop: true }, wait = OS.wait;
  const px = () => el.offsetWidth / M.CELL_W || (OS.phone() ? 2 : 3);   // screen px per art px
  const deskAt = () => desk.getBoundingClientRect();
  const nextFrame = () => new Promise(requestAnimationFrame);

  /* ---------- where he stands, in desktop px ---------- */
  const floor = () => desk.clientHeight - 8 - (G.H - G.SOLE) * px();
  /* the first thing under a point: {y, host, kind, x0}, or the floor */
  function ground(x, y) {
    const f = floor(), l = M.ledges(x, y)[0];
    return l && l.y < f ? l : { y: f, host: null };
  }
  function where() {
    const L = M.perch && M.ledge(M.perch), dw = desk.clientWidth;
    const m = 14 * px();   // an end that is at the side of the screen is a wall, not an edge
    if (L) { const a = L.x0 < m, b = L.x0 + L.w > dw - m; return { x: L.x0 + M.perch.dx, y: L.y, lo: a ? m : L.x0, hi: b ? dw - m : L.x0 + L.w, host: M.perch.host, wall: [a, b] }; }
    const r = el.getBoundingClientRect(), d = deskAt();
    return { x: r.left - d.left + r.width / 2, y: r.top - d.top + M.feet(), lo: m, hi: dw - m, host: null, wall: [true, true] };
  }
  function place(x, y) {
    if (y == null && M.perch) { const L = M.ledge(M.perch); if (L) M.perch.dx = x - L.x0; }
    if (y != null) el.style.top = Math.round(y - M.feet()) + 'px';
    el.style.left = Math.round(x - el.offsetWidth / 2) + 'px';
  }
  /* his corner is set from the right and bottom until he first moves */
  function pin() { const w = where(); el.style.right = el.style.bottom = 'auto'; place(w.x, w.y); return w; }

  /* the top of his head as it is drawn now (over whatever he wears), in art px of his cell */
  const LEVEL = { idle: 'rest', breath: 'breath', squash: 'S3', stretch: 'T2', land: 'S1', squash2: 'S1' };
  function tip() {
    let t;
    if (B.pose) { const [n, i] = String(B.pose).split(':'), F = G.ANIMS[n] && G.ANIMS[n].frames[i | 0]; t = F && F.tip || [G.CX, 32]; }
    else if (B.lv || !(B.hop > 0)) { const L = G.BODY[B.lv || LEVEL[B.f] || 'rest'] || G.BODY.rest; t = [L.tip[0] + (B.lean | 0), L.tip[1]]; }
    else t = [G.BODY.T3.tip[0], G.BODY.T3.tip[1] - 6];
    const hat = G.HATS[B.hat], x = t[0] + 1.5 + (B.dx | 0);
    return [B.flip ? M.CELL_W - x : x, t[1] - (hat ? hat.ay : 0)];
  }
  function head() { const [x, y] = tip(), r = el.getBoundingClientRect(), d = deskAt(), k = px(); return { x: r.left - d.left + x * k, y: r.top - d.top + y * k }; }

  /* he can take part: on screen, not in someone's hand, and nothing else has the screen */
  const free = () => !(OS.busy || M.busy || M.trapped || document.hidden);
  /* he is not under a window */
  function seen() {
    if (M.hidden) return false;
    const r = el.getBoundingClientRect();
    return [[.5, .72], [.3, .8], [.7, .8], [.5, .5]].every(([a, b]) => { const n = document.elementFromPoint(r.left + r.width * a, r.top + r.height * b); return n && el.contains(n); });
  }
  async function until(test, ms = 20000) { for (const t0 = performance.now(); !test();) { if (performance.now() - t0 > ms) return false; await wait(60); } return true; }

  /* ---------- a scene: he is posed step by step until it ends or something takes over ---------- */
  /* fn(s) gets: pose(look), wait(ms), steps([[look, ms], ...]), frame(). Looks start from his rest. after(done) runs once at the end; done is false when it was cut short */
  let now = null;
  function scene(fn, after) {
    if (now) now.cut();
    const s = {
      on: true,
      cut() { if (!s.on) return; s.on = false; now = null; M.canvas.style.transform = ''; if (after) after(false); },
      pose(look) { if (!s.on) throw STOP; Object.assign(B, M.RESET, look); M.render(); },
      async wait(ms) { await wait(ms); if (!s.on) throw STOP; },
      async steps(list) { for (const [look, ms] of list) { s.pose(look); await s.wait(ms); } },
      async frame() { const t = await nextFrame(); if (!s.on) throw STOP; return t; },
      /* the drawing moves, he does not: a jump on the spot */
      lift(x, y) { const k = px(); M.canvas.style.transform = x || y ? `translate(${Math.round(x) * k}px,${Math.round(-y) * k}px)` : ''; },
    };
    now = s;
    M.act(s.cut);
    s.done = (async () => {
      try { await fn(s); } catch (e) { if (e !== STOP) { console.error(e); s.cut(); M.act(null); M.play([[M.RESET, 0]]); } }
      if (!s.on) return false;
      s.on = false; now = null;
      M.canvas.style.transform = '';
      Object.assign(B, M.RESET);
      M.act(null);
      M.render();
      if (after) after(true);
      return true;
    })();
    return s;
  }

  /* ---------- walking ---------- */
  const SPEED = 78, STRIDE = G.WALK_STRIDE_PX;   // art px a second; art px a look
  /* on foot to x (or on and on, x = ±Infinity) until stop() says so, always finishing the step. Ends 'there', 'stop', 'edge' (of a window) or 'wall' */
  async function walk(s, x, stop) {
    pin();
    let W = where(), at = W.x - W.lo, gone = 0, last = performance.now(), look = -1;
    const d = x < W.x ? -1 : 1, off = x - W.lo;
    for (;;) {
      const t = await s.frame(), k = px(), step = Math.min(.05, (t - last) / 1000) * SPEED;
      last = t;
      W = where();
      gone += step; at += d * step * k;
      const end = d > 0 ? W.hi - W.lo : 0, wall = W.wall[d > 0 ? 1 : 0], lip = wall ? 0 : 3 * k;
      const i = Math.floor(gone / STRIDE);
      if ((off - at) * d <= 0) { place(W.lo + off); return 'there'; }
      if ((end - at) * d <= lip) { place(W.lo + end - d * lip); return wall ? 'wall' : 'edge'; }
      if (!W.host && strip(W.lo + at, d, W.y)) return 'step';
      if (i !== look) {
        if (i && i % 4 === 0 && stop && stop()) return 'stop';
        look = i;
        s.pose({ ...G.WALK_LOOKS[i & 7], flip: d < 0 ? 1 : 0, dir: [d, 0] });
      }
      place(W.lo + Math.round(at / k) * k);
    }
  }
  /* the bar at the bottom of the screen is a step up from the floor */
  function strip(x, d, y) {
    const r = document.getElementById('strip').getBoundingClientRect(), D = deskAt(), k = px();
    if (!r.width || r.top - D.top >= y) return null;
    const l = r.left - D.left, e = l + r.width;
    return x + d * 9 * k > l && x + d * 9 * k < e ? { host: 'strip', kind: 'strip', dx: Math.max(6 * k, Math.min(r.width - 6 * k, x + d * 22 * k - l)), x0: l, y: r.top - D.top } : null;
  }
  /* a jump to another place to stand; on: the perch he lands on, or null for the floor */
  async function jump(s, x, y, on, h = 14) {
    const W = pin(), k = px(), d = Math.sign(x - W.x), flip = d < 0 ? 1 : 0, look = { flip, dir: [d, 0] };
    M.perch = null;
    await s.steps([[{ ...look, lv: 'S2', ft: 'together', arms: [190, 350] }, 80]]);
    const top = Math.min(W.y, y) - h * k, up = Math.sqrt(W.y - top), dn = Math.sqrt(y - top), ms = Math.max(240, 24 * (up + dn)), kp = up / (up + dn), t0 = performance.now();
    for (let q = 0; q < 1;) {
      const t = await s.frame();
      q = Math.min(1, (t - t0) / ms);
      s.pose({ ...look, air: 1, ...(q < kp ? { lv: 'T2', ft: 'tuck', arms: [150, 30] } : { lv: 'T1', ft: 'spread', arms: [150, 30] }) });
      place(W.x + (x - W.x) * q, q < kp ? W.y + (top - W.y) * (1 - (1 - q / kp) ** 2) : top + (y - top) * ((q - kp) / (1 - kp)) ** 2);
    }
    place(x, y);
    if (on) M.perch = { host: on.host, kind: on.kind, dx: on.dx };
    await s.steps([[{ ...look, lv: 'S2', ft: 'splay', fx: M.dust(0, 1) }, 60], [{ ...look, lv: 'S1', fx: M.dust(1, 1) }, 60]]);
  }
  /* off the end of what he stands on: he drops to whatever is below. The scene is over */
  async function stepOff(s, d) {
    const W = where(), k = px(), x = d > 0 ? W.hi : W.lo;
    s.pose({ lv: 'rest', ft: 'walkA', flip: d < 0 ? 1 : 0, dir: [d, 1], arms: [150, 30], air: 1 });
    pin(); M.perch = null;
    place(x + d * 7 * k, W.y);
    await s.wait(90);
    M.drop();   // it poses him itself, so the scene ends here
    s.cut();
    M.act(null);
  }

  /* ---------- small sprites ---------- */
  function paint(cv, g, pal) {
    cv.width = g[0].length; cv.height = g.length;
    const c = cv.getContext('2d');
    g.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { c.fillStyle = pal[r[x]] || '#F0F'; c.fillRect(x, y, 1, 1); } });
  }
  const turn = g => g[0].length ? Array.from({ length: g[0].length }, (_, y) => Array.from({ length: g.length }, (_, x) => g[g.length - 1 - x][y])) : g;   // a quarter turn, clockwise
  function canvas(cls) {
    const cv = document.createElement('canvas');
    cv.className = 'act' + (cls ? ' ' + cls : '');
    cv.setAttribute('aria-hidden', 'true');
    desk.appendChild(cv);
    return cv;
  }
  /* a character from the creature engine's art (rows, eyes, mouth: discover/README.md). x, y: the middle of its feet, in desktop px. on: true = it stands on his head */
  class Actor {
    constructor(art, pal, props) {
      this.art = art; this.pal = Object.assign({}, CRITTERS.PAL, pal); this.cv = canvas(); this.alive = true;
      Object.assign(this, { x: 0, y: 0, q: 0, eye: '', mouth: '', look: [0, 0], z: null, on: null }, props);
      this.draw();
    }
    set(p) { Object.assign(this, p); this.draw(); return this; }
    draw() {
      if (!this.alive) return;
      const g = this.rows || CRITTERS.gridOf(this.art, this, this.look), k = px();
      const key = g.map(r => r.join ? r.join('') : r).join('|');
      if (key !== this.key) { this.key = key; paint(this.cv, g, this.pal); }
      if (this.on) { const h = head(); this.x = h.x + this.on.x * k; this.y = h.y + this.on.y * k; }
      const w = this.cv.width * k, h = this.cv.height * k;
      this.cv.style.cssText = `width:${w}px;height:${h}px;left:${Math.round(this.x / k) * k - Math.floor(this.cv.width / 2) * k}px;top:${Math.round(this.y - h)}px;z-index:${this.z ?? (this.y < floor() - 4 ? 4999 : 5)}${this.hidden ? ';visibility:hidden' : ''}`;
    }
    /* stays on his head whatever he does, until off() */
    ride(x, y) { this.on = { x, y }; const f = () => { if (!this.on || !this.alive) return; if (M.hidden) return this.remove(); this.draw(); requestAnimationFrame(f); }; f(); return this; }
    off() { this.on = null; return this; }
    remove() { this.alive = false; this.cv.remove(); }
    async steps(list) { for (const [p, ms] of list) { this.set(p); await wait(ms); } }
    /* an arc: h art px above the higher end */
    async leap({ x = this.x, y = this.y, h = 8, air = {}, spin = 0, ms }) {
      const x0 = this.x, y0 = this.y, k = px(), top = Math.min(y0, y) - h * k, up = Math.sqrt(y0 - top), dn = Math.sqrt(y - top), T = ms || Math.max(180, 21 * (up + dn)), kp = up / (up + dn), t0 = performance.now();
      const base = this.rows, turns = [base];
      if (spin) for (let i = 1; i < 4; i++) turns.push(turn(turns[i - 1]));
      for (let q = 0; q < 1 && this.alive;) {
        const t = await nextFrame();
        q = Math.min(1, (t - t0) / T);
        if (spin) this.rows = turns[((Math.round(q * Math.abs(spin) * 4) * Math.sign(spin)) % 4 + 4) % 4];
        this.set({ ...air, x: x0 + (x - x0) * q, y: q < kp ? y0 + (top - y0) * (1 - (1 - q / kp) ** 2) : top + (y - top) * ((q - kp) / (1 - kp)) ** 2 });
      }
      this.set({ x, y });
    }
    /* on foot, down any ledge on the way, to x or off the screen */
    async run(x, { frames, step = 4, ms = 55 }) {
      const k = px(), d = Math.sign(x - this.x) || 1, far = desk.clientWidth + 12 * k;
      for (let i = 0; this.alive && (x - this.x) * d > 0 && this.x > -12 * k && this.x < far; i++) {
        const nx = Math.abs(x - this.x) < step * k ? x : this.x + d * step * k, g = ground(nx, this.y);
        if (g.y > this.y + 4) await this.leap({ x: nx + d * 6 * k, y: ground(nx + d * 6 * k, this.y).y, h: 1 });
        else { this.set({ x: nx, f: frames[i % frames.length] }); await wait(ms); }
      }
    }
  }
  /* a thing: plain rows in the mascot's own colours (MASCOT.MB) */
  const thing = (rows, props) => new Actor(null, G.MB, { rows: rows.map(r => [...r]), ...props });

  document.head.insertAdjacentHTML('beforeend', '<style>.act{position:absolute;pointer-events:none;image-rendering:pixelated;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}.act.grab{pointer-events:auto;cursor:grab;touch-action:none}@media print{.act{display:none}}</style>');

  /* ---------- a click on him, and his landings: the first module with something to say gets it ---------- */
  const lists = { poke: [], land: [] };
  const first = (n, e) => lists[n].some(([, fn]) => fn(e) === true);
  OS.on('mascot:poke', e => first('poke', e));
  OS.on('mascot:land', e => first('land', e));
  const on = (n, order, fn) => { lists[n].push([order, fn]); lists[n].sort((a, b) => a[0] - b[0]); };

  window.ACT = { on, scene, free, seen, until, where, place, pin, ground, floor, px, tip, head, walk, jump, stepOff, turn, Actor, thing, wait };
})();
