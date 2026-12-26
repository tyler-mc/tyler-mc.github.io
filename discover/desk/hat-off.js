/* Swing the mascot hard, or drop him from high up, while he wears the party hat or the crown: it flies off. He feels his head and looks at it.
   Bring it back to him, or he goes and gets it. The hat he chose in the Control Panel stays chosen all along */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, B = M.look, G = window.MASCOT;
  const LOOSE = { party: 1, crown: 1 };
  let hat = null, kind = '', mine = false, on = null, held = false, lost = 0;

  // the middle of the hat, seen from the tip of his head (art px): it sits a little off centre, mirrored when he turns
  const off = () => B.flip ? 1.5 : -2.5;
  const wear = k => { mine = true; try { M.hat(k, false); } finally { mine = false; } };

  /* in the hand: a real swing both ways within a second */
  OS.on('mascot:grab', ({ carry }) => {
    let l = -1e9, r = -1e9;
    const look = t => {
      if (M.carry !== carry) return;
      if (carry.sw.th > .68) r = t; else if (carry.sw.th < -.68) l = t;
      if (LOOSE[B.hat] && Math.abs(l - r) < 900) { window.HATOFF = carry; fly(Math.sign(carry.sw.th)); }
      from = ACT.where().y;
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  let from = 0;       // how high he was let go
  ACT.on('land', 30, () => {
    if (LOOSE[B.hat] && ACT.where().y - from > 320 * ACT.px() / 3) fly(ACT.where().x > OS.desk.clientWidth / 2 ? -1 : 1);
    from = 1e9;
  });

  async function fly(d) {
    if (hat) return;
    kind = B.hat;
    const H = G.HATS[kind], h = ACT.head(), k = ACT.px(), W = OS.desk.clientWidth;
    FINDS.found('hat-off');
    // painted from its own rows, so not a pixel changes as it leaves his head
    hat = ACT.thing(H.rows, { x: h.x + off() * k, y: h.y + H.rows.length * k, z: 4998 });
    wear('none');
    lost = performance.now();
    let x = h.x + d * (62 + Math.random() * 20) * k;
    if (x < 14 * k || x > W - 14 * k) x = h.x - d * 62 * k;
    x = Math.max(14 * k, Math.min(W - 14 * k, x));
    if (OS.reduce) { hat.set({ x: Math.max(14 * k, Math.min(W - 14 * k, h.x + d * 34 * k)), hidden: !!M.carry }); miss(); return; }
    await settle(x, { h: 20, spin: 2 * d });
    miss();
  }
  /* down to whatever is under x, one small bounce, and it stays with the window it lies on */
  async function settle(x, o) {
    on = null;
    const g = ACT.ground(x, hat.y - 8 * ACT.px());
    await hat.leap({ x, y: g.y, ...o });
    if (!hat || held) return;
    if (!OS.reduce) await hat.leap({ h: 4 });
    if (!hat || held) return;
    on = g.host ? { host: g.host, kind: g.kind, dx: x - g.x0 } : null;
    hat.set({ z: null });
    grab(hat);
    follow(hat);
  }
  function follow(h) {
    if (h !== hat || held) return;
    if (M.hidden || M.trapped) return back(false);
    if (on) {
      const L = M.ledge(on);
      if (!L || on.dx > L.w) { settle(h.x, { h: 1 }); return; }
      if (h.x !== L.x0 + on.dx || h.y !== L.y) h.set({ x: L.x0 + on.dx, y: L.y });
    }
    requestAnimationFrame(() => follow(h));
  }

  /* back on: happy to have it, or just quietly there */
  function back(show = true) {
    if (!hat) return;
    hat.remove(); hat = null; held = false; on = null;
    if (!B.hat) wear(kind);
    if (!show || M.away) return;
    ACT.scene(async s => {
      if (OS.reduce) { s.pose({ face: 'relief' }); await s.wait(800); return; }
      await s.steps([[{ lv: 'S2', arms: [110, 70], happy: 1 }, 90], [{ lv: 'T1', arms: [110, 70], happy: 1 }, 110], [{ arms: [110, 70], face: 'relief' }, 380], [{ lv: 'S1', face: 'relief' }, 80], [{ face: 'relief' }, 420]]);
    });
  }
  // another hat was chosen meanwhile, the desktop restarts, or he is sent away: no loose ends
  OS.on('mascot:hat', () => { if (!mine && hat) { hat.remove(); hat = null; held = false; } });
  OS.on('mascot:hide', () => back(false));
  OS.on('boot:start', () => back(false));

  /* the visitor picks it up */
  function grab(h) {
    if (h.cv.classList.contains('grab')) return;
    h.cv.classList.add('grab');
    h.cv.addEventListener('pointerdown', e => {
      if (e.button || h !== hat) return;
      e.preventDefault(); e.stopPropagation();
      held = true; on = null;
      if (now) now.cut();
      const r = h.cv.getBoundingClientRect(), D = OS.desk.getBoundingClientRect(), gx = e.clientX - r.left - r.width / 2, gy = e.clientY - r.bottom;
      try { h.cv.setPointerCapture(e.pointerId); } catch (err) { /* already up */ }
      const mv = n => { h.set({ x: n.clientX - gx - D.left, y: Math.max(r.height, n.clientY - gy - D.top), z: 5000 }); M.lure(M.away ? null : n, 1); };
      const up = n => {
        ['pointermove', 'pointerup', 'pointercancel'].forEach(t => h.cv.removeEventListener(t, t === 'pointermove' ? mv : up));
        if (h !== hat) return;
        M.lure(null);
        held = false; lost = performance.now();
        if (n.type === 'pointerup' && M.over(n) && !M.away) back();
        else settle(h.x, { h: 1 }).then(miss);
      };
      h.cv.addEventListener('pointermove', mv); h.cv.addEventListener('pointerup', up); h.cv.addEventListener('pointercancel', up);
    });
  }

  let now = null, looking = false;
  /* a hand to his head, a look at the hat; and if nobody brings it, he fetches it */
  async function miss() {
    if (looking || !hat) return;
    looking = true;
    try {
      const ready = () => !hat || !held && ACT.free();
      let felt = false;
      for (let go = 0; hat && go < 12; go++) {
        await ACT.until(ready, 60000);
        if (!hat || !ready()) return;
        const to = () => { const w = ACT.where(), dx = hat.x - w.x; return [Math.abs(dx) < 20 ? 0 : Math.sign(dx), hat.y < w.y - 60 ? -1 : hat.y > w.y + 60 ? 1 : 0]; };
        if (OS.reduce) {
          hat.set({ hidden: false, y: ACT.ground(hat.x, ACT.where().y - 6).y });
          now = ACT.scene(async s => { s.pose({ arms: [210, 60], face: 'huh', dir: to() }); await s.wait(1900); });
          await now.done;
          return back();
        }
        if (!felt) {
          now = ACT.scene(async s => {
            await s.steps([[{ arms: [180, 60], dir: [0, -1] }, 150], [{ arms: [210, 90], dir: [0, -1], face: 'huh' }, 170], [{ arms: [210, 60], dir: [0, -1], face: 'huh' }, 170], [{ arms: [210, 90], dir: [0, -1], face: 'huh' }, 170], [{ arms: [210, 60], dir: [0, 0], face: 'huh' }, 340]]);
            const d = to(), f = { flip: d[0] < 0 ? 1 : 0, turn: 2, dir: d };
            await s.steps([[f, 700], [{ ...f, face: 'worry' }, 900], [f, 600]]);
          });
          felt = await now.done;
          continue;
        }
        if (performance.now() - lost < 3600) { await ACT.wait(200); continue; }
        // same ground: walk. Above him: hop up. Below: off the edge on the hat's side
        const W = ACT.where(), k = ACT.px(), up = W.y - hat.y;
        if (up > 10 * k && on && on.host !== 'strip') { if (!await M.hopOnto(on.host, on.kind === 'foot')) return leapBack(); continue; }
        if (up > 10 * k && !on) return leapBack();
        now = ACT.scene(async s => {
          if (up < -10 * k) {
            const d = W.wall[1] || !W.wall[0] && Math.abs(hat.x - W.lo) < Math.abs(hat.x - W.hi) ? -1 : 1;
            if (await ACT.walk(s, d * Infinity) === 'edge') await ACT.stepOff(s, d);
            return;
          }
          const d = Math.sign(hat.x - W.x) || 1, end = await ACT.walk(s, hat.x - d * 13 * k);
          if (end === 'step' && on) { await ACT.jump(s, hat.x - d * 13 * k, hat.y, { ...on, dx: on.dx - d * 13 * k }, 8); }
          else if (end === 'edge') { await ACT.stepOff(s, d); return; }
          const f = { flip: d < 0 ? 1 : 0, turn: 2, dir: [d, 1] };
          await s.steps([[f, 160], [{ ...f, lv: 'S2', lean: 2, arms: d > 0 ? [210, 0] : [180, 330] }, 200]]);
          if (!hat || held) return;
          // and up it goes, on to his head
          h = hat; hat.cv.classList.remove('grab'); on = null; hat = null;
          s.pose({ ...f, lv: 'T1', arms: [150, 30], dir: [0, -1] });
          const t = ACT.head(), H = G.HATS[kind];
          h.leap({ x: t.x + off() * k, y: t.y + (H.rows.length - H.ay) * k, h: 5, spin: -d, ms: 300 }).then(() => { hat = h; back(); });
          await s.wait(290);
        }, () => { });
        await now.done;
      }
      if (hat) leapBack();
    } finally { looking = false; now = null; }
  }
  let h = null;
  /* no way to it on foot: it comes to him */
  async function leapBack() {
    if (!hat || held) return;
    const t = ACT.head(), H = G.HATS[kind], me = hat;
    on = null;
    await me.leap({ x: t.x + off() * ACT.px(), y: t.y + (H.rows.length - H.ay) * ACT.px(), h: 12, spin: 1 });
    if (me === hat) back();
  }
})();
