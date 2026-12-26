/* Proximity: a corn kernel lives in a tin can. How awake it is depends only on how near you are. It never leaves: you can come back to it */
(() => {
  const wire = ['.......hhh......', '.....hhTTTh.....', '......nhhn......', '.......RnR......', '........R.R.....', '.......RRR......', '........R.......'];
  const corn = [
    '...kkkkkkkkkk...', '.kkyyYYOOYYYYkk.', 'kyyYYYYOOYYYYYOk', 'kyYYYYYYYYYYYYOk',
    'kyYYYYYYYYYYYYOk', 'kYYYYYYYYYYYYYOk', 'kYYYYYYYYYYYYYOk', '.kYYYYYYYYYYYOk.',
    '.koYYYYYYYYYYok.', '..kYYYYYYYYOOk..', '..kBBBBBBBBbbk..', '...kBBBBBBbbk...', '....kBBBBbbk....', '.....kkkkkk.....',
  ];
  const shutLeft = corn.map((r, j) => j === 5 ? r.slice(0, 2) + 'kkkkk' + r.slice(7) : r), W = wire.length;
  const kernel = (rows, eyes) => ({ rows: [...wire, ...rows], eyes, eye: 'm', mouth: [8, W + 8], skin: 'Y', mid: { r: [W + 9, W + 3], c: [8, 7] } });
  const both = [[2, W + 2], [9, W + 2]];
  const RIM = 12;
  const at = s => s.end - 20;
  /* how far out of the can for each step: only the wire, one eye, both eyes, all ears */
  const OUT = [3, 8, 10, 12];
  CRITTERS.add({
    id: 'near', page: 'proximity', anchor: 'video[src*="proximity_beat_puzzle"], figure:has(source[src*="proximity_beat_puzzle"]) video', w: 60, h: 32, near: 160,
    pal: { R: '#6F7A84', L: '#DCE3E6', S: '#8C99A3', s: '#B7C2C9', G: '#4E9B63', g: '#7CC48C', d: '#2F6B45', e: '#2A2E33' },
    art: {
      kernel: kernel(corn, both), wink: kernel(shutLeft, [both[1]]),
      back: ['..kkkkkkkkkkkkkkkk..', '.keeeeeeeeeeeeeeeek.', '.keeeeeeeeeeeeeeeek.'],
      can: [
        '.kkkkkkkkkkkkkkkkkk.', 'kLLLLLLLLLLLLssssSSk', '.kkkkkkkkkkkkkkkkkk.',
        '.ksLLssssssssssSSSk.', '.kggGGGGGGGGGGGGddk.', '.kgGGGGGyYYGGGGGddk.', '.kgGGGGyYYYOGGGGddk.', '.kgGGGGGYYOGGGGGddk.', '.kgGGGGGGBGGGGGGddk.',
        '.ksLLssssssssssSSSk.', '.kLLssssssssssSSSSk.', '..kkkkkkkkkkkkkkkk..',
      ],
      lid: ['..kkkk.', '.kLLsSk', 'kLLssSk', 'kLsssSk', 'kLsssSk', 'kLssSk.', 'kssSSk.', '.kkkk..'],
    },
    build(s) {
      const x = at(s), F = s.floor;
      s.sprite('back', { x, y: F - RIM + 2, z: 0, hot: false });
      s.sprite('lid', { x: x + 13, y: F, z: 3, shadow: 3 });
      return { x, F, can: s.sprite('can', { x, z: 4, shadow: 9 }), a: s.sprite('kernel', { x, y: F - OUT[0] + 3, z: 2, eye: 'shut' }) };
    },

    async run(s) {
      const { x, F, can, a } = this.build(s), up = n => F - OUT[n] + 3;
      let level = 0, since = 0;
      const want = () => s.d <= 40 ? 3 : s.d <= 80 ? 2 : s.d <= 160 ? 1 : 0;
      const go = async n => {
        const more = n > level;
        level = n;
        if (n === 0) a.set({ f: 'kernel', eye: 'shut', lean: 0 });
        else a.set({ f: n === 1 ? 'wink' : 'kernel', eye: '', lean: 0 });
        while (a.y !== up(n)) { a.set({ y: a.y + Math.sign(up(n) - a.y) * Math.min(2, Math.abs(up(n) - a.y)) }); await s.wait(45); }
        if (more && n > 1) await s.play(a, [[{ y: up(n) - 1 }, 60], [{ y: up(n) }, 0]]);
      };
      const lean = () => { const d = s.p ? s.p.x - a.x : 0; a.set({ lean: level < 3 || Math.abs(d) < 4 ? 0 : Math.sign(d) * 3 }); };
      for (;;) {
        const touch = s.how === 'touch' && s.isNear, n = touch ? Math.min(3, level + 1) : s.isNear ? Math.max(1, want()) : 0;
        if (n !== level) { await go(n); since = performance.now(); if (touch) await s.wait(420); continue; }
        lean();
        if (level === 3 && performance.now() - since > (touch ? 700 : 1500)) { await this.company(s, a, can, x, F); level = 0; a.set({ y: up(0) + 6, f: 'kernel', eye: 'shut', mouth: '', look: 'pointer' }); await go(s.isNear ? 1 : 0); if (!s.isNear) a.set({ eye: 'shut' }); if (s.how === 'touch' && s.isNear) await s.next('away'); continue; }
        await (level === 3 ? s.next(200, 'range', 'away') : s.isNear ? s.next('range', 'away') : s.next('near'));
      }
    },

    /* out of the can and up against you, for as long as you stay */
    async company(s, a, can, x, F) {
      const free = s.how === 'touch' || !s.p, spot = p => { const side = p < x - 6 ? 1 : p > x + 6 ? -1 : 1; return Math.max(12, Math.min(s.w - 10, p + side * 7)); };
      let to = free ? x - 20 : spot(s.p.x);
      if (Math.abs(to - x) < 19) to = x + (to > x && x + 22 < s.w - 9 ? 22 : -20);
      s.busy = true;
      s.found();
      a.set({ lean: 0, q: 2, eye: 'happy', mouth: 'smile' });
      can.set({ q: 0 });
      await s.wait(110);
      a.set({ z: 6 });
      await s.hop(a, { x: to, y: F, h: 4, ms: 250, air: { q: -1, eye: '', mouth: 'o' }, land: { q: 2 } });
      s.fx('dust', to - 9, F); s.fx('dust', to + 9, F, { flip: true });
      a.set({ shadow: 7, mouth: 'smile' });
      await s.wait(160);
      const t0 = performance.now();
      const side = () => free ? 1 : Math.sign(s.p.x - a.x) || 1;
      const snug = async () => { await s.play(a, [[{ lean: side() * 2, eye: '' }, 90], [{ lean: side() * 4, eye: 'happy' }, 70], [{ lean: side() * 3 }, 0]]); };
      await snug();
      while (s.isNear) {
        const e = await s.next(free ? 2600 : 1e6, 'move', 'away', 'tap', 'scroll');
        if (e.type === 'away' || (free && e.type !== 'tap' && performance.now() - t0 > 2400)) break;
        if (e.type === 'tap') { await s.play(a, [[{ q: 2 }, 80], [{ q: -1 }, 70], [{ q: 0 }, 0]]); continue; }
        if (free || e.type !== 'move') continue;
        const next = spot(e.x);
        if (Math.abs(next - a.x) < 9) continue;
        // you moved over, so it does too
        a.set({ lean: 0, eye: '' });
        while (Math.abs(spot(s.p.x) - a.x) > 3 && s.isNear) { const d = spot(s.p.x) - a.x; await s.hop(a, { x: a.x + Math.sign(d) * Math.min(8, Math.abs(d)), y: F, h: 2, ms: 100 }); }
        await snug();
      }
      // it watches you go, a little longer than it has to
      const last = s.p ? [Math.sign(s.p.x - a.x), s.p.y < F - 20 ? -1 : 0] : [0, 0];
      a.set({ lean: 0, eye: 'wide', look: last, mouth: 'flat' });
      await s.wait(160);
      a.set({ eye: '', q: -1, y: F - 1 });
      await s.wait(750);
      a.set({ q: 0, y: F });
      await s.wait(350);
      while (Math.abs(a.x - x) > 24) await s.hop(a, { x: a.x + Math.sign(x - a.x) * Math.min(12, Math.abs(a.x - x) - 20), y: F, h: 3, ms: 150, air: { q: -1, look: [Math.sign(x - a.x), 0] } });
      a.set({ shadow: 0, look: [Math.sign(x - a.x), 1] });
      await s.hop(a, { x, y: F - 9, h: 8, ms: 250, land: { q: 0, z: 2 } });
      for (const d of [6, 3, 0, -3]) { a.set({ y: F - d, look: [0, 0], eye: d < 3 ? 'half' : '' }); await s.wait(50); }
      s.busy = false;
    },

    async still(s) {
      const { x, F, a } = this.build(s);
      let met = false;
      for (;;) {
        const n = !s.isNear ? 0 : s.how === 'touch' ? 3 : s.d <= 40 ? 3 : s.d <= 80 ? 2 : 1;
        a.set({ y: F - OUT[n] + 3, f: n === 1 ? 'wink' : 'kernel', eye: n ? '' : 'shut', mouth: '', lean: 0, x, z: 2, shadow: 0 });
        const e = await (n === 3 ? s.next(1200, 'range', 'away', 'tap') : n ? s.next('range', 'away') : s.next('near'));
        if (n === 3 && (e.type === 'idle' || e.type === 'tap')) {
          a.set({ x: x - 20, y: F, z: 6, lean: 3, eye: 'happy', mouth: 'smile', shadow: 7 });
          if (!met) { met = true; s.found(); s.busy = false; }
          await s.next('away');
        }
      }
    },
  });
})();
