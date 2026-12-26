/* Put the mascot in the Trash again. The second time something comes out after him: an old boot. The third time it is somebody who lives there,
   who rides on his head for a moment, says goodbye politely and climbs back in */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, G = window.MASCOT, icon = document.querySelector('#ic-trash .ic');
  Object.assign(G.MB, { 4: '#8E8A62', 5: '#B9B488', 6: '#5F5C40', 7: '#C9803A' });
  const BOOT = [
    '.kkkkkkkkk.........',
    'k5666666664k.......',
    'k4444444446k.......',
    '.kkkkkkkkkk........',
    '.k54444B46k........',
    '.k5444B446k........',
    '.k54444B46k........',
    '.k5444B446k........',
    '.k54444B46kkkk.....',
    '.k5444B44444544kk..',
    '.k57744444445554kk.',
    '.k577444444444446k.',
    '.k4444444444444466k',
    '.k6666666666666666k',
    'kVVVVVkVVVVVVVVVVVk',
    'kVVVVVkkkkkkkkkkkk.',
    '.kkkkk.............',
  ].map(r => [...r]);
  /* a peach stone in a bottle-cap hat */
  const cap = ['....kkkkkkkk....', '...kTTTTTTTnk...', '...kTwTTTTTnk...', '...knTnTnTnTk...'];
  const stone = (hat, foot) => ({ rows: [
    ...hat,
    '....kkkkkkkk....',
    '...kaAAAAAAdk...',
    '..kaAAAAAAAAdk..',
    '.kaAAAAAAAAAAdk.',
    '.kaAAAAAAAAAAdk.',
    '.kAAAAAAAAAAAdk.',
    '.kAAAAAAAAAAAdk.',
    '.kAAAAAAAAAAAdk.',
    '.kAdAAAAAAAddDk.',
    '..kAAdAAAAdDDk..',
    '...kkkkkkkkkk...',
    ...foot,
  ], eyes: [[4, 4 + hat.length - 1], [8, 4 + hat.length - 1]], eye: 's', mouth: [8, 8 + hat.length], skin: 'A', mid: { r: [hat.length + 7, hat.length + 3], c: [7, 9] } });
  const stand = ['...kUUk..kUUk...', '...kkkk..kkkk...'];
  const pal = { a: '#EDB287', A: '#CB8558', d: '#9A5A38', D: '#77432A' };
  const art = {
    stand: stone(cap, stand), sit: stone(cap, ['..kUUk....kUUk..', '..kkkk....kkkk..']),
    runA: stone(cap, ['..kUUk...kUUk...', '..kkk....kkkk...']), runB: stone(cap, ['....kUUkkUUk....', '....kkkkkkkk....']),
    // the hat comes off to him
    tip: stone([...cap, '................', '................', '................'], stand),
  };

  let times = 0, busy = false;
  const rim = () => { const r = icon.getBoundingClientRect(), d = OS.desk.getBoundingClientRect(); return { x: r.left - d.left + r.width / 2, y: r.top - d.top + r.height * .36 }; };
  const rattle = async (n = 5) => { if (OS.reduce) return; for (let i = 0; i < n; i++) { icon.style.transform = `translate(${i % 2 ? 3 : -3}px,${i % 3 ? 0 : -2}px)`; await ACT.wait(45); } icon.style.transform = ''; };
  const lid = on => M.trash(on ? 'trashO2' : 'trash');

  OS.on('mascot:climb', async () => {
    times++;
    if (times < 2 || busy) return;
    busy = true;
    try { await (times % 2 ? guest : boot)(); } finally { busy = false; }
  });
  /* he is out, down and on his feet */
  const landed = async () => { await ACT.wait(OS.reduce ? 60 : 640); await ACT.until(() => !M.away, 4000); };

  /* ---------- the boot: upside down on his head, over whatever else he wears ---------- */
  async function boot() {
    const upside = ACT.turn(ACT.turn(BOOT));
    const b = ACT.thing(upside, { hidden: true });
    const k = ACT.px(), ON = { x: -4, y: 9 };
    await landed();
    if (M.hidden) { b.remove(); return; }
    if (!OS.reduce) {
      lid(true); await rattle(4);
      const from = rim(), h = ACT.head();
      b.set({ x: from.x, y: from.y, hidden: false, z: 4999 });
      setTimeout(lid, 260, false);
      await b.leap({ x: h.x + ON.x * k, y: h.y + ON.y * k, h: 26, spin: h.x < from.x ? -2 : 2, ms: 640 });
      b.rows = upside;
    }
    b.hidden = false;
    b.ride(ON.x, ON.y);
    FINDS.found('trash-finds');
    if (M.away || M.hidden) return drop(b);
    let shed = false;
    const poke = () => { if (shed || !b.alive) return; shed = true; throwOff(b); return true; };
    pokes = poke;
    ACT.scene(async s => {
      if (OS.reduce) { s.pose({ face: 'fretU' }); await s.wait(1500); return; }
      await s.steps([[{ lv: 'S3', ft: 'splay', face: 'hurt', arms: [190, 350] }, 90], [{ lv: 'S2', face: 'hurt' }, 90], [{ lv: 'T1', face: 'hurt' }, 90], [{ lv: 'rest', face: 'hurt' }, 160],
        [{ dir: [0, -1] }, 520], [{ face: 'huh', dir: [0, -1], arms: [150, 30] }, 420], [{ dir: [0, 0] }, 300], [{ face: 'worry' }, 900]]);
    });
    // it stays on while he gets on with things; then he has had enough of it
    const t0 = performance.now();
    while (b.alive && !shed && performance.now() - t0 < 9000) await ACT.wait(120);
    if (b.alive && !shed && await ACT.until(() => shed || !b.alive || ACT.free(), 60000)) poke();
    await ACT.until(() => !b.alive, 6000);
  }
  let pokes = null;
  ACT.on('poke', 5, () => pokes && pokes());
  /* a hard shake of the head and back it goes where it came from */
  function throwOff(b) {
    const go = async () => {
      b.off();
      pokes = null;
      if (OS.reduce || M.hidden) return b.remove();
      const to = rim();
      lid(true);
      await b.leap({ x: to.x, y: to.y + 4 * ACT.px(), h: 24, spin: to.x > b.x ? 2 : -2 });
      b.remove(); lid(false); rattle();
    };
    let gone = false;
    const once = () => { if (!gone) { gone = true; go(); } };
    if (M.away) return once();
    const d = rim().x > ACT.where().x ? 1 : -1;
    ACT.scene(async s => {
      const o = { flip: d < 0 ? 1 : 0 };
      if (!OS.reduce) await s.steps([[{ ...o, lv: 'S2', face: 'strain', lean: -2 }, 130], [{ ...o, lv: 'S2', face: 'strain', lean: -3 }, 110]]);
      once();
      await s.steps([[{ ...o, lv: 'T2', lean: 3, face: 'strain', arms: [150, 30] }, 130], [{ ...o, lv: 'S1', lean: 2, dir: [d, -1] }, 420], [{ ...o, face: 'relief' }, 700]]);
    }, once);
  }
  const drop = b => { b.off(); b.remove(); pokes = null; };

  /* ---------- the one who lives there ---------- */
  async function guest() {
    await landed();
    if (M.hidden) return;
    const k = ACT.px(), a = new ACT.Actor(art, pal, { f: 'stand', hidden: true });
    FINDS.found('trash-finds');
    if (OS.reduce) {
      a.set({ f: 'sit', hidden: false }); a.ride(-1, 4);
      ACT.scene(async s => { s.pose({ dir: [0, -1] }); await s.wait(1800); }, () => a.remove());
      return;
    }
    lid(true); await rattle(4);
    let r = rim(), h = ACT.head();
    a.set({ x: r.x, y: r.y, hidden: false, z: 4999, look: [Math.sign(h.x - r.x), 0] });
    await a.leap({ x: h.x - k, y: h.y + 4 * k, h: 14, air: { q: -1 }, ms: 560 });
    a.set({ f: 'sit', q: 2 }); a.ride(-1, 4);
    // it has the best seat in the house
    let said = false;
    const off = () => { said = true; };
    const s = M.away ? null : ACT.scene(async s => {
      const both = async (look, he, ms) => { a.set(look); s.pose(he); await s.wait(ms); };
      await both({}, { lv: 'S2', ft: 'splay', dir: [0, 0], arms: [190, 350] }, 90);
      await both({ q: 0 }, { lv: 'S1', dir: [0, -1] }, 110);
      await both({ look: [0, 0], mouth: 'smile' }, { dir: [0, -1] }, 420);
      await both({ look: [-1, 0] }, { dir: [0, -1] }, 340);
      await both({ look: [1, 0] }, { dir: [0, 0], face: 'huh' }, 340);
      await both({ look: [0, 1], mouth: 'flat' }, { dir: [0, -1], face: 'huh' }, 420);
      await both({ look: [0, 1], q: 1 }, { dir: [0, -1] }, 120);
    }, off);
    if (s) await ACT.until(() => said, 4000);
    // down it gets, on the side its home is
    r = rim();
    const W = ACT.where(), d = r.x > W.x ? 1 : -1, x = Math.max(10 * k, Math.min(OS.desk.clientWidth - 10 * k, W.x + d * 25 * k)), y = ACT.ground(x, W.y - 6).y;
    a.off();
    await a.leap({ x, y, h: 5, air: { f: 'runA', q: 0, look: [0, 1], mouth: 'flat' } });
    a.set({ f: 'stand', q: 2 }); await ACT.wait(80); a.set({ q: 0, look: [-d, -1] });
    if (M.look.mask && ACT.scare && !M.away) await ACT.scare(a, d);
    else {
      const bow = [[{ f: 'tip', look: [-d, -1] }, 130], [{ f: 'tip', eye: 'happy', mouth: 'smile', q: 1 }, 560], [{ f: 'tip', eye: '', q: 0 }, 130], [{ f: 'stand', mouth: 'smile' }, 260]];
      if (ACT.free()) ACT.scene(async s => { const o = { flip: d < 0 ? 1 : 0, turn: 2, dir: [d, 0] }; await s.steps([[o, 420], [{ ...o, lv: 'S1', face: 'relief' }, 420], [o, 1500]]); });
      await a.steps(bow);
    }
    // a run-up, and home
    a.set({ eye: '', mouth: 'flat', look: [d, 0] });
    if (Math.abs(r.x - a.x) > 40 * k) await a.run(r.x - d * 30 * k, { frames: ['runA', 'runB'], step: 4, ms: 50 });
    r = rim();
    a.set({ f: 'stand', look: [Math.sign(r.x - a.x), -1], q: 1 }); await ACT.wait(120);
    a.set({ q: 2 }); await ACT.wait(150);
    lid(true);
    await a.leap({ x: r.x, y: r.y + 2 * k, h: 12, air: { f: 'runA', q: -1 } });
    a.remove(); lid(false); rattle();
  }
})();
