/* Switch the 80s version off after a while in it, and the front window stays on the glass for two seconds, very faint. There is a face in it that was not in the window */
(() => {
  if (!window.BITS || !window.FINDS) return;
  const LONG = 10000, { wait } = BITS;
  let since = OS.eighties.on ? performance.now() : 0, cv = null;
  OS.on('80s', ({ on }) => {
    if (on) { since = performance.now(); if (cv) { cv.remove(); cv = null; } return; }
    const due = since && performance.now() - since > LONG;
    since = 0;
    if (due && !BITS.alone()) ghost().catch(console.error);
  });

  async function ghost() {
    const w = OS.win.all[OS.win.front], el = w && w.open && !w.min && w.el;
    if (!el) return;
    // the picture that was on the glass is the 80s one: measured in that dress, and between the two halves of the switch, when the page is squeezed to a line
    const root = document.documentElement.classList, sq = document.body.getBoundingClientRect().height / document.body.offsetHeight || 1, mid = Math.round(innerHeight / 2);
    const real = q => sq > .9 ? q : { left: q.left, right: q.right, top: mid + (q.top - mid) / sq, bottom: mid + (q.bottom - mid) / sq, width: q.width, height: q.height / sq };
    root.add('v80');
    const r = real(el.getBoundingClientRect()), k = 2, W = Math.ceil(r.width / k), H = Math.ceil(r.height / k), B = OS.art.B4;
    const x = (cv = document.createElement('canvas')).getContext('2d'), me = cv;
    cv.width = W; cv.height = H;
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `position:fixed;left:${Math.round(r.left)}px;top:${Math.round(r.top)}px;width:${W * k}px;height:${H * k}px;z-index:8900;pointer-events:none;mix-blend-mode:difference;image-rendering:pixelated`;
    // what was on the screen: frame, title, lines of words, pictures. 0 to 1: how much of it was burnt in
    const g = new Float32Array(W * H), box = (q, v) => { const a = Math.max(0, Math.round((q.left - r.left) / k)), b = Math.max(0, Math.round((q.top - r.top) / k)), c = Math.min(W, Math.round((q.right - r.left) / k)), d = Math.min(H, Math.round((q.bottom - r.top) / k)); for (let y = b; y < d; y++) for (let i = a; i < c; i++) g[y * W + i] = v; };
    box(r, .3);
    const body = el.querySelector('.wbody'), clip = body && real(body.getBoundingClientRect()), inside = q => q.width && q.height && (!clip || q.top >= clip.top - 2 && q.bottom <= clip.bottom + 2);
    el.querySelectorAll('.wbody img, .wbody canvas, .wbody video, .wbody svg').forEach(e => { const q = real(e.getBoundingClientRect()); if (inside(q)) box(q, .5); });
    const words = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n, i = 0; (n = words.nextNode()) && i < 260;) { if (!n.data.trim()) continue; const R = document.createRange(); R.selectNodeContents(n); for (const q0 of R.getClientRects()) { const q = real(q0); if (!inside(q) && !n.parentNode.closest('.tbar')) continue; box({ left: q.left, right: q.right, top: q.top + q.height * .3, bottom: q.bottom - q.height * .28 }, 0); i++; } }
    root.remove('v80');
    // somebody looking out: a large round head behind the glass
    const S = Math.max(3, Math.min(9, Math.floor(Math.min(W / 34, H / 34)))), cx = W >> 1, cy = Math.round(H * .54);
    const face = shut => {
      const out = new Map(), set = (a, b, v) => { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const p = cx + a * S + i, q = cy + b * S + j; if (p >= 0 && q >= 0 && p < W && q < H) out.set(q * W + p, v); } };
      for (let b = -12; b <= 12; b++) for (let a = -13; a <= 13; a++) { const d = Math.hypot(a / 13, b / 12); if (d <= 1.02) set(a, b, d > .9 ? 1 : .75); }
      for (const [a, b] of [[0, -13], [0, -14], [1, -15], [2, -16], [3, -16], [4, -15], [3, -14]]) set(a, b, .95);
      for (const e of [-8, 3]) {
        if (shut) for (let a = 0; a < 6; a++) set(e + a, 0, 2);
        else for (let b = -4; b < 4; b++) for (let a = 0; a < 6; a++) { const rim = !a || a === 5 || b === -4 || b === 3; if (rim && (!a || a === 5) && (b === -4 || b === 3)) continue; set(e + a, b, rim || a > 1 && a < 4 && b > -2 && b < 2 ? 2 : 0); }
      }
      for (const [a, b] of [[-2, 6], [-1, 7], [0, 7], [1, 6]]) set(a, b, 2);
      return out;
    };
    const open = face(false), shut = face(true);
    const draw = (lv, eyes) => {
      const im = x.createImageData(W, H), d = im.data;
      for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
        const n = y * W + i, f = eyes.get(n), v = Math.min(1, f === undefined ? g[n] : f) * lv;
        if (v * 16 <= B[(y & 3) * 4 + (i & 3)] + .5) continue;
        const c = f === undefined ? 34 : f > 1 ? 150 : 62; d[n * 4] = c; d[n * 4 + 1] = c; d[n * 4 + 2] = c; d[n * 4 + 3] = 255;
      }
      x.putImageData(im, 0, 0);
    };
    draw(1, open);
    if (!OS.reduce) await wait(140);   // the tube opens again
    if (cv !== me) return;
    FINDS.found('burn-in');
    document.body.appendChild(cv);
    if (OS.reduce) await wait(1800);
    else for (const [lv, e, ms] of [[1, open, 720], [.86, open, 260], [.8, shut, 120], [.74, open, 260], [.62, open, 200], [.5, open, 180], [.38, open, 170], [.26, open, 160], [.14, open, 150]]) { if (!me.isConnected) return; draw(lv, e); await wait(ms); }
    me.remove();
    if (cv === me) cv = null;
  }
})();
