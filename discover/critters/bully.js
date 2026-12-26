/* Bully: five burrs ring the pointer, and only the one holding the gold seed goes in. It passes the seed to its left, and the next one goes */
(() => {
  const burr = {
    rows: [
      '......hhh......',
      '....khTnTh.k...',
      '..k..khnhkk..k.',
      '...kkgGGGGGkk..',
      '...kgGGGGGGGk..',
      '.kkgGGGGGGGGGkk',
      '..kgGGGGGGGGDk.',
      '..kGGGGGGGGGDk.',
      '.kkGGGGGGGGGDkk',
      '..kGGGGGGGGDDk.',
      '...kGGGGGGDDk..',
      '..kkkDDDDDDkkk.',
      '.k...kkkkkk...k',
    ],
    eyes: [[4, 5], [9, 5]], eye: 's', mouth: [8, 10], lips: 'none', mid: { r: [4, 10], c: [5, 11] }, skin: 'G',
  };
  const N = 5, TIP = 9, PEEK = 3, RX = 25, RY = 5;
  const holes = s => [0, 17, 31, 50, 66].map(d => s.end - 76 + d);
  /* slot i of the ring round c, clockwise from the back; the front of the ring stands on the floor */
  const slot = (s, c, i) => { const a = -Math.PI / 2 + i / N * Math.PI * 2; return { x: Math.round(c + RX * Math.cos(a)), y: Math.round(s.floor - RY + RY * Math.sin(a)) }; };
  const centre = (s, x) => Math.max(RX + 8, Math.min(s.w - RX - 9, Math.round(x)));
  CRITTERS.add({
    id: 'token', page: 'bully', anchor: 'img[src*="bully_scholarship_crowd"]', w: 92, h: 33,
    pal: { G: '#A3A83E', g: '#D2D778', D: '#6F7428' },
    art: {
      burr,
      gold: ['...k...', '..kyk..', '.kyYYk.', '.kyYYk.', 'kyYYYOk', 'kYYYOOk', '.kkkkk.'],
    },

    async run(s) {
      const F = s.floor, home = holes(s);
      home.forEach(x => s.sprite('mound', { x, y: F + 1, z: -20, hot: false }));
      const front = home.map(x => s.sprite('mound', { x, y: F + 1, z: 40, hot: false }));
      const gang = home.map(x => s.sprite('burr', { x, sink: TIP, eye: 'shut' }));
      const all = fn => Promise.all(gang.map(fn));
      let met = false;
      while (!met) {
        await s.next('near');
        await all(async (b, i) => { await s.wait(i * 35); b.set({ eye: '' }); await s.rise(b, PEEK); });
        // a pointer has to rest there; a finger has to tap
        const touch = s.how === 'touch';
        let x = s.p ? s.p.x : home[2], early = null;
        if (touch) { early = await s.next('tap', 'away'); if (early.type === 'tap') x = early.x; } else { await s.wait(380); if (s.p) x = s.p.x; }
        if (s.isNear) {
          s.busy = true;
          met = await this.ring(s, { gang, front, home, all, x, touch });
          s.busy = false;
        }
        await all(async b => { await s.rise(b, TIP); b.set({ eye: 'shut' }); });
        if (!met && s.isNear) await s.next('away');
      }
      s.leave();
    },

    /* true once somebody has been bumped */
    async ring(s, { gang, front, home, all, x, touch }) {
      const F = s.floor, seen = s.scrolls;
      let c = centre(s, x), met = false, who = 2;
      const over = () => !s.isNear || s.scrolls !== seen;
      front.forEach(m => m.set({ hidden: true }));
      s.fx('crumbs', home[1], F); s.fx('crumbs', home[3], F);
      const to = async (b, i, ms) => { const p = slot(s, c, i); b.set({ z: p.y - F }); await s.hop(b, { x: p.x, y: p.y, h: 4, ms }); };
      gang.forEach(b => b.set({ sink: 0, shadow: 6 }));
      // hole to slot from left to right, so nobody crosses: the back one is slot 0
      const order = [3, 4, 0, 1, 2];
      const at = i => order[i];
      await all((b, i) => to(b, at(i), 200 + i * 30));
      const held = () => gang[order.indexOf(who)];
      const gold = s.sprite('gold', { x: held().x, y: held().y - 12, z: 30, hot: false });
      s.fx('spark', gold.x, gold.y - 2);
      for (let n = 0; n < 10; n++) {
        if (n && over()) break;
        if (touch) { if (n && (await s.next('tap', 'away', 'scroll')).type !== 'tap') break; } else await s.wait(n ? 230 : 420);
        if (over()) break;
        // the ring shuffles after the pointer
        const want = centre(s, s.p ? s.p.x : c);
        if (Math.abs(want - c) > 9) {
          c = want;
          const b = held(), follow = setInterval(() => { try { gold.set({ x: b.x, y: b.y - 12 }); } catch (e) { clearInterval(follow); } }, 40);
          await all((o, i) => to(o, at(i), 160));
          clearInterval(follow);
          gold.set({ x: b.x, y: b.y - 12 });
          if (over()) break;
        }
        const b = held(), p0 = { x: b.x, y: b.y }, side = Math.sign(b.x - c) || 1;
        // everyone watches; only the holder moves
        b.set({ q: 1 });
        await s.wait(110);
        const y = F - RY, bump = async (to, ms) => { const x0 = b.x, y0 = b.y, k = Math.round(ms / 45); for (let i = 1; i <= k; i++) { const t = i / k; b.set({ x: Math.round(x0 + (to.x - x0) * t), y: Math.round(y0 + (to.y - y0) * t - 16 * t * (1 - t)), q: i < k ? -1 : 0, z: y - F + 1 }); gold.set({ x: b.x, y: b.y - 13 }); await s.wait(45); } };
        await bump({ x: c + side * 7, y }, 135);
        b.set({ eye: 'tight', q: 1 });
        s.fx('hit', c + side, y - 3);
        if (!met) { met = true; s.found(); }
        await s.wait(110);
        b.set({ eye: '' });
        await bump(p0, 180);
        b.set({ q: 0, z: p0.y - F });
        // to the one on its left
        who = (who + 1) % N;
        const nx = held(), g0 = { x: gold.x, y: gold.y };
        for (let i = 1; i <= 4; i++) { gold.set({ x: Math.round(g0.x + (nx.x - g0.x) * i / 4), y: Math.round(g0.y + (nx.y - 12 - g0.y) * i / 4 - 20 * (i / 4) * (1 - i / 4)) }); await s.wait(45); }
        nx.set({ q: 1 });
        await s.wait(60);
        nx.set({ q: 0 });
      }
      // you have gone, or it has gone round twice: back to their holes
      gold.remove();
      await all((b, i) => { b.set({ z: 0 }); return s.hop(b, { x: home[i], y: F, h: 3, ms: 220 + i * 25 }); });
      front.forEach(m => m.set({ hidden: false }));
      gang.forEach(b => b.set({ shadow: 0 }));
      return met;
    },

    /* reduced motion: the ring, with the holder in the middle of it */
    async still(s) {
      const F = s.floor, home = holes(s);
      const front = home.map(x => s.sprite('mound', { x, y: F + 1, z: 40, hot: false }));
      const gang = home.map(x => s.sprite('burr', { x, sink: TIP, eye: 'shut' }));
      for (;;) {
        await s.next('near');
        gang.forEach(b => b.set({ sink: PEEK, eye: '' }));
        if (s.how === 'pointer') { await s.wait(380); if (s.isNear) break; } else if ((await s.next('tap', 'away')).type === 'tap') break;
        gang.forEach(b => b.set({ sink: TIP, eye: 'shut' }));
      }
      s.found();
      const c = centre(s, s.p ? s.p.x : home[2]);
      front.forEach(m => m.remove());
      gang.forEach((b, i) => { const p = i === 2 ? { x: c, y: F - RY } : slot(s, c, [3, 4, 0, 1, 2][i]); b.set({ x: p.x, y: p.y, z: p.y - F, sink: 0, shadow: 6 }); });
      s.sprite('gold', { x: c, y: F - RY - 12, z: 30, hot: false });
      s.leave();
    },

    /* later in the same visit: asleep in their holes */
    after(s) { holes(s).forEach(x => { s.sprite('burr', { x, sink: TIP, eye: 'shut' }); s.sprite('mound', { x, y: s.floor + 1, z: 1 }); }); },
  });
})();
