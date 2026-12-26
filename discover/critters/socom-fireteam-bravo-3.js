/* SOCOM: Fireteam Bravo 3: a seed somebody drew in a notebook. The route it was given stops half way, so it draws the rest */
(() => {
  const doodle = [
    '...........tttt..', '........ttTtTtt..', '.......tTtTttt...', '.......gttt......', '.......g.........',
    '......ggg........', '....gg..ggg......', '...gg.....gg.....', '..gg.......gg....', '..g.........gg...',
    '.gg..........g...', '.g...........gg..', '.g............g..', '.gg...........g..', '.gg..........lg..',
    '..g........l.lg..', '..gg......l.lgg..', '...gg....l.lgg...', '....ggg.l.ggg....', '......ggggg......',
  ].map((r, j) => {   // paper inside the line
    const a = r.indexOf('g'), b = r.lastIndexOf('g');
    return j < 6 ? r : [...r].map((c, i) => c === '.' && i > a && i < b ? 'w' : c).join('');
  });
  const seed = foot => ({ rows: [...doodle, ...foot], eyes: [[2, 9], [9, 9]], eye: 'm', mouth: [7, 16], skin: 'w', mid: { r: [16, 8], c: [7, 6] } });
  const pencil = ['........kk', '.......kok', '......kSkk', '.....kYYk.', '....kYOk..', '...kYOk...', '..kYOk....', '.kBOk.....', '.kkk......', 'k.........'];
  const from = s => s.end - 96, LEAD = 34;   // how far the old route goes
  const cross = s => s.end - 12;
  CRITTERS.add({
    id: 'off-the-map', page: 'socom-fireteam-bravo-3', anchor: 'img[src*="FireteamBravo_shot1"]', w: 112, h: 36, shadow: false,
    pal: { g: '#4C4F55', l: '#A9ADB3', t: '#2E8F86', T: '#8AD6CD', S: '#B9C0C6', X: '#2C6FB5' },
    art: {
      seed: seed(['.....gg..gg......', '....ggg..ggg.....']), stepA: seed(['....gg....g......', '...ggg...........']), stepB: seed(['.....g....gg.....', '..........ggg....']),
      pencil,
      dash: ['ggg', '.gg'], bit: ['g', 'g'],
      x: ['XX.....XX', '.XX...XX.', '..XX.XX..', '...XXX...', '..XX.XX..', '.XX...XX.', 'XX.....XX'],
      huh: ['.ggg.', 'gg.gg', '...gg', '..gg.', '..g..', '.....', '..g..'],
    },
    /* what is on the paper already */
    map(s) {
      const F = s.floor, x0 = from(s);
      const dash = (x, y) => s.sprite('dash', { x, y, z: -2, hot: false });
      for (let x = x0 + 12; x <= x0 + LEAD; x += 6) dash(x, F + 1);
      dash(x0 + LEAD + 5, F + 2);
      s.sprite('x', { x: cross(s), y: F + 1, z: -1, hot: false });
      return { F, x0, x1: cross(s) };
    },
    /* the way it finds: up, along, down on to the cross, and on. y above the ground at x */
    way(s, x) {
      const a = from(s) + LEAD + 4, b = cross(s), k = (x - a) / (b - a);
      return k <= 0 || k >= 1 ? 0 : Math.round(9.5 * Math.sin(Math.PI * k) + 2.2 * Math.sin(Math.PI * 4 * k));
    },
    ink(s, x) { s.sprite('bit', { x, y: s.floor + 2 - this.way(s, x), z: -2, hot: false }); },

    async run(s) {
      const { F, x0, x1 } = this.map(s), a = s.sprite('seed', { x: x0, eye: 'shut' });
      let shown = 0;
      for (;;) {
        const e = await (s.isNear ? s.next(1700, 'tap', 'away') : s.next('near', 'tap'));
        if (e.type === 'tap') break;
        if (e.type === 'near') { a.set({ eye: '' }); await s.hop(a, { h: 3, ms: 100 }); }
        if (e.type === 'away') { await s.wait(350); if (!s.isNear) a.set({ eye: 'shut' }); }
        if (e.type === 'idle' && ++shown < 4) {   // it knows the way: along there. Shall we?
          a.set({ look: [1, 0] });
          for (const [dx, f, ms] of [[0, 'seed', 380], [2, 'stepA', 70], [4, 'stepB', 70], [6, 'seed', 480], [4, 'stepB', 70], [2, 'stepA', 70], [0, 'seed', 0]]) {
            if (s.early) break;   // a tap in the middle of this is an answer
            a.set({ x: x0 + dx, f, look: ms > 400 ? 'pointer' : [1, 0] });
            await s.wait(ms);
          }
          a.set({ look: 'pointer' });
        }
      }
      s.found();
      // by the book, as far as the book goes
      a.set({ eye: '', look: [1, 0], mouth: 'smile' });
      const edge = x0 + LEAD + 1;
      await s.walk(a, edge, { frames: ['stepA', 'stepB'], step: 3, ms: 60 });
      await s.play(a, [[{ f: 'seed', lean: 3, mouth: 'o', eye: 'wide', look: [1, 1] }, 200], [{ lean: -1 }, 90], [{ lean: 0, mouth: 'flat', eye: '' }, 260], [{ look: [1, 0] }, 260], [{ look: [0, 0] }, 260]]);
      // a shrug
      const huh = s.sprite('huh', { x: a.x + 12, y: F - 17, z: 20, hot: false });
      await s.play(a, [[{ q: -1, mouth: 'wavy' }, 340], [{ q: 0 }, 220]]);
      huh.remove();
      // well then
      s.fx('spark', a.x + 11, F - 17);
      const pen = s.sprite('pencil', { x: a.x + 12, y: F - 6, z: 5, hot: false });
      await s.play(a, [[{ mouth: 'grin', q: 1 }, 100], [{ q: 0, look: [1, 0] }, 180]]);
      const TIP = 12;   // the point is this far ahead of its feet
      let inked = edge + 2;
      const draw = async (end, step, ms) => {
        for (let i = 0; a.x < end; i++) {
          const x = Math.min(end, a.x + step), t = x + TIP;
          while (inked < t && inked < s.w + 4) this.ink(s, ++inked);
          a.set({ x, y: F - this.way(s, x), f: i % 2 ? 'stepA' : 'stepB' });
          pen.set({ x: t + 5, y: F + 2 - this.way(s, t) - i % 2 });
          await s.wait(ms);
        }
      };
      for (let i = 0; inked < a.x + TIP; i++) { this.ink(s, ++inked); pen.set({ x: inked + 5, y: F + 2 - this.way(s, inked) - i % 2 }); if (i % 2) await s.wait(45); }
      a.set({ mouth: 'smile' });
      await draw(x1, 2, 65);
      // there, and by its own road
      a.set({ f: 'seed', look: [0, 0], y: F });
      pen.set({ x: a.x + 12, y: F - 6 });
      await s.play(a, [[{ q: 1 }, 90], [{ q: 0, eye: 'happy', mouth: 'grin' }, 0]]);
      s.fx('spark', a.x - 11, F - 15);
      await s.hop(a, { h: 5, ms: 200 });
      await s.wait(420);
      a.set({ eye: '', look: [1, 0], mouth: 'smile' });
      await draw(s.w + 12, 3, 55);
      s.leave();
    },

    async still(s) {
      const { F, x1 } = this.map(s), a = s.sprite('seed', { x: from(s), eye: 'shut' });
      while ((await (s.isNear ? s.next('tap', 'away') : s.next('near', 'tap'))).type !== 'tap') a.set({ eye: s.isNear ? '' : 'shut' });
      s.found();
      this.whole(s);
      a.set({ x: x1, eye: 'happy', mouth: 'grin' });
      s.sprite('pencil', { x: x1 - 13, y: F - 4, z: 5, hot: false, flip: true });
      s.leave();
    },
    whole(s) { for (let x = from(s) + LEAD + 4; x < s.w + 2; x++) this.ink(s, x); },

    /* later in the same visit: the map, corrected */
    after(s) { this.map(s); this.whole(s); },
  });
})();
