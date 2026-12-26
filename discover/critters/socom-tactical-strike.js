/* SOCOM: Tactical Strike: four sunflower seeds take their orders one by one, then all carry them out in the same frame */
(() => {
  const body = [
    '.......k.......',
    '......kWk......',
    '.....kWsWk.....',
    '....kWssWsk....',
    '...kWssWsWSk...',
    '..kWssWssWsSk..',
    '..kssWsssWsSk..',
    '.kWsssssssssSk.',
    '.kWsssssssssSk.',
    '.kWsssssssssSk.',
    '.kWsssssssssSk.',
    '.kssssssssssSk.',
    '..kSssssssSSk..',
    '...kkSSSSSkk...',
  ];
  const low = ['........hhh....', '......hhTTTh...', '.......nhhnTh..', '.......n...h...'];
  const up = ['.......h.......', '......hTh......', '.....hTTnh.....', '.....hTnTh.....', '......hnh......', '.......n.......', '.......n.......'];
  const seed = (leaf, foot) => ({ rows: [...leaf, ...body, ...foot], eyes: [[3, leaf.length + 6], [8, leaf.length + 6]], eye: 's', mouth: [7, leaf.length + 11], lips: 'none', mid: { r: [leaf.length + 11, leaf.length + 3], c: [4, 10] }, skin: 's' });
  const flat = ['....kkkkkkk....'], N = 4, GAP = 20;
  const spots = s => Array.from({ length: N }, (_, i) => s.end - 12 - GAP * (N - 1 - i));
  const TIP = 14, PEEK = 5;   // rows still in the ground: a leaf tip, and eyes over the edge
  CRITTERS.add({
    id: 'on-my-mark', page: 'socom-tactical-strike', anchor: 'img[src*="TacticalStrike_shot1"]', w: GAP * N + 6, h: 31,
    pal: { s: '#5D6A84', S: '#3F4860', W: '#E9E2CF' },
    art: {
      seed: seed(low, flat), seedUp: seed(up, flat),
      runA: seed(up, ['....kkkkkkk....', '...kk....k.....']), runB: seed(up, ['....kkkkkkk....', '.....k....kk...']),
    },

    async run(s) {
      const F = s.floor, xs = spots(s);
      const holes = xs.map(x => s.sprite('mound', { x, y: F + 1, z: 9, hot: false }));
      const team = xs.map(x => s.sprite('seed', { x, sink: TIP }));
      const ready = new Set();
      const peek = on => Promise.all(team.map(async (t, i) => { if (ready.has(t)) return; await s.wait(on ? i * 40 : 0); if (!ready.has(t)) await s.rise(t, on ? PEEK : TIP); }));
      while (ready.size < N) {
        const e = await s.next('near', 'tap');
        if (e.type === 'near') peek(true);
        for (let e; ready.size < N && (e = await s.next('tap', 'away')).type === 'tap';) {
          const t = s.nearest(e.x, team.filter(o => !ready.has(o)));
          // a tap on one that already waits is not an order for another
          if (Math.abs(t.x - e.x) > GAP * 0.75) continue;
          ready.add(t);
          s.busy = true;
          // up it comes, leaf raised, and it waits
          (async () => {
            s.fx('crumbs', t.x, F);
            t.set({ sink: 0, q: -1, y: F - 3 });
            await s.wait(60);
            t.set({ f: 'seedUp', y: F, q: 1, shadow: 6 });
            await s.wait(80);
            t.set({ q: 0, look: [0, 0] });
          })();
        }
        if (ready.size < N) { await s.wait(300); if (!s.isNear) await peek(false); }
      }
      s.found();
      await s.wait(420);
      team.forEach(t => t.set({ q: 2, look: [1, 0] }));
      await s.wait(130);
      // on my mark: every order starts on the same frame
      const [run, duck, hop, circle] = team;
      const go = { frames: ['runA', 'runB'], step: 3, ms: 45 };
      team.forEach(t => t.set({ q: -1 }));
      await Promise.all([
        (async () => { run.set({ look: [-1, 0], q: 0, flip: true }); await s.walk(run, run.x - 21, go); run.set({ look: [1, 0], flip: false }); await s.walk(run, xs[0], go); })(),
        (async () => { duck.set({ q: 0 }); await s.rise(duck, 13, { step: 5, ms: 45 }); await s.wait(260); duck.set({ look: [-1, 0] }); await s.rise(duck, 7); await s.wait(170); duck.set({ look: [1, 0] }); await s.wait(120); await s.rise(duck, 0, { step: 4 }); })(),
        (async () => { for (let i = 0; i < 3; i++) await s.hop(hop, { h: 8, ms: 200 }); })(),
        (async () => { for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI * 2; circle.set({ q: 0, x: xs[3] - Math.round(Math.sin(a) * 7), y: F - Math.round((1 - Math.cos(a)) * 3), z: Math.cos(a) < 0 ? -1 : 0, f: i % 2 ? 'runA' : 'runB', look: [Math.cos(a) > 0 ? -1 : 1, 0] }); await s.wait(60); } })(),
      ]);
      team.forEach((t, i) => t.set({ x: xs[i], y: F, z: 0, q: 0, f: 'seedUp', flip: false, look: [0, 0] }));
      await s.wait(160);
      team.forEach(t => t.set({ q: 1, eye: 'happy' }));
      await s.wait(180);
      team.forEach(t => t.set({ q: 0, eye: '', look: [1, 0] }));
      await s.wait(140);
      await Promise.all(team.map(t => s.walk(t, s.w + 10 + (t.x - xs[0]), go)));
      s.leave();
    },

    async still(s) {
      const xs = spots(s), team = xs.map(x => s.sprite('seed', { x, sink: TIP }));
      xs.forEach(x => s.sprite('mound', { x, y: s.floor + 1, z: 9, hot: false }));
      const ready = new Set();
      while (ready.size < N) {
        const e = await s.next('tap', ready.peek ? 'away' : 'near');
        if (e.type !== 'tap') { ready.peek = e.type === 'near'; team.forEach(t => { if (!ready.has(t)) t.set({ sink: ready.peek ? PEEK : TIP }); }); continue; }
        const t = s.nearest(e.x, team.filter(o => !ready.has(o)));
        if (Math.abs(t.x - e.x) > GAP * 0.75) continue;
        ready.add(t);
        t.set({ f: 'seedUp', sink: 0, look: [0, 0] });
      }
      s.found();
      team.forEach(t => t.set({ eye: 'happy' }));
      s.leave();
    },

    /* later in the same visit: four empty holes */
    after(s) { spots(s).forEach(x => s.sprite('mound', { x, y: s.floor + 1 })); },
  });
})();
