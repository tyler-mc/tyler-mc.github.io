/* Read a case study to its end (at least 20 seconds with it in front) and the mascot hops onto the window, looks the page over and nods. Once a visit */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, LONG = 20;
  const pages = new Map();       // window id -> {scroller, secs}
  let t = 0, found = -1e9;       // found: when the visitor last came upon something; one thing at a time
  FINDS.on(() => { found = performance.now(); });
  OS.on('page', p => {
    if (t < 0 || pages.has(p.id)) return;
    pages.set(p.id, { scroller: p.scroller, secs: 0 });
    if (!t) t = setInterval(tick, 500);
  });
  function tick() {
    const id = OS.win.front, p = pages.get(id);
    if (!p || document.hidden || OS.busy || document.querySelector('.win.dragging')) return;
    p.secs += .5;
    const b = p.scroller;
    if (b.clientHeight && b.scrollTop + b.clientHeight >= b.scrollHeight - 80) p.end = true;
    if (p.end && p.secs >= LONG && performance.now() - found > 4000 && ACT.free() && !OS.phone()) nod(id);
  }
  async function nod(id) {
    clearInterval(t);
    t = -1;
    // no room on the window (its foot is off a small screen): he nods from where he is, if he can be seen
    const there = M.perch && M.perch.host === id || await M.hopOnto(id, true, .5);
    if (!there && !ACT.seen()) { t = setInterval(tick, 2000); return; }
    FINDS.found('read-too');
    if (!await ACT.until(ACT.free, 4000)) return;
    const foot = M.perch && M.perch.kind === 'foot', w = ACT.where(), side = !w.host ? -1 : w.wall[1] || !w.wall[0] && w.x < (w.lo + w.hi) / 2 ? 1 : -1, f = side < 0 ? 1 : 0;
    ACT.scene(async s => {
      const o = { flip: f, turn: foot ? 2 : 0 }, at = foot || !w.host ? [side, -1] : [side, 1];
      if (OS.reduce) { s.pose({ ...o, face: 'relief', lv: 'S1' }); await s.wait(1600); return; }
      // down the page and back
      await s.steps([[{ ...o, lean: 1, dir: at }, 520], [{ ...o, lean: 2, dir: [side, foot || !w.host ? 0 : 1] }, 420], [{ ...o, lean: 1, dir: [0, foot || !w.host ? 0 : 1] }, 360],
        // one nod: well, that is good
        [{ ...o, lv: 'T1', face: 'relief' }, 130], [{ ...o, lv: 'S2', face: 'relief' }, 190], [{ ...o, lv: 'S1', face: 'relief' }, 90], [{ ...o, face: 'relief' }, 1100]]);
    }, done => { if (done && foot) M.hopOnto(null); });   // standing in front of the page is no place to stay
  }
})();
