/* Email: the address is on the clipboard and the button says so. Then, and only then, the envelope opens: a bean with a postman's cap takes out a letter,
   stamps it, and runs off with it behind the buttons. Nothing waits for it */
(() => {
  if (!window.BITS) return;
  const { wait } = BITS, win = OS.win.all.mail, el = win && win.el, ml = el && el.querySelector('.ml'), icon = el && el.querySelector('.ml-ic'), copy = el && el.querySelector('#ml-copy'), btns = el && el.querySelector('.ml-btns');
  if (!ml || !icon || !copy || !btns) return;
  const S = { ...OS.art.PAL, f: '#E4D9C0' }, mail = OS.art.ICON.mail.map(r => [...r]), E = 3;      // the icon: 32 by 32 at 3x

  /* ---------- the envelope, open: what is behind the letter, and the pocket in front of it ---------- */
  const lip = x => 9 + Math.round(Math.min(x - 3, 28 - x) * 8 / 12);            // where the pocket's edge runs
  const blank = () => Array.from({ length: 32 }, () => Array(32).fill('.'));
  function inside(flap) {
    const g = blank();
    for (let y = 9; y < 19; y++) for (let x = 3; x < 29; x++) g[y][x] = 'x';
    for (let x = 2; x < 30; x++) g[8][x] = 'k';
    for (let y = 8 - flap; y < 8; y++) { const d = Math.round((8 - y) * 13 / flap); const e = Math.round((7 - y) * 13 / flap); for (let x = 2 + e; x < 30 - e; x++) g[y][x] = x <= 2 + d || x >= 29 - d ? 'k' : 'f'; }
    return g;
  }
  function pocket() {
    const g = mail.map(r => r.slice());
    for (let y = 8; y < 25; y++) for (let x = 3; x < 29; x++) {
      const l = lip(Math.max(3, Math.min(28, x)));
      if (y < l) g[y][x] = '.';
      else if (y === l && y < 18) g[y][x] = 'k';
      else if (x > 19 && x < 28 && y < 18) g[y][x] = 'c';                       // the stamp is on its way to the letter
    }
    return g;
  }
  const layer = (g, z) => { const c = document.createElement('canvas'); c.className = 'bit'; c.setAttribute('aria-hidden', 'true'); BITS.paint(c, g, S); c.style.cssText = `width:${32 * E}px;height:${32 * E}px;z-index:${z}`; return c; };

  /* ---------- the postman and his letter ---------- */
  const pal = { P: '#F6EDDC', p: '#FFFFFF', d: '#CDBD9F', B: '#3E63B8', V: '#27417F', A: '#F6B92B', G: '#9AA0AA', r: '#D8262C' };
  const bean = feet => ({ rows: [
    'hTThkkkkkk....',
    '.nnkBBAABBk...',
    '..kBBBBBBBVk..',
    '..kkkkkkkkkkk.',
    '.kpPPPPPPPdk..',
    '.kPPPPPPPPdk..',
    '.kPPPPPPPPdk..',
    '.kPPPPPPPPdk..',
    '.kPPPPPPPPdk..',
    '.kPPPPPPPPdk..',
    '.kPPPPPPPPdk..',
    '..kPPPPPPdk...',
    '...kkkkkkk....',
    ...feet], eyes: [[3, 4], [7, 4]], eye: 's', mouth: [7, 9], skin: 'P', mid: { r: [10, 5], c: [5, 7] } });
  const art = {
    stand: bean(['..kUUk.kUUk...', '..kkkk.kkkk...']), a: bean(['.kUUk...kUUk..', '.kkkk...kkk...']), b: bean(['....kUUUk.....', '....kkkkk.....']),
    letter: ['kkkkkkkkkkkkkk', 'kwwwwwwwwwwwwk', 'kwGGGwwwwwwwwk', 'kwwwwwwwwwwwwk', 'kwGGGGGGwwwwwk', 'kwwwwwwwwwwwwk', 'kkkkkkkkkkkkkk'],
    stamped: ['kkkkkkkkkkkkkk', 'kwwwwwwwrrrrwk', 'kwGGGwwwrwwrwk', 'kwwwwwwwrwwrwk', 'kwGGGGGGrrrrwk', 'kwwwwwwwwwwwwk', 'kkkkkkkkkkkkkk'],
  };

  let busy = false;
  // added after the button's own handler: the address is on its way to the clipboard before this line runs
  copy.addEventListener('click', () => { if (busy || BITS.alone()) return; busy = true; setTimeout(() => post().catch(console.error).finally(() => { busy = false; }), 0); });

  async function post() {
    const box = document.createElement('div'), M = ml.getBoundingClientRect(), I = icon.getBoundingClientRect(), B = btns.getBoundingClientRect(), svg = icon.firstElementChild;
    const ox = Math.round(I.left - M.left), oy = Math.round(I.top - M.top), floor = Math.min(ml.scrollHeight - 3, Math.round(B.bottom - M.top) + 14), edge = ml.clientWidth;
    ml.style.position = btns.style.position = 'relative';
    btns.style.zIndex = '3';                                                     // he passes behind the buttons
    box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2';
    box.setAttribute('aria-hidden', 'true');
    ml.appendChild(box);
    const put = c => { c.style.left = ox + 'px'; c.style.top = oy + 'px'; box.appendChild(c); return c; };
    const flat = inside(1), half = inside(4), open = inside(8);
    const back = put(layer(OS.reduce ? open : flat, 1)), front = put(layer(pocket(), 3));
    svg.style.visibility = 'hidden';
    const done = () => { box.remove(); svg.style.visibility = ''; };
    try {
      const cx = ox + 48, rim = oy + 59, foot = oy + 24 * E, x1 = cx + 14, x2 = x1 + 34;
      const him = props => new BITS.Sprite(box, art, pal, { f: 'stand', k: 2, z: 2, ...props });
      if (OS.reduce) {
        him({ x: x1, y: floor, z: 4, eye: 'happy', mouth: 'smile' }); new BITS.Sprite(box, art, pal, { f: 'stamped', k: 2, z: 4, x: x2, y: floor });
        FINDS.found('post');
        await wait(2200);
        return;
      }
      const set = g => BITS.paint(back, g, S);
      await wait(50); set(half); await wait(60); set(open); await wait(70);
      // who is there?
      const a = him({ x: cx, y: rim + 34, clip: foot, eye: 'shut' });
      const l = new BITS.Sprite(box, art, pal, { f: 'letter', k: 2, z: 2, x: cx, y: rim + 40, clip: foot });
      FINDS.found('post');
      for (const d of [22, 10, 2, 0]) { a.set({ y: rim + d }); await wait(50); }
      await a.steps([[{ eye: 'open', mouth: 'smile' }, 300], [{ eye: 'shut' }, 80], [{ y: rim + 16 }, 50], [{ y: rim + 34 }, 130]]);
      // up again with the letter over his head, and out
      const hold = (y, up = 26) => { a.set({ y }); l.set({ x: a.x, y: y - up }); };
      a.set({ eye: 'open', look: [0, -1], mouth: 'flat' });
      for (const d of [16, 5, -2, 0]) { hold(rim + d); await wait(55); }
      await wait(110);
      a.set({ z: 4, clip: null, look: [1, 1], mouth: 'o' }); l.set({ z: 4, clip: null });
      const ride = () => { if (!l.on) return; l.set({ x: a.x, y: a.y - 26 }); requestAnimationFrame(ride); };
      l.on = true; ride();
      await a.leap({ x: x1, y: floor, h: 14, ms: 300, air: { f: 'a' } });
      BITS.fx(box, 'dust', x1 - 14, floor, { z: 4 });
      await a.steps([[{ f: 'stand', q: 2 }, 70], [{ q: 0, mouth: 'flat' }, 70]]);
      // down with it, and the stamp goes on: both feet
      l.on = false;
      await l.leap({ x: x2, y: floor, h: 2, ms: 130 });
      await a.steps([[{ look: [1, 0], q: 1 }, 110]]);
      await a.leap({ x: x2, y: floor - 14, h: 22, ms: 300, air: { f: 'b', eye: 'tight', mouth: 'grit', q: 0 } });
      l.set({ f: 'stamped', y: floor + 2 });
      a.set({ f: 'stand', q: 3, y: floor - 12 });
      BITS.fx(box, 'dust', x2 - 20, floor, { z: 4 }); BITS.fx(box, 'dust', x2 + 20, floor, { z: 4, flip: true });
      await wait(100);
      l.set({ y: floor });
      await a.steps([[{ q: -1, y: floor - 14, eye: 'happy', mouth: 'grin' }, 110], [{ q: 0 }, 200]]);
      await a.leap({ x: x2 - 26, y: floor, h: 5, ms: 170, air: { eye: 'open', mouth: 'smile', look: [1, 1] } });
      await a.steps([[{ q: 1 }, 60], [{ q: 0 }, 60]]);
      await l.leap({ x: a.x, y: floor - 26, h: 3, ms: 110 });
      set(half); setTimeout(() => { front.remove(); back.remove(); svg.style.visibility = ''; }, 70);
      // off, behind the buttons and out at the side
      l.on = true; ride();
      a.set({ z: 2, look: [1, 0], eye: 'open', mouth: 'grin' }); l.set({ z: 2 });
      for (let i = 0; a.x < edge + 18; i++) { a.set({ x: a.x + 10, y: floor - (i % 4 === 1 ? 2 : 0), f: i % 4 < 2 ? 'a' : 'b' }); await wait(42); }
      l.on = false;
    } finally { done(); }
  }
})();
