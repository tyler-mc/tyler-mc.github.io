/* Horizon Worlds: two peas who have not met, looking opposite ways. Tap one and it notices the other */
(() => {
  const tendril = ['........hh.....', '.......h..h....', '.......h.......'];
  const cap = ['...hTTnnnTTh...', '....kkTTTkk....'];
  const legs = ['..kUUkkkkkUUk..', '..kkkk...kkkk..'], legL = ['..kUUUkkkkkUk..', '..kkkkk........'], legR = ['..kUkkkkkUUUk..', '........kkkkk..'];
  const round = ['..kkgGGTGGGkk..', '.kggGGGGGGGGDk.', '.kgGGGGGGGGGDk.', 'kgGGGGGGGGGGGDk', 'kgGGGGGGGGGGGDk', 'kGGGGGGGGGGGGDk', 'kGGGGGGGGGGGGDk', '.kGGGGGGGGGDDk.', '.kGGGGGGGGDDDk.', '..kkGGGDDDDkk..'];
  // the other kind of pea: pale, wrinkled, a cap like a star and no tendril
  const star = ['....h..h..h....', '....hThThTh....', '.....hTTTh.....'], capB = ['..hhTTTnTTThh..', '....kkkTkkk....'];
  const creased = ['..kkpPPTPPPkk..', '.kpPPDPPPDPPQk.', '.kpPPPPPPPPPQk.', 'kpPPPPPPPPPPPQk', 'kPPPPPPPPPPPPQk', 'kPPPPPPPPPPPPQk', '.kPPPPPPPPPPQk.', 'kPPPPPPPPPPPQQk', '.kPPPPPPPQPQQk.', '..kkPQPPQQQkk..'].map(r => r.replace(/D/g, 'Q'));
  const pea = (top, body, foot, d) => ({ rows: [...top, ...body, ...foot], eyes: [[2 + (d < 0 ? -1 : d > 0 ? 2 : 0), 7], [8 + (d < 0 ? -2 : d > 0 ? 1 : 0), 7]], eye: 'm', mouth: [7 + d, 13], skin: body === round ? 'G' : 'P', mid: { r: [13, 6], c: [7, 8] } });
  const A = (f, d) => pea([...tendril, ...cap], round, f, d), B = (f, d) => pea([...star, ...capB], creased, f, d);
  const spots = s => { const r = s.end - 12; return [Math.max(12, r - 130), r]; };
  CRITTERS.add({
    id: 'peas', page: 'horizon-worlds', anchor: 'img[src*="HorizonWorlds_Plundershot"]', w: 134, h: 30,
    pal: { G: '#6FBF45', g: '#B4E38A', D: '#458A2C', P: '#D3DC7C', p: '#F0F4B8', Q: '#A3AC4C' },
    art: {
      a: A(legs, 0), aL: A(legs, -1), aR: A(legs, 1), aW1: A(legL, 1), aW2: A(legR, 1),
      b: B(legs, 0), bL: B(legs, -1), bR: B(legs, 1), bW1: B(legL, -1), bW2: B(legR, -1), bW3: B(legL, 1), bW4: B(legR, 1),
    },

    async run(s) {
      const F = s.floor, [xa, xb] = spots(s);
      const a = s.sprite('aL', { x: xa, shadow: 7, look: [-1, 0] }), b = s.sprite('bR', { x: xb, shadow: 7, look: [1, 0] });
      const kin = new Map([[a, { to: 1, f: 'a' }], [b, { to: -1, f: 'b' }]]), knows = new Set();
      const side = d => d > 0 ? 'R' : 'L';
      const away = p => { const k = kin.get(p); p.set({ f: k.f + side(-k.to), look: [-k.to, 0], eye: '', mouth: '' }); };
      const toward = p => { const k = kin.get(p); p.set({ f: k.f + side(k.to), look: [k.to, 0], eye: '' }); };
      // a glance at you, and then very much not at each other
      const shy = async p => { p.set({ f: kin.get(p).f, look: 'pointer' }); await s.hop(p, { h: 2, ms: 100 }); };
      while (knows.size < 2) {
        const e = await (s.isNear ? s.next(1700, 'tap', 'away') : s.next('near', 'tap'));
        if (e.type === 'near') { [a, b].forEach(p => { if (!knows.has(p)) shy(p); }); await s.wait(260); continue; }
        if (e.type === 'away') { await s.wait(300); if (!s.isNear) { [a, b].forEach(away); knows.clear(); } continue; }
        if (e.type === 'idle') {   // the one that has noticed tries to be noticed
          const p = [...knows][0], q = p || s.nearest(s.p ? s.p.x : xb);
          if (p) await s.hop(p, { h: 4, ms: 200 }); else { const d = kin.get(q).to; q.set({ look: [d, 0] }); await s.wait(420); q.set({ look: 'pointer' }); }
          continue;
        }
        const p = s.nearest(e.x), other = p === a ? b : a;
        if (knows.has(p)) { await s.hop(p, { h: 5, ms: 200 }); continue; }
        knows.add(p);
        p.set({ q: 1 });
        await s.wait(70);
        toward(p);
        p.set({ q: 0, eye: 'wide', mouth: 'o' });
        s.fx('spark', p.x + kin.get(p).to * 11, F - 13);
        await s.hop(p, { h: 5, ms: 150 });
        await s.play(p, [[{ eye: '', mouth: 'smile' }, 120]]);
        if (knows.size < 2) { if (other) away(other); }
      }
      s.found();
      await s.wait(160);
      // they meet in the middle, bump, and find they like it
      const mid = Math.round((a.x + b.x) / 2), gap = 8, far = mid - gap - a.x, n = Math.max(3, Math.round(far / 15));
      for (let i = 1; i <= n; i++) {
        const k = i / n, h = i < n ? 6 : 4;
        await Promise.all([s.hop(a, { x: Math.round(xa + far * k), h, ms: 150, air: { q: -1, f: i % 2 ? 'aW1' : 'aW2' }, land: { q: 1, f: 'aR' } }), s.hop(b, { x: Math.round(xb - far * k), h, ms: 150, air: { q: -1, f: i % 2 ? 'bW1' : 'bW2' }, land: { q: 1, f: 'bL' } })]);
      }
      s.fx('hit', mid, F - 7);
      a.set({ eye: 'tight', q: -1, x: mid - 7 }); b.set({ eye: 'tight', q: -1, x: mid + 7 });
      await s.wait(100);
      a.set({ q: 0, x: mid - 11, lean: -2 }); b.set({ q: 0, x: mid + 11, lean: 2 });
      await s.wait(110);
      a.set({ x: mid - 9, lean: 0, eye: '', mouth: 'flat' }); b.set({ x: mid + 9, lean: 0, eye: '', mouth: 'flat' });
      await s.wait(260);
      a.set({ eye: 'happy', mouth: 'smile', x: mid - 8 }); b.set({ eye: 'happy', mouth: 'smile', x: mid + 8 });
      await s.wait(120);
      await Promise.all([s.hop(a, { h: 3, ms: 150 }), s.hop(b, { h: 3, ms: 150 })]);
      a.set({ lean: 1 }); b.set({ lean: -1 });
      await s.wait(380);
      // and away together, in step
      a.set({ lean: 0, eye: '', look: [1, 0] }); b.set({ lean: 0, eye: '', look: [-1, 0], f: 'bL' });
      for (let i = 0; a.x < s.w + 12; i++) {
        a.set({ x: a.x + 3, y: F - i % 2, f: i % 2 ? 'aW1' : 'aW2' });
        b.set({ x: b.x + 3, y: F - i % 2, f: i > 9 && i < 16 ? 'bW' + (1 + i % 2) : 'bW' + (3 + i % 2), look: [i > 9 && i < 16 ? -1 : 1, 0] });
        await s.wait(55);
      }
      s.leave();
    },

    async still(s) {
      const [xa, xb] = spots(s), a = s.sprite('aL', { x: xa, shadow: 7, look: [-1, 0] }), b = s.sprite('bR', { x: xb, shadow: 7, look: [1, 0] }), knows = new Set();
      while (knows.size < 2) { const p = s.nearest((await s.next('tap')).x); knows.add(p); p.set({ f: p === a ? 'aR' : 'bL', look: [p === a ? 1 : -1, 0], mouth: 'smile' }); }
      s.found();
      const mid = Math.round((xa + xb) / 2);
      a.set({ x: mid - 8, eye: 'happy' }); b.set({ x: mid + 8, eye: 'happy' });
      s.leave();
    },
  });
})();
