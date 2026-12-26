/* Resident Evil: ORC: a thistle seed and a crate. There is no cover button: wherever you are, it is on the other side */
(() => {
  const body = [
    '.k...k...k...k...k.', '.kk..kk.kkk.kk..kk.', '.kfk.kfkkfkkfk.kfk.', '..kfkkfFkfFkfkkFk..', '..kfFkfFffFFfkfFk..', '...kfFfFffFFfFFk...',
    '...kfFfFffFFFFFk...', '....kfFFfFFFFFk....', '...hkkFFFFFFFkkh...', '..hTTnTTnTTnTTnTh..', '...hhThhThhThhhh...', '....kkgggggggkk....',
    '...kgggAAAAAAADk...', '..kggAAAAAAAAAADk..', '..kgAAAAAAAAAAADk..', '.kggAAAAAAAAAAADDk.', '.kgAAAAAAAAAAADDDk.', '.koDAAAAAAAAAADDok.',
    '..koAAAAAAAADDDok..', '..kDDAAAAADDDDDDk..', '...kkDDDDDDDDDkk...', '.....kkDDDDDkk.....', '.......kkkkk.......', '...................',
  ].slice(0, 23);
  const thistle = foot => ({ rows: [...body, ...foot], eyes: [[4, 12], [10, 12]], eye: 'm', mouth: [9, 19], skin: 'A', mid: { r: [19, 6], c: [9, 8] } });
  const crate = [
    '.kkkkkkkkkkkkkkkkkkkkkk.', 'kLLLLLLLLLLLLLLLLLLLLLSk', 'kLPkPPPPPPPPPPPPPPPPkPSk', 'kSSSSSSSSSSSSSSSSSSSSSSk', 'kkkkkkkkkkkkkkkkkkkkkkkk',
    'kLPPSkLLLLLLLLLLLLkLPPSk', 'kLPPSkSSSSSSSSSSSSkLPPSk', 'kLPPSkkkkkkkkkkkkkkLPPSk', 'kLPPSkLLLLLLLLLLLLkLPPSk', 'kLPPSkSSSSSSSSSSSSkLPPSk',
    'kkkkkkkkkkkkkkkkkkkkkkkk', 'kLLLLLLLLLLLLLLLLLLLLLSk', 'kLPkPPPPPPPPPPPPPPPPkPSk', 'kSSSSSSSSSSSSSSSSSSSSSSk', '.kkkkkkkkkkkkkkkkkkkkkk.',
  ];
  const HALF = 19;   // from the crate's middle to the middle of whoever stands against it
  const at = s => s.end - 34;
  CRITTERS.add({
    id: 'cover', page: 'resident-evil-orc', anchor: 'img[src*="ResidentEvil_shot1"]', w: 78, h: 34, near: 100,
    pal: { A: '#D9709F', g: '#F6A9C8', D: '#9C4272', F: '#F07FB2', f: '#FFD0E4', P: '#C9B48C', L: '#E9DAB6', S: '#9A845C' },
    art: {
      thistle: thistle(['.....kUUk.kUUk.....', '.....kkkk.kkkk.....']),
      stepA: thistle(['....kUUk..kkkk.....', '....kkkk...........']), stepB: thistle(['.....kkkk..kUUk....', '...........kkkk....']),
      crate, crateA: [...crate, '......kUUk....kkk.......', '......kkkk..............'], crateB: [...crate, '.......kkk....kUUk......', '..............kkkk......'],
    },

    async run(s) {
      const cx = at(s), F = s.floor;
      const crate = s.sprite('crate', { x: cx, z: 5, shadow: 12 }), a = s.sprite('thistle', { x: cx - 22, shadow: 7, look: [0, 0] });
      let side = 0, count = 0, told = 0;
      // round behind the crate, low and quick, and flat against its far side
      const cover = async to => {
        const from = side || -1;
        side = to;
        a.set({ eye: 'wide', q: 0, lean: 0, look: [-to, 0] });
        await s.wait(70);
        a.set({ shadow: 0, q: 1, eye: '' });
        for (let x = a.x, i = 0; x !== cx + to * HALF; i++) { x = Math.abs(cx + to * HALF - x) < 7 ? cx + to * HALF : x + to * 7; a.set({ x, y: F, f: i % 2 ? 'stepA' : 'stepB' }); await s.wait(45); }
        if (from !== to) s.fx('dust', a.x + to * 9, F, { flip: to > 0 });
        await s.play(a, [[{ f: 'thistle', lean: -to * 2, q: 2, eye: 'tight', shadow: 7 }, 90], [{ q: 1, eye: '', lean: -to, look: [-to, 0] }, 0]]);
      };
      // a look over the top, to see if you are still there
      const peek = async () => {
        a.set({ shadow: 0, lean: 0, q: 1, x: cx + side * 5, y: F, look: 'pointer' });
        for (const y of [F - 2, F - 5, F - 7]) { a.set({ y }); await s.wait(55); }
        for (let i = 0; i < 6 && !s.early; i++) await s.wait(100);
        if (s.isNear && !s.early) { a.set({ eye: 'wide', y: F - 8 }); await s.wait(260); }
        for (const y of [F - 4, F]) { a.set({ y }); await s.wait(45); }
        await s.play(a, [[{ x: cx + side * HALF, q: 2, eye: '', lean: -side, look: [-side, 0], shadow: 7 }, 70], [{ q: 1 }, 0]]);
      };
      while (count < 3 && told < 2) {
        const e = await (s.isNear ? s.next(1500, 'tap', 'move', 'away') : side ? s.next(1300, 'near', 'tap') : s.next('near', 'tap'));
        if (e.type === 'idle' && !s.isNear) {   // you have gone: out it comes again
          await s.play(a, [[{ q: 0, lean: 0, eye: '', look: [0, 0] }, 120]]);
          a.set({ shadow: 0 });
          await s.walk(a, cx - 22, { frames: ['stepA', 'stepB'], step: 3, ms: 55 });
          a.set({ f: 'thistle', shadow: 7 });
          side = 0;
          continue;
        }
        if (e.type === 'away') continue;
        if (e.type === 'idle') { told++; await peek(); continue; }
        // a finger touches the page: only a tap has a side
        const x = e.type === 'near' && s.how === 'touch' ? null : e.x ?? null;
        const to = x === null || Math.abs(x - cx) < 5 ? (side || 1) : x < cx ? 1 : -1;
        if (e.type === 'tap') count++;
        if (to !== side) { if (side && e.type === 'move') count++; await cover(to); } else if (e.type === 'tap') { a.set({ eye: 'tight', q: 2 }); await s.wait(110); await cover(-side); }
      }
      s.found();
      // nowhere is safe, so it takes the crate with it
      a.set({ eye: 'open', look: [0, 0], q: 0, lean: 0 });
      s.fx('spark', a.x, F - 28);
      await s.wait(330);
      a.set({ shadow: 0, x: cx, y: F });
      crate.set({ y: F });
      await s.play(crate, [[{ y: F - 1 }, 60], [{ y: F, x: cx + 1 }, 60], [{ x: cx }, 200]]);
      const sneak = async (n, step, ms) => { for (let i = 0; i < n; i++) { crate.set({ f: i % 2 ? 'crateA' : 'crateB', x: crate.x + step, y: F - i % 2 }); a.set({ x: crate.x, y: F - 2 - i % 2 }); await s.wait(ms); } };
      const freeze = async () => { crate.set({ f: 'crate', y: F }); a.set({ y: F, q: 1, look: [-1, 0] }); s.fx('dust', crate.x - 13, F); await s.wait(300); for (const y of [F - 4, F - 8]) { a.set({ y }); await s.wait(60); } await s.wait(480); a.set({ y: F - 3 }); await s.wait(60); a.set({ y: F }); await s.wait(140); };
      await sneak(7, 2, 90);
      await freeze();
      await sneak(Math.ceil((s.w + 16 - crate.x) / 4), 4, 50);
      s.leave();
    },

    async still(s) {
      const cx = at(s), crate = s.sprite('crate', { x: cx, z: 5, shadow: 12 }), a = s.sprite('thistle', { x: cx - 22, shadow: 7 });
      for (let n = 0; n < 2;) {
        const e = await (n || s.isNear ? s.next('tap', 'move') : s.next('near', 'tap')), to = e.type === 'near' && s.how === 'touch' || e.x === undefined ? 1 : e.x < cx ? 1 : -1;
        if (e.type === 'tap') n++;
        const x = cx + to * HALF * (e.type === 'tap' && a.x === cx + to * HALF ? -1 : 1);
        if (a.x !== x) a.set({ x, q: 1, look: [Math.sign(cx - x), 0] });
      }
      s.found();
      a.set({ x: cx, y: s.floor - 9, q: 1, shadow: 0, eye: 'happy' });
      crate.set({ f: 'crateA' });
      s.leave();
    },
  });
})();
