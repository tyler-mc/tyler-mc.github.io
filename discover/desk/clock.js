/* Click the clock and its digits drop out of line. A chickpea swings out from behind the bar on its own stem, like a pendulum, and knocks them back up one by one */
(() => {
  if (!window.BITS) return;
  const clock = document.getElementById('clock'), bar = document.getElementById('mbar'), { wait, frame } = BITS, K = 2;
  const pal = { G: '#EDBE4E', g: '#FFE49A', d: '#B9821F' };
  const art = { pea: { rows: [
    '......kk.....',
    '....kkGGkk...',
    '..kkggGGGGkk.',
    '.kggGGGGGGGdk',
    '.kgGGGGGGGGdk',
    'kGGGGGGGGGGdk',
    'kGGGGGGGGGGdk',
    'kGGGGGGGGGddk',
    'kGoGGGGGGoddk',
    '.kGGGGGGGddk.',
    '..kkddddddk..',
    '....kkkkkk...',
  ], eyes: [[2, 3], [7, 3]], eye: 's', mouth: [6, 9], skin: 'G', mid: { r: [6, 4], c: [6, 5] } } };
  let on = false;

  clock.addEventListener('click', () => { if (!on && !BITS.alone()) run().catch(console.error).finally(() => { on = false; }); });

  async function run() {
    on = true;
    const text = clock.textContent, node = clock.firstChild, R = clock.getBoundingClientRect(), B = bar.getBoundingClientRect();
    // the same characters in the same places, one by one, over the real ones
    const face = document.createElement('span'), chars = [];
    face.setAttribute('aria-hidden', 'true');
    face.style.cssText = `position:absolute;left:${R.left - B.left}px;top:${R.top - B.top}px;pointer-events:none`;
    [...text].forEach((c, i) => {
      const r = document.createRange();
      r.setStart(node, i); r.setEnd(node, i + 1);
      const b = r.getBoundingClientRect(), s = document.createElement('span');
      s.textContent = c;
      s.style.cssText = `position:absolute;white-space:pre;left:${b.left - R.left}px;top:${b.top - R.top}px;height:${b.height}px`;
      face.appendChild(s);
      chars.push({ s, c, x: b.left + b.width / 2 - .5 });
    });
    // what hangs below the bar: everything in here comes from behind its lower edge
    const box = document.createElement('div');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;left:0;right:0;top:100%;height:90px;overflow:hidden;pointer-events:none';
    bar.append(face, box);
    clock.style.color = 'transparent';
    const colon = chars.find(o => o.c === ':').x - B.left, dig = chars.filter(o => /\d/.test(o.c)), low = 6;
    const put = (o, y) => { o.s.style.transform = y ? `translateY(${y}px)` : ''; };
    const move = async (o, ys, ms = 45) => { for (const y of ys) { put(o, y); await wait(ms); } };
    FINDS.found('clock');
    try {
      if (OS.reduce) {
        dig.forEach(o => put(o, low));
        const pea = new BITS.Sprite(box, art, pal, { f: 'pea', x: colon, y: 30, look: [0, -1] });
        await wait(1100);
        dig.forEach(o => put(o, 0));
        pea.set({ eye: 'happy', mouth: 'smile' });
        await wait(1000);
        return;
      }
      dig.forEach((o, i) => setTimeout(() => move(o, [2, 5, low + 1, low - 2, low]), i * 80));
      await wait(dig.length * 80 + 240);

      const stem = document.createElement('canvas');
      stem.className = 'bit';
      stem.width = 60; stem.height = 24;
      stem.style.cssText = `width:${60 * K}px;height:${24 * K}px;left:${Math.round(colon / K) * K - 30 * K}px;top:0`;
      box.appendChild(stem);
      const sc = stem.getContext('2d'), pea = new BITS.Sprite(box, art, pal, { f: 'pea', x: colon, y: 0, look: [0, 0] });
      /* dx: art px right of the colon; gap: art px between the bar and its head */
      const hang = (dx, gap, p) => {
        const lean = Math.max(-3, Math.min(3, Math.round(-dx / 3)));
        pea.set({ x: colon + dx * K, y: (gap + 12) * K, lean, ...p });
        sc.clearRect(0, 0, 60, 24);
        const n = Math.max(0, Math.round(gap));
        for (let j = 0; j <= n; j++) { const x = 30 + Math.round(dx * .45 + (dx * .55 + lean) * (j / Math.max(1, n))); sc.fillStyle = '#0B5A55'; sc.fillRect(x, j, 1, 1); sc.fillStyle = '#3FC2B5'; sc.fillRect(x - 1, j, 1, 1); }
      };
      for (const g of [-9, -6, -3, 0, 3, 6, 5]) { hang(0, g); await wait(45); }
      await wait(60);
      pea.set({ look: [0, -1] });
      await wait(200);

      // tick, tock: left, right, left, right. With no digit on that side it only swings
      const left = dig.filter(o => o.x - B.left < colon).reverse(), right = dig.filter(o => o.x - B.left > colon);
      let at = 0;
      const swing = async (to, ms, end) => {
        const from = at, t0 = performance.now(), g0 = pea.gap ?? 5;
        for (let q = 0; q < 1;) {
          q = Math.min(1, (await frame() - t0) / ms);
          const e = (1 - Math.cos(Math.PI * q)) / 2;
          hang(from + (to - from) * e, g0 + (end - g0) * q + (5 - Math.max(g0, end) * .6) * Math.sin(Math.PI * q), { look: [Math.sign(to - from), -1] });
        }
        at = to; pea.gap = end;
      };
      while (left.length || right.length) for (const [list, side] of [[left, -1], [right, 1]]) {
        const o = list.shift();
        if (!o) { if (left.length || right.length) await swing(side * 8, 250, 2); continue; }
        await swing(Math.round((o.x - B.left - colon) / K), 270, 0);
        pea.set({ q: 1, eye: 'tight' });
        move(o, [low - 5, -3, -2, 1, 0]);
        BITS.fx(box, 'hit', o.x - B.left + side * 8, 12, { z: 2 });
        await wait(80);
        pea.set({ q: 0, eye: '' });
      }
      await swing(-4, 240, 5); await swing(0, 200, 5);
      hang(0, 5, { look: [0, -1] });
      await wait(200);
      BITS.fx(box, 'sweat', colon + 18, 20, { z: 2 });
      pea.set({ eye: 'shut', mouth: 'o', q: 1, look: [0, 0] });
      await wait(330);
      pea.set({ eye: 'happy', mouth: 'smile', q: 0 });
      await wait(420);
      for (const g of [6, 3, -1, -5, -9, -12]) { hang(0, g, { eye: '', mouth: '', q: 0 }); await wait(45); }
    } finally { clock.style.color = ''; face.remove(); box.remove(); }
  }
})();
