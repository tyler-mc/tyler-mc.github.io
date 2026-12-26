/* Journey to Foundation: a dandelion seed under a glass bell does whatever your pointer does. Nod three times and it is free */
(() => {
  const top = ['......k.k.k.k......', '...k.kwkwkwkwk.k...', '....kwwwwwwwwwk....', '.k.kwwbwwbwwbwwk.k.', '..kwwwwbwwwbwwwwk..', '...kkwwwbwbwwwkk...', '.....kkkwbwkkk.....'];
  const body = ['........knk........', '......hhknk........', '.....hTTnnk........', '......kkkkkkk......', '....kkpPPPPPPkk....', '...kppPPPPPPPPdk...', '...kpPPPPPPPPPdk...', '...kPPPPPPPPPPdk...', '...kPPPPPPPPPPdk...', '...kPPPPPPPPPddk...', '....kPPPPPPPddk....', '.....kkPPPddkk.....', '.......kkkkk.......'];
  /* the face slides round the body: that is the turn of the head. The puff goes the other way */
  const tilt = (rows, d) => rows.map((r, j) => { const n = Math.round(d * (rows.length - j) / rows.length); return n > 0 ? '.'.repeat(n) + r.slice(0, -n) : n < 0 ? r.slice(-n) + '.'.repeat(-n) : r; });
  const seed = (dx, dy, puff = 0) => ({ rows: [...tilt(top, puff), ...body], eyes: [[4 + dx, 11 + dy], [11 + dx, 11 + dy]], eye: 's', mouth: [9 + dx, 16 + dy], lips: 'none', skin: 'P', mid: { r: [16, 12], c: [9, 8] } });
  const r = (c, n) => c.repeat(n);
  const glass = [
    r('.', 11) + 'kkkkk' + r('.', 11), r('.', 11) + 'kwiak' + r('.', 11), r('.', 12) + 'kkk' + r('.', 12),
    r('.', 9) + r('k', 9) + r('.', 9),
    '.......kk' + 'i' + r('.', 7) + 'a' + 'kk.......',
    '.....kk' + 'i' + r('.', 11) + 'a' + 'kk.....',
    '....k' + 'i' + r('.', 15) + 'a' + 'k....',
    '...k' + 'i' + r('.', 17) + 'a' + 'k...',
    '..k' + 'i..ii' + r('.', 14) + 'aa' + 'k..',
    '..k' + '..ii.' + r('.', 15) + 'a' + 'k..',
    '.k' + 'i..ii' + r('.', 16) + 'aa' + 'k.',
    '.k' + '..ii' + r('.', 18) + 'a' + 'k.',
    ...Array.from({ length: 6 }, () => '.k' + '..i' + r('.', 19) + 'a' + 'k.'),
    ...Array.from({ length: 4 }, () => '.k' + r('.', 22) + 'a' + 'k.'),
    '.k' + 'i' + r('.', 20) + 'aa' + 'k.',
    'k' + 'ii' + r('a', 23) + 'k',
    r('k', 27),
  ];
  const POSE = { up: { f: 'up', look: [0, -1] }, down: { f: 'down', look: [0, 1] }, left: { f: 'left', look: [-1, 0] }, right: { f: 'right', look: [1, 0] } };
  const at = s => s.end - 18;
  const TURN = 5;   // art px a pointer has to go back before it counts as a nod and not a wobble
  CRITTERS.add({
    id: 'nod', page: 'journey-to-foundation', anchor: 'img[src*="MentalicsStoryboard"]', w: 66, h: 34,
    pal: { P: '#8068D6', p: '#B3A2F2', d: '#5641A3', i: '#CDEBF0', a: '#8FBCC6', e: '#A9713F', f: '#D49A62', g: '#6E4324' },
    art: {
      seed: seed(0, 0), up: seed(0, -1, 1), down: seed(0, 2, -2), left: seed(-1, 0, 2), right: seed(1, 0, -2),
      glass, stand: ['k' + r('k', 29) + 'k', 'k' + r('f', 24) + r('e', 5) + 'k', 'k' + r('e', 20) + r('g', 9) + 'k', '.' + r('k', 29) + '.'],
    },
    build(s) {
      const x = at(s), F = s.floor;
      s.sprite('stand', { x, z: 0, shadow: 14 });
      return { x, F, rim: F - 3, a: s.sprite('seed', { x, y: F - 5, z: 1, eye: 'shut', look: [0, 0] }), bell: s.sprite('glass', { x, y: F - 3, z: 5 }) };
    },

    async run(s) {
      const { x, F, rim, a, bell } = this.build(s);
      let nods = 0, shakes = 0, dir = '', ext = null, asked = false, lastScroll = 0;
      // each nod shakes the bell a little looser
      const nod = async () => { nods++; shakes = 0; bell.set({ y: rim - nods, lean: 0 }); await s.wait(60); if (nods < 3) bell.set({ y: rim - nods + 1 }); };
      const pose = p => { a.set(Object.assign({ eye: '', y: F - 5 + (p === 'down' ? 1 : 0) }, POSE[p])); dir = p; };
      const own = async () => { pose('up'); await s.wait(170); pose('down'); await s.wait(170); };
      while (nods < 3) {
        const e = await (s.isNear ? s.next(1300, 'move', 'tap', 'away', 'scroll') : s.next('near', 'tap'));
        if (e.type === 'near') { ext = null; dir = ''; a.set({ eye: '', f: 'seed', look: 'pointer' }); if (s.how !== 'pointer') await s.wait(250); continue; }
        if (e.type === 'away') { nods = shakes = 0; asked = false; bell.set({ y: rim }); a.set({ f: 'seed', look: 'pointer', y: F - 5 }); await s.wait(300); if (!s.isNear) a.set({ eye: 'shut' }); continue; }
        // a pointer that rests gets asked: it nods first
        if (e.type === 'idle') { if (!asked) { asked = true; await own(); await own(); a.set({ f: 'seed', look: 'pointer', y: F - 5 }); dir = ''; ext = null; } continue; }
        if (e.type === 'tap') {   // a finger has nothing to nod with but itself
          bell.set({ x: x + 1 }); await s.wait(50); bell.set({ x }); await own(); await nod(); continue;
        }
        if (e.type === 'scroll') {
          if (s.how !== 'touch' || !e.dy) continue;
          const fresh = performance.now() - lastScroll > 160, to = e.dy > 0 ? 'down' : 'up';
          lastScroll = performance.now();
          if (to !== dir) { pose(to); if (to === 'down') await nod(); } else if (fresh) { pose(to === 'down' ? 'up' : 'down'); await s.wait(90); pose(to); await nod(); }
          continue;
        }
        if (!ext) { ext = { x: e.x, y: e.y }; continue; }
        // the furthest it went this way; turning back from there is the other half of the nod
        if (dir === 'down') ext.y = Math.max(ext.y, e.y); else if (dir === 'up') ext.y = Math.min(ext.y, e.y);
        if (dir === 'right') ext.x = Math.max(ext.x, e.x); else if (dir === 'left') ext.x = Math.min(ext.x, e.x);
        const dx = e.x - ext.x, dy = e.y - ext.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < TURN) continue;
        const to = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left', was = dir;
        ext = { x: e.x, y: e.y };
        if (to === was) continue;
        asked = true;
        pose(to);
        if (to === 'down' && was) await nod();
        // no means no: the bell settles again
        else if ((to === 'left' || to === 'right') && ++shakes > 1) { nods = 0; bell.set({ y: rim, x: x + (to === 'left' ? -1 : 1) }); await s.wait(50); bell.set({ x }); }
      }
      s.found();
      // up goes the bell, on its head, and off to one side
      await s.play(a, [[{ f: 'seed', q: 2, eye: 'tight', look: [0, 0], y: F - 4 }, 100], [{ q: -2, eye: 'wide', y: F - 6 }, 0]]);
      bell.set({ y: rim - 6 });
      await s.wait(90);
      for (const [dx, y, lean] of [[-6, 7, -2], [-13, 7, -4], [-20, 5, -4], [-26, 1, -2], [-29, -3, 0]]) { bell.set({ x: x + dx, y: rim - y, lean, z: 0 }); await s.wait(50); }
      s.fx('dust', x - 42, F);
      a.set({ q: 0, y: F - 3, eye: 'happy', shadow: 0 });
      await s.play(bell, [[{ x: x - 30 }, 50], [{ x: x - 29 }, 160]]);
      // yes. Yes
      for (let i = 0; i < 2; i++) await s.play(a, [[{ f: 'up', eye: '', look: [0, -1] }, 100], [{ f: 'down', eye: 'happy' }, 130]]);
      await s.play(a, [[{ f: 'seed', eye: '', look: [1, -1], q: 2 }, 130]]);
      // the wind has it
      let y = F - 3, i = 0;
      const lift = [5, 4, 3, 1, 0, -1, -1, 0, 1, 2, 1, 0, -1, -1];
      a.set({ q: -1 });
      while (a.x < s.w + 14) {
        y = Math.max(20, Math.min(F - 1, y - lift[i % lift.length]));
        a.set({ x: a.x + (i < 3 ? 1 : 3), y, q: i < 3 ? -1 : 0, f: lift[i % lift.length] < 0 ? 'left' : 'right', eye: i > 3 ? 'happy' : 'wide', look: [1, 0], shadow: 4 });
        i++;
        await s.wait(60);
      }
      s.leave();
    },

    async still(s) {
      const { x, F, a, bell } = this.build(s);
      for (;;) {
        await s.next('near', 'tap');
        a.set({ eye: '', look: 'pointer' });
        const e = await s.next('move', 'tap', 'away', 'scroll');
        if (e.type === 'away') { a.set({ eye: 'shut' }); continue; }
        // three turns of the pointer up or down, or a tap
        let from = e.y, dir = 0, n = e.type === 'move' ? 0 : 3;
        while (n < 3) {
          const m = await s.next('move', 'tap', 'away');
          if (m.type === 'tap') n = 3;
          if (m.type === 'away') break;
          if (m.type === 'move') { if (dir > 0) from = Math.max(from, m.y); if (dir < 0) from = Math.min(from, m.y); if (Math.abs(m.y - from) >= TURN) { const d = Math.sign(m.y - from); if (d !== dir) { dir = d; n++; a.set(POSE[d > 0 ? 'down' : 'up']); } from = m.y; } }
        }
        if (n >= 3) break;
        a.set({ f: 'seed', eye: 'shut' });
      }
      s.found();
      bell.set({ x: x - 29, y: F, z: 0 });
      a.set({ f: 'seed', y: F - 3, eye: 'happy' });
      s.leave();
    },

    /* later in the same visit: the bell, standing empty */
    after(s) { const { x, F, a, bell } = this.build(s); a.remove(); bell.set({ x: x - 29, y: F, z: 0 }); },
  });
})();
