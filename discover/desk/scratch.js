/* Rub back and forth over the mascot without pressing (on a phone, press and hold) and he gets a scratch behind the leaf: he leans in, eyes shut, one foot thumping.
   Stop, and he opens one eye to see why. It is not a click: it never counts as a poke. */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, G = window.MASCOT;
  // one happy eye still shut, the other open and on you
  G.FACES.peek = { eye: ['......', '......', '.kkkk.', 'k....k', '......', '......', '......'], eyeR: ['.kkkk.', 'kwwwwk', 'kwwwwk', 'kwkkwk', 'kwkkwk', 'kwkkwk', '.kkkk.'], mouth: { rows: ['kkk'], ox: -2, oy: 1 } };
  const TURNS = 4, WITHIN = 1500, SWING = 3;   // changes of direction, in ms, of at least this many art px
  let last = 0, side = 1, on = false, hold = false, turns = [], axis = [0, 0].map(() => ({ far: null, dir: 0 }));

  const inside = e => { const r = M.el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; return x > .05 && x < .95 && y > .32 && y < .97; };
  function forget() { turns = []; axis.forEach(a => { a.far = null; a.dir = 0; }); }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || e.buttons || M.hidden || !inside(e)) { if (turns.length || axis[0].far !== null) forget(); return; }
    const k = ACT.px(), t = performance.now();
    [e.clientX, e.clientY].forEach((v, i) => {
      const a = axis[i];
      if (a.far === null) { a.far = v; return; }
      const d = v - a.far;
      if (a.dir && Math.sign(d) === a.dir) { a.far = v; return; }        // further the same way
      if (Math.abs(d) < SWING * k) return;
      if (a.dir) turns.push(t);
      a.dir = Math.sign(d); a.far = v;
      last = t;
    });
    turns = turns.filter(n => t - n < WITHIN);
    if (on || turns.length < TURNS) return;
    const r = M.el.getBoundingClientRect();
    side = e.clientX < r.left + r.width / 2 ? -1 : 1;
    start();
  }, { passive: true });

  /* a finger that rests on him. The press then is neither a poke nor, unless it really moves, a drag */
  OS.on('mascot:press', ({ e, press }) => {
    if (e.pointerType !== 'touch') return;
    const t = setTimeout(() => {
      const r = M.el.getBoundingClientRect();
      side = e.clientX < r.left + r.width / 2 ? -1 : 1;
      hold = true;
      if (start()) { press.quiet = true; press.slop = 26; } else hold = false;
    }, 420);
    const up = n => { if (n.pointerId !== e.pointerId) return; clearTimeout(t); hold = false; ['pointerup', 'pointercancel'].forEach(k => removeEventListener(k, up, true)); };
    ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, up, true));
  });
  M.canvas.addEventListener('contextmenu', e => { if (hold) e.preventDefault(); });

  function start() {
    if (on || OS.busy || M.away || M.trapped) return false;
    on = true;
    FINDS.found('scratch');
    M.hush();
    const more = () => hold || performance.now() - last < 420;
    ACT.scene(async s => {
      const o = { lean: 3, face: 'relief', flip: side < 0 ? 1 : 0 };
      if (OS.reduce) {
        while (more()) { s.pose({ ...o, lv: 'S1', heart: 1 }); await s.wait(300); }
        s.pose({ ...o, lean: 1, face: 'peek' });
        await s.wait(1100);
        return;
      }
      await s.steps([[{ ...o, lean: 1, face: 0, lid: 2 }, 70], [{ ...o, lean: 2 }, 70]]);
      let n = 0;
      do {
        while (more()) {
          // the back foot, like a dog's: up, down, up, down, with a rest in every bar
          const beat = n % 8, up = beat === 0 || beat === 2 || beat === 4, fx = [];
          if (beat === 1 || beat === 3) fx.push(M.fx(side < 0 ? 'dust' : 'dustL', 1));
          if (n > 7) fx.push(M.fx('heart', Math.min(2, (n % 12) >> 2)));
          s.pose({ ...o, lv: up ? 'S1' : 'breath', ft: up ? 'liftL' : 'stand', lf: up ? 'b1' : 0, fx });
          await s.wait(up ? 85 : 75);
          n++;
        }
        // why did it stop?
        s.pose({ ...o, lean: 2, face: 'peek' });
        for (let i = 0; i < 13 && !more(); i++) await s.wait(90);
      } while (more());
      await s.steps([[{ lean: 1, flip: o.flip, blink: 0, lid: 2 }, 80]]);
    }, () => { on = false; forget(); });
    return true;
  }
})();
