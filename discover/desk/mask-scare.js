/* The skull mask is not a real skull, but a small creature that looks up and sees it goes stiff and falls flat. He lifts the mask to show who it is, and it gets up, embarrassed.
   ACT.scare(actor, d) does it for a sprite of the desktop's own (d: which way it falls); the creatures on the case studies are met here */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, B = M.look, G = window.MASCOT, C = window.CRITTERS;
  G.ANIM_FX.skull = [G.GEAR.mask.rows];

  /* he pushes the mask up on to his forehead, waves with his eyes, and pulls it down again. up() is called when his face shows */
  function lift(dir, up, hold = 1500) {
    if (!B.mask || M.away) { ACT.wait(500).then(up); return; }
    B.mask = 0;
    const at = (h, look) => ({ dir, ...look, fx: [['skull', 0, G.CX + G.GEAR.mask.ox, G.BODY.rest.cy + G.GEAR.mask.oy - h]] });
    const grip = { arms: [150, 30] };
    let told = false;
    const tell = () => { if (!told) { told = true; up(); } };
    ACT.scene(async s => {
      if (OS.reduce) { s.pose(at(13, { face: 'relief' })); tell(); await s.wait(hold + 600); return; }
      await s.steps([[at(0, { lv: 'rest' }), 60], [at(0, grip), 130], [at(4, grip), 60], [at(9, grip), 60], [at(14, grip), 60], [at(13, { arms: [110, 70] }), 100]]);
      tell();
      await s.steps([[at(13, { face: 'relief' }), hold * .55], [at(13), hold * .45], [at(9, grip), 60], [at(4, grip), 60], [at(0, grip), 120]]);
    }, () => { tell(); if (!off) B.mask = 1; M.render(); });
  }
  let off = false;     // the mask was taken off for good meanwhile
  OS.on('mascot:mask', e => { off = !e.on; });

  const LEANS = [3, 7];
  /* over it goes: on its side, or, if it is wider than it is tall, on its back */
  const flat = (g, d) => g[0].length > g.length * 1.15 ? ACT.turn(ACT.turn(g)) : d > 0 ? ACT.turn(g) : ACT.turn(ACT.turn(ACT.turn(g)));

  /* one of the desktop's own */
  ACT.scare = async (a, d) => {
    FINDS.found('mask-scare');
    a.set({ f: 'stand', q: 0, lean: 0, look: [-d, -1], eye: '', mouth: 'flat' });
    await ACT.wait(260);
    a.set({ eye: 'wide', mouth: 'o', q: -2 });
    await ACT.wait(420);
    const up = CRITTERS.gridOf(a.art, a, [0, 0]);
    for (const n of LEANS) { a.set({ lean: n * d, q: 0 }); await ACT.wait(55); }
    a.set({ lean: 0 });
    a.rows = flat(up, d);
    a.draw();
    if (!OS.reduce) for (const h of [2, 0]) { a.y -= h * ACT.px(); a.draw(); await ACT.wait(50); a.y += h * ACT.px(); a.draw(); }
    let shown;
    const seen = new Promise(r => { shown = r; });
    await ACT.wait(450);
    lift([d, 0], shown);
    await seen;
    await ACT.wait(420);
    a.rows = flat(CRITTERS.gridOf(a.art, Object.assign({}, a, { rows: null, eye: '', mouth: 'flat', q: 0 }), [0, 0]), d);
    a.draw();
    await ACT.wait(420);
    a.rows = null;
    a.set({ q: 2, eye: 'half', mouth: 'wavy', look: [d, 1] });
    await ACT.wait(110);
    a.set({ q: 0 });
    await ACT.wait(520);
  };

  /* a creature on a case study. Its own script does not know: the sprite is hidden and a picture of it falls over in its place, until it is up again or you tap it */
  const met = new Set();
  let on = false;
  OS.on('critter:near', async ({ stage }) => {
    if (on || !B.mask || met.has(stage.id) || stage.gone) return;
    on = true;
    try {
      await ACT.wait(700);                                       // it comes out first
      if (!B.mask || !stage.isNear || stage.busy || stage.gone || !ACT.free() || !ACT.seen()) return;
      const F = a => { const f = stage.art[a.f] || C.ART[a.f]; return f && !Array.isArray(f) && f.eyes && f.eyes.length ? f : null; };
      const a = stage.sprites.filter(p => !p.hidden && p.eye !== 'none' && F(p) && F(p).rows.length - (p.sink | 0) > 9).sort((x, y) => F(y).rows.length - F(x).rows.length)[0];
      if (!a) return;
      met.add(stage.id);
      await faint(stage, a);
    } finally { on = false; }
  });
  async function faint(stage, a) {
    const r = stage.cv.getBoundingClientRect(), h = M.el.getBoundingClientRect(), d = h.left + h.width / 2 > r.left + a.x * C.PX ? -1 : 1, run = stage.run;
    const grid = p => C.gridOf(stage.art, Object.assign({}, a, { hidden: false }, p), [0, 0]);
    const show = (g, y = 0) => { C.ART.stiff = { rows: g }; pic.set({ y: (a.y ?? stage.floor) - y }); };
    // it goes on as before the moment it is needed: a tap, a restart, its window closed
    const live = () => stage.run === run && !stage.busy && !stage.gone && stage.sprites.includes(a);
    C.ART.stiff = { rows: grid({ eye: 'wide', mouth: 'o', look: [-d, -1] }) };
    const pic = stage.sprite('stiff', { x: a.x, y: a.y ?? stage.floor, z: a.z, sink: a.sink, clip: a.clip });
    a.set({ hidden: true });
    FINDS.found('mask-scare');
    const beat = async ms => { for (const t0 = performance.now(); performance.now() - t0 < ms;) { await ACT.wait(Math.min(60, ms)); if (!live()) throw 0; } };
    try {
      await beat(420);
      if (!OS.reduce) for (const n of LEANS) { show(grid({ eye: 'wide', mouth: 'o', lean: n * d })); await beat(55); }
      const down = flat(grid({ eye: 'wide', mouth: 'o' }), d);
      show(down);
      if (!OS.reduce) { stage.fx('dust', a.x + d * 9); show(down, 2); await beat(50); show(down); }
      await beat(500);
      let up = false;
      lift([-d, 0], () => { up = true; });
      while (!up) await beat(60);
      await beat(420);
      show(flat(grid({ eye: '', mouth: 'flat' }), d));
      await beat(440);
      show(grid({ q: 2, eye: 'half', mouth: 'wavy' })); await beat(110);
      stage.fx('sweat', a.x + 9 * -d, stage.floor - 14);
      show(grid({ eye: 'half', mouth: 'wavy' })); await beat(700);
    } catch (e) { if (e) throw e; }
    pic.remove();
    a.set({ hidden: false });
  }
})();
