/* Come back to the tab after a few seconds away and you catch them: a small pumpkin seed on the mascot's head, stretching for his leaf. Both freeze.
   Then it runs for it, and he has seen nothing. Once a visit */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, AWAY = 5000;
  const pal = { P: '#F2E2B0', p: '#FFF8DC', d: '#CDB06C' };
  const body = foot => ({ rows: [
    '......hTTh....',
    '......nTh.....',
    '.....knkk.....',
    '....kpPPdk....',
    '...kpPPPPdk...',
    '..kpPPPPPPdk..',
    '..kPPPPPPPdk..',
    '.kpPPPPPPPPdk.',
    '.kpPPPPPPPPdk.',
    '.kPPPPPPPPPdk.',
    '.kPPPPPPPPPdk.',
    '.kPPPPPPPPddk.',
    '..kPPPPPPddk..',
    '...kkkkkkkk...',
    ...foot,
  ], eyes: [[3, 6], [7, 6]], eye: 's', mouth: [7, 11], skin: 'P', mid: { r: [10, 5], c: [6, 8] } });
  const art = {
    stand: body(['...kUk..kUk...', '...kkk..kkk...']),
    tip: body(['....kUkkUk....', '....kkkkkk....']),
    runA: body(['..kUk....kUk..', '..kk......kk..']),
    runB: body(['.....kUUk.....', '.....kkkk.....']),
  };
  const runs = { frames: ['runA', 'runB'], step: 5, ms: 50 };
  let left = 0, done = false;

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { left = performance.now(); return; }
    if (!left || done || performance.now() - left < AWAY) return;
    left = 0;
    // nothing else going on, and no window over him: otherwise another time
    if (ACT.free() && ACT.seen()) caught();
  });

  async function caught() {
    done = true;
    FINDS.found('caught');
    M.hush();
    const W = ACT.where(), k = ACT.px(), wide = OS.desk.clientWidth;
    let d = W.x > wide / 2 ? 1 : -1;                              // the nearer way out
    if (M.look.mask && (d > 0 ? wide - W.x : W.x) < 36 * k) d = -d;  // with the skull it needs room to fall over
    // on tiptoe on the slope of his head, its mouth a pixel from the leaf
    const seed = new ACT.Actor(art, pal, { f: 'tip', q: -2, eye: 'wide', mouth: 'o', lean: 2 }).ride(-4, 3);
    if (OS.reduce) {
      ACT.scene(async s => { s.pose({ face: 'huh', dir: [0, 0] }); await s.wait(1300); }, () => seed.remove());
      return;
    }
    let gone = false;
    const flee = async () => {
      if (gone) return;
      gone = true;
      const g = ACT.ground(W.x + d * 20 * k, W.y - 6);
      seed.off();
      await seed.leap({ x: W.x + d * 20 * k, y: g.y, h: 5, air: { f: 'runA', q: 0, lean: 0, look: [d, 0], mouth: 'o', eye: '' } });
      if (M.look.mask && ACT.scare) await ACT.scare(seed, d);
      else { seed.set({ q: 2, f: 'stand' }); await ACT.wait(70); }
      seed.set({ q: 0, mouth: 'grit', eye: 'tight' });
      await seed.run(d > 0 ? 1e5 : -1e5, runs);
      seed.remove();
    };
    ACT.scene(async s => {
      // a held breath: only the eyes move, from you to each other and back
      s.pose({ face: 'huh', lv: 'breath', dir: [0, 0], arms: [180, 0] });
      await s.wait(950);
      seed.set({ look: [0, 1] });
      s.pose({ face: 'huh', lv: 'breath', dir: [0, -1], arms: [180, 0] });
      await s.wait(260);
      seed.set({ look: [0, 0] });
      s.pose({ face: 'huh', lv: 'breath', dir: [0, 0], arms: [180, 0] });
      await s.wait(300);
      flee();
      if (M.look.mask) { await s.steps([[{ lv: 'S1', dir: [d, 0] }, 300]]); return; }     // the skull is a story of its own
      await s.steps([[{ lv: 'S1', dir: [0, 0] }, 90], [{ lv: 'T1', dir: [0, 0] }, 90], [{ dir: [0, 0] }, 240]]);
      // who, me? He studies the other side of the sky and whistles
      for (let i = 0; i < 7; i++) { s.pose({ face: 'huh', turn: 2, flip: d > 0 ? 1 : 0, dir: [-d, -1], fx: [M.fx('noteC', i % 2)], lv: i % 2 ? 'breath' : 'rest' }); await s.wait(210); }
      await s.steps([[{ turn: 2, flip: d > 0 ? 1 : 0, dir: [d, 0] }, 420], [{ face: 'smug' }, 800]]);
    }, whole => { if (!whole) flee(); });
  }
})();
