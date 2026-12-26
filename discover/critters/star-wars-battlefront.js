/* A maple key that is learning to fly: the wing is wrong, then too much, then right */
(() => {
  const seed = [
    '......kkkk......', '....kkaaaakk....', '..kkaaaAAAAakk..', '.kaaaAAAAAAADDk.', '.kaAAAAAAAAAADk.', 'kaaAAAAAAAAAADDk', 'kaAAAAAAAAAAADDk',
    'kaAAAAAAAAAADDDk', 'kaAAAAAAAAAADDDk', '.kAAAAAAAADDDDk.', '.kooAAAADDDDook.', '..kkDDDDDDDDkk..', '....kkDDDDkk....', '......kkkk......',
  ].slice(1);
  const FEET = ['....kUUk..kUUk....', '....kkkk..kkkk....'], A = ['...kUUk...kkkk....', '...kkkk...........'], B = ['....kkkk...kUUk...', '...........kkkk...'];
  const wide = r => (r + '.'.repeat(34)).slice(0, 34);
  const WING = {
    // limp: up a little way, and over
    limp: [
      '..................................', '..................................', '..................................',
      '..................................', '...........kk.....................', '.....kkkkkkffk....................',
      '....kfffvvffffkk..................', '....kffvvvvffFFfk.................', '...kffvFvvvvvvvvfk................',
      '..kffffvvkkkkvFFFvk...............', '..kfffvvk....kkvvvk...............', '.kfffvvvk......kkk................',
      '.kffvFvk..........................', '.kffvFvk..........................', '.kffvvvk..........................',
      '.kffvvk...........................', '.kvvvvk...........................', '..kkkk............................',
      '..................................',
    ],
    // a great sail of a thing
    huge: [
      '..................................', '....kkkkkkkkkk....................', '...kfffffffffvk...................',
      '..kfffvffffffffk..................', '..kfffFvFFFFFFvFk.................', '.kfffFFFvFFFFFvFvk................',
      '.kfffFFFFvFFFFvFFk................', '.kffFFFFFFFFFFvFFvk...............', '.kvfFFFFFFvFFFFFFFk...............',
      '.kffvFFFFFFvFFFvFFvk..............', '.kffFvvFFFFFvFFvFFvk..............', '..kfFFFvFFFFFvFFvFvk..............',
      '..kvvvvFFvvFFFFFvFvk..............', '...kvvvFvvvvvFvFFFvk..............', '....kkkkvvvFFvvvvFvk..............',
      '........kkkkvFFvvFvk..............', '............kkFFFvvk..............', '..............kvvvvk..............',
      '...............kkkkk..............',
    ],
    // and as it should be
    right: [
      '..................................', '......kkkkk.......................', '....kkfffffkk.....................',
      '....kffvffffvk....................', '...kffffFFFFFvk...................', '...kfffFFvFFFvvk..................',
      '....kfFFFFvFFFFk..................', '....kvFFFFFvFFvFk.................', '.....kvvFFFFvFvFvk................',
      '......kkkvFFFFFvFk................', '.........kkvFvFvFvk...............', '...........kvvvFFvk...............',
      '............kkvvFvk...............', '..............kFvFk...............', '..............kfFFvk..............',
      '...............kvvvk..............', '................kkkk..............',
    ],
  };
  /* a wing behind the seed; it starts so many rows above the seed's top. The seed keeps its place in the middle of 34 px */
  const UPS = { limp: 7, huge: 15, right: 13 };
  const key = (w, foot) => {
    const u = UPS[w], g = [...Array.from({ length: u }, () => wide('')), ...[...seed.map(r => '.' + r + '.'), ...foot].map(r => wide('........' + r))].map(r => [...r]);
    WING[w].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && g[j] && g[j][i] === '.') g[j][i] = c; }));
    return { rows: g.map(r => r.join('')), eyes: [[11, u + 4], [18, u + 4]], eye: 'm', mouth: [17, u + 10], skin: 'A', mid: { r: [u + 9, u + 3], c: [16, 15] } };
  };
  /* in the air the wing goes round: long as it crosses, short as it comes towards you */
  const spin = blade => ({ rows: [...blade.slice(0, 8), ...seed.map((r, j) => [...wide('.........' + r)].map((c, i) => c === '.' && !j ? blade[8][i] : c).join('')), wide('...........kkk....kkk')], eyes: [[11, 12], [18, 12]], eye: 'm', mouth: [17, 18], skin: 'A', mid: { r: [17, 11], c: [16, 15] } });
  const LONG = [
    '..................................', '.........................kkkkkk...', '......................kkkffffffk..',
    '.....................kfvvvvfffvvk.', '...................kkffffffFvvFvk.', '.................kkffffvvvvFFFvvk.',
    '................kfffvvvvvvvvvvvk..', '...............kvvvvvvvkkkkkkkkk..', '................kkkkkkk...........',
  ];
  const SHORT = [
    '..................................', '....................kkkk..........', '...................kffffk.........',
    '..................kffffvvk........', '.................kfffvFFvk........', '................kffvvFvvvk........',
    '................kfvvvvvvk.........', '...............kvvvvkkkkk.........', '................kkkk..............',
  ];
  const TURN = [{ f: 'spinA', flip: false }, { f: 'spinB', flip: false }, { f: 'spinA', flip: true }, { f: 'spinB', flip: true }];
  const from = s => Math.max(18, s.end - 112), to = s => s.end - 20;
  CRITTERS.add({
    id: 'maple-key', page: 'star-wars-battlefront', anchor: 'img[src*="StarWars_shot2"]', w: 128, h: 40,
    pal: { A: '#B9763E', a: '#DDA066', D: '#814A22', F: '#EBCB8B', f: '#FFF0C6', v: '#B98F4C' },
    art: {
      limp: key('limp', FEET), limpA: key('limp', A), limpB: key('limp', B),
      huge: key('huge', FEET), hugeA: key('huge', A), hugeB: key('huge', B),
      right: key('right', FEET), spinA: spin(LONG), spinB: spin(SHORT),
    },

    async run(s) {
      const F = s.floor, x0 = from(s), x1 = to(s), a = s.sprite('limp', { x: x0, shadow: 8, eye: 'shut' });
      /* the next go is yours to start; after the first, it will not wait for ever */
      const cue = async first => {
        for (let shown = 0; ;) {
          const e = await (first && !s.isNear ? s.next('near', 'tap') : s.next(first ? 1700 : 2300, 'tap', ...(first ? ['away'] : [])));
          if (e.type === 'tap' || (e.type === 'idle' && !first)) return;
          if (e.type === 'near') { a.set({ eye: '' }); await s.hop(a, { h: 2, ms: 100 }); }
          if (e.type === 'away') { await s.wait(350); if (!s.isNear) a.set({ eye: 'shut' }); }
          // crouched, looking down the runway, and then not quite daring to
          if (e.type === 'idle' && ++shown < 4) { await s.play(a, [[{ look: [1, 0], q: 2 }, 260], [{ q: 0, y: F - 2 }, 80], [{ y: F, q: 1 }, 80], [{ q: 0, look: 'pointer' }, 0]]); }
        }
      };
      let turn = 0;
      const fly = p => a.set(Object.assign({ q: 0, lean: 0, shadow: 6 }, TURN[turn++ % 4], p));
      const crouch = () => s.play(a, [[{ look: [1, 0], q: 1, eye: '', mouth: '' }, 90], [{ q: 2 }, 110]]);
      await cue(true);
      s.busy = true;

      // one: hardly off the ground when it stops turning
      await crouch();
      s.fx('dust', a.x - 8, F);
      for (const [dx, y] of [[4, 5], [4, 9], [3, 12], [2, 14]]) { fly({ x: a.x + dx, y: F - y, eye: 'happy' }); await s.wait(55); }
      await s.play(a, [[{ f: 'limp', flip: false, eye: 'wide', mouth: 'o', look: [0, 1] }, 240]]);
      for (const y of [9, 2]) { a.set({ y: F - y }); await s.wait(45); }
      a.set({ y: F, q: 2, eye: 'tight', mouth: 'wavy', shadow: 8 });
      s.fx('dust', a.x - 10, F); s.fx('dust', a.x + 10, F, { flip: true });
      await s.wait(420);
      // so: more wing
      await s.play(a, [[{ q: 0, eye: '', mouth: 'flat', look: [-1, 0] }, 300], [{ q: 1, eye: 'tight', mouth: 'grit' }, 160], [{ f: 'huge', q: -1, eye: 'wide', mouth: 'o' }, 130], [{ q: 0, eye: '', look: [-1, -1], mouth: 'grin' }, 320], [{ look: 'pointer', mouth: 'smile' }, 0]]);
      await cue();

      // two: much too much, all the way to the end of the page
      await crouch();
      s.fx('dust', a.x - 8, F);
      const wall = s.w - 9;
      for (let i = 1; a.x < wall; i++) { fly({ x: Math.min(wall, a.x + 13), y: F - Math.min(11, i * 5), eye: i < 2 ? 'happy' : 'wide', mouth: 'o' }); await s.wait(50); }
      s.fx('hit', wall - 2, F - 16);
      a.set({ f: 'hugeB', flip: false, q: -2, eye: 'tight', mouth: 'grit', shadow: 0 });
      await s.wait(170);
      for (const y of [8, 4, 0]) { a.set({ y: F - y }); await s.wait(70); }
      await s.play(a, [[{ f: 'huge', q: 2, shadow: 8, mouth: 'wavy' }, 260], [{ q: 0, eye: 'half' }, 200]]);
      a.set({ flip: true, look: [-1, 0], mouth: 'flat' });
      await s.walk(a, x0, { frames: ['hugeA', 'hugeB'], step: 5, ms: 45 });
      // so: a little less
      await s.play(a, [[{ f: 'huge', flip: false, eye: '', look: [-1, -1] }, 260], [{ q: 1, eye: 'tight', mouth: 'grit' }, 150]]);
      s.fx('crumbs', a.x - 12, F, { y: F - 14 });
      await s.play(a, [[{ f: 'right', q: -1, eye: '', mouth: '' }, 120], [{ q: 0 }, 240]]);
      s.fx('spark', a.x - 8, F - 23);
      await s.play(a, [[{ look: 'pointer', mouth: 'smile' }, 160]]);
      await cue();

      // three
      s.found();
      await crouch();
      const n = 22, top = 15;
      for (let i = 1; i <= n; i++) { const k = i / n, e = k * k * (3 - 2 * k); fly({ x: Math.round(x0 + (x1 - x0) * e), y: Math.round(F - top * Math.sin(Math.PI * k)), eye: 'happy', mouth: 'smile' }); await s.wait(50); }
      await s.play(a, [[{ f: 'right', flip: false, y: F, q: 1, shadow: 8, eye: 'shut' }, 130], [{ q: 0 }, 260]]);
      // yes. That is how it should feel
      await s.play(a, [[{ eye: '', look: [0, 0] }, 260], [{ q: 1, eye: 'shut' }, 130], [{ q: 0, eye: '' }, 130], [{ q: 1, eye: 'shut' }, 130], [{ q: 0, eye: 'happy' }, 380], [{ q: 2 }, 100]]);
      for (let i = 1; a.y > -2; i++) { fly({ x: a.x + (i % 2), y: a.y - Math.min(7, 2 + i), eye: 'happy', mouth: 'smile', shadow: i < 4 ? 5 : 0 }); await s.wait(50); }
      s.leave();
    },

    async still(s) {
      const F = s.floor, x0 = from(s), a = s.sprite('limp', { x: x0, shadow: 8 });
      await s.next('tap'); a.set({ f: 'huge', x: x0 + 12, eye: 'tight', mouth: 'wavy' });
      await s.next('tap'); a.set({ f: 'right', x: x0, eye: '', mouth: '' });
      await s.next('tap');
      s.found();
      a.set({ x: to(s), eye: 'happy', mouth: 'smile', y: F });
      s.leave();
    },
  });
})();
