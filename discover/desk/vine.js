/* Career: open a row and a stem grows down its margin and puts out a leaf. The leaf stays when the row is closed. Open them all and the vine is whole: it flowers at the top, on the current job */
(() => {
  if (!window.BITS) return;
  const win = OS.win.all.career, tb = win && win.el.querySelector('#cvb');
  if (!tb) return;
  const { wait } = BITS, KEY = 'tos_vine', K = 2, W = 13, rows = [...tb.querySelectorAll('tr[data-i]')], wrap = tb.closest('.tablewrap');
  const G = { s: '#1F9D55', d: '#157A41', L: '#3DD16F', l: '#2BB05A', R: '#FF3333', r: '#B3121B', Y: '#FFD94A', y: '#C98A12' };
  const LEAF = [[], ['L.', 'l.'], ['.LL.', 'LLl.', '.d..'], ['..LL.', '.LLLL', 'dLLl.', '.ll..']];
  const BLOOM = [
    ['.........', '.........', '.........', '...rrr...', '..rRRRr..', '..rRRRr..', '...rRr...', '....d....', '....s....'],
    ['.........', '...rrr...', '..rRRRr..', '.rRRRRRr.', '.rRRYRRr.', '.rRRRRRr.', '..rRRRr..', '...rrr...', '....s....'],
    ['..rr.rr..', '.rRRrRRr.', 'rRRRRRRRr', 'rRRYYYRRr', '.rRYyYRr.', 'rRRYYYRRr', 'rRRRRRRRr', '.rRRrRRr.', '..rr.rr..'],
    ['...rrr...', '.rrRRRrr.', '.rRRRRRr.', 'rRRYYYRRr', 'rRRYyYRRr', 'rRRYYYRRr', '.rRRRRRr.', '.rrRRRrr.', '...rrr...'],
  ];
  const grown = new Map();   // row -> {len: how far down it has come (1 = all the way), leaf: 0 to 3}
  let bloom = -1, waiting = false;
  try { JSON.parse(sessionStorage.getItem(KEY) || '[]').forEach(i => { if (rows[i]) grown.set(i, { len: 1, leaf: 3 }); }); } catch (e) { /* none */ }
  if (grown.size === rows.length) bloom = 3;

  const cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.className = 'bit';
  cv.setAttribute('aria-hidden', 'true');
  wrap.style.position = 'relative';
  wrap.appendChild(cv);

  const bend = y => 3 + Math.round(Math.sin(y / 7) * 1.1 + Math.sin(y / 17) * .6);
  const stamp = (g, x, y) => g.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.') { c.fillStyle = G[r[i]]; c.fillRect(x + i, y + j, 1, 1); } });
  function draw() {
    const T = wrap.getBoundingClientRect(), H = Math.floor(tb.parentNode.offsetHeight / K);
    if (!T.width || !H) return;
    if (cv.height !== H || cv.width !== W) { cv.width = W; cv.height = H; } else c.clearRect(0, 0, W, H);
    cv.style.cssText = `left:0;top:0;width:${W * K}px;height:${H * K}px`;
    const at = v => Math.round((v - T.top) / K);
    rows.forEach((tr, i) => {
      const g = grown.get(i);
      if (!g) return;
      const r = tr.getBoundingClientRect(), det = tr.nextElementSibling, open = !det.hidden, a = at(r.top), mid = at(r.top + r.height / 2), end = at(open ? det.getBoundingClientRect().bottom : r.bottom);
      const joinsUp = i > 0 && grown.has(i - 1) && grown.get(i - 1).len >= 1, joinsDown = grown.has(i + 1);
      const flower = !i && bloom >= 0, y0 = flower ? a + 9 : joinsUp ? a : a + 2, full = joinsDown ? end : end - 2, y1 = Math.round(y0 + (full - y0) * g.len);
      for (let y = y0; y < y1; y++) {
        const x = bend(y), thin = (!joinsUp && !flower && y < y0 + 3) || ((!joinsDown || g.len < 1) && y > y1 - 4);
        c.fillStyle = G.s; c.fillRect(x, y, 1, 1);
        if (!thin) { c.fillStyle = G.d; c.fillRect(x + 1, y, 1, 1); }
      }
      // a curl half way down the open part
      if (open && g.len >= 1 && end - mid > 34) { const y = Math.round((mid + end) / 2), x = bend(y); stamp(['..LL.', '.L..L', 'L..l.'], x + 2, y - 3); }
      const y = flower ? mid + 4 : Math.max(a + 1, mid - 9);
      if (g.leaf) stamp(LEAF[g.leaf], bend(y + 2) + 2, y);
      if (flower) stamp(BLOOM[bloom], Math.max(0, bend(a + 9) - 4), a);
    });
  }

  async function grow(i) {
    const g = { len: 0, leaf: 0 };
    grown.set(i, g);
    try { sessionStorage.setItem(KEY, JSON.stringify([...grown.keys()])); } catch (e) { /* memory only */ }
    FINDS.found('vine');
    if (OS.reduce) { g.len = 1; g.leaf = 3; draw(); }
    else {
      for (let k = 1; k <= 9; k++) { g.len = k / 9; draw(); await wait(38); }
      for (const f of [1, 2, 3]) { g.leaf = f; draw(); await wait(75); }
    }
    if (grown.size === rows.length && !waiting) { waiting = true; flower().catch(console.error); }
  }
  async function flower() {
    if (!OS.reduce) {
      await wait(200);
      // the news runs up the vine, leaf by leaf
      for (let i = rows.length - 1; i >= 0; i--) { const g = grown.get(i); g.leaf = 2; draw(); await wait(55); g.leaf = 3; draw(); }
    }
    // it opens in front of whoever is there: when the top row is on screen
    const body = wrap.closest('.wbody');
    const seen = () => { const r = rows[0].getBoundingClientRect(), b = body.getBoundingClientRect(); return win.open && !win.min && b.height && r.top + 12 >= b.top && r.top < b.bottom - 20; };
    if (!seen()) await new Promise(go => {
      const look = () => { if (!seen()) return; body.removeEventListener('scroll', look); offs.forEach(f => f()); go(); }, offs = ['window:open', 'window:restore'].map(n => OS.on(n, () => setTimeout(look, 600)));
      body.addEventListener('scroll', look, { passive: true });
    });
    FINDS.found('vine-flower');
    if (OS.reduce) { bloom = 3; draw(); return; }
    await wait(180);
    for (const [f, ms] of [[0, 170], [1, 130], [2, 150], [3, 110], [2, 80], [3, 0]]) { bloom = f; draw(); await wait(ms); }
  }

  tb.addEventListener('click', e => {
    const tr = e.target.closest('tr[data-i]');
    if (!tr) return;
    const i = +tr.dataset.i;
    if (tr.classList.contains('open') && !grown.has(i)) grow(i).catch(console.error); else draw();
  });
  new ResizeObserver(draw).observe(tb.parentNode);
})();
