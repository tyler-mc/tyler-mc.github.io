/* Left and right arrows walk the mascot along whatever he stands on, up hops him onto something higher. At the end of a ledge he wobbles; keep going and he steps off.
   Only when nothing else wants the key: never while a control, a text field or a page that scrolls has the keyboard. */
(() => {
  if (!window.ACT || !OS.canHover) return;
  const M = OS.mascot, held = new Set();
  let running = false;
  const heading = () => held.has('ArrowRight') === held.has('ArrowLeft') ? 0 : held.has('ArrowRight') ? 1 : -1;

  function wanted(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented || OS.phone() || OS.busy || M.hidden || M.trapped) return false;
    const a = document.activeElement;
    if (!a || a === document.body || a === document.documentElement || a.closest('#icons')) return true;
    // a window that was only just opened has the focus itself; that is nobody's keyboard unless its page scrolls
    const w = a.closest('.win');
    if (!w || a !== w) return false;
    return ![w, ...w.querySelectorAll('*')].some(n => n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY));
  }

  /* the nearest thing above him with room to stand on: [window id, on its foot] */
  function above() {
    const W = ACT.where(), dk = OS.desk.getBoundingClientRect(), out = [];
    for (const id of OS.win.order) {
      const w = OS.win.all[id];
      if (!w || !w.open || w.min || id === 'game') continue;
      const t = M.ledge({ host: id, kind: 'top' }), foot = t.y - M.feet() < 6, L = foot ? M.ledge({ host: id, kind: 'foot' }) : t;
      if (!L || L.y > W.y - 12) continue;
      if (foot && L.y > dk.height - 20) continue;
      const side = Math.max(L.x0 - W.x, 0, W.x - L.x0 - L.w);
      out.push({ id, foot, far: W.y - L.y + side });
    }
    return out.sort((a, b) => a.far - b.far)[0];
  }

  async function teeter(s, d) {
    const o = { flip: d < 0 ? 1 : 0, air: 1, arms: [180, 0], dir: [d, 1] }, t0 = performance.now();
    for (let i = 0; ; i++) {
      s.pose({ ...o, pose: 'ground:' + (i % 2 ? 9 : 8) });
      await s.wait(110);
      if (heading() === d && performance.now() - t0 > 700) return true;    // he was told twice
      if (heading() === -d) return false;
      if (heading() !== d && performance.now() - t0 > 1500) return false;
      if (again) return true;
    }
  }
  let again = false;   // the same arrow was pressed a second time at the edge

  async function go() {
    if (running) return;
    running = true;
    try {
      while (heading() || queued) {
        if (OS.busy || M.hidden) break;
        if (M.away) { await ACT.wait(60); continue; }
        const d = heading() || queued;
        queued = 0;
        let stepped = false;
        const s = ACT.scene(async s => {
          const end = await ACT.walk(s, d * Infinity, () => heading() !== d);
          if (end === 'step') { const w = ACT.where(), r = document.getElementById('strip').getBoundingClientRect(), dk = OS.desk.getBoundingClientRect(), k = ACT.px(), x = d < 0 ? r.right - dk.left - 14 * k : r.left - dk.left + 14 * k;
            await ACT.jump(s, x, r.top - dk.top, { host: 'strip', kind: 'strip', dx: x - (r.left - dk.left) }, 8); }
          else if (end === 'edge') {
            again = false;
            if (await teeter(s, d)) { stepped = true; await ACT.stepOff(s, d); }
          } else if (end === 'wall') {
            // the side of the screen: he leans on it for as long as you do
            for (let i = 0; heading() === d; i++) { s.pose({ lean: 3, turn: 3, ft: i % 2 ? 'walkB' : 'walkD', lv: 'S1', face: 'strain', flip: d < 0 ? 1 : 0 }); await s.wait(130); }
          }
        });
        FINDS.found('walk');
        const whole = await s.done;
        if (!whole && !stepped) break;       // something else needed him
        if (stepped) await ACT.until(() => !M.away, 2500);
      }
    } finally { running = false; }
  }

  let queued = 0;
  document.addEventListener('keydown', e => {
    const k = e.key;
    if (k !== 'ArrowLeft' && k !== 'ArrowRight' && k !== 'ArrowUp') return;
    if (!wanted(e)) return;
    e.preventDefault();
    if (k === 'ArrowUp') { if (!e.repeat && !M.away) up(); return; }
    if (!e.repeat) { again = running && !held.has(k); queued = k === 'ArrowRight' ? 1 : -1; }
    held.add(k);
    if (OS.reduce) { if (!e.repeat) still(queued); queued = 0; return; }
    go();
  });
  document.addEventListener('keyup', e => held.delete(e.key));
  addEventListener('blur', () => held.clear());

  async function up() {
    const t = above();
    FINDS.found('walk');
    if (t) { held.clear(); queued = 0; if (await M.hopOnto(t.id, t.foot)) return; }
    if (OS.reduce || M.away) return;
    // nothing up there: he jumps to look
    ACT.scene(async s => {
      const o = { dir: [0, -1] };
      await s.steps([[{ ...o, lv: 'S2', ft: 'together', arms: [190, 350] }, 80]]);
      for (const h of [5, 9, 11, 12, 11, 9, 5]) { s.lift(0, h); s.pose({ ...o, lv: 'T1', ft: 'tuck', arms: [150, 30], air: 1 }); await s.wait(45); }
      s.lift(0, 0);
      await s.steps([[{ ...o, lv: 'S2', ft: 'splay', fx: M.dust(0, 1) }, 70], [{ ...o, lv: 'S1', fx: M.dust(1, 1) }, 70]]);
    });
  }

  /* reduced motion: one press, one place further along */
  function still(d) {
    if (M.away || !d) return;
    FINDS.found('walk');
    const w = ACT.pin(), k = ACT.px(), x = w.x + d * 24 * k;
    if (x < w.lo || x > w.hi) { if (w.wall[d > 0 ? 1 : 0]) return; ACT.scene(async s => { await ACT.stepOff(s, d); }); return; }
    ACT.place(x);
    ACT.scene(async s => { s.pose({ turn: 3, flip: d < 0 ? 1 : 0, dir: [d, 0] }); await s.wait(500); });
  }
})();
