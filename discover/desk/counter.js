/* Click the seed counter and it spits one out: an arc, a bounce, and it plants itself on bare desktop */
(() => {
  if (!window.BITS) return;
  const ind = document.getElementById('ind-s'), bar = document.getElementById('mbar'), P = OS.plants, { wait } = BITS, K = 3;
  const seed = { f: ['.kkkk.', 'kuUUVk', 'kuUUVk', 'kUUUVk', 'kUUVVk', '.kVVk.', '..kk..'] }, pal = { V: '#3A2414', u: '#CF9A62', U: '#965F34' };
  /* the counter's own disc, larger, its waves bowed, with a mouth (mw x mh) */
  function disc(n, mw, mh) {
    return OS.art.art(n, n, ({ D, P: dot, R, get }) => {
      const c = n / 2;
      D(c, c, c, 'k'); D(c, c, c - 1, 'r');
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (get(x, y) === 'r') { const v = y - Math.round(n * .3), u = y - Math.round(n * .72); if ((v === 0 || u === 0) && ((x >> 1) & 1) === 0 || (v === 1 || u === 1) && ((x >> 1) & 1) === 1) dot(x, y, 'c'); }
      if (mw) { const l = Math.round(c - mw / 2), t = Math.round(c - mh / 2 + 1); R(l - 1, t, mw + 2, mh, 'k'); R(l, t - 1, mw, mh + 2, 'k'); if (mh > 1) R(l, t, mw, mh, 'R'); }
    });
  }
  let busy = false, landing = false;
  /* it has already come down: no second fall from the sky */
  OS.on('plant:fall', ({ p }) => { if (!landing) return; P.draw(p.el, 'seed', 4, p.col); p.el.classList.add('act'); return true; });
  const put = at => { landing = true; try { P.add(at.x, at.y); } finally { landing = false; } };

  ind.addEventListener('click', () => { if (!busy) spit().catch(console.error).finally(() => { busy = false; }); });

  async function spit() {
    busy = true;
    const s = ind.querySelector('svg').getBoundingClientRect(), B = bar.getBoundingClientRect(), D = OS.desk.getBoundingClientRect();
    const cx = Math.round(s.left + 7), cy = Math.round(s.top + 7), open = BITS.spot(cx - D.left, 0, -1), at = open || BITS.spot(cx - D.left, 0, -1, true);
    if (!at) return;
    FINDS.found('counter');
    if (OS.reduce) { put(at); return; }
    const art = ind.querySelector('svg'), cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.className = 'bit';
    bar.appendChild(cv);
    const show = (n, mw, mh) => { BITS.paint(cv, disc(n, mw, mh).map(r => [...r]), OS.art.PAL); cv.style.cssText = `width:${n}px;height:${n}px;left:${cx - B.left - (n >> 1)}px;top:${cy - B.top - (n >> 1)}px`; };
    art.style.visibility = 'hidden';
    // a breath in, cheeks full, and out
    show(16); await wait(90);
    show(18, 2, 1); await wait(150);
    show(20, 2, 1); await wait(110);
    show(16, 4, 4);
    const back = (async () => { await wait(90); show(12, 3, 2); await wait(80); show(16); await wait(70); cv.remove(); art.style.visibility = ''; })();
    if (open) {
      const x = D.left + at.x, y = D.top + at.y - 6, fly = new BITS.Sprite(document.body, seed, pal, { f: 'f', k: K, x: cx, y: cy + 10, z: 9001, fixed: true });
      const side = Math.sign(x - cx) || -1;
      await fly.leap({ x: x - side * 34, y, h: 8, spin: side * 6, ms: 520 });
      fly.steps([[{ q: 1 }, 0]]);
      await fly.leap({ x, y, h: 26, spin: side * 2, ms: 260 });
      fly.remove();
    } else {
      // a window is over the desktop: up out of the disc, and down behind the bar
      const box = document.createElement('div');
      box.style.cssText = 'position:absolute;inset:0 0 1px 0;overflow:hidden;pointer-events:none';
      bar.appendChild(box);
      const fly = new BITS.Sprite(box, seed, pal, { f: 'f', x: cx - B.left, y: cy - B.top + 7 });
      await fly.leap({ x: cx - B.left - 34, y: B.height + 22, h: 9, spin: -5, ms: 430 });
      box.remove();
    }
    put(at);
    await back;
  }
})();
