/* Turn the phone on its side and the floor he stood on is a wall: he hangs there for a moment, loses it, tumbles to the new floor and sits there dizzy.
   Turn it back and he knows what is coming: he braces first */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, A = window.MASCOT.ACT;
  const side = matchMedia('(orientation: landscape)'), phone = () => matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 520;
  const angle = () => (screen.orientation && screen.orientation.angle != null ? screen.orientation.angle : ((window.orientation || 0) + 360) % 360);
  let t = 0, was = side.matches;

  side.addEventListener('change', () => {
    clearTimeout(t);
    if (!phone()) return;
    // the layout settles first; if a window is over him now there is nothing to see
    t = setTimeout(() => {
      if (side.matches === was) return;
      was = side.matches;
      stand();
      if (!ACT.free() || !ACT.seen()) return;
      if (was) fall(); else brace();
    }, 180);
  });

  /* the screen has another height now: he would hang in the air, or be under the floor */
  function stand() {
    if (M.away || M.perch || !M.el.style.left) return;
    const k = ACT.px(), x = ACT.where().x;
    ACT.place(Math.max(20 * k, Math.min(OS.desk.clientWidth - 20 * k, x)), ACT.floor());
  }

  function fall() {
    FINDS.found('gravity');
    M.hush();
    const on = M.perch, W = ACT.pin(), k = ACT.px(), wide = OS.desk.clientWidth;
    const d = angle() === 270 ? -1 : 1;                           // the old floor is the right wall, or the left one
    // when it is over, or cut short: on his feet again, on whatever is under him, inside the screen it is by then
    const home = () => {
      removeEventListener('resize', turned);
      if (M.carry || M.hidden) return;
      const w = OS.desk.clientWidth, x = Math.max(14 * k, Math.min(w - 14 * k, W.x));
      if (on && w === wide && x === W.x) { ACT.place(x, W.y); M.perch = on; return; }
      ACT.place(x, Math.min(W.y, ACT.floor()));
      if (ACT.ground(x, Math.min(W.y, ACT.floor())).y > W.y + 2) M.drop();
    };
    const turned = () => { if (OS.desk.clientWidth === wide) return; s.cut(); M.act(null); M.play([[M.RESET, 0]]); };
    const dizzy = n => 'dizzy' + (n & 7);                          // the faces are discover/desk/shake.js's
    if (OS.reduce) { ACT.scene(async s => { s.pose({ face: 'dizzy1', lv: 'S2', ft: 'splay', lean: 1 }); await s.wait(1500); }); return; }
    M.perch = null;
    const wall = d > 0 ? wide - 13 * k : 13 * k, feet = Math.min(W.y, Math.max(44 * k, W.y * .62)), flip = d > 0 ? 1 : 0;
    // quarter turns, drawn: feet on the wall, head over heels, and upright
    const turn = [[2, flip], [3, flip], [4, 1 - flip], [3, 1 - flip], [2, 1 - flip], [1, 1 - flip], [0, 0]];
    const spin = i => { const [n, f] = turn[Math.max(0, i)]; return n ? { pose: 'trash:' + n, flip: f, air: 1 } : { lv: 'T2', ft: 'dangle', face: 'scared', arms: [150, 30], air: 1 }; };
    const s = ACT.scene(async s => {
      const to = Math.abs(W.x - wall) < 26 * k ? wall - d * 34 * k : W.x, g = to === W.x ? W : { x: to, y: ACT.ground(to, feet).y };
      ACT.place(wall, feet);
      s.pose(spin(0));
      await s.wait(330);
      // it does not hold: down the wall, a little at a time
      for (const y of [2, 5, 9]) { ACT.place(wall, Math.min(g.y, feet + y * k)); await s.wait(70); }
      const y0 = Math.min(g.y, feet + 9 * k), T = 620, t0 = performance.now();
      for (let q = 0; q < 1;) {
        q = Math.min(1, (await s.frame() - t0) / T);
        s.pose(spin(Math.min(6, Math.floor(q * 7))));
        const up = 10 * k * 4 * q * (1 - q);
        ACT.place(wall + (g.x - wall) * q, y0 + (g.y - y0) * q * q - up * (1 - q));
      }
      W.x = g.x; W.y = g.y;
      ACT.place(g.x, g.y);
      await s.steps([
        [{ pose: A.splat, fx: M.dust(0, 1) }, 90], [{ pose: A.splat, fx: M.dust(1, 1) }, 90], [{ pose: A.rebound, air: 1, fx: M.dust(2) }, 90], [{ lv: 'S3', ft: 'splay', face: dizzy(0), arms: [190, 350], fx: M.dust(3) }, 110]]);
      const sway = [0, 1, 2, 1, 0, -1, -2, -1];
      for (let i = 0; i < 13; i++) { const n = sway[i & 7]; s.pose({ lv: Math.abs(n) > 1 ? 'S2' : 'S1', ft: 'splay', face: dizzy(i), lean: Math.abs(n), flip: n < 0 ? 1 : 0, arms: [200, 340] }); await s.wait(95); }
      await s.steps([[{ blink: 1 }, 110], [{}, 160], [{ blink: 1 }, 90], [{ lv: 'T1', face: 'relief' }, 420]]);
    }, home);
    addEventListener('resize', turned);
  }

  function brace() {
    FINDS.found('gravity');
    M.hush();
    if (OS.reduce) { ACT.scene(async s => { s.pose({ lv: 'S1', ft: 'splay', face: 'strain', arms: [180, 0] }); await s.wait(1200); }); return; }
    ACT.scene(async s => {
      s.pose({ pose: A.crouch, face: 'strain' });
      await s.wait(200);
      // wide, low, and holding on while the room goes round
      for (let i = 0; i < 9; i++) { const n = [0, 1, 2, 2, 1, 0, -1, -1, 0][i]; s.pose({ lv: 'S2', ft: 'splay', face: 'strain', arms: [180, 0], lean: Math.abs(n), flip: n < 0 ? 1 : 0, sw: 1, fx: i > 1 && i < 6 ? M.dust(i - 2, 1) : 0 }); await s.wait(85); }
      await s.steps([[{ lv: 'S1', ft: 'splay', dir: [-1, 0] }, 260], [{ lv: 'S1', ft: 'splay', dir: [1, 0] }, 260], [{ lv: 'T1', face: 'relief' }, 300], [{ face: 'smug' }, 700]]);
    });
  }
})();
