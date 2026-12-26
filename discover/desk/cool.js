/* Sunglasses on, 80s version on, poke him: he does not flinch. He glides off backwards, stops, and one eyebrow goes up over the glasses */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, G = window.MASCOT;
  G.ANIM_FX.brow = [['.kkkkkk.', 'kwwwwwwk', '.kkkkkk.'], ['..kkkkk.', '.kwwwwwk', 'kwwkkkwk', '.kk...k.']];   // light with an ink edge: it has to read in one colour
  const is = () => M.look.hat === 'shades' && OS.eighties.on && !M.look.mask;
  ACT.cool = is;
  ACT.on('poke', 10, ({ x }) => {
    if (!is() || M.trapped) return;
    const r = M.el.getBoundingClientRect();
    let f = x != null && x > r.left + r.width / 2 ? 1 : -1;       // he keeps facing whoever poked him
    FINDS.found('cool');
    M.hush();
    const flip = () => f < 0 ? 1 : 0, cx = () => f < 0 ? 21 : 20;
    const brow = i => [['brow', i, cx() + 1, G.BODY.rest.cy - 9 - i * 4]];
    ACT.scene(async s => {
      if (OS.reduce) { s.pose({ flip: flip(), lean: 1, face: 0, happy: 1, fx: brow(1) }); await s.wait(1600); return; }
      ACT.pin();
      const k = ACT.px(), W = ACT.where(), room = d => (d > 0 ? W.hi - W.x : W.x - W.lo) / k - 6;
      if (room(-f) < 20 && room(f) > 20) f = -f;                  // no floor behind him: the other way
      const far = Math.min(60, Math.max(0, room(-f)));
      await s.steps([[{ flip: flip(), turn: 2, lv: 'S1' }, 90]]);
      let t0 = performance.now(), look = -1, d = 0;
      while (d < far) {
        d = Math.min(far, (await s.frame() - t0) / 1000 * 52);
        const i = Math.floor(d / 6);
        if (i !== look) { look = i; const L = G.WALK_LOOKS[(16 - i % 8) & 7]; s.pose({ ...L, arms: undefined, lean: 1, turn: 2, flip: flip() }); }   // the walk, run backwards
        ACT.place(W.x - f * Math.round(d) * k);
      }
      const heel = i => ({ lv: 'S1', ft: 'walkA', turn: 2, flip: flip(), fx: [M.fx(f > 0 ? 'dustL' : 'dust', i)] });
      await s.steps([[heel(0), 70], [heel(1), 70], [heel(2), 80]]);
      const o = { flip: flip(), turn: 0, lean: 1 };
      await s.steps([[{ ...o }, 380], [{ ...o, fx: brow(0) }, 80], [{ ...o, happy: 1, fx: brow(1) }, 1300], [{ ...o, happy: 1, fx: brow(0) }, 80], [{ ...o }, 200]]);
    });
    return true;
  });
})();
