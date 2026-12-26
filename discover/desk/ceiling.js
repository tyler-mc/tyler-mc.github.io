/* On a phone, pull the bare desktop down: it gives a little, and in the dark above it two seeds are sitting on its edge with their legs hanging.
   Let go and it springs back; they bounce. Never from an icon, a plant or the mascot, and only while the finger holds it */
(() => {
  if (!window.BITS) return;
  const { desk } = OS, FAR = 56, LEGS = 4, K = 2, { wait } = BITS;
  const pal = { a: '#F1C98C', A: '#C98F55', D: '#8F5C2E', c: '#F4E6C8', C: '#DCC49A', E: '#B0905F', g: '#CFE08A', G: '#9FBF5A' };
  const nut = legs => ({ rows: [
    '....hTTh......',
    '......nTh.....',
    '.....knkk.....',
    '...kkcccCkk...',
    '..kcccccCCCk..',
    '.kcCCCCCCCCEk.',
    '.kkCkCkCkCkkk.',
    'kaaAkAkAkAkADk',
    'kaAAAAAAAAAADk',
    'kaAAAAAAAAAADk',
    'kaAAAAAAAAAADk',
    'kAAAAAAAAAAADk',
    '.kAAAAAAAAADk.',
    '..kAAAAAADDk..',
    '...kkkkkkkk...',
    ...legs ], eyes: [[2, 8], [7, 8]], eye: 's', mouth: [6, 13], skin: 'A', mid: { r: [11, 4], c: [6, 7] } });
  const pistachio = legs => ({ rows: [
    '.....hTTTh..',
    '......hnTTh.',
    '.....kknkh..',
    '...kkGGggkk.',
    '..kkGGGGGgkk',
    '.kCkGGGGGkck',
    '.kCCkGGGkcck',
    'kCccckkkcccC'.replace(/C$/, 'k'),
    'kCcccccccccE'.replace(/E$/, 'k'),
    'kCccccccccck',
    'kCcccccccckk',
    'kECcccccccCk',
    '.kCCccccCCk.',
    '..kECCCCEk..',
    '...kkkkkk...',
    ...legs ], eyes: [[2, 8], [6, 8]], eye: 's', mouth: [6, 13], skin: 'c', mid: { r: [11, 9], c: [5, 6] } });
  const A = ['...kk....kk...', '...kk....kk...', '..kUUk..kUUk..', '..kkkk..kkkk..'], B = ['...kk....kk...', '..kUk....kk...', '..kkkk..kUUk..', '........kkkk..'];
  const P = ['...kk..kk...', '...kk..kk...', '..kUUkkUUk..', '..kkkkkkkk..'], Q = ['...kk..kk...', '...kk..kUk..', '..kUUk.kkkk.', '..kkkk......'];
  const art = { n0: nut(A), n1: nut(B), p0: pistachio(P), p1: pistachio(Q) };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .ceil{position:fixed;left:0;right:0;top:var(--mb);overflow:hidden;pointer-events:none}
    .ceil[hidden]{display:none}
    .ceil.dark{height:${FAR + 4}px;background:#03171A}
    .ceil.dark canvas{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated}
    .ceil.edge{z-index:8000}
    .ceil.edge::before{content:"";position:absolute;left:0;right:0;top:calc(var(--d) - 2px);height:2px;background:#1A1716}
  </style>`);
  let dark = null, front = null, two = [], d = 0, finger = null, swing = 0, busy = false;

  function build() {
    dark = document.createElement('div'); front = document.createElement('div');
    dark.className = 'ceil dark'; front.className = 'ceil edge';
    [dark, front].forEach(e => { e.setAttribute('aria-hidden', 'true'); e.hidden = true; });
    desk.parentNode.insertBefore(dark, desk);
    desk.parentNode.insertBefore(front, desk.nextSibling);
    const cv = document.createElement('canvas'), w = cv.width = Math.ceil(innerWidth / 2), h = cv.height = (FAR + 4) / 2, c = cv.getContext('2d');
    // dust, and a little light from the desktop below
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (OS.art.B8[(y & 7) * 8 + (x & 7)] < (y - h * .45) * 1.5) { c.fillStyle = '#0A3A3C'; c.fillRect(x, y, 1, 1); }
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 5 ? '#2E6A68' : '#BFFFF5'; c.fillRect(Math.random() * w | 0, Math.random() * h * .8 | 0, 1, 1); }
    dark.appendChild(cv);
    const mid = innerWidth / 2;
    two = [new BITS.Sprite(front, art, pal, { f: 'n0', k: K, x: mid - 22 }), new BITS.Sprite(front, art, pal, { f: 'p0', k: K, x: mid + 18 })];
  }
  /* the desktop's top edge, d px down; the seeds sit on it, their legs over it */
  function show(to, lift = 0) {
    d = to;
    const on = d > 0;
    dark.hidden = front.hidden = !on;
    desk.style.transform = on ? `translateY(${Math.round(d)}px)` : '';
    if (!on) return;
    front.style.height = Math.round(d) + LEGS * K + 'px';
    front.style.setProperty('--d', Math.round(d) + 'px');
    two.forEach((s, i) => s.set({ y: Math.round(d / K) * K + LEGS * K - Math.round(lift * (i ? .7 : 1)) }));
  }
  function legs() {
    clearInterval(swing);
    if (OS.reduce) return;
    let n = 0;
    swing = setInterval(() => { n++; two[0].set({ f: 'n' + (n >> 1 & 1), eye: n % 11 === 9 ? 'shut' : '' }); two[1].set({ f: 'p' + (n + 1 >> 1 & 1), eye: n % 13 === 6 ? 'shut' : '' }); }, 170);
  }
  function watch(x, y) {
    const D = desk.getBoundingClientRect().top;
    two.forEach(s => { const dx = x - s.x; s.set({ look: [Math.abs(dx) < 26 ? 0 : Math.sign(dx), y > D + 30 ? 1 : 0] }); });
  }

  const touch = e => [...e.changedTouches].find(t => finger && t.identifier === finger.id);
  desk.addEventListener('touchstart', e => {
    if (finger) { finger.off = true; return; }                                   // a second finger is something else
    if (!OS.phone() || OS.busy || busy || e.target !== desk || e.touches.length !== 1 || document.documentElement.classList.contains('phw')) return;
    const t = e.changedTouches[0];
    finger = { id: t.identifier, x: t.clientX, y: t.clientY, on: false, off: false };
  }, { passive: true });
  desk.addEventListener('touchmove', e => {
    const t = touch(e);
    if (!t || finger.off) return;
    const dx = t.clientX - finger.x, dy = t.clientY - finger.y;
    if (!finger.on) {
      if (Math.hypot(dx, dy) < 8) return;
      if (dy < Math.abs(dx)) { finger.off = true; return; }
      finger.on = true;
      if (!dark) build();
      two.forEach(s => s.set({ eye: '', mouth: '', q: 0 }));
      legs();
    }
    if (e.cancelable) e.preventDefault();
    show(FAR * (1 - Math.exp(-Math.max(0, dy - 6) / 75)));
    watch(t.clientX, t.clientY);
    if (d > 32) FINDS.found('ceiling');
  }, { passive: false });
  const end = e => { if (!touch(e)) return; const f = finger; finger = null; if (f.on) back().catch(console.error); };
  desk.addEventListener('touchend', end);
  desk.addEventListener('touchcancel', end);

  /* down, up again with both of them in the air, and shut */
  async function back() {
    clearInterval(swing);
    if (OS.reduce || d < 6) { show(0); return; }
    busy = true;
    const from = d, path = [[0, from], [130, from * .72], [330, from * .86], [520, 0], [610, 7], [700, 0]], t0 = performance.now();
    two.forEach((s, i) => s.set({ f: i ? 'p1' : 'n1', eye: 'wide', mouth: 'none', look: [0, 0] }));
    let squashed = false;
    for (let t = 0; t < 700;) {
      t = Math.min(700, await BITS.frame() - t0);
      const i = path.findIndex(p => p[0] >= t), [a, x] = path[Math.max(0, i - 1)], [b, y] = path[Math.max(1, i)], k = Math.max(0, Math.min(1, (t - a) / (b - a)));
      const up = t < 350 ? Math.sin(Math.max(0, (t - 40) / 310) * Math.PI) * 9 : 0;
      show(Math.max(t < 520 ? 1 : 0, x + (y - x) * k * k * (3 - 2 * k)), up);
      if (t > 350 && !squashed) { squashed = true; two.forEach(s => s.set({ q: 1, eye: 'tight' })); }
    }
    show(0);
    busy = false;
  }
  // turned, or grown to a desktop, in the middle of it
  addEventListener('resize', () => { if (!dark) return; finger = null; clearInterval(swing); show(0); two.forEach(s => s.remove()); dark.remove(); front.remove(); dark = null; });
})();
