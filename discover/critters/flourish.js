/* Flourish: a curled-up bean on dry ground. Press and it breathes in, let go and it breathes out, and the ground around it comes back to life */
(() => {
  const leaf = ['........hhh.............', '......hhTTTh............', '.......nhhnn............', '...........n............'];
  const curl = [
    ...leaf,
    '......kkkkkkkkkkkk......',
    '....kkwwBBBBBBBBBBkk....',
    '..kkwwBBBBBBBBBsBBBBkk..',
    '.kwwBBBBBBBBBBBBBBsBBbk.',
    '.kwBBBBBBBBBBBBBBBBsBbk.',
    'kwBBBBBBBBBBBBBBBBBBBBbk',
    'kwBBBBBBBBBBBBBBBBBBsBbk',
    'kBBBBBBBBBBBBBBBBBBBBBbk',
    'kBooBBBBBBBBBBBBBBBooBbk',
    'kBBBBBBBBBBBBBBBBBBBBbbk',
    '.kbBBBBBkkkkkkBBBBBBbbk.',
    '..kkkkkkk......kkkkkkk..',
  ];
  const twice = (list, at) => { const out = list.slice(); at.slice().sort((a, b) => b - a).forEach(i => out.splice(i, 0, out[i])); return out; };
  /* breathing in: the same bean, wider and taller through its plain middle. The face stays in the middle of it */
  const bean = (cols, rows) => {
    const cut = (list, p, w) => list.filter(c => c <= p).length;
    const eye = ([x, y]) => [x + cut(cols, x), y + cut(rows, y)];
    return { rows: twice(curl, rows).map(r => twice([...r], cols).join('')), eyes: [eye([5, 7]), eye([14, 7])], eye: 'm', mouth: eye([12, 12]), lips: 'none', skin: 'B', mid: { r: [6, 13], c: [12, 11] } };
  };
  const stood = foot => ({
    rows: [
      '........hhh.......', '......hhTTTh......', '.......nhhn.......', '..........n.......',
      '......kkkkkk......',
      '....kkwwBBBBkk....',
      '...kwwBBBBBsBBk...',
      '..kwwBBBBBBBBsbk..',
      '..kwBBBBBBBBBBbk..',
      '..kwBBBBBBBBBBbk..',
      '..kBBBBBBBBBBBbk..',
      '..kBBBBBBBBBBBbk..',
      '..kBBBBBBBBBBBbk..',
      '..koBBBBBBBBBobk..',
      '...kBBBBBBBBBBbk..',
      '...kBBBBBBBBBBbk..',
      '..kBBBBBBBBBBbbk..',
      '..kBBsBBBBBBBbbk..',
      '...kBBBBBBBBbbk...',
      '....kkkkkkkkkk....',
      ...foot,
    ], eyes: [[3, 7], [10, 7]], eye: 'm', mouth: [9, 14], skin: 'B', mid: { r: [16, 11], c: [9, 8] },
  });
  /* the ground: a dry patch, and moss that takes it over from the middle outwards. Bumps from a fixed pattern, so every step only adds */
  const HALF = 40, STEPS = 6;
  const reach = n => n ? 12 + Math.round(n * (HALF - 12) / STEPS) : 5;
  const ground = n => {
    const W = HALF * 2 + 1, g = Array.from({ length: 6 }, () => Array(W).fill('.')), R = reach(n), dry = 27;
    for (let x = 0; x < W; x++) {
      const d = Math.abs(x - HALF), v = (x * 7 + (x >> 2) * 5 + (x >> 4) * 3) % 11;
      if (d <= R) {
        const edge = R - d, h = edge < 2 ? 1 : edge < 5 ? 2 : v < 3 ? 4 : v < 8 ? 3 : 2;
        for (let j = 0; j < h; j++) g[4 - j][x] = j === h - 1 ? (v % 3 ? 'L' : 'M') : j ? 'M' : 'N';
        if (edge > 1 && v % 4 !== 1) g[5][x] = 'N';
        if (n && h === 4 && v === 1) g[0][x] = 'L';
      } else if (d <= dry) { g[4][x] = v % 4 === 0 ? 'E' : 'e'; if (dry - d > 3 && v < 5) g[3][x] = 'e'; if (dry - d > 4 && v % 3 === 0) g[5][x] = 'E'; }
    }
    return g.map(r => r.join(''));
  };
  const SHROOM = [[-31, 'shroom'], [27, 'shroomB'], [35, 'shroom'], [-23, 'shroomB']];
  const at = s => s.end - 38;
  CRITTERS.add({
    id: 'breath', page: 'flourish', anchor: 'video[src*="realm_walk"], figure:has(source[src*="realm_walk"]) video', w: 84, h: 31, hold: true,
    pal: { B: '#EBD9B4', w: '#FFFFFF', b: '#C6A877', s: '#A8794A', L: '#A6D65A', M: '#6BAA3C', N: '#3B7030', e: '#CFC3A0', E: '#A99A73', V: '#8A78D8', W: '#C3B8F4', X: '#5C4BA8', F: '#F3ECD8', f: '#CDBF9E' },
    art: Object.assign({
      bean: bean([], []), in1: bean([11], [10]), in2: bean([10, 13], [9, 10]), in3: bean([9, 11, 12, 14], [9, 10, 11]),
      stand: stood(['....kUUk..kUUk....', '....kkkk..kkkk....']), stepL: stood(['...kUUUkkkkUk.....', '...kkkkk..........']), stepR: stood(['.....kUkkkkUUUk...', '..........kkkkk...']),
      shroom: ['...kkkkk...', '..kWVVWVk..', '.kWWVVVVXk.', 'kWVVVWVVVXk', '.kkkkkkkkk.', '...kFFfk...', '...kFFfk...', '....kkk....'],
      shroomB: ['..kkkk..', '.kWVVXk.', 'kWVVVVXk', '.kkkkkk.', '..kFfk..', '..kkkk..'],
      puff: ['..kkk..', '.kwwwk.', 'kwwwwwk', '.kkkkk.'], puff1: ['.......', '..kk...', '.kwwk.k', '..kk...'],
    }, Object.fromEntries(Array.from({ length: STEPS + 1 }, (_, i) => ['moss' + i, ground(i)]))),
    pop(s, i) {
      const [d, f] = SHROOM[i], o = s.sprite(f, { x: at(s) + d, y: s.floor + 1, z: 3, sink: 8, hot: false });
      return (async () => { await s.rise(o, 0, { step: 4, ms: 50 }); await s.play(o, [[{ y: s.floor }, 50], [{ y: s.floor + 1 }, 0]]); })();
    },

    async run(s) {
      const x = at(s), F = s.floor, moss = s.sprite('moss0', { x, y: F + 3, z: 0, hot: false }), a = s.sprite('bean', { x, y: F, z: 1, eye: 'shut' });
      let level = 0, shown = false, caps = 0;
      const spread = async n => { for (let i = 0; i < n && level < STEPS; i++) { level++; moss.set({ f: 'moss' + level }); await s.wait(90); } };
      const breathOut = async n => {
        a.set({ f: 'in1', mouth: 'o', eye: 'happy' });
        const p = s.sprite('puff', { x: x - 18, y: F - 5, z: 4, hot: false });
        (async () => { await s.play(p, [[{}, 70], [{ x: x - 22 }, 70], [{ f: 'puff1', x: x - 26 }, 90]]); p.remove(); })();
        spread(n);
        await s.play(a, [[{}, 80], [{ f: 'bean' }, 80], [{ q: 2 }, 130], [{ q: 1 }, 90], [{ q: 0, mouth: 'smile' }, 80]]);
      };
      while (level < STEPS) {
        const e = await (s.isNear ? s.next(1600, 'down', 'tap', 'away') : s.next('near', 'down', 'tap'));
        if (e.type === 'near') { a.set({ eye: 'half' }); await s.play(a, [[{ q: 1 }, 110], [{ q: 0 }, 60], [{ eye: '' }, 0]]); continue; }
        if (e.type === 'away') { shown = false; a.set({ mouth: '' }); await s.wait(400); if (!s.isNear) a.set({ eye: 'shut' }); continue; }
        if (e.type === 'idle') {   // one small breath of its own: a tuft comes up
          if (!shown) { shown = true; await s.play(a, [[{ f: 'in1', eye: 'shut' }, 260], [{ f: 'in2' }, 240], [{ f: 'in1' }, 110], [{ f: 'bean', q: 1 }, 130], [{ q: 0, eye: '' }, 0]]); if (!level) await spread(1); }
          continue;
        }
        shown = true;
        // in, for as long as it is held; a tap is a shallow one
        let full = false;
        a.set({ q: 1, eye: 'shut', mouth: 'none' });
        await s.wait(60);
        for (const f of ['in1', 'in2', 'in3']) { a.set({ f, q: 0 }); await s.wait(f === 'in1' ? 90 : 170); if (!s.held && f !== 'in1') break; full = f === 'in3'; }
        if (full) { a.set({ eye: 'tight' }); s.fx('spark', x - 17, F - 17); s.fx('spark', x + 18, F - 13); }
        while (s.held) { if ((await s.next(140, 'up')).type === 'up') break; a.set({ q: a.q ? 0 : -1 }); }
        a.set({ q: 0 });
        await breathOut(2);
        if (full && caps < 2) this.pop(s, caps++);
      }
      s.found();
      while (caps < SHROOM.length) { this.pop(s, caps++); await s.wait(90); }
      // well again: it uncurls, stretches and walks
      await s.play(a, [[{ eye: 'wide', mouth: 'smile' }, 200], [{ q: 2, eye: 'tight' }, 120]]);
      a.set({ f: 'stand', q: 1, eye: 'tight', mouth: 'flat' });
      await s.play(a, [[{}, 70], [{ q: -2, y: F - 1 }, 130], [{ q: -1, mouth: 'grin', eye: 'happy' }, 260], [{ q: 1, y: F }, 90], [{ q: 0, mouth: 'smile' }, 240], [{ eye: '', look: [1, 0] }, 120]]);
      await s.walk(a, s.w + 12, { frames: ['stepL', 'stepR'], step: 3, ms: 60 });
      s.leave();
    },

    async still(s) {
      const x = at(s), moss = s.sprite('moss0', { x, y: s.floor + 3, z: 0, hot: false }), a = s.sprite('bean', { x, z: 1, eye: 'shut' });
      for (let n = 0; n < 3;) {
        const e = await (s.isNear ? s.next('down', 'tap', 'away') : s.next('near', 'down', 'tap'));
        if (e.type === 'near' || e.type === 'away') { a.set({ eye: e.type === 'near' ? '' : 'shut' }); continue; }
        a.set({ f: 'in3', eye: 'shut' });
        if (s.held) await s.next('up'); else await s.wait(250);
        moss.set({ f: 'moss' + ++n * 2 });
        a.set({ f: 'bean', eye: 'happy', mouth: 'smile' });
      }
      s.found();
      a.set({ f: 'stand' });
      this.after(s, true);
      s.leave();
    },

    /* what was healed stays so */
    after(s, only) { if (!only) s.sprite('moss' + STEPS, { x: at(s), y: s.floor + 3, z: 0 }); SHROOM.forEach(([d, f]) => s.sprite(f, { x: at(s) + d, y: s.floor + 1, z: 3 })); },
  });
})();
