/* Press kit. Click "22+": a slice of tree trunk rolls in and grows its rings, one for each year and a faint one for the plus. Copy a bio: somebody with a
   press card in his hatband leans out of the window frame, touches the brim, and is gone. The copied text is not touched */
(() => {
  const main = document.querySelector('main.press-kit'), win = document.querySelector('.os-win');
  if (!main || !win || !window.CRITTERS) return;
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), wait = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(requestAnimationFrame);
  const found = id => { if (window.FINDS) FINDS.found(id); };
  document.head.insertAdjacentHTML('beforeend', '<style>.pk{position:absolute;overflow:hidden;pointer-events:none;z-index:2}.pk canvas{position:absolute;image-rendering:pixelated}@media print{.pk{display:none}}</style>');
  /* a box that things come into from an edge of the page, in px of the window */
  function box(l, t, w, h) {
    const b = document.createElement('div'), W = win.getBoundingClientRect();
    b.className = 'pk';
    b.setAttribute('aria-hidden', 'true');
    b.style.cssText = `left:${Math.round(l - W.left - win.clientLeft)}px;top:${Math.round(t - W.top - win.clientTop)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`;
    win.appendChild(b);
    return b;
  }

  /* ================= the tree ================= */
  const number = main.querySelector('.stat-number'), stat = number.closest('.stat'), YEARS = parseInt(number.textContent, 10);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const C = Object.fromEntries(Object.entries({ ink: '#1A1716', bark: '#5A3A1E', moss: '#7A5230', wood: '#EBC58D', pale: '#F6DCAE', ring: '#A86C34', red: '#8F5426', faint: '#BE8A4E' }).map(([k, v]) => [k, rgb(v)]));
  /* p: px from one ring to the next; r0: the heart, where the face is; e: px per art px of the eyes */
  const SIZE = { big: { p: 2.5, r0: 14, e: 2, wob: 1 }, small: { p: 2, r0: 9, e: 1, wob: .35 } };

  class Slice {
    constructor(into, size) {
      Object.assign(this, SIZE[size], { a: 0, n: 0, plus: 0, eyes: 'shut', look: [0, 0], smile: false });
      this.R = Math.ceil(this.r0 + this.p * (YEARS + 1) + 4);   // the rings, the one to come, and the bark
      this.cv = document.createElement('canvas');
      // rings 2 px apart need every pixel a phone's screen has
      const z = this.z = size === 'small' && devicePixelRatio > 1 ? 2 : 1;
      this.cv.width = this.cv.height = this.R * 2 * z;
      this.cv.style.width = this.cv.style.height = this.R * 2 + 'px';
      this.cv.style.top = '0';
      into.appendChild(this.cv);
    }
    at(x) { this.cv.style.left = Math.round(x) + 'px'; }
    /* every pixel is looked up in the slice's own frame, turned by a: the rings are not quite round, and the bark is notched */
    draw() {
      const { R, a, p, r0, n, z } = this, N = R * 2 * z, c = this.cv.getContext('2d'), img = c.createImageData(N, N), d = img.data, cos = Math.cos(-a), sin = Math.sin(-a), last = YEARS * p + r0;
      const full = Math.floor(n), part = n - full, TAU = Math.PI * 2;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const X = (x + .5) / z - R, Y = (y + .5) / z - R, u = X * cos - Y * sin, v = X * sin + Y * cos, r = Math.hypot(u, v), th = Math.atan2(v, u);
        const edge = R - .5 - (Math.sin(th * 9) + Math.sin(th * 14 + 2) > 1.25 ? 1.6 : 0);
        if (r > edge) continue;
        const grow = Math.min(1, r / 30) * this.wob, q = r + grow * (Math.sin(th * 3 + .6) * 1.1 + Math.sin(th * 7 + 2) * .6);
        let col = C.wood;
        if (r > edge - 1.3) col = C.ink;
        else if (r > edge - 3.4) col = Math.sin(th * 23) > .55 ? C.moss : C.bark;
        else if (r < r0 - 1.5) col = C.pale;
        else {
          const k = Math.round((q - r0) / p) + 1, off = Math.abs(q - (r0 + (k - 1) * p)), turn = ((th + Math.PI / 2 + TAU) % TAU) / TAU;
          if (off < .55 && k >= 1 && k <= YEARS && (k <= full || (k === full + 1 && turn < part))) col = k % 5 === 0 ? C.red : C.ring;
          else if (this.plus && k === YEARS + 1 && off < .75 && turn < this.plus && Math.floor(turn * 36) % 2 === 0) col = C.faint;
          else if (Math.abs(v - 2 - u * .16) < .5 && u > last * .55) col = C.faint;   // a crack from the drying
        }
        const i = (y * N + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
      c.setTransform(z, 0, 0, z, 0, 0);
      if (this.eyes === 'none') return;
      const E = CRITTERS.EYE.s, e = this.e, W = E.w, dot = (x, y, col) => { c.fillStyle = col; c.fillRect(R + x * e, R + y * e, e, e); };
      if (this.eyes === 'open') [-W - 1, 1].forEach((ox, i) => {
        E.box.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') dot(ox + x, y - 4, ch === 'k' ? '#1A1716' : '#fff'); }));
        const px = this.look[0] ? (this.look[0] > 0 ? 1 : 0) : i ? 0 : 1, py = this.look[1] < 0 ? 1 : 2;
        for (let j = 0; j < 2; j++) dot(ox + 1 + px, py - 4 + j, '#1A1716');
      });
      // shut eyes turn with the wood
      else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const u = (s * 3 + (i - 1.5) * .9) * e, v = -1 * e; c.fillStyle = '#1A1716'; c.fillRect(Math.round(R + u * Math.cos(a) - v * Math.sin(a) - e / 2), Math.round(R + u * Math.sin(a) + v * Math.cos(a) - e / 2), e, e); }
      if (this.smile) [[-2, 2], [1, 2], [-1, 3], [0, 3]].forEach(([x, y]) => dot(x, y, '#1A1716'));
    }
  }

  let tree = null, turning = false;
  number.addEventListener('click', async () => {
    if (turning) return;
    turning = true;
    try { if (tree && tree.b.isConnected) await nod(tree); else await grow(); } catch (e) { console.error(e); }
    turning = false;
  });

  async function grow() {
    found('rings');
    const S = stat.getBoundingClientRect(), M = main.getBoundingClientRect(), head = [...main.querySelectorAll('h2')].find(h => h.compareDocumentPosition(stat) & 4).getBoundingClientRect();
    // a wide window has an empty margin beside the number: in from the frame. Otherwise along the top of the number's box, from the other side
    const wide = S.left - M.left > 158, R = Math.ceil(SIZE[wide ? 'big' : 'small'].r0 + SIZE[wide ? 'big' : 'small'].p * (YEARS + 1) + 4), D = R * 2;
    const b = wide ? box(M.left + 1, S.bottom - D, S.left - M.left - 1, D) : box(S.left + 154, S.top - D + 1, M.right - S.left - 155, D);
    const s = tree = new Slice(b, wide ? 'big' : 'small'), w = b.clientWidth, d = wide ? 1 : -1;
    s.b = b;
    const from = wide ? -D : w, to = wide ? Math.round((w - D) / 2) : Math.max(3, Math.min(S.right - S.left - 154 - D, w - D));
    if (mq.matches) { Object.assign(s, { n: YEARS, plus: 1, eyes: 'open', smile: true }); s.at(to); s.draw(); return; }
    // it rolls: as far as it goes, it turns. A little too far, and back
    const roll = async (x0, x1, ms, ease) => {
      const t0 = performance.now();
      for (let k = 0; k < 1;) { k = Math.min(1, (await frame() - t0) / ms); const x = Math.round(x0 + (x1 - x0) * ease(k)); s.a = (x - to) / R; s.at(x); s.draw(); }
    };
    await roll(from, to + d * 9, 760, k => 1 - (1 - k) ** 2);
    await roll(to + d * 9, to - d * 3, 200, k => k * k * (3 - 2 * k));
    await roll(to - d * 3, to, 160, k => k);
    await wait(120);
    s.eyes = 'open'; s.draw();
    await wait(260);
    // round and round, each year a little quicker than the last; it watches the line go
    const look = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
    for (let y = 0; y < YEARS; y++) {
      const parts = y < 2 ? 4 : 1;
      for (let i = 1; i <= parts; i++) { s.n = y + i / parts; s.look = look[(y < 2 ? i - 1 : y) & 3]; s.draw(); await wait(y < 2 ? 45 : 62); }
    }
    s.look = [0, 0]; s.draw();
    await wait(220);
    for (const k of [.25, .5, .75, 1]) { s.plus = k; s.draw(); await wait(70); }
    await wait(200);
    await blink(s);
    s.smile = true; s.draw();
  }
  const blink = async s => { s.eyes = 'shut'; s.draw(); await wait(110); s.eyes = 'open'; s.draw(); await wait(130); };
  /* clicked again: it is still here */
  async function nod(s) {
    if (mq.matches) return;
    const x = parseInt(s.cv.style.left, 10);
    for (const k of [4, 7, 4, 0, -4, -2, 0]) { s.a = k / s.R; s.at(x + k); s.eyes = k > 0 ? 'shut' : 'open'; s.draw(); await wait(60); }
    s.a = 0; s.at(x); await blink(s);
  }

  /* ================= the press ================= */
  const pal = { a: '#F3CC93', A: '#D79C5B', D: '#A56B34', g: '#B9C3CE', G: '#8693A3', S: '#5C6877', N: '#22384F', x: '#8A8F96' };
  /* leaning over to the left, n px from foot to crown; the face is stamped afterwards, so it stays whole */
  const leaning = (rows, n) => rows.map((r, j) => { const k = Math.round(n * j / (rows.length - 1)); return '.'.repeat(k) + r + '.'.repeat(n - k); });
  const art = {
    seed: { rows: leaning([
      '......kkkk......',
      '....kkaaAAkk....',
      '...kaaAAAAADk...',
      '..kaaAAAAAAADk..',
      '..kaAAAAAAAADk..',
      '.kaaAAAAAAAAADk.',
      '.kaAAAAAAAAAADk.',
      '.kaAAAAAAAAAADk.',
      '.kAAAAAAAAAAADk.',
      '.kAAAAAAAAAAADk.',
      '.kAAAAAAAAAAADk.',
      '.kAAAAAAAAAAADk.',
      '.kAADAAAAAADADk.',
      '..kADAAAAAADDk..',
      '..kAADAAAADADk..',
      '...kADAAAADDk...',
      '....kkDDDDkk....',
      '......kkkk......',
    ], 5), eyes: [[4, 6], [10, 6]], eye: 'm', mouth: [10, 13], skin: 'A' },
    hat: [
      '.......kkkkk......',
      '....kkkgGGGkkk....',
      '...kgGGGkkGGGSkkk.',
      '...kgGGGGGGGSkwwk.',
      '...kgGGGGGGGkwwwk.',
      '...kNNNNNNNNkwxwk.',
      '...kNNNNNNNkwxwk..',
      'kkkkkkkkkkkkwwwkkk',
      'kggGGGGGGGGGkkkGSk',
      '.kkSSSSSSSSSSSSkk.',
      '...kkkkkkkkkkkk...',
    ],
    // the only hand it has is a leaf
    hand0: ['...hh', '.hhTh', 'hTTnh', '.hhhn', '....n'],
    hand1: ['..hhh..', '.hTTTh.', '.hTnTh.', '.hTnh..', '..hn...', '...nn..', '....n..'],
  };
  const K = 2;
  class Bit {
    constructor(b, f, p) { this.cv = document.createElement('canvas'); b.appendChild(this.cv); Object.assign(this, { f, x: 0, y: 0, q: 0, eye: '', mouth: '', look: [0, 0] }, p); }
    /* x, y: its left and top, art px */
    draw(dx, dy) {
      const g = CRITTERS.gridOf(art, this, this.look), c = this.cv.getContext('2d'), w = this.cv.width = g[0].length, h = this.cv.height = g.length;
      g.forEach((r, y) => r.forEach((ch, x) => { if (ch !== '.') { c.fillStyle = pal[ch] || CRITTERS.PAL[ch]; c.fillRect(x, y, 1, 1); } }));
      this.cv.style.cssText = `width:${w * K}px;height:${h * K}px;left:${(this.x + dx) * K}px;top:${(this.y + dy) * K}px${this.hidden ? ';visibility:hidden' : ''}`;
    }
  }

  const told = new Set();
  let out = false;
  document.addEventListener('copy', () => {
    const sel = getSelection();
    if (!sel || sel.isCollapsed || out) return;
    const bio = [...main.querySelectorAll('.bio-section')].find(b => sel.containsNode(b, true) && !told.has(b));
    if (!bio) return;
    told.add(bio);
    out = true;
    lean(bio, sel.getRangeAt(0)).catch(console.error).finally(() => { out = false; });
  });

  /* out of the right side of the frame, level with what was copied. There is room there on every screen: the margin, on a phone the box's own edge */
  async function lean(bio, range) {
    found('press-pass');
    const M = main.getBoundingClientRect(), B = bio.getBoundingClientRect(), r = range.getBoundingClientRect(), H = 34 * K;
    const free = M.right - Math.max(...[...bio.querySelectorAll('p')].map(p => p.getBoundingClientRect().right)), reach = Math.min(19, Math.floor((free - 2) / K));
    const top = Math.max(document.querySelector('.os-bar').offsetHeight + 8, B.top - 8), low = Math.min(innerHeight - H - 8, B.bottom - H + 8);
    const y = Math.max(top, Math.min(low, (Math.max(r.top, 0) + Math.min(r.bottom, innerHeight)) / 2 - H / 2));
    const W = 26 * K, b = box(M.right - 1 - W, y, W, H), full = 26;
    const body = new Bit(b, 'seed', { x: 2, y: 15, look: [-1, 0] }), hat = new Bit(b, 'hat', { x: 0, y: 7 }), hand = new Bit(b, 'hand0', { x: 0, y: 21, hidden: true });
    let dx = full;
    const show = () => { [body, hat, hand].forEach(o => o.draw(dx, 0)); };
    const go = async (to, step, ms) => { while (dx !== to) { dx = Math.abs(to - dx) <= step ? to : dx + Math.sign(to - dx) * step; show(); await wait(ms); } };
    const rest = full - reach;                                     // it is still standing behind the frame: that cuts its foot off
    if (mq.matches) { dx = rest; hat.y = 6; Object.assign(hand, { f: 'hand1', hidden: false, x: 0, y: 14 }); body.eye = 'happy'; body.mouth = 'smile'; show(); await wait(2200); b.remove(); return; }
    // the brim first, then an eye
    await go(full - 5, 2, 55);
    await wait(260);
    await go(rest, 5, 55);
    body.q = 0; show(); await wait(420);
    body.look = [0, 0]; show(); await wait(380);
    // two leaves to the brim
    hand.hidden = false; hand.x = 0; hand.y = 21; show(); await wait(70);
    hand.f = 'hand1'; hand.y = 17; show(); await wait(60);
    hand.y = 14; show(); await wait(130);
    hat.y = 5; hand.y = 12; body.eye = 'happy'; body.mouth = 'smile'; show(); await wait(520);
    hat.y = 7; hand.y = 14; show(); await wait(110);
    hand.f = 'hand0'; hand.y = 21; body.eye = ''; show(); await wait(70);
    hand.hidden = true; show(); await wait(240);
    await go(full, 6, 50);
    b.remove();
  }
})();
