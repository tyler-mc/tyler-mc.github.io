/* The wavy line in Read Me and Work is a string: cross it, drag over it or tap it and it is plucked where you touched it.
   The third pluck shakes out the coffee bean that lived on it. It climbs back, and from then on it sleeps there */
(() => {
  if (!window.BITS) return;
  const { wait } = BITS, UP = 16, TALL = 36, RED = '#FF3333', rest = x => 1.5 + 1.5 * Math.sin(x / 16 * Math.PI * 2);
  const pal = { C: '#8F5D3B', c: '#C08A5A', D: '#5E3A22', K: '#3A2414' };
  const art = { bean: { rows: [
    '......hhTTh...',
    '.....hTTnnTh..',
    '.....hnh..h...',
    '......nkkk....',
    '..kkkccKCcCkk.',
    '.kccCCKKcCCDk.',
    '.kcCCCKcCCCDk.',
    'kcCCCCKKcCCCDk',
    'kCCCCCCKCCCCDk',
    'kCCCCCCKCCCCDk',
    'kCCCCCCKCCCCDk',
    'kCCCCCKCCCCDDk',
    '.kCoCCCCCCoDk.',
    '.kDCCCCCCCDDk.',
    '..kkDDDDDDkk..',
    '....kkkkkk....',
  ], eyes: [[2, 7], [8, 7]], eye: 's', mouth: [7, 12], skin: 'C', mid: { r: [10, 6], c: [4, 9] } } };

  for (const id of ['readme', 'work']) { const w = OS.win.all[id], el = w && w.el.querySelector('.wavy'); if (el) tune(el, w.el); }

  function tune(el, win) {
    el.style.position = 'relative';
    const hit = document.createElement('i'), cv = document.createElement('canvas'), c = cv.getContext('2d');
    hit.style.cssText = 'position:absolute;left:0;right:0;top:-12px;bottom:-10px;touch-action:manipulation;-webkit-tap-highlight-color:transparent';
    cv.className = 'bit';
    cv.hidden = true;
    el.append(hit, cv);
    let L = 0, n = 0, pulses = [], running = false, home = null, bean = null, busy = false, sag = 0, last = 0, old = null, size = '';

    /* ---------- the string ---------- */
    const shape = d => Math.abs(d) > 80 ? 0 : Math.exp(-((d / 30) ** 2)) * Math.cos(d / 12);
    function draw(t) {
      if (cv.width !== L) { cv.width = L; cv.height = TALL; }
      cv.style.cssText = `width:${L}px;height:${TALL}px;left:0;top:${-UP}px`;
      c.clearRect(0, 0, L, TALL);
      c.fillStyle = RED;
      let py = null;
      const speed = L / 380, live = pulses.map(p => ({ ...p, d: t - p.t })), lump = !bean && home ? Math.min(2, n) * 2 : 0;
      for (let x = 0; x < L; x++) {
        let y = rest(x);
        for (const p of live) {
          const fade = p.A * Math.exp(-p.d / 260), far = speed * p.d;
          // two waves run off to the ends and come back upside down; the place itself hums
          for (const s of [-1, 1]) { const at = p.x + s * far; y += fade * .5 * (shape(x - at) - shape(x + at) - shape(2 * L - x - at)); }
          y += fade * .7 * Math.cos(p.d / 14) * Math.exp(-(((x - p.x) / 64) ** 2)) * Math.min(1, x / 24, (L - x) / 24);
        }
        if (lump) y -= lump * Math.exp(-(((x - home.x) / 7) ** 2));
        if (sag) y += sag * Math.max(0, 1 - Math.abs(x - home.x) / 40);
        y = Math.max(0, Math.min(TALL - 1, Math.round(y + UP)));
        const a = py === null ? y : Math.min(y, py < y ? py + 1 : py > y ? py - 1 : y), b = py === null ? y : Math.max(y, py > y ? py - 1 : y);
        c.fillRect(x, a, 1, b - a + 1);
        py = y;
      }
      if (lump > 3) { c.fillStyle = '#3FC2B5'; c.fillRect(home.x, UP - 6, 2, 2); c.fillRect(home.x + 2, UP - 8, 4, 2); c.fillStyle = '#0B5A55'; c.fillRect(home.x, UP - 4, 2, 2); }   // somebody's leaf
    }
    async function hum() {
      if (running) return;
      running = true;
      cv.hidden = false;
      el.style.backgroundImage = 'none';
      while (pulses.length) { const t = performance.now(); pulses = pulses.filter(p => t - p.t < 760); draw(t); await wait(33); }
      draw(0);
      running = false;
    }

    /* ---------- a pluck ---------- */
    function pluck(x, A) {
      const now = performance.now();
      if (now - last < 220) return;
      last = now;
      L = Math.floor(el.clientWidth);
      if (L < 120) return;
      if (OS.reduce) { sag = 0; } else pulses.push({ x: Math.max(8, Math.min(L - 8, x)), t: now, A });
      if (bean) { hum(); if (!busy) startle(); return; }
      if (!home && !BITS.alone()) home = room(x);
      n++;
      if (n >= 3 && !busy) { FINDS.found('string'); if (home) fall().catch(console.error); else n = 0; }
      hum();
    }
    win.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      const was = old, r = el.getBoundingClientRect(), y = r.top + 2;
      old = [e.clientX, e.clientY];
      if (!was || !r.width || (was[1] < y) === (e.clientY < y) || !win.contains(e.target)) return;
      const x = was[0] + (e.clientX - was[0]) * (y - was[1]) / (e.clientY - was[1]) - r.left;
      if (x > 0 && x < r.width) pluck(x, e.buttons & 1 ? 11 : Math.max(4, Math.min(8, Math.abs(e.clientY - was[1]) / 3)));
    }, { passive: true });
    win.addEventListener('pointerleave', () => { old = null; });
    hit.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' && !e.button) pluck(e.clientX - el.getBoundingClientRect().left, 11); });
    hit.addEventListener('click', e => { if (matchMedia('(hover:none)').matches) pluck(e.clientX - el.getBoundingClientRect().left, 11); });
    new ResizeObserver(() => {
      const k = el.clientWidth + '';
      if (k === size || !el.clientWidth) return;
      size = k;
      empty();
    }).observe(el);
    OS.on('mascot:hide', empty);
    /* a new width, or his relatives are not wanted: nobody on it, and it starts again */
    function empty() {
      if (cv.hidden) return;
      if (bean) bean.remove();
      bean = home = null; n = 0; sag = 0; busy = false; pulses = [];
      L = Math.floor(el.clientWidth);
      if (L) draw(0);
    }

    /* ---------- who lives on it ---------- */
    /* the nearest place to x with nothing written or pictured above it, and how far it is to the first thing below */
    function room(x) {
      const R = el.getBoundingClientRect(), body = el.closest('.wbody'), things = [];
      const walk = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
      for (let t; (t = walk.nextNode());) { if (!t.data.trim()) continue; const r = document.createRange(); r.selectNodeContents(t); things.push(...r.getClientRects()); }
      body.querySelectorAll('img,canvas,video,.card,.item,.dm').forEach(e => { if (!el.contains(e)) things.push(e.getBoundingClientRect()); });
      const all = things.filter(r => r.width && r.height), out = [];
      for (let X = 24; X < R.width - 24; X += 8) {
        const mid = R.left + X, col = all.filter(r => r.right > mid - 19 && r.left < mid + 19);
        const above = R.top - Math.max(body.getBoundingClientRect().top - body.scrollTop, ...col.filter(r => r.top < R.top).map(r => r.bottom)), under = Math.min(400, ...col.filter(r => r.top >= R.top).map(r => r.top - R.top));
        if (above >= 38) out.push({ x: X, above, floor: under >= 46 && under < 170 ? under - 1 : 0, d: Math.abs(X - x) });
      }
      // one with a floor to fall to is better than one without
      return out.sort((a, b) => (b.floor > 0) - (a.floor > 0) || a.d - b.d)[0] || null;
    }
    const sit = p => { sag = 3; bean.set({ x: home.x, y: 4, q: 0, t: 0, lean: 0, ...p }); if (!running) draw(0); };
    async function sleep() {
      await bean.steps([[{ eye: '', look: [0, 0], mouth: 'smile' }, 500], [{ eye: 'half' }, 420], [{ eye: 'shut', q: 1, mouth: 'flat' }, 200], [{ q: 0 }, 0]]);
    }
    async function startle() {
      busy = true;
      if (!OS.reduce) {
        const b = bean;
        sag = 0;
        b.set({ eye: 'wide', mouth: 'o', look: [0, 1] });
        await b.leap({ y: 4, h: Math.min(22, home.above - 36), air: { q: -1 } });
        if (b.alive) { sit({ q: 1 }); await wait(80); sit({ eye: 'wide' }); await wait(260); await sleep(); }
      }
      busy = false;
    }
    async function fall() {
      busy = true;
      const b = bean = new BITS.Sprite(el, art, pal, { f: 'bean', x: home.x, y: 2, z: 2, eye: 'tight', mouth: 'grit' }), { floor, above } = home;
      if (OS.reduce) {
        if (floor) { b.set({ y: floor, eye: '', mouth: 'flat', look: [0, -1] }); await wait(1400); }
        if (b.alive) sit({ eye: 'shut', mouth: 'flat' });
        busy = false;
        return;
      }
      await b.steps([[{ q: 2, y: 4 }, 60], [{ q: -2, y: -4, eye: 'wide', mouth: 'o' }, 40]]);
      if (floor) {
        await b.leap({ y: floor, h: Math.min(20, above - 36), spin: 4, ms: 380 + floor });
        if (!b.alive) return;
        BITS.fx(el, 'dust', b.x + 18, floor, { z: 3 }); BITS.fx(el, 'dust', b.x - 18, floor, { z: 3, flip: true });
        await b.steps([[{ t: 0, q: 2, eye: 'tight', mouth: 'grit' }, 130], [{ q: 1 }, 90], [{ q: 0 }, 260], [{ eye: '', mouth: 'flat' }, 240], [{ look: [0, -1] }, 620], [{ look: [0, 0], eye: 'half' }, 420], [{ look: [0, -1], eye: '' }, 200], [{ q: 2 }, 110]]);
        if (floor > 60) {
          // not quite
          await b.leap({ y: floor, h: floor * .55, air: { q: -1, look: [0, -1] } });
          await b.steps([[{ q: 2, eye: 'tight' }, 110], [{ q: 0, eye: '', look: [0, -1] }, 260], [{ q: 2, mouth: 'grit' }, 190]]);
        }
        await b.leap({ y: 4, h: Math.min(16, above - 36), air: { q: -1, look: [0, 1] } });
      } else {
        // nothing but words below: up in the air instead, and down on the string again
        await b.leap({ y: 4, h: Math.min(84, above - 36), spin: 8, ms: 760, air: { eye: 'wide', mouth: 'o' } });
        if (!b.alive) return;
        pulses.push({ x: home.x, t: performance.now(), A: 9 }); hum();
        b.set({ q: 2, eye: 'tight', mouth: 'grit' }); await wait(70);
        await b.leap({ y: 4, h: Math.min(26, above - 36), air: { q: -1, eye: 'tight' } });
      }
      if (!b.alive) return;
      pulses.push({ x: home.x, t: performance.now(), A: 7 }); hum();
      sit({ q: 1 });
      // finding its balance
      for (const l of [2, -2, 2, -1, 1, 0]) { b.set({ lean: l, q: 0, eye: 'wide', mouth: 'wavy', look: [Math.sign(-l), 1] }); await wait(95); }
      await wait(160);
      if (b.alive) await sleep();
      busy = false;
    }
  }
})();
