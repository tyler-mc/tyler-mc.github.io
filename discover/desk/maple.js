/* In autumn some seeds are maple keys: slower, spinning, blown aside, and planted where they come down. The leaves are orange */
(() => {
  if (!window.FLORA) return;
  const m = new Date().getMonth();
  const autumn = m >= 8 && m <= 10, P = OS.plants, { wait, frame } = BITS;
  const NUT = { A: '#B9763E', a: '#DDA066', D: '#814A22', F: '#EBCB8B', f: '#FFF0C6', v: '#B98F4C' };
  // the wing goes round: long as it crosses, short as it comes towards you
  const art = {
    long: ['...................', '............kkkkk..', '.........kkkfffffk.', '.......kkfffffvvFk.', '......kffvvvvFFFvk.', '.....kfvFFFFFvvvk..', '....kvvvvvvkkkkk...', '...kkkkkkkk........', '..kaaAAk...........', '.kaaAAADk..........', '.kaAAAADk..........', '.kAAAADDk..........', '..kADDDk...........', '...kkkk............'],
    short: ['...................', '.....kkkk..........', '....kfffFk.........', '....kffvFk.........', '....kfvFFk.........', '....kvFvk..........', '....kvvvk..........', '...kkkkkk..........', '..kaaAAk...........', '.kaaAAADk..........', '.kaAAAADk..........', '.kAAAADDk..........', '..kADDDk...........', '...kkkk............'],
  };
  const TURN = [{ f: 'long', flip: false }, { f: 'short', flip: false }, { f: 'long', flip: true }, { f: 'short', flip: true }];
  const FALL = { '#3DD16F': '#F2913A', '#2BB05A': '#C8552E', '#1F9D55': '#9A6231', '#157A41': '#6E4324' };

  FLORA.kind('maple', {
    draw(e) {
      const R = (a, b, w, h, c) => { e.x.fillStyle = c; e.x.fillRect(a, b, w, h); };
      e.base();
      if (e.st === 'seed' && e.fr > 2) {   // the wing still stands out of the earth
        R(9, 9, 1, 2, '#B98F4C'); R(10, 7, 2, 3, '#EBCB8B'); R(11, 6, 3, 3, '#EBCB8B'); R(13, 5, 1, 3, '#FFF0C6'); R(10, 7, 1, 1, '#FFF0C6'); R(12, 7, 1, 1, '#B98F4C');
        return;
      }
      FLORA.recolour(e.cv, FALL);
      if (e.st === 'sprout' && e.fr >= 3) { R(2, 8, 2, 1, '#F2913A'); R(4, 6, 1, 2, '#F2913A'); R(12, 9, 2, 1, '#F2913A'); R(11, 8, 1, 2, '#F2913A'); R(5, 9, 1, 1, '#FFC873'); R(10, 11, 1, 1, '#FFC873'); }
    },
  });
  if (!autumn) return;

  let n = 0;
  FLORA.on('fall', 20, ({ p }) => {
    // the second of a visit is one, so that nobody has to plant six; after that about one in six
    if (++n !== 2 && (n < 3 || Math.random() > 1 / 6)) return;
    p.fate = 'sprout';
    FINDS.found('autumn');
    if (OS.reduce) { FLORA.set(p, 'maple'); p.el.classList.add('act'); return true; }
    const from = { x: p.x, y: p.y }, side = Math.random() < .5 ? -1 : 1, off = [90, 70, 110, 52].flatMap(d => [side * d, -side * d]).find(d => FLORA.bare(p.x + d, p.y) && !P.crowd(p.x + d, p.y, p)) || 0;
    p.x += off;
    P.place(p);
    p.el.style.visibility = 'hidden';
    drift(p, from, off).catch(console.error);
    return true;
  });

  async function drift(p, from, off) {
    const s = new BITS.Sprite(OS.desk, art, NUT, { f: 'long', k: 3, x: from.x, y: -10, z: 2 }), top = Math.max(-30, from.y - 330), T = 1700, t0 = performance.now();
    for (let q = 0; q < 1 && P.all.has(p);) {
      const t = await frame() - t0;
      q = Math.min(1, t / T);
      // it slides from side to side on the way
      s.set({ ...TURN[Math.floor(t / 65) & 3], x: from.x + off * q + Math.sin(q * 9) * 16 * (1 - q), y: top + (from.y - top) * q });
    }
    if (P.all.has(p)) {
      s.set({ f: 'long', flip: false, y: from.y + 3 });
      BITS.fx(OS.desk, 'crumbs', p.x, p.y + 2, { k: 3, z: 2 });
      await wait(90);
      p.el.style.visibility = '';
      FLORA.set(p, 'maple');
      p.el.classList.add('act');
    }
    s.remove();
  }
})();
