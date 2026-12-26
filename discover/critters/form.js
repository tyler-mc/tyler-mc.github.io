/* FORM: three blocks in the wrong order, feet to the ceiling. Tap a block and it changes places with the one above */
(() => {
  const PITCH = 6;
  const block = ['kkkkkkkkkkkkkkkk', 'kcccccccccccccDk', 'kcCCCCCCCCCCCCDk', 'kcCCCCCCCCCCCCDk', 'kCCCCCCCCCCCCCDk', 'kDDDDDDDDDDDDDDk', 'kkkkkkkkkkkkkkkk'];
  const wide = ['.......', '.......', '.......', '.......', '.......', '.......', '.......'], sprig = ['.......', '..hhh..', 'nhTTTh.', 'nnnTTTh', '..hhhh.', '.......', '.......'];
  const leaf = ['..........hhh...', '.......hhhTTTh..', '......hTTnnTTh..', '.......nhhhhh...', '.......n........'];
  const shoes = ['.kUUUk....kUUUk.', 'kUUUUk....kUUUUk', 'kkkkkk....kkkkkk'];
  const blockEyes = { eyes: [[2, 1], [10, 1]], eye: 's', mouth: [8, 4], lips: 'flat', skin: 'C' };
  const whole = foot => ({ rows: [...leaf,
    '..kkkkknkkkkkk..', '.kcccccccccccck.', 'kccCCCCCCCCCCCDk', 'kcCCCCCCCCCCCCDk', 'kcCCCCCCCCCCCCDk', 'kcCCCCCCCCCCCCDk', 'kCCCCCCCCCCCCCDk', 'kCCCCCCCCCCCCCDk',
    'kCooCCCCCCCCooDk', 'kCCCCCCCCCCCCCDk', 'kCCCCCCCCCCCCDDk', '.kDDDDDDDDDDDDk.', '..kkkkkkkkkkkk..', ...foot],
    eyes: [[2, 8], [10, 8]], eye: 's', mouth: [8, 13], skin: 'C', mid: { r: [15, 7], c: [8, 7] } });
  const GOAL = ['feet', 'face', 'leaf'];   // from the floor up
  const at = s => s.end - 22;
  CRITTERS.add({
    id: 'muddle', page: 'form', anchor: 'img[src*="form_steam_spectacle"]', w: 58, h: 32,
    pal: { C: '#5AA2E0', c: '#A6D3F7', D: '#2F6CA6' },
    art: {
      leafUp: [...leaf, ...block], leafSide: block.map((r, j) => wide[j] + r + sprig[j]),
      face: Object.assign({ rows: block }, blockEyes),
      feetDown: [...block.slice(0, 3), 'kkkkkkkkkkkkkkkk', ...shoes], feetKick: [...block.slice(0, 3), 'kkkkkkkkkkkkkkkk', '...kUUUk.kUUUk..', '..kUUUUk.kUUUUk.', '..kkkkkk.kkkkkk.'],
      whole: whole(shoes), walkL: whole(['.kUUUk....kUUk..', 'kUUUUk....kkkk..', 'kkkkkk..........']), walkR: whole(['..kUUk....kUUUk.', '..kkkk....kUUUUk', '..........kkkkkk']),
    },
    build(s) {
      const x = at(s), F = s.floor;
      const B = { face: s.sprite('face', { x, eye: 'shut', mouth: 'wavy', z: 2 }), leaf: s.sprite('leafSide', { x, z: 1 }), feet: s.sprite('feetDown', { x, up: true, z: 1 }) };
      return { x, F, B, order: ['face', 'leaf', 'feet'] };
    },
    /* how each block looks in its place: feet kick at the ceiling when on top, a leaf is squeezed out at the side when not */
    dress(B, order) {
      order.forEach((n, i) => {
        const b = B[n];
        if (n === 'feet') b.set({ f: 'feetDown', up: i === 2 });
        if (n === 'leaf') b.set({ f: i === 2 ? 'leafUp' : 'leafSide' });
        if (n === 'face') b.set({ mouth: ['wavy', 'smile', 'o'][i], eye: '' });
      });
    },
    /* which pair a tap this high up changes over. The top one has nothing above it, so it goes under. Never the last pair again:
       that way every tap gets somewhere, and tapping one spot solves it too */
    pick(high, last) { const i = high >= PITCH ? 1 : 0; return i === last ? 1 - i : i; },
    set(B, order, F) { order.forEach((n, i) => B[n].set({ y: F - i * PITCH })); },

    async run(s) {
      const { x, F, B, order } = this.build(s);
      let shown = false, last = -1;
      B.face.set({ shadow: 8 });
      this.set(B, order, F);
      const kick = async n => { if (order[2] !== 'feet') return; for (let i = 0; i < n; i++) await s.play(B.feet, [[{ f: 'feetKick' }, 90], [{ f: 'feetDown' }, 90]]); };
      const swap = async i => {   // i and the one above it
        const low = B[order[i]], high = B[order[i + 1]], y0 = F - i * PITCH, y1 = y0 - PITCH, dir = i ? -1 : 1;
        s.sprites.forEach(b => b.set({ shadow: 0 }));
        low.set({ z: 5 });
        if (low === B.leaf) low.set({ f: 'leafUp' });
        if (low === B.feet || high === B.feet) B.feet.set({ up: false });
        const spin = low === B.face ? { eye: 'tight', mouth: 'flat' } : {};
        await s.play(low, [[{ x: x + dir * 7, ...spin }, 45], [{ x: x + dir * 14 }, 45], [{ x: x + dir * 18 }, 45]]);
        high.set({ y: y0 - 2 }); low.set({ y: y1 + 1 });
        await s.wait(45);
        high.set({ y: y0 }); low.set({ y: y1 - 3, x: x + dir * 15 });
        await s.wait(45);
        await s.play(low, [[{ x: x + dir * 8, y: y1 - 4 }, 45], [{ x: x + dir * 2, y: y1 - 2 }, 45], [{ x, y: y1, z: 1 }, 0]]);
        [order[i], order[i + 1]] = [order[i + 1], order[i]];
        this.dress(B, order);
        B[order[0]].set({ shadow: 8 });
        B.face.set({ z: 2 });
        if (order[i] === GOAL[i] || order[i + 1] === GOAL[i + 1]) {   // one that belongs there settles with a thud
          s.fx('dust', x - 10, F); s.fx('dust', x + 10, F, { flip: true });
          order.forEach((n, j) => { if (j) B[n].set({ y: F - j * PITCH + 1 }); });
          await s.wait(70);
          this.set(B, order, F);
        } else for (const d of [1, -1, 0]) { order.slice(1).forEach((n, j) => B[n].set({ x: x + d * (j + 1) })); await s.wait(60); }
      };
      while (order.join() !== GOAL.join()) {
        const e = await (s.isNear ? s.next(1700, 'tap', 'away') : s.next('near', 'tap'));
        if (e.type === 'near') { B.face.set({ eye: '' }); await kick(2); continue; }
        if (e.type === 'away') { shown = false; await s.wait(400); if (!s.isNear) B.face.set({ eye: 'shut' }); continue; }
        if (e.type === 'idle') { if (!shown) { shown = true; B.face.set({ look: [0, -1] }); await kick(2); await s.wait(200); B.face.set({ look: 'pointer' }); } continue; }
        shown = true;
        s.busy = true;
        await swap(last = this.pick(F - e.y, last));
        s.busy = false;
      }
      s.found();
      await s.wait(180);
      Object.values(B).forEach(b => b.remove());
      const a = s.sprite('whole', { x, shadow: 8, q: 2, eye: 'tight', mouth: 'flat' });
      s.fx('spark', x - 13, F - 14); s.fx('spark', x + 13, F - 9);
      await s.play(a, [[{}, 110], [{ q: -2, y: F - 1, eye: 'wide', mouth: 'o' }, 140], [{ q: 1, y: F, eye: 'happy', mouth: 'grin' }, 110], [{ q: 0 }, 260]]);
      // first thing: what is down there? Feet
      await s.play(a, [[{ eye: '', mouth: 'smile', look: [0, 1] }, 240], [{ f: 'walkL' }, 110], [{ f: 'walkR' }, 110], [{ f: 'whole', look: [1, 0] }, 160]]);
      await s.walk(a, s.w + 12, { frames: ['walkL', 'walkR'], step: 3, ms: 65 });
      s.leave();
    },

    async still(s) {
      const { x, F, B, order } = this.build(s);
      let last = -1;
      this.set(B, order, F);
      while (order.join() !== GOAL.join()) {
        const e = await (s.isNear ? s.next('tap', 'away') : s.next('near', 'tap'));
        if (e.type !== 'tap') { B.face.set({ eye: e.type === 'near' ? '' : 'shut' }); continue; }
        const i = last = this.pick(F - e.y, last);
        [order[i], order[i + 1]] = [order[i + 1], order[i]];
        this.dress(B, order);
        this.set(B, order, F);
      }
      s.found();
      Object.values(B).forEach(b => b.remove());
      s.sprite('whole', { x, shadow: 8, eye: 'happy', mouth: 'smile' });
      s.leave();
    },
  });
})();
