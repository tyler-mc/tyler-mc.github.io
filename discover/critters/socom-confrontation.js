/* SOCOM: Confrontation: a truffle with tunnels of its own. Down one hole, up another, and the third time up a tower */
(() => {
  const body = [
    '....................', '.......kkkkkkkk.....', '....kkkeseeeeedk....', '...keeeeEdEEEsEk....', '..keesEEEEEEEEdEk...', '..keEEdEEEEEEEEEdk..',
    '..keEEEEEEEEEEEEddk.', '..keEEEEEEEEEEEEddk.', '.kesEEEEEEEEEEEdsdk.', '.keEEEEEEEEEEEEdddk.', '..kEEEEEEEEEEEEddk..', '..kooEEEEEEEEEdook..',
    '..kesEEEEEEEEddddk..', '...kddEEEEddddsdk...', '....kddddsdddddk....', '.....kkkddddkkk.....', '........kkkk........',
  ];
  const leaf = ['..........hhhh......', '.........hTTTTh.....', '..........hnnhh.....', '..........nh........', '..........n.........'];
  const truffle = foot => ({ rows: [...leaf, ...body.slice(1, 16), ...foot], eyes: [[4, 10], [11, 10]], eye: 'm', mouth: [10, 16], skin: 'E', mid: { r: [16, 8], c: [10, 9] } });
  const tower = [
    '.kkkk..kkkk..kkkk..kkkk.', '.kLUk..kLUk..kLUk..kLUk.', '.kLUkkkkLUkkkkLUkkkkLUk.', '.kLUUUUUUUUUUUUUUUUUUvk.', '.kvvvvvvvvvvvvvvvvvvvvk.', '..kkkkkkkkkkkkkkkkkkkk..',
    '...kLUUUUUUkkUUUUUvvk...', '...kLUUUUUk11kUUUUvvk...', '...kLUUUUUk11kUUUvUvk...', '...kLUvUUUk11kUUUUvvk...', '...kLUUUUUkkkkUUUUvvk...', '..kLLUUUUUUUUUUvUUUvvk..', '..kLUUUUvUUUUUUUUUUvvk..', '.kLLUUUUUUUUUUUUUUUUvvk.', '.kUvvUvvvUvvvvUvvvvUvvk.', 'kkkkkkkkkkkkkkkkkkkkkkkk',
  ];
  const H = 22, TOP = 13, PEEK = 13, UP = 3;   // rows; the tower's floor is this far off the ground
  const spots = s => [s.end - 94, s.end - 16, s.end - 55];
  CRITTERS.add({
    id: 'tunnels', page: 'socom-confrontation', anchor: 'img[src*="Confrontation_kasabah"]', w: 110, h: 37,
    pal: { E: '#7B675C', e: '#A8948A', d: '#4F4039', s: '#D9CBBE', U: '#D2A66C', L: '#F0D2A0', v: '#9C7241' },
    art: {
      truffle: truffle(['.....kUUkkkkkUUk....', '.....kkkk...kkkk....']),
      back: ['....kkkkkkkkkkkkkk....', '..kk11111111111111kk..', '.k111111111111111111k.', '..kk11111111111111kk..'],
      front: ['.22................22.', '.232..............232.', '..2232232232232232232.'.slice(0, 22), '...1111111111111111...'],
      bumpA: ['.....2232.....', '...22322322...', '.223223222322.', '11111111111111'], bumpB: ['......2322....', '....2232232...', '..2232232232..', '11111111111111'],
      crack: ['2.3.22.32.2'],
      tower,
    },
    set(s) {
      const F = s.floor, [l, r, m] = spots(s);
      for (const x of [l, r]) { s.sprite('back', { x, y: F + 1, z: -3, hot: false }); s.sprite('front', { x, y: F + 3, z: 9, hot: false }); }
      return { F, l, r, m };
    },

    async run(s) {
      const { F, l, r, m } = this.set(s), a = s.sprite('truffle', { x: r, sink: PEEK });
      const under = async (from, to, step = 5) => {   // what you see of it on the way
        const b = s.sprite('bumpA', { x: from, y: F + 1, z: 4 }), dir = Math.sign(to - from);
        for (let i = 0; b.x !== to; i++) {
          const x = Math.abs(to - b.x) <= step ? to : b.x + dir * step;
          b.set({ x, f: i % 2 ? 'bumpA' : 'bumpB' });
          if (i % 3 === 1) s.sprite('crack', { x: x - dir * 6, y: F + 1, z: -4, hot: false });
          await s.wait(45);
        }
        return b;
      };
      const down = async () => {
        await s.play(a, [[{ sink: UP, q: 2, eye: 'wide', mouth: 'o' }, 90], [{ q: -1, sink: 1 }, 60], [{ q: 0, eye: 'tight' }, 0]]);
        await s.rise(a, H, { step: 7, ms: 40 });
        a.set({ hidden: true });
        s.fx('crumbs', a.x, F);
      };
      const pop = async x => {
        a.set({ x, hidden: false, eye: '', mouth: 'smile', sink: H });
        s.fx('dust', x - 11, F); s.fx('dust', x + 11, F, { flip: true });
        await s.rise(a, 0, { step: 7, ms: 40 });
        await s.play(a, [[{ q: -1 }, 70], [{ sink: UP, q: 1 }, 80], [{ q: 0 }, 160]]);
      };
      let trips = 0, here = r;
      while (trips < 3) {
        // it goes when you tap it; once it has started it also goes when you only stand there
        const e = await (s.isNear ? s.next(trips ? 1800 : 2600, 'tap', 'away') : trips ? s.next(2600, 'near', 'tap') : s.next('near', 'tap'));
        if (e.type === 'near') { if (!trips) { await s.rise(a, UP, { step: 4, ms: 50 }); await s.play(a, [[{ q: 1 }, 70], [{ q: 0 }, 0]]); } continue; }
        if (e.type === 'away') { if (!trips) { await s.wait(350); if (!s.isNear) await s.rise(a, PEEK, { step: 4 }); } continue; }
        trips++;
        s.busy = true;
        await down();
        if (trips === 3) break;
        const to = here === r ? l : r, b = await under(here, to);
        b.remove();
        here = to;
        await pop(here);
        if (trips === 1) await s.play(a, [[{ look: [1, 0] }, 180], [{ look: 'pointer' }, 0]]);
      }
      s.found();
      // half way, it has an idea
      const b = await under(here, m);
      for (let i = 0; i < 8; i++) { b.set({ x: m + (i % 2 ? 1 : -1), f: i % 2 ? 'bumpA' : 'bumpB' }); await s.wait(55); }
      b.remove();
      const T = s.sprite('tower', { x: m, z: 3, sink: 16, hot: false });
      a.set({ x: m, y: F, sink: 0, hidden: false, z: 2, eye: 'tight', mouth: 'grit' });
      s.fx('crumbs', m - 8, F); s.fx('crumbs', m + 8, F);
      for (let k = 14; k >= 0; k -= 2) {
        const w = k % 4 ? 1 : -1;
        T.set({ sink: k, x: m + w });
        a.set({ x: m + w, y: Math.min(F, F - TOP + k), clip: F });
        if (k % 6 === 2) { s.fx('dust', m - 14, F); s.fx('dust', m + 14, F, { flip: true }); }
        await s.wait(75);
      }
      T.set({ x: m, shadow: 12 });
      a.set({ x: m, y: F - TOP, clip: undefined });
      await s.play(a, [[{ q: 2 }, 90], [{ q: -1, eye: 'wide', mouth: 'o' }, 90], [{ q: 0, eye: '', mouth: 'smile', look: [0, 0] }, 260]]);
      // you can see both ends from up here
      await s.play(a, [[{ look: [-1, 0], lean: -2 }, 340], [{ look: [1, 0], lean: 2 }, 340], [{ look: 'pointer', lean: 0, eye: 'happy', mouth: 'grin' }, 160]]);
      s.fx('spark', m - 14, F - 24); s.fx('spark', m + 14, F - 24);
      await s.hop(a, { h: 4, ms: 150 });
      await s.wait(380);
      // and down through the middle of it, home
      await s.play(a, [[{ eye: 'tight', mouth: 'smile', q: 2 }, 100], [{ q: -1 }, 50]]);
      a.set({ clip: F - TOP + 2, q: 0 });
      for (let i = 1; i <= 5; i++) { a.set({ y: F - TOP + i * 5 }); await s.wait(45); }
      a.remove();
      T.set({ x: m + 1 }); await s.wait(60); T.set({ x: m });
      const out = await under(m + 10, s.w + 10, 6);
      out.remove();
      s.leave();
    },

    async still(s) {
      const { F, l, r, m } = this.set(s), a = s.sprite('truffle', { x: r, sink: PEEK });
      if ((await s.next('near', 'tap')).type === 'near') { a.set({ sink: UP }); await s.next('tap'); }
      a.set({ x: l, sink: UP });
      await s.next('tap'); a.set({ x: r });
      await s.next('tap');
      s.found();
      s.sprite('tower', { x: m, z: 3, shadow: 12, hot: false });
      a.set({ x: m, y: F - TOP, sink: 0, z: 2, eye: 'happy', mouth: 'smile' });
      s.leave();
    },

    /* later in the same visit: the tower stands */
    after(s) { const { m } = this.set(s); s.sprite('tower', { x: m, shadow: 12 }); },
  });
})();
