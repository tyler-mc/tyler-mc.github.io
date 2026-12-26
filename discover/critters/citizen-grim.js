/* Citizen Grim: gourds that come up in waves. One, then two, then three, and then the one they were all working for */
(() => {
  const small = [
    '....hhh..........', '...hTTTh.........', '....hnnhk........', '.......kUk.......', '.......kUk.......', '......kkkkk......', '.....kyyyOOk.....',
    '.....kyYYOOk.....', '.....kyYYYOk.....', '.....kyYYYYk.....', '....kyyYYYYYk....', '..kkYGYGYGYGYkk..', '..kggcGGGGGcGDk..', '.kggGGGGGGGGGDDk.',
    '.kgGGGGGGGGGGDDk.', '.kgGGGGGGGGGDDDk.', '.kooGGGGGGGDDook.', '..kDGGGGGDDDDDk..', '..kkDDDDDDDDDkk..', '....kkDDcDDkk....', '......kkkkk......',
  ];
  const big = [
    '.................hhhh....................', '...............hhTTTTh...................', '..............hTTTnnTTh..................',
    '...............hhhkkhh...................', '................kkUUukkkk................', '...............kykUUukyyOk...............',
    '..............kyyyyyyyYyyOk..............', '.............kyyyyYYYYYYOOOk.............', '.............kyyyyYYYYYYYOOk.............',
    '............kyyyYOYYYYYYYOOOk............', '............kyyyYYYYYYYYYOOOk............', '............kyyYYYYYYYYYOyyOk............',
    '............kyyYYYYYYYYYYOOOk............', '............kyyYYYYYYYYYYYOOk............', '.............kyYYYYYYYYYYYYk.............',
    '..........kkkyyYYYYYYYYYYYYYkkk..........', '........kkGGyyGGYYGGYYGGYYGGYyGkk........', '......kkYYggYYgGYYGGYYGGYYGGYYggYkk......',
    '....kkgggckkkGGGGGGGGGGGGGGGkkkGccgkk....', '...kgggcggckkkkkGGGGGGGGGkkkkkcGGGcgDk...', '..kggccgGccGGkkkkGGGGGGGkkkkGGGcGGGcGDk..',
    '.kggcgGGcGGGGGGGGGGGGGGGGGGGGGGGccGGGcck.', '.kgccGGccGGGGGGGGGGGGGGGGGGGGGGGGccGGcDk.', 'kgcgGGGcGGGGGGGGGGGGGGGGGGGGGGGGGcDGGDcck',
    'kcggGGcGccGGGGGGGGGGGGGGGGGGGGGGGGcGDDDck', 'kccGGGccGDGGGGGGGGGGGGGGGGGGGGGGGGcGDDDck', 'kcgGGGcGGGGGGGGGGGGGGGGGGGGGGGGGGGccDDDck',
    '.kcGGGccGGGGGGGGGGGGGGGGGGGGGGGGGGcDDDDk.', '.kDGGGcGGoooGGGGGGGGGGGGGGGGGoooDDccDDDk.', '..kDDGGcGGGGGGGGGGGGGGGGGGGGGGDDDcDDDDk..',
    '...kcDDccGGGGGGGGGGGGGGGGGGGDDDDDcDDDk...', '....kkDDcDDGccGGGGGGGGGGDDDDDDDDccDkk....', '......kkDccDDDDDDDDDDDDDDDDDccDcDkk......',
    '........kkcDDDDDDDDDccDDDDDDDDckk........', '..........kkkkDDDDDDDDDDDDDkkkk..........', '..............kkkkkkkkkkkkk..............',
  ];
  const SIGN = n => ['.kkkkkkkkkkkkk.', 'kBBBBBBBBBBBBbk', ...Array.from({ length: 6 }, (_, j) => 'kB' + [0, 1, 2].map(i => i < n ? ['.kk.', '.kk.', '.kk.', '.kk.', '.kk.', '....'][j] : '....').join('').slice(0, 11).replace(/\./g, 'B') + 'bk'), 'kbbbbbbbbbbbbbk', '.kkkkkkkkkkkkk.', '.....kLUk......', '.....kLUk......', '.....kLUk......', '.....kLUk......'];
  const H = small.length, BH = big.length, PEEK = 11, UP = 1;
  const spots = s => [s.end - 72, s.end - 42, s.end - 12];
  const post = s => s.end - 97;
  CRITTERS.add({
    id: 'waves', page: 'citizen-grim', anchor: 'img[src*="CitizenGrim_Shot2"]', w: 108, h: 37,
    pal: { G: '#3E7F52', g: '#6FAE76', D: '#25553A', c: '#EFE3AE', Y: '#F4C24A', y: '#FFE79A', O: '#CF8E22', L: '#E0B585' },
    art: {
      gourd: { rows: small, eyes: [[4, 12], [9, 12]], eye: 's', mouth: [8, 17], skin: 'G', mid: { r: [15, 9], c: [8, 7] } },
      boss: { rows: big, eyes: [[12, 20], [24, 20]], eye: 'm', mouth: [20, 28], lips: 'grit', skin: 'G', mid: { r: [30, 27, 12, 9], c: [20, 18, 22, 19] } },
      kind: { rows: big.map((r, j) => j > 17 && j < 21 ? r.slice(0, 9) + 'G'.repeat(23) + r.slice(32) : r), eyes: [[12, 20], [24, 20]], eye: 'm', mouth: [20, 28], lips: 'smile', skin: 'G', mid: { r: [30, 27, 12, 9], c: [20, 18, 22, 19] } },
      sign1: SIGN(1), sign2: SIGN(2), sign3: SIGN(3),
      heave0: ['......2232232......', '...22322322322322..', '.11111111111111111.'],
      heave1: ['.......22..........', '....2232232322.....', '..223223222322322..', '.11111111111111111.'],
    },
    set(s) {
      const F = s.floor, xs = spots(s);
      return { F, xs, sign: s.sprite('sign1', { x: post(s), y: F, z: 1, shadow: 4, hot: false }), holes: xs.map(x => s.sprite('mound', { x, y: F + 1, z: 9, hot: false })) };
    },

    async run(s) {
      const { F, xs, sign, holes } = this.set(s);
      const team = xs.map(x => s.sprite('gourd', { x, sink: H, hot: false }));
      const down = async (g, ms = 40) => { await s.rise(g, H, { step: 6, ms }); g.set({ hot: false, eye: '', mouth: '', q: 0 }); };
      const up = async (g, to = UP) => {
        g.set({ hot: true, eye: '', mouth: '' });
        if (g.sink === H) s.fx('crumbs', g.x, F);
        await s.rise(g, to, { step: 5, ms: 45 });
        if (to === UP) await s.play(g, [[{ q: -1 }, 70], [{ q: 1 }, 70], [{ q: 0 }, 0]]);
      };
      // which ones come up, wave by wave
      const WAVES = [[1], [0, 2], [0, 1, 2]];
      team[1].set({ sink: PEEK, hot: true });
      for (let n = 0; n < 3; n++) {
        const now = WAVES[n].map(i => team[i]);
        if (n) {
          s.busy = true;
          await s.wait(260);
          sign.set({ f: 'sign' + (n + 1), y: F - 2 });
          await s.wait(60);
          sign.set({ y: F });
          await Promise.all(now.map(async (g, i) => { await s.wait(i * 90); await up(g); }));
        }
        let shown = 0, e;
        for (;;) {
          e = await (s.isNear ? s.next(1700, 'tap', 'away') : s.next(...(n ? [2600] : []), 'near', 'tap'));
          if (e.type === 'tap') break;
          if (e.type === 'near') { if (!n) await up(now[0]); continue; }
          if (e.type === 'away') { if (!n) { await s.wait(350); if (!s.isNear) await s.rise(now[0], PEEK, { step: 4 }); } continue; }
          // nobody hits them: they bob about and dare you to, and in the end go on by themselves
          if (++shown > 1 && n) { e = null; break; }
          for (const g of now) { await s.play(g, [[{ sink: UP + 5 }, 60], [{ sink: 0, q: -1, mouth: 'grin' }, 90], [{ sink: UP, q: 0 }, 60]]); }
        }
        const hit = e && s.nearest(e.x, now);
        if (hit) { hit.set({ sink: UP, q: 2, eye: 'tight', mouth: 'wavy' }); s.fx('hit', hit.x, F - 14); await s.wait(110); }
        await Promise.all(now.map(async g => { if (g !== hit) { g.set({ eye: 'wide', mouth: 'o' }); await s.wait(130); } await down(g); s.fx('dust', g.x, F); }));
      }
      s.found();
      // too quiet. Then the ground between them gives way
      await s.wait(520);
      for (let i = 0; i < 7; i++) { holes.forEach((h, k) => h.set({ x: xs[k] + (i % 2 ? 1 : -1) })); sign.set({ x: post(s) + (i % 2) }); if (i === 3) holes[1].set({ f: 'heave0' }); await s.wait(60); }
      holes.forEach((h, k) => h.set({ x: xs[k] }));
      holes[1].set({ f: 'heave1' });
      const boss = s.sprite('boss', { x: xs[1], sink: BH - 4, z: 2, look: [0, 0] });
      s.fx('crumbs', xs[1] - 14, F); s.fx('crumbs', xs[1] + 14, F);
      await s.wait(300);
      s.fx('dust', xs[1] - 22, F); s.fx('dust', xs[1] + 22, F, { flip: true });
      await s.rise(boss, 0, { step: 5, ms: 50 });
      sign.set({ lean: -3 });
      await s.play(boss, [[{ q: -2 }, 80], [{ q: 3 }, 100], [{ q: 0 }, 420], [{ look: 'pointer' }, 520]]);
      // it has seen you, and it has manners
      await s.play(boss, [[{ f: 'kind', eye: 'shut' }, 110], [{ eye: '' }, 260]]);
      await Promise.all([team[0], team[2]].map(g => up(g)));
      [team[0], team[2]].forEach(g => g.set({ look: [g.x < boss.x ? 1 : -1, 0] }));
      await s.wait(160);
      const all = [boss, team[0], team[2]];
      all.forEach(g => g.set({ eye: 'shut', mouth: 'smile', q: g === boss ? 2 : 1 }));
      await s.wait(80);
      boss.set({ q: 4 });
      team[0].set({ q: 2 }); team[2].set({ q: 2 });
      await s.wait(620);
      all.forEach(g => g.set({ q: 0, eye: 'happy' }));
      await s.wait(420);
      await Promise.all([s.rise(boss, BH, { step: 4, ms: 50 }), down(team[0]), down(team[2])]);
      boss.remove();
      holes[1].set({ f: 'heave0' });
      s.fx('dust', xs[1], F);
      s.leave();
    },

    async still(s) {
      const { xs, sign } = this.set(s), team = xs.map(x => s.sprite('gourd', { x, sink: H, hot: false }));
      const show = (...on) => team.forEach((g, i) => g.set(on.includes(i) ? { sink: UP, hot: true } : { sink: H, hot: false }));
      team[1].set({ sink: PEEK, hot: true });
      await s.next('near', 'tap');
      show(1);
      await s.next('tap'); show(0, 2); sign.set({ f: 'sign2' });
      await s.next('tap'); show(0, 1, 2); sign.set({ f: 'sign3' });
      await s.next('tap');
      s.found();
      show(0, 2);
      s.sprite('kind', { x: xs[1], z: 2, eye: 'happy' });
      team.forEach(g => g.set({ eye: 'happy', mouth: 'smile' }));
      s.leave();
    },

    /* later in the same visit: three closed holes, and the score */
    after(s) { const { sign, holes } = this.set(s); sign.set({ f: 'sign3', lean: -3 }); holes[1].set({ f: 'heave0' }); },
  });
})();
