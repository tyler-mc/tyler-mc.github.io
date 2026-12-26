/* Pistol Whip: a poppy pod is a maraca. Give it four beats and it plays the fifth */
(() => {
  const leaf = ['........kSk........', '........kSk.hhh....', '........kSkhTTTh...', '........kSnTnnh....', '........kSnhh......', '........kSk........', '........kSk........'];
  const pod = eyes => ({
    rows: [
      '....kkk.kkk.kkk....',
      '...kcCckcCckcCck...',
      '...kCCCCCCCCCCCk...',
      '....kkDDDDDDDkk....',
      '......kGGGGGk......',
      '....kkgGGdGGDkk....',
      '..kkggGGGdGGGGDDkk..'.replace('GGGGDD', 'GGGDD'),
      '.kgggGGGGdGGGGGDDk.',
      'kggGGGGGGdGGGGGGDDk',
      'kgGGGGGGGdGGGGGGDDk',
      'kgGGGGGGGdGGGGGGDDk',
      'kgGGGGGGGdGGGGGGDDk',
      'kGGGGGGGGGGGGGGGDDk',
      'kGooGGGGGGGGGGGooDk',
      '.kGGGGGGGGGGGGGDDk.',
      '..kkGGGGGGGGGDDkk..',
      '....kkkDDDDDkkk....',
      '.......kkkkk.......',
      ...leaf,
    ],
    eyes, eye: 'm', mouth: [9, 13], skin: 'G', mid: { r: [15, 7], c: [9, 8] },
  });
  const N = 4;
  /* where its seeds come down, from the stalk. The first four grow */
  const SPOTS = [-13, 14, -23, -32, 19, -18, -28, 11, -37];
  const at = s => s.end - 18;
  CRITTERS.add({
    id: 'rattle', page: 'pistol-whip', anchor: 'img[src*="pistolwhip_drumgun.webp"]', w: 56, h: 32,
    pal: { G: '#9CBFA6', g: '#CBE3CF', D: '#6A9179', d: '#7FA68C', c: '#EBD6A0', C: '#C2A262', S: '#7FA68C' },
    art: {
      pod: pod([[3, 7], [11, 7]]),
      seed: ['kk', 'kk'],
      note: ['...kk..', '...kwk.', '...k.k.', '...k...', '.kkk...', 'kkkk...', '.kk....'],
      notes: ['..kkkkkk', '..k....k', '..kkkkkk', '..k....k', '.kk...kk', 'kkk..kkk', '.k....k.'],
      sprout: ['.hh..hh.', 'hTTnhTTh', '.hhnhhh.', '...n....'],
      sprout0: ['.hn.', '..n.'],
    },

    /* out of the holes under its crown, down to the ground, where they stay */
    spill(s, a, n) {
      this.lie = (this.lie || []).filter(o => s.sprites.includes(o));
      for (let i = 0; i < n; i++) {
        const d = SPOTS[this.lie.length % SPOTS.length], side = Math.sign(d), x0 = a.x + side * 6, x1 = at(s) + d, o = s.sprite('seed', { x: x0, y: s.floor - 20, z: 12, hot: false });
        // the ground only holds so many; the rest bounce off
        if (this.lie.length < SPOTS.length) this.lie.push(o); else o.extra = true;
        (async () => {
          for (let k = 1; k <= 7; k++) { const t = k / 7; o.set({ x: Math.round(x0 + (x1 - x0) * t), y: Math.round(s.floor - 20 + 20 * t - 26 * t * (1 - t)) }); await s.wait(45); }
          if (o.extra) o.remove();
        })();
      }
    },
    async note(s, x, y, f = 'note', dx = 1) {
      const o = s.sprite(f, { x, y, z: 60, hot: false });
      for (let k = 0; k < 6; k++) { await s.wait(80); o.set({ x: o.x + dx * (k % 2 ? 2 : 1), y: o.y - 1 }); }
      o.remove();
    },
    /* one beat: over, back, and a rattle that dies down */
    async shake(s, a, big) {
      const k = this.k = (this.k || 0) + 1, dir = this.dir = -(this.dir || -1), n = big ? 6 : 4;
      this.spill(s, a, big ? 4 : 2);
      this.note(s, a.x + dir * 13, s.floor - (big ? 17 : 14), big ? 'notes' : 'note', dir);
      for (const [lean, q, ms] of [[n, 1, 50], [-n, 0, 60], [n - 1, 0, 50], [-2, 0, 50], [1, 0, 50], [0, 0, 0]]) {
        if (this.k !== k) return;   // the next beat cuts this one short
        a.set({ lean: lean * dir, q, eye: big ? 'happy' : lean ? 'tight' : '', mouth: big ? 'grin' : 'smile' });
        await s.wait(ms);
      }
    },

    async run(s) {
      const x = at(s), F = s.floor;
      s.sprite('mound', { x, y: F + 1, z: 9, hot: false });
      const a = s.sprite('pod', { x, sink: 1, eye: 'shut' });
      let beats = [], tries = 0, shown = false;
      for (;;) {
        const e = await (s.isNear ? s.next(1500, 'tap', 'away') : s.next('near', 'tap'));
        if (e.type === 'near') { await s.play(a, [[{ eye: '', lean: 2 }, 110], [{ lean: -2 }, 110], [{ lean: 1 }, 90], [{ lean: 0 }, 0]]); continue; }
        if (e.type === 'away') { beats = []; shown = false; a.set({ mouth: '' }); await s.wait(350); if (!s.isNear) a.set({ eye: 'shut' }); continue; }
        // nobody has moved: two beats of its own, once, for them to go on with
        if (e.type === 'idle') { if (!shown) { shown = true; beats = []; for (let i = 0; i < 2; i++) { this.shake(s, a); await s.wait(380); } a.set({ mouth: '', eye: '' }); } continue; }
        shown = true;
        if (beats.length && e.t - beats[beats.length - 1] > 1600) beats = [];
        beats.push(e.t);
        this.shake(s, a);
        if (beats.length < N) continue;
        const gaps = beats.slice(1).map((t, i) => t - beats[i]);
        if (tries || Math.max(...gaps) < Math.min(...gaps) * 2.3) { s.found(); await s.wait(Math.max(330, Math.min(650, (beats[N - 1] - beats[0]) / (N - 1)))); break; }
        // that was no beat: a tilt of the head, and this is how it goes. After that any four will do
        tries++; beats = [];
        await s.wait(330);
        await s.play(a, [[{ lean: 4, eye: '', mouth: 'flat', look: [0, 0] }, 620], [{ lean: 0, look: 'pointer' }, 120]]);
        for (let i = 0; i < N; i++) { this.shake(s, a); await s.wait(360); }
        a.set({ eye: '', mouth: 'smile' });
      }
      // the fifth beat is its own
      this.shake(s, a, true);
      this.note(s, x + 3, F - 24, 'note', 1);
      await s.wait(420);
      this.k++;
      await s.play(a, [[{ eye: 'happy', mouth: 'smile', lean: 0, q: 0 }, 160], [{ lean: -4 }, 60], [{ lean: -8, q: 1, eye: 'shut' }, 380], [{ lean: -4, q: 0 }, 60], [{ lean: 0, eye: '', look: [1, 0] }, 140]]);
      // up by the root, and away on its one leg, in time
      await s.play(a, [[{ q: 2 }, 110], [{ q: -1, sink: 0, y: F - 4 }, 60]]);
      s.fx('crumbs', x, F);
      a.set({ shadow: 5 });
      for (const d of [-13, 13]) { s.fx('dust', a.x, F); await s.hop(a, { x: a.x + d, y: F, h: 7, ms: 200, air: { q: -1, lean: d > 0 ? 2 : -2, look: [Math.sign(d), 0] }, land: { q: 1, lean: 0 } }); }
      // and one long jump, up behind the picture
      await s.play(a, [[{ q: 2, look: [0, -1] }, 110]]);
      s.fx('dust', a.x, F);
      a.set({ q: -2, eye: 'wide', shadow: 0 });
      for (let y = F - 9; y > -2; y -= 9) { a.set({ y }); await s.wait(50); }
      a.remove();
      // what it played stays behind, and grows
      for (const o of this.lie.slice(4)) o.remove();
      for (const f of ['sprout0', 'sprout']) { for (const o of this.lie.slice(0, 4)) { o.set({ f }); await s.wait(80); } await s.wait(140); }
      s.leave();
    },

    async still(s) {
      const x = at(s), a = s.sprite('pod', { x, sink: 1, eye: 'shut' });
      s.sprite('mound', { x, y: s.floor + 1, z: 9, hot: false });
      for (let n = 0; n < N;) {
        const e = await (s.isNear ? s.next('tap', 'away') : s.next('near', 'tap'));
        if (e.type !== 'tap') { a.set({ eye: e.type === 'near' ? '' : 'shut' }); continue; }
        n++;
        a.set({ lean: n % 2 ? 3 : -3, mouth: 'smile', eye: '' });
        s.sprite('seed', { x: x + SPOTS[n - 1], z: 12, hot: false });
        s.sprite('note', { x: x + (n % 2 ? 13 : -13), y: s.floor - (n > 2 ? 18 : 9), z: 60, hot: false });
      }
      s.found();
      a.set({ lean: 0, eye: 'happy', mouth: 'grin' });
      s.leave();
    },

    /* later in the same visit: seedlings where the seeds fell */
    after(s) { const x = at(s); s.sprite('mound', { x, y: s.floor + 1, z: 9 }); SPOTS.slice(0, 4).forEach(d => s.sprite('sprout', { x: x + d })); },
  });
})();
