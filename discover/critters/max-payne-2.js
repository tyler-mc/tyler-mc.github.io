/* Max Payne 2: a beetle of a seed, printed out of register. Somebody has to write it up; a tag drops, and it is fixed */
(() => {
  const shell = [
    '........................', '.......kkkkkkkkkk.......', '.....kkgggggkggggkk.....', '....kgggCCCCkCCCggDk....', '...kggggCCCCkCCCCgDDk...',
    '..kggggCCCCCkCCCCCgDDk..', '..kgCCCCCCCCkCCCCCCDDk..', '..kgCCCCCCCCCCCCCCDDDk..', '.kggCCCCCCCCCCCCCCDDDDk.', '.kgCCCCCCCCCCCCCCCDDDDk.',
    '..kCCCCCCCCCCCCCCDDDDk..', '..kooDDDDDDDDDDDDDDook..', '..kDDDDDDDDDDDDDDDDDDk..', '...kDDDDDDDDDDDDDDDDk...', '....kkkkkkkkkkkkkkkk....',
  ].slice(1).map(r => '..' + r + '..');
  const feelers = ['......hh............hh......', '.....hTTh..........hTTh.....', '......hhk..........khh......', '.........k........k.........'];
  const legs = (a, b) => { const g = [...feelers, ...shell, a, b].map(r => [...r]); [[12, 2], [12, 1], [13, 0], [14, 3], [14, 2], [15, 1], [16, 1]].forEach(([y, x]) => { g[y][x] = 'k'; g[y][27 - x] = 'k'; }); return g.map(r => r.join('')); };
  const F0 = legs('......kUk...kk...kUk........'.padEnd(28, '.').slice(0, 28), '......kk....kk....kk........');
  const FA = legs('......kk....kUk...kk........', '............kk..............'), FB = legs('.....kUk....kk...kUk........', '.....kk..........kk.........');
  const face = { eyes: [[8, 11], [15, 11]], eye: 'm', mouth: [14, 16], skin: 'C', mid: { r: [16, 8], c: [14, 12] } };
  /* bands of it slide sideways, and the colours come apart at the edges: all of it inside its own outline's width */
  const slip = (rows, bands) => rows.map((r, j) => {
    const dx = bands.find(b => j < b[0])[1], w = r.length;
    const at = i => r[i] || '.', out = [...r].map((_, i) => at(i - dx));
    if (dx) for (let i = 0; i < w; i++) if (out[i] === '.' && at(i) !== '.') out[i] = dx > 0 ? 'c' : 'M';
    return out.join('');
  });
  CRITTERS.add({
    id: 'real-bug', page: 'max-payne-2', anchor: 'img[src*="MaxPayne2_PlatformComparison"]', w: 60, h: 30,
    pal: { C: '#45CBDA', g: '#C6F7F4', D: '#1D809E', c: '#54FFE0', M: '#E45BD2', P: '#F3E2B3', p: '#C9AE72' },
    art: {
      beetle: { rows: F0, ...face }, walkA: { rows: FA, ...face }, walkB: { rows: FB, ...face },
      slipA: { rows: slip(F0, [[8, 2], [17, 0], [99, -2]]), ...face }, slipB: { rows: slip(F0, [[5, -1], [10, -2], [17, 0], [99, 1]]), ...face },
      tag: ['....kk....', '...k..k...', '..kkkkkk..', '.kPPkkPPk.', 'kPPPPPPPpk', 'kPkkkkkPpk', 'kPPPPPPPpk', 'kPkkkPPPpk', 'kPPPPPPPpk', 'kppppppppk', '.kkkkkkkk.'],
    },

    async run(s) {
      const F = s.floor, x = s.end - 22, a = s.sprite('slipA', { x, shadow: 10, eye: 'shut' });
      const jitter = async (n, ms) => { for (let i = 0; i < n; i++) { a.set({ f: i % 2 ? 'slipA' : 'slipB', x: x + (i % 2 ? 0 : 1) }); await s.wait(ms); } a.set({ f: 'slipA', x }); };
      let seen = 0;
      for (;;) {
        const e = await (s.isNear ? s.next(1300, 'tap', 'away') : s.next('near', 'tap'));
        if (e.type === 'tap') break;
        if (e.type === 'near') { a.set({ eye: '', mouth: 'wavy' }); await jitter(4, 90); }
        if (e.type === 'away') { await s.wait(300); if (!s.isNear) a.set({ eye: 'shut', mouth: '' }); }
        // it cannot help it. If nobody files it, somebody else will
        if (e.type === 'idle') { if (++seen > 2) break; a.set({ eye: 'sad' }); await jitter(4, 90); a.set({ eye: '' }); }
      }
      s.found();
      a.set({ eye: 'wide', mouth: 'o', look: [0, -1] });
      await jitter(4, 60);
      const tag = s.sprite('tag', { x: x + 7, y: 6, z: 5, hot: false }), rest = F - 9;
      for (let i = 1; tag.y < rest; i++) { tag.set({ y: Math.min(rest, tag.y + 3 + i * 2) }); await s.wait(45); }
      // filed: everything goes back where it belongs
      a.set({ f: 'beetle', x, q: 2, eye: 'tight', mouth: 'flat' });
      s.fx('hit', x + 8, F - 18);
      await s.wait(90);
      await s.play(a, [[{ q: -1, eye: 'wide' }, 70], [{ q: 0, eye: '', look: [1, -1] }, 420]]);
      s.fx('spark', x - 13, F - 15);
      await s.play(a, [[{ eye: 'happy', mouth: 'smile', look: [0, 0] }, 260], [{ eye: '', look: [1, 0], q: 1 }, 70]]);
      for (let i = 0; a.x < s.w + 18; i++) { a.set({ x: a.x + 3, y: F - i % 2, q: 0, f: i % 2 ? 'walkA' : 'walkB' }); tag.set({ x: a.x + 7, y: rest - i % 2, lean: i % 4 < 2 ? 1 : 0 }); await s.wait(45); }
      s.leave();
    },

    async still(s) {
      const x = s.end - 22, a = s.sprite('slipA', { x, shadow: 10 });
      await s.next('tap');
      s.found();
      a.set({ f: 'beetle', eye: 'happy', mouth: 'smile' });
      s.sprite('tag', { x: x + 7, y: s.floor - 9, z: 5, hot: false });
      s.leave();
    },
  });
})();
