/* The crowd: eight plain seeds, eyes shut, all the same. One of them is not asleep. Point at it and it is somewhere else in the row */
(() => {
  const body = [
    '.............', '....kkkkk....', '..kkpWpWWkk..', '.kWWWPPPpPQk.', '.kWPPPPPPPQk.', 'kWWPPPPPPPQQk', 'kWPPPPPPPPQQk', 'kWPPPPPPPPQQk',
    'kWPPPPPPPQQQk', 'kWpPPPPPPQQQk', '.kPPPPPQQQQk.', '.kQQQQQQQQpk.', '..kkQpQQQkk..', '....kkkkk....',
  ];
  const N = 8, GAP = 17;
  const bare = body.slice(1);
  const leaf = ['....hhh......', '...hTTTh.....', '....hnnh.....', '......n......'];
  const seed = (top, foot) => ({ rows: [...top, ...bare, ...foot], eyes: [[2, top.length + 4], [7, top.length + 4]], eye: 's', mouth: [6, top.length + 9], lips: 'none', skin: 'P', mid: { r: [top.length + 9, top.length + 3], c: [6, 5] } });
  const flat = ['..kUk...kUk..', '..kkk...kkk..'], a = ['..kUk...kkk..', '..kkk........'], b = ['..kkk...kUk..', '........kkk..'];
  const spots = s => Array.from({ length: N }, (_, i) => s.end - 9 - GAP * (N - 1 - i));
  CRITTERS.add({
    id: 'crowd', page: 'whore-of-the-orient', anchor: 'img[src*="WhoreOftheOrient_shot2"]', w: GAP * N + 4, h: 31,
    pal: { P: '#B7C6CB', W: '#E6EEF0', Q: '#8799A1', p: '#93A5AC' },
    art: { seed: seed([], flat), a: seed([], a), b: seed([], b), up: seed(leaf, flat), upA: seed(leaf, a), upB: seed(leaf, b) },

    async run(s) {
      const F = s.floor, xs = spots(s), row = xs.map(x => s.sprite('seed', { x, shadow: 6, eye: 'shut' }));
      const spy = row[5], at = p => row.indexOf(p);
      const peep = async (ms, eye = 'open') => { spy.set({ eye }); await s.wait(ms); spy.set({ eye: 'shut' }); };
      // it changes places with a neighbour, over the top, in a fifth of a second
      const swap = async to => {
        const i = at(spy), o = row[to];
        row[i] = o; row[to] = spy;
        spy.set({ z: 2, eye: 'shut' });
        await Promise.all([s.hop(spy, { x: xs[to], h: 8, ms: 200 }), s.walk(o, xs[i], { step: 5, ms: 50 })]);
        spy.set({ z: 0 });
      };
      let times = 0, miss = 0, seen = false;
      while (times < 3) {
        const e = await (s.isNear ? s.next(1100, 'tap', 'move', 'away') : s.next('near', 'tap', 'scroll'));
        // one blink, once, as the row comes into view
        if (e.type === 'scroll') { if (!seen) { seen = true; await s.wait(700); await peep(420); } continue; }
        if (e.type === 'near') { await s.wait(120); await peep(520); continue; }
        if (e.type === 'away') continue;
        if (e.type === 'idle') { await peep(620); continue; }
        const on = Math.abs(e.x - spy.x) < (e.type === 'tap' ? 10 : 6) && e.y > F - 22;
        if (!on && e.type === 'move') continue;
        if (!on && ++miss < 3) {   // the wrong one: it opens one eye and looks at the one you want
          const p = s.nearest(e.x), d = Math.sign(spy.x - p.x);
          p.set({ q: 1 });
          await s.wait(70);
          p.set({ q: 0, eye: 'half', look: [d, 0] });
          await Promise.all([s.wait(560), (async () => { await s.wait(200); await peep(360, 'wide'); })()]);
          p.set({ eye: 'shut', look: 'pointer' });
          continue;
        }
        times++; miss = 0;
        s.busy = true;
        spy.set({ eye: 'wide' });
        if (times === 3) break;
        await s.wait(110);
        const i = at(spy), d = i < 2 ? 1 : i > N - 3 ? -1 : times === 1 ? -1 : 1;
        await swap(i + d);
        if (times === 2) await swap(at(spy) + d);
        await s.wait(420);
        await peep(260);
      }
      s.found();
      // caught. One after the other, everybody looks
      const c = at(spy);
      spy.set({ mouth: 'o', look: [0, 0] });
      s.fx('sweat', spy.x + 9, F - 13);
      await s.wait(260);
      for (let k = 1; k < N; k++) { [c - k, c + k].forEach(i => { if (row[i]) row[i].set({ eye: 'open', look: [Math.sign(c - i), 0] }); }); if (row[c - k] || row[c + k]) await s.wait(70); }
      await s.wait(460);
      spy.set({ eye: 'open', look: [-1, 0], mouth: 'wavy' }); await s.wait(200);
      spy.set({ look: [1, 0] }); await s.wait(240);
      // and then at you: a leaf each
      row.forEach(p => p.set({ look: [0, 0], mouth: '' }));
      await s.wait(260);
      await Promise.all(row.map(async (p, i) => { await s.wait(i * 45); p.set({ f: 'up', eye: 'happy', mouth: 'smile' }); await s.hop(p, { h: 5, ms: 150 }); }));
      await s.wait(420);
      // they go as one. One is not quick enough, and shuts its eyes, and hopes
      const crowd = row.filter(p => p !== spy);
      crowd.forEach(p => p.set({ eye: 'open', look: [1, 0], mouth: '' }));
      spy.set({ f: 'seed', eye: 'shut', mouth: '', z: -1 });
      const go = p => s.walk(p, s.w + 10 + p.x - xs[0], { frames: ['upA', 'upB'], step: 4, ms: 50 });
      const gone = Promise.all(crowd.map(go));
      await s.wait(1000);
      await s.play(spy, [[{ eye: 'half', look: [-1, 0] }, 260], [{ look: [1, 0] }, 220], [{ eye: 'wide', mouth: 'o', f: 'up', q: -1 }, 180], [{ q: 0, eye: 'tight' }, 0]]);
      s.fx('dust', spy.x - 5, F);
      await Promise.all([gone, s.walk(spy, s.w + 10, { frames: ['upA', 'upB'], step: 5, ms: 45 })]);
      s.leave();
    },

    async still(s) {
      const xs = spots(s), row = xs.map(x => s.sprite('seed', { x, shadow: 6, eye: 'shut' })), order = [5, 4, 6];
      for (let n = 0; n < 3;) {
        const spy = row[order[n]];
        spy.set({ eye: 'open' });
        const e = await s.next('tap');
        if (Math.abs(e.x - spy.x) > 12) continue;
        spy.set({ eye: 'shut' });
        n++;
      }
      s.found();
      row.forEach(p => p.set({ f: 'up', eye: 'open', mouth: 'smile', look: [0, 0] }));
      s.leave();
    },
  });
})();
