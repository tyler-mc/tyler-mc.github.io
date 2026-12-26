/* The Garden: a flowerpot on the desktop once the first creature has been met. Its window is one bed of soil with a mound for each of them. The met ones
   stand on theirs and do a short version of their act when tapped; the bare mounds say that there are more. Nobody is named or counted.
   A new arrival digs itself out and treads its own soil flat, the first time the window is open with it there ('tos_bed' remembers who has).
   The plant in the pot grows with the number met */
(() => {
  if (!window.CAST) return;
  const KEY = 'tos_bed', { wait } = OS, PITCH = 46, TOP = 14, FRONT = 17;
  const $ = (s, el = document) => el.querySelector(s);
  let settled = [], over = false;
  try { settled = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { /* none, or storage blocked */ }
  if (!Array.isArray(settled)) settled = [];
  OS.on('quit', () => { over = true; });
  const glad = { eye: 'happy', mouth: 'smile' };
  const settle = id => { if (over || settled.includes(id)) return; settled.push(id); try { localStorage.setItem(KEY, JSON.stringify(settled)); } catch (e) { /* storage blocked */ } };

  /* ---------- soil ---------- */
  const SOIL = { 5: '#D09A62', 6: '#A56F43', 7: '#7E5130', 8: '#4A2D17' };
  const hash = n => { let h = Math.imul(n + 11, 374761393); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  /* a mound of its own shape, as rows of soil. trod 0: loose, 1: half, 2: flat enough to stand on, and as wide as whoever stands there */
  function mound(n, trod = 0, wide = 0) {
    const r = k => hash(n * 7 + k), w = Math.max(24 + Math.floor(r(1) * 10), trod ? wide : 0), h = trod === 2 ? 4 : trod ? 6 : 8 + Math.floor(r(2) * 4), skew = (r(3) - .5) * .7, twin = r(4) > .6;
    const tall = Array.from({ length: w }, (_, x) => {
      const t = (x + .5) / w * 2 - 1, u = t - skew * (1 - t * t);
      let v = trod === 2 ? Math.min(1, (1 - Math.abs(t)) * 5) : (1 - u * u) ** (.8 + r(5) * .5);
      if (twin && trod < 2) v *= .8 + .2 * Math.cos(u * 7 + r(6) * 2);
      return Math.max(1, Math.round(v * h - (trod < 2 && hash(n * 31 + x) > .75 ? 1 : 0)));
    });
    const H = Math.max(...tall);
    return Array.from({ length: H + 1 }, (_, y) => tall.map((t, x) => {
      const up = H - y;
      if (!up) return x > 0 && x < w - 1 ? '8' : '.';
      if (up > t) return '.';
      const k = hash(n * 53 + x * 7 + y * 131);
      return up === t ? (x < w * .7 ? '5' : '6') : k > .9 ? '5' : k < .12 || up === 1 || x > w * .8 ? '7' : '6';
    }).join(''));
  }

  /* ---------- where everybody is: the likeliest to be met first stand in front, in the middle ---------- */
  function plan(w, h) {
    const c = Math.max(3, Math.min(9, Math.floor((w - 8) / 43))), pitch = Math.min(PITCH, (w - 10) / c), rows = [];
    for (let left = CAST.ids.length, j = 0; left > 0; j++) { const n = Math.min(left, j % 2 ? c - 1 : c); rows.unshift(n); left -= n; }
    const gap = Math.max(40, Math.min(66, Math.floor((h - TOP - FRONT) / rows.length))), H = Math.max(h, TOP + gap * rows.length + FRONT), slots = [];
    rows.forEach((n, j) => {
      for (let i = 0; i < n; i++) slots.push({ row: j, x: Math.round(w / 2 + (i - (n - 1) / 2) * pitch + (hash(j * 9 + i) - .5) * 5), y: Math.round(H - FRONT - gap * (rows.length - 1 - j) - gap * .3 + (hash(j * 5 + i * 3) - .5) * 4) });
    });
    const front = slots.slice().sort((a, b) => Math.hypot(a.x - w / 2, (H - a.y) * 1.3) - Math.hypot(b.x - w / 2, (H - b.y) * 1.3));
    return { w, h: H, gap, rows: rows.length, at: Object.fromEntries(CAST.ids.map((id, i) => [id, { ...front[i], n: i }])) };
  }

  /* the bed itself: a wooden box of dug earth, with every mound that is still bare */
  function dig(cv, L, here, all) {
    const { w, h } = L, c = cv.getContext('2d'), R = (x, y, ww, hh, col) => { c.fillStyle = col; c.fillRect(x, y, ww, hh); }, B = OS.art.B8, back = 5;
    cv.width = w; cv.height = h;
    const im = c.createImageData(w, h), d = im.data;
    for (let y = back; y < h - FRONT; y++) for (let x = 3; x < w - 3; x++) {
      const t = (y - back) / (h - back - FRONT), f = ((y + Math.round(Math.sin(x / 17 + y / 9) * 1.4)) % 9), b = (B[(y & 7) * 8 + (x & 7)] + .5) / 64, dark = y < back + 4 || x < 6 || x > w - 7;
      const col = dark ? [52, 31, 15] : f === 0 && b < .55 ? [74, 45, 24] : b < .3 + t * .3 ? [116, 76, 45] : [99, 63, 36], k = (y * w + x) * 4;
      d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    // crumbs and small stones
    for (let i = 0; i < w * h / 900; i++) { const x = 8 + Math.floor(hash(i * 3) * (w - 18)), y = back + 6 + Math.floor(hash(i * 3 + 1) * (h - back - FRONT - 10)); if (i % 5) { R(x, y, 2, 1, '#A8784A'); R(x, y + 1, 2, 1, '#3F2612'); } else { R(x, y, 3, 2, '#9A948A'); R(x, y, 2, 1, '#CFC9BD'); R(x, y + 2, 3, 1, '#3F2612'); } }
    // the box: back rail, sides, and boards in front
    const rail = (y, hh) => { R(0, y, w, hh, '#1A1716'); R(1, y + 1, w - 2, hh - 2, '#B5793F'); R(1, y + 1, w - 2, 1, '#E0A867'); R(1, y + hh - 2, w - 2, 1, '#7E4F25'); };
    R(0, back - 5, 4, h - back, '#1A1716'); R(1, back - 4, 2, h - back - 4, '#B5793F'); R(w - 4, back - 5, 4, h - back, '#1A1716'); R(w - 3, back - 4, 2, h - back - 4, '#7E4F25');
    rail(back - 6, 7);
    rail(h - FRONT, FRONT);
    R(1, h - FRONT + 8, w - 2, 1, '#1A1716'); R(1, h - FRONT + 9, w - 2, 1, '#D0965A');
    for (let i = 0; i < w / 9; i++) { const x = 4 + Math.floor(hash(i * 11) * (w - 24)), y = h - FRONT + 3 + (i % 2 ? 9 : 1) + i % 3; R(x, y, 6 + i % 9, 1, '#96602F'); }
    for (const x of [6, w - 9]) for (const y of [h - FRONT + 4, h - 5]) { R(x, y, 2, 2, '#1A1716'); R(x, y, 1, 1, '#E8D6B8'); }
    // grass comes up round whoever has settled; once everybody is here, it flowers
    const tuft = (x, y, n) => { [[0, 3], [2, 5], [4, 4], [6, 2]].slice(0, 3 + n % 2).forEach(([d, t], k) => { R(x + d, y - t, 1, t, k % 2 ? '#8FCB4E' : '#5E9E3A'); R(x + d + 1, y - 1, 1, 1, '#3B7030'); }); };
    const bloom = (x, y, col, dark) => { R(x, y - 4, 1, 5, '#5E9E3A'); R(x + 1, y - 2, 2, 1, '#8FCB4E'); R(x - 1, y - 9, 3, 5, col); R(x - 2, y - 8, 5, 3, col); R(x - 1, y - 5, 3, 1, dark); R(x, y - 7, 1, 1, '#C77F0E'); };
    here.forEach(id => { const a = L.at[id]; tuft(a.x + (a.n % 2 ? -21 : 14), a.y + 5, a.n); if (a.n % 3) tuft(a.x + (a.n % 2 ? 9 : -14), a.y + 7, a.n + 1); });
    if (all) here.forEach(id => { const a = L.at[id], k = a.n % 4, x = a.x + (a.n % 2 ? 21 : -21); if (x > 9 && x < w - 10) bloom(x, a.y + 4, ['#FFE38A', '#FF9A9A', '#FFFFFF', '#C3B8F4'][k], ['#F6B92B', '#E06A6A', '#C9D3DD', '#8A78D8'][k]); });
    for (const id of CAST.ids) if (!here.includes(id)) { const a = L.at[id], m = mound(a.n); m.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') R(a.x - (r.length >> 1) + i, a.y - m.length + 1 + j, 1, 1, SOIL[ch]); })); }
  }

  /* ---------- one creature in the bed: the engine's stage, without the page round it ---------- */
  class Plot extends CRITTERS.Stage {
    constructor(id, el) {
      const d = CAST.def(id);
      super({ ...d, hold: null, near: 0, art: { ...d.art }, pal: { ...d.pal, ...SOIL } }, { root: el });
      this.who = id;
      // ink and dark earth would be lost on the soil: those few things are lighter here
      const swap = (f, m) => { if (Array.isArray(this.art[f])) this.art[f] = this.art[f].map(r => [...r].map(c => m[c] || c).join('')); };
      ['note', 'notes'].forEach(f => swap(f, { k: 'B' })); ['bumpA', 'bumpB'].forEach(f => swap(f, { 1: '7', 2: '6', 3: '5' })); swap('bit', { g: 'w' });
      el.appendChild(this.box);
    }
    place(L) {
      const a = L.at[this.who], b = CAST.size(this.who, CAST.stand(this.who)), wide = Math.max(b.l, b.r) * 2 + 4;
      this.w = this.end = L.w; this.h = L.h; this.keep = [];
      this.row = a.row; this.cx = a.x; this.base = a.y + 1; this.floor = a.y - 3;
      this.cv.width = L.w; this.cv.height = L.h;
      this.box.style.cssText = `left:0;top:0;width:${L.w * 2}px;height:${L.h * 2}px`;
      [0, 1, 2].forEach(n => { this.art['soil' + n] = mound(a.n, n, Math.min(wide, 44)); });
    }
    /* back on its mound */
    start(pieces, trod = 2) {
      this.run++;
      this.waiter = this.early = null;
      this.sprites = [];
      this.acting = false;
      this.box.style.zIndex = this.row + 1;
      this.soil = this.sprite('soil' + trod, { x: this.cx, y: this.base, z: -9, hot: false });
      this.all = (pieces || CAST.stand(this.who)).map(([f, dx, up, props]) => this.sprite(f, { ...props, x: this.cx + dx, y: this.floor - up, look: props && props.eye ? [0, 0] : 'pointer' }));
      return this.all;
    }
    setNear(on) { if (this.isNear !== on) { this.isNear = on; this.draw(); } }
    /* someone is over the bed: they look */
    watch(cx, cy) {
      const eyes = () => this.sprites.map(s => this.look(s).join()).join(';'), was = eyes();
      this.p = this.at(cx, cy);
      this.isNear = true;
      if (eyes() !== was) this.draw();
    }
    tapped(cx, cy) { if (this.acting) return; this.p = this.at(cx, cy); this.perform(); }
    async perform() {
      if (OS.reduce) this.start(STILL[this.who] || CAST.stand(this.who).map(([f, dx, up, p]) => [f, dx, up, { ...p, ...(this.art[f].eyes ? glad : {}) }]));
      const s = this.guard();
      this.acting = true;
      this.box.style.zIndex = 40;   // in front of its neighbours while it lasts
      try { if (OS.reduce) await s.wait(1800); else await ACTS[this.who](s, this.cx, this.floor, this.all); } catch (e) { if (e && e.stop) return; console.error(e); }
      this.start();
    }
    /* out of the ground, and the soil is trodden down */
    async arrive() {
      const deep = CAST.size(this.who, CAST.stand(this.who)).h + 6, all = this.start(null, 0), F = this.floor, s = this.guard();
      this.acting = true;
      try {
        all.forEach(p => p.set({ sink: deep, clip: F, look: [0, 0] }));
        for (let i = 0; i < 6; i++) { this.soil.set({ x: this.cx + (i % 2 ? 1 : -1) }); await s.wait(60); }
        this.soil.set({ x: this.cx });
        s.fx('crumbs', this.cx - 5, F); s.fx('crumbs', this.cx + 6, F - 2);
        while (all[0].sink > -4) { all.forEach(p => p.set({ sink: Math.max(-4, p.sink - 5) })); await s.wait(45); }
        all.forEach(p => p.set({ clip: undefined, hot: true }));
        await s.wait(50);
        for (let n = 0; n < 3; n++) {
          all.forEach(p => p.set({ sink: 0, q: 2 }));
          this.soil.set({ f: 'soil' + Math.min(2, n + (n ? 0 : 1)) });
          if (n === 2) { s.fx('dust', this.cx - 13, F + 3); s.fx('dust', this.cx + 13, F + 3, { flip: true }); }
          await s.wait(100);
          if (n < 2) { all.forEach(p => p.set({ sink: -5, q: -1 })); await s.wait(110); }
        }
        all.forEach(p => p.set({ q: 0 }));
        await s.wait(120);
        all.forEach(p => { if (this.art[p.f].eyes) p.set({ eye: 'happy', mouth: 'smile' }); });
        await s.wait(700);
        settle(this.who);
      } catch (e) { if (!e || !e.stop) console.error(e); return; }
      this.start();
    }
  }

  /* ---------- the acts, short: about two seconds each, on the mound ---------- */
  const all = (list, fn) => Promise.all(list.map(fn));
  const ACTS = {
    async rattle(s, x, F, [a]) {
      for (let i = 0; i < 4; i++) {
        const d = i % 2 ? 1 : -1, big = i === 3;
        s.def.note(s, x + d * 13, F - (big ? 18 : 13), big ? 'notes' : 'note', d);
        await s.play(a, [[{ lean: d * 5, q: 1, eye: big ? 'happy' : 'tight', mouth: 'smile' }, 60], [{ lean: -d * 5, q: 0 }, 70], [{ lean: d * 3 }, 60], [{ lean: 0 }, 150]]);
      }
      await s.play(a, [[{ ...glad, mouth: 'grin' }, 380]]);
    },
    async nod(s, x, F, [a]) {
      for (let i = 0; i < 2; i++) await s.play(a, [[{ f: 'up', look: [0, -1] }, 120], [{ f: 'down', look: [0, 1], q: 1 }, 140], [{ q: 0 }, 0]]);
      // a breath of wind, and back
      await s.play(a, [[{ f: 'seed', look: [0, -1], q: 2, eye: 'wide' }, 120]]);
      for (let i = 1; i <= 22; i++) { const t = i / 22; a.set({ q: 0, f: Math.cos(t * 6.3) > 0 ? 'right' : 'left', eye: 'happy', mouth: 'smile', x: Math.round(x + 13 * Math.sin(t * Math.PI * 2)), y: Math.round(F - 17 * Math.sin(t * Math.PI)) }); await s.wait(60); }
      await s.play(a, [[{ f: 'seed', x, y: F, q: 1 }, 90], [{ q: 0 }, 260]]);
    },
    async breath(s, x, F, [a, cap]) {
      a.set({ eye: 'shut', mouth: 'none' });
      await s.play(cap, [[{ sink: 5 }, 0]]);
      for (const [f, ms] of [['in1', 110], ['in2', 150], ['in3', 420]]) { a.set({ f }); await s.wait(ms); }
      a.set({ f: 'in1', eye: 'happy', mouth: 'o' });
      const p = s.sprite('puff', { x: x - 18, y: F - 5, z: 4, hot: false });
      await s.play(p, [[{}, 70], [{ x: x - 22 }, 70], [{ f: 'puff1', x: x - 26 }, 90]]);
      p.remove();
      const other = s.sprite('shroom', { x: x - 15, y: F + 1, z: 3, sink: 8, hot: false });
      a.set({ f: 'bean', q: 1, mouth: 'smile' });
      await all([cap, other], o => s.rise(o, 0, { step: 3, ms: 50 }));
      await s.play(a, [[{ q: 0 }, 900]]);
    },
    async near(s, x, F, [, a, can]) {
      const d = s.p && s.p.x < x ? -1 : 1, to = x + d * 17;
      a.set({ q: 2, eye: 'happy' });
      await s.wait(100);
      a.set({ z: 6 });
      await s.hop(a, { x: to, y: F, h: 5, ms: 250, air: { q: -1, eye: '', mouth: 'o' }, land: { q: 2 } });
      s.fx('dust', to, F);
      await s.play(a, [[{ q: 0, lean: d * 2, mouth: 'smile' }, 90], [{ lean: d * 4, eye: 'happy' }, 700], [{ lean: 0, eye: '', look: [-d, 0] }, 160]]);
      await s.hop(a, { x, y: F - 11, h: 7, ms: 250, land: { q: 0, z: -1 } });
      can.set({ q: 0 });
      await s.play(a, [[{ y: F - 6 }, 60], [{ y: F - 9, look: 'pointer' }, 120]]);
    },
    async peas(s, x, F, [a, b]) {
      await all([[a, -1, 'aL'], [b, 1, 'bR']], ([p, d, f]) => s.hop(p, { x: x + d * 15, h: 4, ms: 150, land: { q: 1, f, look: [d, 0] } }));
      await s.wait(420);
      await s.play(a, [[{ f: 'aR', look: [1, 0] }, 260]]);
      await s.play(b, [[{ f: 'bL', look: [-1, 0], eye: 'wide', mouth: 'o' }, 220]]);
      await all([[a, -1], [b, 1]], ([p, d]) => s.hop(p, { x: x + d * 7, h: 6, ms: 200, air: { q: -1, eye: '', mouth: 'smile' } }));
      s.fx('hit', x, F - 7);
      await all([[a, 1], [b, -1]], ([p, d]) => s.play(p, [[{ eye: 'tight', q: 1 }, 110], [{ q: 0, ...glad, lean: d }, 200]]));
      await all([a, b], p => s.hop(p, { h: 3, ms: 150 }));
      await s.wait(420);
    },
    async halves(s, x, F, [leaf, a]) {
      await s.play(a, [[{ q: 1, eye: 'wide' }, 110], [{ q: 0, f: 'seam2' }, 90], [{ f: 'seam1' }, 90], [{ f: 'seam', mouth: 'none' }, 90]]);
      a.set({ hidden: true }); leaf.set({ hidden: true });
      const l = s.sprite('left', { x: x - 7, y: F, look: [1, 0] }), r = s.sprite('right', { x: x + 7, y: F, look: [-1, 0] });
      await all([[l, -1], [r, 1]], ([p, d]) => s.hop(p, { x: x + d * 12, h: 4, ms: 150 }));
      await all([[l, 1], [r, -1]], ([p, d]) => s.play(p, [[{ eye: 'wide' }, 300], [{ eye: '', lean: d * 2 }, 220], [{ lean: 0 }, 80]]));
      await all([[l, -1], [r, 1]], ([p, d]) => s.hop(p, { x: x + d * 6, h: 5, ms: 150 }));
      l.remove(); r.remove();
      s.fx('hit', x, F - 8);
      a.set({ hidden: false, f: 'seam', eye: 'tight' });
      await s.play(a, [[{ q: -1 }, 90], [{ q: 0, f: 'seam1' }, 90], [{ f: 'seam2' }, 90], [{ f: 'whole', eye: '' }, 60]]);
      leaf.set({ hidden: false, sink: 6 });
      await s.rise(leaf, 0, { step: 2, ms: 60 });
      s.fx('spark', x + 10, F - 19);
      await s.play(a, [[{ ...glad, mouth: 'grin' }, 480]]);
    },
    async muddle(s, x, F, [a]) {
      await s.play(a, [[{ q: 2, eye: 'tight' }, 110], [{ q: -2, y: F - 4 }, 60]]);
      a.set({ hidden: true });
      const B = { face: s.sprite('face', { x, z: 2, mouth: 'o' }), leaf: s.sprite('leafSide', { x, z: 1 }), feet: s.sprite('feetDown', { x, z: 1 }) };
      s.fx('hit', x, F - 10);
      for (const order of [['face', 'feet', 'leaf'], ['leaf', 'face', 'feet'], ['face', 'leaf', 'feet'], ['feet', 'face', 'leaf']]) {
        s.def.dress(B, order);
        s.def.set(B, order, F);
        B[order[2]].set({ y: F - 14 });
        await s.wait(50);
        s.def.set(B, order, F);
        await s.wait(order[0] === 'feet' ? 120 : 260);
      }
      Object.values(B).forEach(b => b.remove());
      s.fx('spark', x - 13, F - 14); s.fx('spark', x + 13, F - 9);
      a.set({ hidden: false, y: F });
      await s.play(a, [[{ q: 2, eye: 'tight', mouth: 'flat' }, 100], [{ q: -2, eye: 'wide', mouth: 'o' }, 120], [{ q: 0, eye: 'happy', mouth: 'grin' }, 480]]);
    },
    async sofa(s, x, F, [a, box]) {
      const bx = box.x;
      await s.play(box, [[{ q: 1 }, 60], [{ f: 'boxOpen', q: 0 }, 90]]);
      a.set({ look: [1, 0] });
      const sofa = s.sprite('sofaS', { x: bx, y: F - 9, z: 2 });
      s.fx('spark', bx, F - 14);
      await s.wait(90);
      a.set({ z: 3 });
      s.hop(a, { x, y: F - 6, h: 11, ms: 250, air: { q: -1, eye: 'wide', mouth: 'o', look: [0, 1] }, land: { q: 2 } });
      await s.wait(100);
      sofa.set({ f: 'sofa', x, y: F, q: 2 });
      box.set({ hidden: true });
      s.fx('dust', x - 19, F); s.fx('dust', x + 19, F, { flip: true });
      await s.wait(100); sofa.set({ q: 0 });
      await s.wait(150);
      a.set({ y: F - 5, ...glad });
      for (let i = 0; i < 3; i++) { sofa.set({ q: 1 }); await s.wait(60); sofa.set({ q: 0 }); await s.hop(a, { y: F - 5, h: 6 - i, ms: 200 }); }
      await s.wait(420);
      await s.hop(a, { x: x - 7, y: F, h: 5, ms: 200, air: { eye: '', mouth: '' } });
      sofa.set({ f: 'sofaS', x: bx, y: F - 3, z: 0 });
      box.set({ hidden: false, f: 'boxOpen' });
      await s.wait(70);
      sofa.remove();
      await s.play(box, [[{ f: 'box', q: 2 }, 90], [{ q: -1 }, 70], [{ q: 0 }, 200]]);
    },
    async waves(s, x, F, [a]) {
      await s.play(a, [[{ q: 2, eye: 'wide', mouth: 'o' }, 100]]);
      a.set({ clip: F });
      await s.rise(a, 24, { step: 6, ms: 40 });
      a.set({ hidden: true });
      for (let i = 0; i < 6; i++) { s.soil.set({ x: x + (i % 2 ? 1 : -1) }); await s.wait(60); }
      s.soil.set({ x });
      const boss = s.sprite('kind', { x, y: F, sink: 34, z: 1, clip: F, look: [0, 0] });
      s.fx('dust', x - 20, F); s.fx('dust', x + 20, F, { flip: true });
      await s.rise(boss, 0, { step: 5, ms: 50 });
      await s.play(boss, [[{ q: 3 }, 100], [{ q: 0 }, 420], [{ eye: 'shut', q: 2 }, 90], [{ q: 4 }, 480], [{ q: 0, eye: 'happy' }, 420]]);
      await s.rise(boss, 38, { step: 5, ms: 45 });
      boss.remove();
      a.set({ hidden: false, eye: '', mouth: 'grin', q: 0 });
      s.fx('crumbs', x, F);
      await s.rise(a, 0, { step: 6, ms: 40 });
      await s.play(a, [[{ clip: undefined, q: -1 }, 80], [{ q: 1 }, 80], [{ q: 0 }, 260]]);
    },
    async crowd(s, x, F, row) {
      let [l, spy, r] = row;
      spy.set({ f: 'seed', eye: 'shut' });
      await s.wait(260);
      const swap = async o => { const a = spy.x, b = o.x; spy.set({ z: 2 }); await all([[spy, b, 8], [o, a, 0]], ([p, to, h]) => h ? s.hop(p, { x: to, h, ms: 200 }) : s.walk(p, to, { step: 4, ms: 60 })); spy.set({ z: 0 }); };
      await swap(r);
      await s.play(spy, [[{ eye: 'half', look: [-1, 0] }, 260], [{ eye: 'shut' }, 120]]);
      await swap(l);
      await swap(r);
      await s.play(spy, [[{ eye: 'open', look: 'pointer' }, 420]]);
      // it feels them looking
      [l, r].forEach(p => p.set({ eye: 'open', look: [Math.sign(spy.x - p.x), 0] }));
      await s.wait(320);
      await s.play(spy, [[{ eye: 'wide', mouth: 'o', look: [0, 0] }, 420]]);
      await all(row, async p => { p.set({ f: 'up', ...glad }); await s.hop(p, { h: 5, ms: 150 }); });
      await s.wait(460);
    },
    async cover(s, x, F, [a, crate]) {
      await s.play(a, [[{ eye: 'wide' }, 110], [{ y: F - 3 }, 45], [{ y: F, q: 1, eye: '' }, 200]]);
      const go = async (n, d) => { for (let i = 0; i < n; i++) { crate.set({ f: i % 2 ? 'crateA' : 'crateB', x: crate.x + d * 2, y: F - i % 2 }); a.set({ x: crate.x, y: F - i % 2 }); await s.wait(70); } crate.set({ f: 'crate', y: F }); };
      const peek = async d => { a.set({ q: 0, look: [d, 0] }); for (const y of [F - 4, F - 8]) { a.set({ y }); await s.wait(55); } await s.wait(300); for (const y of [F - 3, F]) { a.set({ y }); await s.wait(45); } };
      await go(6, -1); await peek(-1);
      await go(12, 1); await peek(1);
      await go(6, -1);
      await s.play(a, [[{ y: F - 4, look: 'pointer' }, 60], [{ y: F - 7, eye: 'half' }, 420]]);
    },
    async 'maple-key'(s, x, F, [a]) {
      await s.play(a, [[{ q: 2, look: [0, -1] }, 130]]);
      s.fx('dust', x - 9, F); s.fx('dust', x + 9, F, { flip: true });
      for (let i = 1; i <= 26; i++) { const t = i / 26; a.set({ q: 0, f: i % 2 ? 'spinA' : 'spinB', flip: i % 4 > 1, eye: 'happy', mouth: 'smile', x: Math.round(x + 15 * Math.sin(t * Math.PI * 2)), y: Math.round(F - 18 * Math.sin(t * Math.PI)) }); await s.wait(50); }
      await s.play(a, [[{ f: 'right', flip: false, x, y: F, q: 1, eye: 'shut' }, 130], [{ q: 0 }, 200], [{ q: 1 }, 120], [{ q: 0, eye: 'happy' }, 420]]);
    },
    async 'off-the-map'(s, x, F, [a, pen]) {
      await s.play(a, [[{ look: [1, 0], q: 1 }, 110], [{ q: 0, mouth: 'grin' }, 60]]);
      // a flower, in one line
      const X = x + 17, line = [];
      for (let y = 0; y < 9; y++) line.push([X, F - y]);
      for (let k = 0; k <= 34; k++) { const t = k / 34 * Math.PI * 2, r = 4 + 1.7 * Math.cos(t * 5); line.push([Math.round(X + r * Math.sin(t)), Math.round(F - 14 + r * Math.cos(t))]); }
      let i = 0;
      for (const [px, py] of line) { s.sprite('bit', { x: px, y: py, z: 1, hot: false }); if (i++ % 3 === 0) { pen.set({ x: px + 5, y: py, z: 3 }); a.set({ look: [1, py < F - 12 ? -1 : 0], q: (i / 3 | 0) % 4 ? 0 : -1 }); await s.wait(50); } }
      pen.set({ x: x + 5, y: F - 5 });
      await s.play(a, [[{ q: 0, ...glad, mouth: 'grin' }, 200]]);
      s.fx('spark', X, F - 20);
      await s.hop(a, { h: 4, ms: 150 });
      await s.wait(900);
    },
    async tunnels(s, x, F, [a]) {
      const down = async () => { a.set({ clip: F, eye: 'tight' }); await s.rise(a, 24, { step: 7, ms: 40 }); a.set({ hidden: true }); s.fx('crumbs', a.x, F); };
      await s.play(a, [[{ q: 2, eye: 'wide', mouth: 'o' }, 90], [{ q: -1, y: F - 3 }, 60], [{ q: 0, y: F }, 0]]);
      await down();
      const b = s.sprite('bumpA', { x, y: F + 3, z: 3 });
      for (const to of [x - 14, x + 14, x]) for (let i = 0; b.x !== to; i++) { b.set({ x: Math.abs(to - b.x) < 4 ? to : b.x + Math.sign(to - b.x) * 4, f: i % 2 ? 'bumpA' : 'bumpB' }); await s.wait(50); }
      b.remove();
      const T = s.sprite('tower', { x, y: F, z: 3, sink: 16, hot: false });
      a.set({ hidden: false, x, sink: 0, z: 2, eye: 'tight', mouth: 'grit', y: F });
      for (let k = 14; k >= 0; k -= 2) { T.set({ sink: k, x: x + (k % 4 ? 1 : -1) }); a.set({ y: F - 13 + k }); if (k % 6 === 2) s.fx('dust', x + (k > 7 ? 14 : -14), F); await s.wait(65); }
      T.set({ x });
      a.set({ clip: undefined });
      await s.play(a, [[{ q: 1 }, 80], [{ q: 0, eye: '', mouth: 'smile', look: [-1, 0] }, 300], [{ look: [1, 0] }, 300], [{ ...glad, mouth: 'grin' }, 520]]);
      for (let k = 3; k <= 15; k += 3) { T.set({ sink: k, x: x + (k % 2 ? 1 : -1) }); a.set({ y: Math.min(F, F - 13 + k), clip: F }); await s.wait(50); }
      T.remove();
      await s.play(a, [[{ y: F, clip: undefined, q: 1 }, 90]]);
    },
    async 'on-my-mark'(s, x, F, team) {
      for (const t of team) { t.set({ f: 'seedUp', q: 1, look: [0, 0] }); await s.wait(70); t.set({ q: 0 }); await s.wait(90); }
      await s.wait(260);
      team.forEach(t => t.set({ q: 2 })); await s.wait(120);
      const drill = fn => all(team, fn);
      await drill(t => s.hop(t, { h: 8, ms: 200 }));
      await drill(t => s.play(t, [[{ look: [-1, 0] }, 170], [{ look: [1, 0] }, 170]]));
      await drill(t => s.hop(t, { h: 8, ms: 200, air: { q: -1, flip: true } }));
      await drill(async t => { t.set({ flip: false, clip: F }); await s.rise(t, 12, { step: 5, ms: 45 }); await s.wait(180); await s.rise(t, 0, { step: 5, ms: 45 }); });
      await drill(t => s.play(t, [[{ clip: undefined, q: 1, look: [0, 0] }, 90], [{ q: 0, eye: 'happy' }, 520]]));
    },
    async token(s, x, F, [a, gold]) {
      for (const [to, h] of [[x - 12, 18], [x + 12, 20], [x, 16]]) {
        const x0 = a.x, n = 9;
        a.set({ q: 1, look: [0, -1] });
        await s.wait(70);
        // up goes the seed, and it has to be under it when it comes down
        for (let i = 1; i <= n; i++) {
          const t = i / n, u = Math.min(1, t * 1.2);
          gold.set({ x: Math.round(x0 + (to - x0) * t), y: Math.round(F - 12 - 4 * h * t * (1 - t)) });
          a.set({ x: Math.round(x0 + (to - x0) * u), y: F - Math.round(16 * u * (1 - u)), q: u < 1 ? -1 : 0, look: [0, -1] });
          await s.wait(50);
        }
        s.fx('spark', to, F - 19);
        await s.play(a, [[{ q: 1, eye: 'tight' }, 80], [{ q: 0, eye: '' }, 60]]);
      }
      await s.play(a, [[{ eye: 'happy' }, 520]]);
    },
    async 'real-bug'(s, x, F, [a, tag]) {
      for (let i = 0; i < 9; i++) { a.set({ f: i % 2 ? 'slipA' : 'slipB', x: x + (i % 2 ? 0 : 1), eye: 'wide', mouth: 'wavy' }); tag.set({ y: F - 9 - Math.min(16, i * 3), lean: i % 2 ? 1 : -1 }); await s.wait(70); }
      a.set({ eye: 'sad' });
      await s.wait(260);
      a.set({ look: [0, -1], eye: 'wide', mouth: 'o' });
      for (const y of [F - 22, F - 16, F - 9]) { tag.set({ y, lean: 0 }); await s.wait(45); }
      s.fx('hit', x + 8, F - 18);
      await s.play(a, [[{ f: 'beetle', x, q: 2, eye: 'tight', mouth: 'flat' }, 100], [{ q: -1 }, 70], [{ q: 0, ...glad }, 620]]);
    },
  };
  /* reduced motion: the best moment of the act, held */
  const STILL = {
    rattle: [['pod', 0, 0, { lean: 4, ...glad }], ['notes', 14, 17]], nod: [['down', 0, 0, glad]], breath: [['in3', 0, 0, { eye: 'shut' }], ['shroomB', 19, 0]],
    near: [['back', 0, 10, { z: -2 }], ['can', 0, 0], ['kernel', 17, 0, { z: 6, lean: 3, ...glad }]], halves: [['left', -11, 0, { look: [1, 0] }], ['right', 11, 0, { look: [-1, 0] }]],
    muddle: [['face', 0, 0, { mouth: 'o' }], ['feetDown', 0, 6], ['leafUp', 0, 12]], sofa: [['sofa', 0, 0], ['acorn', 0, 5, { z: 1, ...glad }]], waves: [['kind', 0, 0, { eye: 'happy' }]],
    crowd: [['up', -13, 0, glad], ['up', 0, 0, { eye: 'wide', mouth: 'o' }], ['up', 13, 0, glad]], 'maple-key': [['spinA', 0, 9, glad]],
    tunnels: [['truffle', 0, 13, glad], ['tower', 0, 0, { z: 1 }]], 'on-my-mark': [-14, 0, 14].map(d => ['seedUp', d, 5, { eye: 'happy' }]),
    token: [['burr', 0, 0, { eye: 'happy' }], ['gold', 0, 20]],
  };

  /* ---------- the window ---------- */
  let win = null, plots = [], L = null, shape = '';
  const isOpen = () => !!(win && win.open && !win.min);
  function build() {
    const b = $('.wbody', win.el), bed = $('.bed', win.el), w = Math.floor(b.clientWidth / 2), h = Math.floor(b.clientHeight / 2);
    if (w < 60) return;
    const here = CAST.met().filter(CAST.def), key = [w, h, here].join();
    if (key === shape && plots.length) return;
    shape = key;
    clear();
    L = plan(w, h);
    bed.style.cssText = `width:${L.w * 2}px;height:${L.h * 2}px`;
    dig($('canvas', bed), L, here, here.length === CAST.ids.length);
    const fresh = [];
    for (const id of here) {
      const p = new Plot(id, bed);
      p.place(L);
      plots.push(p);
      if (settled.includes(id) || OS.reduce) { p.start(); settle(id); } else { p.start([], 0); fresh.push(p); }
    }
    const mine = plots;
    // one after the other, once the window has finished opening
    (async () => { await wait(420); for (const p of fresh) { if (plots !== mine) return; p.arrive(); await wait(fresh.length > 6 ? 260 : 520); } })();
  }
  function clear() { plots.forEach(p => { p.stop(); p.box.remove(); }); plots = []; }
  let blink = null, blinks = 0;
  function show() { if (isOpen() && !blinks) blinks = setInterval(blink, 800); if (isOpen()) CAST.load().then(() => { if (isOpen()) build(); }); }
  function makeWindow() {
    if (win) return;
    const wide = Math.min(600, OS.desk.clientWidth - 40);
    win = OS.win.make({ id: 'garden', title: 'Garden', x: Math.max(16, Math.round((OS.desk.clientWidth - wide) / 2) - 90), y: 150, w: wide, h: 400,
      body: '<div class="bed" aria-hidden="true"><canvas></canvas></div>', onopen: show, onrestore: show, onclose() { clear(); shape = ''; } });
    const b = $('.wbody', win.el), bed = $('.bed', win.el);
    let last = null, tick = 0, t = 0;
    b.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; last = [e.clientX, e.clientY]; if (!tick) tick = requestAnimationFrame(() => { tick = 0; if (last) plots.forEach(p => p.watch(...last)); }); });
    b.addEventListener('pointerleave', () => { last = null; plots.forEach(p => p.setNear(false)); });
    new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { if (isOpen() && plots.length + (L ? 1 : 0)) build(); }, 140); }).observe(b);
    // a blink now and then, one at a time, while somebody is looking
    let n = 0;
    blink = () => { if (!isOpen()) { clearInterval(blinks); blinks = 0; return; } if (!last || OS.reduce || !plots.length) return; const p = plots[n++ % plots.length], up = p.acting ? [] : p.sprites.filter(s => !s.eye && p.art[s.f].eyes); up.forEach(s => s.set({ eye: 'shut' })); setTimeout(() => up.forEach(s => { if (s.eye === 'shut') s.set({ eye: '' }); }), 90); };
  }
  document.head.insertAdjacentHTML('beforeend', '<style>#w-garden .wbody{overflow-x:hidden}.bed{position:relative;overflow:hidden}.bed>canvas{position:absolute;left:0;top:0;width:100%;height:100%;image-rendering:pixelated}.bed .crit i{cursor:pointer}' +
    '#ic-garden.up .ic{animation:potup .5s steps(1,end)}@keyframes potup{0%{transform:translateY(2px) scaleY(.8)}20%{transform:translateY(-8px)}40%{transform:translateY(-10px)}60%{transform:translateY(-4px)}75%{transform:translateY(1px) scaleY(.9)}}@media (prefers-reduced-motion:reduce){#ic-garden.up .ic{animation:none}}</style>');

  /* ---------- the pot on the desktop. Its plant: a sprout, leaves, a bud, a flower, and three when everybody is home ---------- */
  const { art, svg } = OS.art;
  const pot = lv => art(32, 32, ({ R, P, D }) => {
    const flower = (x, y, c, d) => { R(x - 1, y - 3, 3, 7, c); R(x - 3, y - 1, 7, 3, c); P(x - 2, y - 2, c); P(x + 2, y - 2, c); P(x - 2, y + 2, d); P(x + 2, y + 2, d); R(x - 1, y - 1, 3, 3, 'o'); P(x - 1, y - 1, 'y'); };
    const leaf = (x, y, s) => { R(s > 0 ? x : x - 4, y, 5, 2, 'Q'); R(s > 0 ? x + 3 : x - 5, y - 1, 3, 2, 'Q'); R(s > 0 ? x + 1 : x - 3, y + 2, 3, 1, 'J'); };
    if (lv === 0) { R(15, 13, 2, 6, 'J'); leaf(17, 11, 1); leaf(14, 12, -1); }
    if (lv === 1) { R(15, 9, 2, 10, 'J'); leaf(17, 8, 1); leaf(14, 9, -1); leaf(17, 13, 1); leaf(14, 14, -1); }
    if (lv >= 2) { R(15, 8, 2, 11, 'J'); leaf(17, 12, 1); leaf(14, 13, -1); }
    if (lv === 2) { D(16, 6, 3.2, 'Y'); R(14, 8, 4, 2, 'J'); P(15, 4, 'y'); P(14, 5, 'y'); }
    if (lv === 3) flower(16, 6, 'Y', 'o');
    if (lv === 4) { R(9, 9, 1, 8, 'J'); R(22, 9, 1, 8, 'J'); flower(8, 9, 'L', 'v'); flower(23, 9, 't', 'T'); flower(16, 5, 'Y', 'o'); }
    R(7, 17, 18, 5, 'k'); R(8, 18, 16, 3, 'B'); R(8, 18, 16, 1, 'b'); R(22, 18, 2, 3, 'n');
    for (let y = 22; y < 30; y++) { const i = (y - 21) >> 2; R(8 + i, y, 16 - 2 * i, 1, 'k'); if (y < 29) { R(9 + i, y, 14 - 2 * i, 1, 'B'); R(9 + i, y, 2, 1, 'b'); R(20 - i, y, 3, 1, 'n'); } }
    R(9, 21, 14, 1, 'k');
  });
  const level = n => n >= CAST.ids.length ? 4 : n >= 10 ? 3 : n >= 6 ? 2 : n >= 3 ? 1 : 0;
  let icon = null, lv = -1;
  const face = n => { const a = pot(n); return svg(a, 2) + svg(a, 2, { fill: 'url(#ck)', cls: 'selov' }); };
  function sync() {
    const n = CAST.met().length;
    if (!n) return;
    makeWindow();
    if (!icon) {
      icon = document.createElement('button');
      icon.type = 'button'; icon.className = 'icon'; icon.id = 'ic-garden'; icon.dataset.open = 'garden';
      icon.innerHTML = '<span class="ic"></span><span class="lb">Garden</span>';
      icon.addEventListener('click', () => { OS.selIcon(icon); OS.win.open('garden', icon); });
      const box = document.getElementById('icons');
      box.insertBefore(icon, document.getElementById('ic-wake') || document.getElementById('ic-trash'));
    }
    if (lv !== (lv = level(n))) $('.ic', icon).innerHTML = face(lv);
  }
  /* it jumps once when it is first seen, and again whenever somebody has moved in. The mascot looks up too */
  const seen = () => { const r = icon.getBoundingClientRect(), e = r.width && document.elementFromPoint(r.left + r.width / 2, r.top + 24); return !!e && icon.contains(e); };
  function greet() {
    CAST.soon('pot', seen, async () => {
      icon.classList.remove('up'); void icon.offsetWidth; icon.classList.add('up');
      setTimeout(() => icon.classList.remove('up'), 700);
      const M = OS.mascot;
      if (OS.reduce || M.busy || M.trapped || M.hidden) return;
      const a = icon.getBoundingClientRect(), b = M.el.getBoundingClientRect(), dir = [Math.sign(Math.round((a.left - b.left) / 80)), a.top < b.top ? -1 : 0];
      M.play([[{ f: 'squash', dir }, 80], [{ f: 'stretch', hop: 2, dir }, 120], [{ f: 'squash', hop: 0, dir }, 70], [{ f: 'idle', dir, happy: 1 }, 1100], [M.RESET, 0]]);
      await wait(1400);
    });
  }
  sync();
  if (icon && CAST.met().some(id => !settled.includes(id))) greet();
  FINDS.on(id => { if (!id.startsWith('critter:')) return; sync(); if (!icon) return; greet(); show(); });

  /* the fifth row in Achievements */
  const again = OS.achievement('Creatures', () => CAST.met().length);
  FINDS.on(again);

  if (OS.qa) window.__bed = { get plots() { return plots; }, act: id => { const p = plots.find(q => q.who === id), r = p.cv.getBoundingClientRect(); p.tapped(r.left + p.cx * 2, r.top + p.floor * 2); }, get plan() { return L; }, ACTS };
})();
