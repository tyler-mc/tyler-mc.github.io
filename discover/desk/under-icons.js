/* Drag a desktop icon and it comes off like a sticker, with a broad bean asleep in its bed underneath. It does not like the light. Let go on the mascot and he
   holds it, has a thought and tosses it back; let go on the Trash and it goes in (os.js does both); let go anywhere else and it springs back. A click still opens
   its window. On a phone: hold, then drag. Wake Up comes off too, with no bed under it */
(() => {
  if (!window.BITS) return;
  const desk = OS.desk, icons = document.getElementById('icons'), { wait } = BITS, FAR = 6, HOLD = 380;

  /* a broad bean in bed, seen from above: pillow, bean, and a quilt whose hem is at row b */
  const quilt = (x, y) => x === 0 || x === 23 ? 'k' : x > 20 ? 'S' : y % 6 === 0 || x % 6 === 5 ? 'S' : ((x / 6 | 0) + (y / 6 | 0)) & 1 ? 'L' : 'P';
  const BED = [
    '............hhTTTh......',
    '..........hTTTnnTTh.....',
    '..........hnhh..hnh.....',
    '.kkkkkkkkkkn.kkkkkkkkkk.',
    'kwwwwwwwwwwnwwwwwwwwwwwk',
    'kwwwwwwkkkkkkkkkwwwwwwwk',
    'kwwwwkkgggGGGGGGkkwwwwik',
    'kwwwkgggGGGGGGGGGEkwwwik',
    'kwwkggGGGGGGGGGGGGEkwwik',
    'kwwkgGGGGGGGGGGGGGEkwwik',
    ...Array(8).fill('kwwkGGGGGGGGGGGGGGEkwiik'),
  ];
  const bed = (b, more = {}, line) => ({ rows: [
    ...BED.slice(0, b).map((r, j) => line && j === line[1] ? r.slice(0, line[0]) + 'kkkkk' + r.slice(line[0] + 5) : r),
    'k'.repeat(24), 'kBBBBBBBBBBBBBBBBBBBBbbk', 'kBBBBBBBBBBBBBBBBBBBBbbk', 'kbbbbbbbbbbbbbbbbbbbbbbk',
    ...Array.from({ length: 26 - b }, (_, y) => Array.from({ length: 24 }, (_, x) => quilt(x, y)).join('')),
    '.' + 'k'.repeat(22) + '.',
  ], ...more });
  const face = { eye: 'm', skin: 'G' };
  const art = {
    asleep: bed(16, { ...face, eyes: [[4, 9], [13, 9]], look: 'shut' }),
    breath: bed(15, { ...face, eyes: [[4, 9], [13, 9]], look: 'shut' }),
    one: bed(16, { ...face, eyes: [[13, 9]] }, [4, 12]),
    glare: bed(18, { ...face, eyes: [[4, 9], [13, 9]], mouth: [11, 16], lips: 'flat' }),
    up1: bed(13), up2: bed(8),
  };
  const LIT = { P: '#5B7FC7', L: '#8FB0EA', S: '#3F5C9B', G: '#A9CF62', g: '#D3EC9A', E: '#7BA23F', i: '#C9D3DD', B: '#F6EED8', b: '#CDBF9C' };
  const shade = f => Object.fromEntries(Object.entries({ ...CRITTERS.PAL, ...LIT }).map(([k, v]) => [k, '#' + [0, 58, 60].map((d, i) => Math.round(d + (parseInt(v.slice(1 + i * 2, 3 + i * 2), 16) - d) * f).toString(16).padStart(2, '0')).join('')]));
  const DARK = shade(.16), DIM = shade(.55);

  /* what an icon has been keeping the sun off */
  function ground(r) {
    const box = document.createElement('div'), cv = document.createElement('canvas'), D = desk.getBoundingClientRect(), c = cv.getContext('2d');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = `position:absolute;left:${Math.round(r.left - D.left)}px;top:${Math.round(r.top - D.top)}px;width:64px;height:64px;pointer-events:none;z-index:2`;
    cv.className = 'bit'; cv.width = cv.height = 32;
    cv.style.cssText = 'left:0;top:0;width:64px;height:64px';
    box.appendChild(cv);
    const lit = (n, dark) => {
      c.clearRect(0, 0, 32, 32);
      for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
        const e = Math.min(x, y, 31 - x, 31 - y);
        if (Math.min(x, 31 - x) + Math.min(y, 31 - y) < 3) continue;
        const b = OS.art.B8[(y & 7) * 8 + (x & 7)];
        c.fillStyle = e < 1 || b < dark ? '#003A3C' : b >= 64 - n ? '#CEE2C8' : '#1B8E8B';
        c.fillRect(x, y, 1, 1);
      }
    };
    desk.insertBefore(box, icons);
    return { box, lit };
  }

  let home = null, met = false, grip = null, eat = 0;

  icons.addEventListener('pointerdown', e => {
    const b = e.target.closest('.icon');
    if (!b || e.button || grip || OS.busy || b.style.opacity || b.style.visibility) return;
    const fr = b.querySelector('.ic').dataset.fr;
    if (fr && fr !== 'trash') return;   // the mascot is in the can
    const g = grip = { b, id: e.pointerId, touch: e.pointerType === 'touch', sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, up: false, moved: false };
    if (g.touch) g.t = setTimeout(() => lift(g), HOLD);
  });
  addEventListener('pointermove', e => {
    const g = grip;
    if (!g || e.pointerId !== g.id) return;
    g.x = e.clientX; g.y = e.clientY;
    const d = Math.hypot(g.x - g.sx, g.y - g.sy);
    if (!g.up) {
      if (g.touch) { if (d > 9) let_go(g); return; }   // a finger that moves at once is scrolling
      if (!(e.buttons & 1)) return let_go(g);
      if (d <= FAR) return;
      lift(g);
    }
    if (d > FAR) g.moved = true;
    g.carry();
    if (g.moved) OS.icons.carry(e, g.b);
  }, { passive: true });
  const over = e => { if (grip && e.pointerId === grip.id) let_go(grip, e); };
  addEventListener('pointerup', over, true);
  addEventListener('pointercancel', over, true);
  addEventListener('blur', () => { if (grip) let_go(grip); });
  // once it is off, the finger moves it and not the page; and the press was a hold, not a right click
  icons.addEventListener('touchmove', e => { if (grip && grip.up && e.cancelable) e.preventDefault(); }, { passive: false });
  icons.addEventListener('contextmenu', e => { if (grip && grip.touch) e.preventDefault(); });
  // a drag is not a click. A hold that never moved still is: the window opens
  addEventListener('click', e => { if (eat && performance.now() - eat < 400 && e.target.closest && e.target.closest('.icon')) { e.preventDefault(); e.stopPropagation(); } eat = 0; }, true);

  function lift(g) {
    const { b } = g, r = b.getBoundingClientRect(), ic = b.querySelector('.ic').getBoundingClientRect();
    g.up = true;
    try { b.setPointerCapture(g.id); } catch (err) { /* already up */ }
    const cv = g.copy = b.cloneNode(true);
    cv.removeAttribute('id'); cv.removeAttribute('data-open');
    cv.setAttribute('aria-hidden', 'true'); cv.tabIndex = -1;
    cv.classList.remove('sel');
    b.querySelectorAll('canvas').forEach((c, i) => { const t = cv.querySelectorAll('canvas')[i]; if (t && c.width) t.getContext('2d').drawImage(c, 0, 0); });
    cv.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;margin:0;z-index:8500;pointer-events:none;transform-origin:50% 20%;filter:drop-shadow(4px 6px 0 rgba(0,20,22,.4))`;
    document.body.appendChild(cv);
    b.style.opacity = '0';
    let lx = g.x, tilt = 0;
    g.carry = () => {
      const v = g.x - lx; lx = g.x;
      tilt = OS.reduce ? 0 : Math.max(-12, Math.min(12, Math.round((tilt * .7 + v * .8) / 4) * 4));
      g.at = [Math.round(g.x - g.sx), Math.round(g.y - g.sy) - 4];
      cv.style.transform = `translate(${g.at[0]}px,${g.at[1]}px) rotate(${tilt}deg)`;
    };
    g.carry();
    if (b.id === 'ic-wake') return;
    g.bed = ground(ic);
    if (!home && !BITS.alone()) home = b;
    wake(g, home === b && !BITS.alone()).catch(console.error);
  }

  async function wake(g, who) {
    const { box, lit } = g.bed, held = () => grip === g;
    if (!who) { lit(26, 0); return; }
    const s = new BITS.Sprite(box, art, DARK, { f: met ? 'glare' : 'asleep', x: 32, y: 62, eye: met ? 'half' : '' });
    const light = (pal, a, d) => { s.pal = pal; s.key = ''; s.draw(); lit(a, d); };
    const watch = () => { if (!s.alive || !g.bed) return; const r = box.getBoundingClientRect(), dx = g.x - r.left - 32, dy = g.y - r.top - 34; if (!OS.reduce || !s.look.set) s.set({ look: [Math.abs(dx) < 14 ? 0 : Math.sign(dx), Math.abs(dy) < 26 ? 0 : Math.sign(dy)] }); requestAnimationFrame(watch); };
    if (OS.reduce) { light(LITP, 26, 0); s.set({ f: 'glare', eye: 'half' }); met = true; FINDS.found('under-icon'); watch(); return; }
    light(DARK, 0, 64); await wait(150);
    light(DIM, 10, 24); await wait(100);
    light(LITP, 26, 0);
    // from here on it is seen, so it plays out while the icon is off
    met = true;
    FINDS.found('under-icon');
    watch();
    if (s.f === 'asleep') {
      await wait(260);
      await s.steps([[{ f: 'breath' }, 260], [{ f: 'asleep' }, 200], [{ f: 'one', eye: 'half' }, 320], [{ eye: 'wide' }, 420], [{ eye: 'shut' }, 90], [{ eye: 'half' }, 300]]);
    }
    if (!held()) return;
    await s.steps([[{ f: 'glare', eye: 'half', mouth: 'flat' }, 1500], [{ eye: 'shut' }, 100], [{ eye: 'half' }, 700]]);
    if (!held()) return;
    // enough: the quilt goes over its head
    await s.steps([[{ eye: 'tight', mouth: 'grit' }, 130], [{ f: 'up1', eye: '', mouth: '' }, 60], [{ f: 'up2' }, 0]]);
  }
  const LITP = { ...CRITTERS.PAL, ...LIT };

  async function let_go(g, e) {
    clearTimeout(g.t);
    if (!g.up) { grip = null; return; }
    if (g.moved) eat = performance.now();
    grip = null;
    const { copy, b, at, bed: d } = g;
    OS.icons.carry(null, b);
    const taken = g.moved && e && e.type === 'pointerup' && OS.icons.drop(e, b, copy, at);
    if (taken) await taken.catch(console.error);
    else if (!OS.reduce) for (const k of [.55, .22, .04, -.07, .03, 0]) { copy.style.transform = `translate(${Math.round(at[0] * k)}px,${Math.round(at[1] * k)}px)`; await wait(33); }
    copy.remove();
    b.style.opacity = '';
    if (d) d.box.remove();
    g.bed = null;
  }
})();
