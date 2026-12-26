/* Marvel: a lentil that came apart. Drag one half to the other, or tap them together, and it is whole */
(() => {
  const body = [
    '.......kkkkkkkk.......', '.....kkaaAAAAAAkk.....', '...kkaaAAAAAAAAAAkk...', '..kaaAAAAAAAAAAAAAAk..', '.kaaAAAAAAAAAAAAAAADk.', '.kaAAAAAAAAAAAAAAAADk.',
    'kaAAAAAAAAAAAAAAAAAADk', 'kaAAAAAAAAAAAAAAAAAADk', 'kAAAAAAAAAAAAAAAAAAADk', 'kAAAAAAAAAAAAAAAAAAADk', 'kAAAAAAAAAAAAAAAAAAADk', 'kAooAAAAAAAAAAAAAAooDk',
    '.kAAAAAAAAAAAAAAAADDk.', '.kAAAAAAAAAAAAAAADDDk.', '..kAAAAAAAAAAAADDDDk..', '...kkAAAAAADDDDDDkk...', '.....kkkkkkkkkkkk.....',
  ];
  const feet = ['....kUUUk....kUUUk....', '....kkkkk....kkkkk....'], up1 = ['...kUUUUk....kUUk.....', '...kkkkkk.............'], up2 = ['.....kUUk....kUUUUk...', '.............kkkkkk...'];
  const eyes = [[4, 5], [13, 5]], mid = { r: [13, 3], c: [11, 10] };
  const all = (foot, seam) => ({ rows: [...body.map((r, j) => { const c = seam && seam(j); return c ? r.slice(0, 10) + c + r.slice(12) : r; }), ...foot], eyes, eye: 'm', mouth: [11, 12], skin: 'A', mid });
  /* one half: its own side of the round, and the pale flat face where it broke */
  const half = left => ({ rows: [...body, ...feet].map((r, j) => {
    const p = left ? r.slice(0, 11) : r.slice(11), out = [...p], e = left ? 10 : 0, i = left ? -1 : 1;
    if (j > 0 && j < 16) { out[e] = 'k'; out[e + i] = 'f'; if (j > 1 && j < 15) out[e + 2 * i] = j % 5 === 3 ? 'f' : out[e + 2 * i]; }
    if (j === 0 || j === 16) out[e] = 'k';
    return out.join('');
  }), eyes: [[left ? 4 : 2, 5]], eye: 'm', mouth: [5, 12], lips: 'none', skin: 'A', mid: { r: [13, 3], c: [4, 6] } });
  const JOIN = 11;   // how far apart their middles are when they touch
  const spots = s => { const m = s.end - 36; return [m - 14, m + 14]; };
  CRITTERS.add({
    id: 'halves', page: 'marvel-dimension-of-heroes', anchor: 'img[src*="Marvel_Shot3"]', w: 72, h: 34, hold: 'drag',
    pal: { A: '#F2913A', a: '#FFC47E', D: '#BD6118', f: '#FFE6BF' },
    art: {
      whole: all(feet), left: half(true), right: half(false),
      seam: all(feet, j => j < 17 ? 'kk' : ''), seam1: all(feet, j => j < 17 && j > 1 && j % 4 < 2 ? 'DD' : ''), seam2: all(feet, j => j > 1 && j < 16 && j % 5 === 2 ? 'aa' : ''),
      walkL: all(up1), walkR: all(up2),
      leaf: ['...hhh....', 'hhhTTTh...', '.hTnnTTh..', '.hnhhhh...', '....n.....', '....n.....'],
    },

    async run(s) {
      const F = s.floor, [xl, xr] = spots(s);
      const L = s.sprite('left', { x: xl, shadow: 5, eye: 'shut', lean: -1 }), R = s.sprite('right', { x: xr, shadow: 5, eye: 'shut', lean: 1 });
      const gap = () => R.x - L.x - JOIN, wake = on => [L, R].forEach(p => p.set({ eye: on ? '' : 'shut' }));
      let shown = false;
      while (gap() > 0) {
        const e = await (s.isNear ? s.next(1600, 'down', 'tap', 'away') : s.next('near', 'down', 'tap'));
        if (e.type === 'near') { wake(true); await Promise.all([s.hop(L, { h: 2, ms: 100 }), s.hop(R, { h: 2, ms: 100 })]); continue; }
        if (e.type === 'away') { shown = false; await s.wait(350); if (!s.isNear) wake(false); continue; }
        if (e.type === 'idle') {   // they look at each other, and lean, and cannot reach
          if (!shown) { shown = true; L.set({ look: [1, 0], lean: 2 }); R.set({ look: [-1, 0], lean: -2 }); await s.wait(520); L.set({ look: 'pointer', lean: -1 }); R.set({ look: 'pointer', lean: 1 }); }
          continue;
        }
        wake(true);
        const p = s.nearest(e.x), l = p === L, x0 = p.x;
        s.busy = true;
        let moved = false;
        if (e.type === 'down') {
          p.set({ q: -1, lean: 0, eye: 'wide', y: F - 1 });
          for (let m, i = 0; s.held && gap() > 0;) {
            m = await s.next(250, 'drag', 'up');
            if (m.type === 'up') break;
            if (m.type !== 'drag') continue;
            const to = l ? Math.max(8, Math.min(R.x - JOIN, x0 + m.x - e.x)) : Math.min(s.w - 8, Math.max(L.x + JOIN, x0 + m.x - e.x));
            if (Math.abs(to - x0) > 2) moved = true;
            if (to !== p.x) p.set({ x: to, y: F - 1 - (++i >> 1) % 2, lean: Math.sign(p.x - to) * 2, eye: '', look: [l ? 1 : -1, 0] });
            // near enough: the other half jumps the rest
            if (moved && gap() < 7) break;
          }
        }
        if (!moved) {
          const step = gap() > 9 ? Math.ceil(gap() / 2) : gap();
          await s.hop(p, { x: p.x + (l ? step : -step), y: F, h: 5, ms: 150, air: { q: -1, eye: '', look: [l ? 1 : -1, 0], lean: 0 } });
        } else {
          p.set({ y: F, q: 0, lean: 0 });
          if (gap() > 0 && gap() < 7) await s.hop(l ? R : L, { x: l ? L.x + JOIN : R.x - JOIN, h: 3, ms: 100 });
        }
        p.set({ q: 0, y: F, eye: '', look: gap() > 0 ? 'pointer' : [0, 0], lean: 0 });
        if (gap() > 0) s.busy = false;
      }
      s.found();
      // together: the seam closes in three frames
      const m = L.x + (JOIN >> 1) + 1;
      L.remove(); R.remove();
      const a = s.sprite('seam', { x: m, y: F, shadow: 10, look: [0, 0], eye: 'tight', mouth: 'none', z: 1 });
      s.fx('hit', m, F - 6);
      await s.play(a, [[{ q: -1 }, 90], [{ q: 0, f: 'seam', eye: 'wide' }, 110], [{ f: 'seam1' }, 110], [{ f: 'seam2' }, 110], [{ f: 'whole' }, 160]]);
      // both eyes, for the first time in step
      await s.play(a, [[{ eye: 'shut' }, 100], [{ eye: '' }, 140], [{ eye: 'shut' }, 100], [{ eye: '', mouth: 'smile', look: [0, -1] }, 120]]);
      const leaf = s.sprite('leaf', { x: m + 1, y: F - 18, z: 0, sink: 6, hot: false });
      await s.rise(leaf, 0, { step: 2, ms: 70 });
      s.fx('spark', m - 9, F - 20); s.fx('spark', m + 11, F - 18);
      await s.play(a, [[{ eye: 'happy', mouth: 'grin' }, 260]]);
      const ride = p => { a.set(p); leaf.set({ x: a.x + 1, y: (a.y ?? F) - 18 + (a.q | 0) }); };
      for (const [p, ms] of [[{ q: 2 }, 100], [{ q: -1, y: F - 4 }, 70], [{ y: F - 5 }, 60], [{ y: F, q: 2 }, 90], [{ q: 0, eye: '', look: [1, 0], mouth: 'smile' }, 160]]) { ride(p); await s.wait(ms); }
      for (let i = 0; a.x < s.w + 14; i++) { ride({ x: a.x + 3, y: F - i % 2, f: i % 2 ? 'walkL' : 'walkR' }); await s.wait(60); }
      s.leave();
    },

    async still(s) {
      const F = s.floor, [xl, xr] = spots(s), L = s.sprite('left', { x: xl, shadow: 5, eye: 'shut' }), R = s.sprite('right', { x: xr, shadow: 5, eye: 'shut' });
      for (let n = 0; n < 2;) {
        const e = await (s.isNear ? s.next('down', 'tap', 'away') : s.next('near', 'down', 'tap'));
        if (e.type === 'near' || e.type === 'away') { [L, R].forEach(p => p.set({ eye: e.type === 'near' ? '' : 'shut' })); continue; }
        n++;
        const p = s.nearest(e.x), step = n === 1 ? 8 : R.x - L.x - JOIN;
        [L, R].forEach(o => o.set({ eye: '' }));
        p.set({ x: p.x + (p === L ? step : -step) });
      }
      s.found();
      const m = L.x + (JOIN >> 1) + 1;
      L.remove(); R.remove();
      s.sprite('leaf', { x: m + 1, y: F - 18, hot: false });
      s.sprite('whole', { x: m, shadow: 10, eye: 'happy', mouth: 'smile' });
      s.leave();
    },
  });
})();
