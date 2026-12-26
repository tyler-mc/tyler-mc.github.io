/* Between 11 at night and 5 in the morning a poke gets a yawn, and his eyelids stay heavy for a while. The third time he puts on a nightcap */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, B = M.look, G = window.MASCOT;
  const late = () => { const h = new Date().getHours(); return h >= 23 || h < 5; };
  G.MB[1] = '#4F66B8'; G.MB[2] = '#8CA3E6'; G.MB[3] = '#33458A';
  G.HATS.nightcap = { ax: 15, ay: 9, lift: 5, rows: [
    '........kkkkkkk.........',
    '......kk2222111kk.......',
    '.....k2221111111kk......',
    '....k221113331112kk.....',
    '...k21113kk22111122k....',
    '..k21133k.k22211112k....',
    '..k1133k.kk122221111k...',
    '.kk133k..k11122221113k..',
    'kwwBk...k2111122211133k.',
    'kwwBk...k2211111221133k.',
    'kBBbk..kkkkkkkkkkkkkkkkk',
    '.kkk...kwwwwwwwwwwwwwwBk',
    '.......kwBwBwBwBwBwBwBbk',
    '.......kkkkkkkkkkkkkkkkk',
  ] };
  let pokes = 0, heavy = 0, t = 0;
  /* the lids come back down whenever he is left alone */
  function tired() {
    heavy = performance.now() + 30000;
    B.rest = 2;
    if (t) return;
    t = setInterval(() => {
      if (performance.now() > heavy || !late()) { clearInterval(t); t = 0; B.rest = 0; if (!M.busy) { B.lid = 0; M.render(); } return; }
      if (!M.busy && !B.lid && !B.blink && !B.face) { B.lid = 2; M.render(); }
    }, 120);
  }
  /* he has given up on the evening: the cap goes on as soon as he is left in peace, unless he wears something already */
  async function bed() {
    if (!await ACT.until(ACT.free, 60000) || B.hat) return;
    if (OS.reduce) { M.hat('nightcap', false); return; }
    ACT.scene(async s => {
      await s.steps([[{ lv: 'S2', lid: 2, arms: [190, 350] }, 110]]);
      M.hat('nightcap', false);
      await s.steps([[{ lv: 'T2', lid: 2, arms: [110, 70] }, 120], [{ lv: 'S1', lid: 2, arms: [110, 70] }, 100], [{ lv: 'rest', lid: 2, arms: [110, 70] }, 260], [{ lid: 3 }, 500], [{ face: 'relief' }, 700]]);
    });
  }
  ACT.on('poke', 20, () => {
    if (!late() || M.trapped || pokes >= 3 || B.sleep) return;
    pokes++;
    FINDS.found('up-late');
    M.hush();
    tired();
    const last = pokes === 3;
    ACT.scene(async s => {
      if (OS.reduce) { s.pose({ face: 'yawn3', lv: 'T1' }); await s.wait(900); return; }
      const up = { arms: [150, 30] };
      await s.steps([
        [{ lv: 'S1', lid: 2 }, 90], [{ face: 'sleepy' }, 200], [{ face: 'yawn1' }, 130], [{ lv: 'T1', face: 'yawn2', arms: [180, 0] }, 130],
        [{ lv: 'T2', face: 'yawn3', ...up }, 420], [{ lv: 'T1', face: 'yawn3', ...up }, 380], [{ lv: 'rest', face: 'yawn2' }, 120], [{ lv: 'S1', face: 'yawn1' }, 120], [{ face: 'sleepy' }, 460],
      ]);
    }, () => { if (last) setTimeout(bed, 0); });
    return true;
  });
})();
