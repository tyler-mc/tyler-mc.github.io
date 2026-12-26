/* The procession: everybody met so far crosses the bottom of the desktop in a line, in the order they were met, and the mascot waves them past.
   Someone who comes once gets it: the first quiet moment on the desktop with three of them met, again at eight, and when everybody has been.
   With three or more, Restart brings it back each time. A click hurries them. Reduced motion: they line up, and are gone again */
(() => {
  if (!window.CAST || !window.ACT || !window.BITS) return;
  const KEY = 'tos_parade', STEPS = [3, 8, CAST.ids.length], M = OS.mascot, H = 56, GROUND = 48, { wait } = OS;
  const have = () => CAST.met().length;
  const due = () => STEPS.filter(n => n <= have()).pop() || 0;
  let shown = 0, on = false, over = false;
  try { shown = +localStorage.getItem(KEY) || 0; } catch (e) { /* storage blocked */ }
  OS.on('quit', () => { over = true; });

  /* room for them: nothing over the floor they walk on, and he is on his feet */
  const clear = () => { const y = ACT.floor() + ACT.px() * 59; return !BITS.alone() && !M.busy && !M.trapped && CAST.open(y - 78, y - 4) > .85; };

  async function march() {
    const ids = await CAST.load();
    if (on || over || !ids.length || BITS.alone()) return;
    on = true;
    shown = Math.max(shown, due());
    if (!over && ids.length === have()) try { localStorage.setItem(KEY, shown); } catch (e) { /* storage blocked */ }
    const k = ACT.px(), W = Math.ceil(OS.desk.clientWidth / k), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    cv.className = 'act parade';
    cv.setAttribute('aria-hidden', 'true');
    const foot = OS.desk.clientHeight - 8 - (MASCOT.H - MASCOT.SOLE) * k - k;   // a step further off than he stands
    cv.style.cssText = `left:0;top:${Math.round(foot - GROUND * k)}px;width:${W * k}px;height:${H * k}px;z-index:3`;
    OS.desk.appendChild(cv);
    // each one's place in the line, back from the first
    let len = 0;
    const line = ids.map(id => { const w = CAST.wide(id), at = len + w / 2; len += w + 3; return { id, at, w, off: Math.round(at * 1.7) }; });
    const me = () => { const r = M.el.getBoundingClientRect(); return (r.left + r.width / 2 - OS.desk.getBoundingClientRect().left) / k; };
    const draw = (head, i, still) => {
      c.clearRect(0, 0, W, H);
      const mx = me();
      for (const p of line) {
        const x = Math.round(head - p.at);
        if (x < -45 || x > W + 45) continue;
        c.fillStyle = '#00393B';
        for (let j = 0; j < 2; j++) for (let q = -(p.w >> 1) + 3; q <= (p.w >> 1) - 3; q++) if (((q + 60 + j * 2) & 3) === 0) c.fillRect(x + q, GROUND + 1 + j, 1, 1);
        // past him, they look up
        const near = !M.hidden && Math.abs(x - mx) < 34, look = near ? [Math.abs(x - mx) < 9 ? 0 : Math.sign(mx - x), -1] : [1, 0];
        CAST.paint(c, p.id, (still ? CAST.stand(p.id) : CAST.walk(p.id, i + p.off)).map(([f, dx, up, o]) => [f, dx, up, { look, ...o, ...(near && !(o && o.eye) ? { eye: 'open', look } : {}) }]), x, GROUND);
      }
    };
    // hats off: anything the visitor does makes them hurry; so does a window that opens
    let quick = false, gone = false;
    const hurry = () => { quick = true; }, stops = [OS.on('window:open', hurry), OS.on('mascot:hide', () => { gone = true; }), OS.on('boot:start', () => { gone = true; })];
    addEventListener('pointerdown', hurry, true);
    if (OS.reduce) {
      if (len > W - 20) line.forEach((p, i) => { p.at *= (W - 20) / len; });
      draw(Math.round(W / 2 + Math.min(len, W - 20) / 2), 0, true);
      if (ACT.free()) M.play([[{ happy: 1, arms: [210, 30], dir: [-1, 0] }, 3400], [M.RESET, 0]]);
      for (let t = 0; t < 34 && !gone; t++) await wait(100);
    } else {
      const v = len > 200 ? 6 : 5, all = Math.ceil((W + len + 50) / v);
      let head = -10, i = 0;
      const passing = () => head > me() - 62 && head - len < me() + 30;
      const greet = () => ACT.scene(async s => {
        const side = () => { const mx = me(); return head - len / 2 < mx - 20 ? -1 : head - len > mx ? 1 : 0; };
        while (!passing() && !gone && i < all) { s.pose({ dir: [-1, 0] }); await s.wait(120); }
        await s.steps([[{ f: 'squash', dir: [-1, 0], happy: 1 }, 70], [{ f: 'stretch', hop: 2, dir: [-1, 0], happy: 1 }, 110], [{ f: 'squash', happy: 1 }, 60]]);
        for (let n = 0; passing() && !gone && i < all; n++) { const d = side(); s.pose({ happy: 1, dir: [d, 0], arms: OS.mascot.look.hat === 'party' ? [n % 2 ? 150 : 180, 330] : [210, n % 2 ? 30 : 0] }); await s.wait(120); }
        s.pose({ happy: 1, dir: [1, 0] });
        await s.wait(700);
      });
      let met = false;
      for (; i < all && !gone; i++) { if (!met && head < me() + 20 && ACT.free()) { met = true; greet(); } head += v; draw(head, i); await wait(quick ? 18 : 50); }
    }
    stops.forEach(f => f());
    removeEventListener('pointerdown', hurry, true);
    cv.remove();
    on = false;
    if (!over) FINDS.found('parade');
  }

  const call = () => CAST.soon('parade', clear, march);
  const check = () => { if (due() > shown) call(); };
  let again = false;
  OS.on('boot:start', e => { again = e.n > 1; });
  OS.on('boot:end', () => { if (again && due()) call(); });
  FINDS.on(id => { if (id.startsWith('critter:')) check(); });
  check();
})();
