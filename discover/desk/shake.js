/* Shake the mascot from side to side in your hand and seeds fly out of him and plant themselves. Put down, he is dizzy */
(() => {
  if (!window.ACT) return;
  const M = OS.mascot, G = window.MASCOT, P = OS.plants, desk = OS.desk;
  const MOST = 3;                       // seeds a shake
  // his pupils go round, each its own way
  const EYE = [[1, 1], [2, 1], [3, 1], [3, 2], [3, 4], [2, 4], [1, 4], [1, 3]];
  const eye = i => { const [x, y] = EYE[(i + 8) % 8], X = Math.min(x, 3), g = ['.kkkk.', 'kwwwwk', 'kwwwwk', 'kwwwwk', 'kwwwwk', 'kwwwwk', '.kkkk.'].map(r => [...r]); for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g[y + b][X + a] = 'k'; return g.map(r => r.join('')); };
  for (let i = 0; i < 8; i++) G.FACES['dizzy' + i] = { eye: eye(i), eyeR: eye(11 - i), mouth: { rows: i % 4 < 2 ? ['.kk.k', 'k..k.'] : ['k.kk.', '.k..k'], ox: -3, oy: 0 } };
  let shaken = 0;

  OS.on('mascot:grab', ({ carry }) => {
    shaken = 0;
    let far = carry.cx, dir = 0, turns = [], next = 3;
    const wide = () => 14 * ACT.px();
    const look = () => {
      if (M.carry !== carry) return;
      const x = carry.cx, d = x - far, t = performance.now();
      if (dir && Math.sign(d) === dir) far = x;
      else if (Math.abs(d) > wide()) { if (dir) turns.push(t); dir = Math.sign(d); far = x; }
      turns = turns.filter(n => t - n < 1300);
      if (window.HATOFF === carry) return;   // his hat has just flown: that is this swing's surprise (hat-off.js)
      if (turns.length >= next && shaken < MOST) { shaken++; next = 2; turns = []; FINDS.found('shake'); throwSeed(-dir); }
      requestAnimationFrame(look);
    };
    look();
  });

  /* bare desktop to land on: not a window, an icon or the bar */
  function spot(x0, y0, d) {
    const r = desk.getBoundingClientRect(), W = desk.clientWidth, H = desk.clientHeight, phone = OS.phone();
    for (let i = 0; i < 40; i++) {
      const s = i % 4 === 3 ? -d : d, x = Math.round(x0 + s * (70 + Math.random() * (phone ? 90 : 200) + i * 6)), y = Math.round(Math.min(H - 16, y0 + 40 + Math.random() * 150 + i * 6));
      if (x < 30 || x > W - 30 || y < 60 || P.crowd(x, y)) continue;
      const clear = (a, b) => { const n = document.elementsFromPoint(r.left + a, r.top + b).find(e => !e.closest('#buddy,.act,.pl')); return n === desk || n && n.closest('#wall') || n && n.id === 'seeds'; };
      if (clear(x, y - 4) && clear(x - 20, y - 30) && clear(x + 20, y - 30)) return { x, y };
    }
    return null;
  }
  let landing = false;
  /* one that has just flown in does not fall from the sky again */
  OS.on('plant:fall', ({ p }) => { if (!landing) return; P.draw(p.el, 'seed', 4, p.col); p.el.classList.add('act'); return true; });
  async function throwSeed(d) {
    const h = ACT.head(), at = spot(h.x, h.y, d || 1);
    if (!at) return;
    const put = () => { landing = true; try { P.add(at.x, at.y); } finally { landing = false; } };
    if (OS.reduce) { put(); return; }
    // the site's own seed: a brown kernel, turning over as it goes
    const seed = ACT.thing(['.kkkk.', 'kuUUVk', 'kuUUVk', 'kUUUVk', 'kUUVVk', '.kVVk.', '..kk..'], { x: h.x, y: h.y + 9 * ACT.px(), z: 4998 });
    await seed.leap({ x: at.x, y: at.y - 3, h: 16, spin: 2 * (d || 1), ms: 520 });
    seed.remove();
    put();
  }

  /* back on his feet, the world has not stopped */
  ACT.on('land', 20, () => {
    if (!shaken) return;
    shaken = 0;
    ACT.scene(async s => {
      if (OS.reduce) { s.pose({ face: 'dizzy1', lean: 1 }); await s.wait(1300); return; }
      await s.steps([[{ lv: 'S3', ft: 'splay', face: 'dizzy0', arms: [190, 350], fx: M.dust(0, 1) }, 70], [{ lv: 'S2', face: 'dizzy1', arms: [210, 330], fx: M.dust(1, 1) }, 80], [{ lv: 'T1', face: 'dizzy2', fx: M.dust(2) }, 90]]);
      // round and round, slower and slower, from one foot to the other
      const sway = [0, 1, 2, 3, 2, 1, 0, -1, -2, -3, -2, -1];
      for (let i = 0; i < 26; i++) {
        const n = sway[i % 12], big = i < 14 ? 1 : .6, a = Math.round(Math.abs(n) * big);
        s.pose({ face: 'dizzy' + (i + 3) % 8, lean: a, flip: n < 0 ? 1 : 0, lv: a > 1 ? 'S1' : 'rest', ft: a > 2 ? 'liftL' : 'stand', arms: a > 1 ? [180, 0] : [210, 330], lf: a > 1 ? 'b1' : 0 });
        await s.wait(75 + i * 3);
      }
      await s.steps([[{ blink: 1, face: 0 }, 110], [{ blink: 0 }, 160], [{ blink: 1 }, 90], [{ blink: 0, lv: 'T1', face: 'relief' }, 380]]);
    });
    return true;
  });
})();
