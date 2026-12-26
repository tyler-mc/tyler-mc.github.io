/* The small creatures on the case studies: one stage per creature, placed beside a figure, in a project window and on the direct page alike.
   A creature is one file, discover/critters/<page>.js, that calls CRITTERS.add({...}). Contract and examples: discover/README.md.
   Nothing here takes focus, moves the page, or loops while nobody is near. */
(() => {
  if (window.CRITTERS) return;
  const PX = 2;                       // screen px per art px
  const NEAR = 60, FAR = 90;          // screen px from the creature: noticed, forgotten
  const qa = /[?&]qa\b/.test(location.search) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const touchOnly = () => window.matchMedia('(hover: none)').matches;
  const defs = new Map(), mounts = new Set(), stages = new Set();   // defs: page -> [def]; mounts: the pages on show

  /* ---------- colours: ink, white, the leaf, the cheeks and the shadow are the mascot's (mascot/atlas.js MB) ---------- */
  const PAL = { k: '#1A1716', w: '#FFFFFF', m: '#7A0A12', T: '#3FC2B5', n: '#0B5A55', h: '#00393B', q: '#00393B', o: '#FF7A7A',
    Y: '#F6B92B', y: '#FFE38A', O: '#C77F0E', 1: '#3A2414', 2: '#5A3A1E', 3: '#7A5230', B: '#F1E9D2', b: '#C9BFA5', u: '#CF9A62', U: '#965F34', v: '#6E4324' };

  /* ---------- art every creature shares. A frame is rows, or {rows, eyes, eye, mouth, mid} ---------- */
  const ART = {
    mound: ['....2232....', '..22322222..', '.1111111111.'],
    dust0: ['.........', '.........', '..kk.....', '.kwwk....', '..kkk....'],
    dust1: ['.........', '...kk....', '..kwwkk..', '.kwwwwwk.', '..kkkkk..'],
    dust2: ['....kk...', '..kkwwk..', '..kwwwwk.', '...kkkk.k', 'k........'],
    dust3: ['.......k.', '..k......', '.........', 'k......k.', '....k....'],
    crumb0: ['.........', '...3.2...', '..2.3.2..'],
    crumb1: ['.2....3..', '....3....', '3......2.'],
    hit0: ['....Y....', '...YoY...', '..YowoY..', '...YoY...', '....Y....'],
    hit1: ['k...k...k', '..k.Y.k..', 'k.Y.w.Y.k', '..k.Y.k..', 'k...k...k'],
    spark0: ['..Y..', '..Y..', 'YYwYY', '..Y..', '..Y..'],
    spark1: ['Y...Y', '.....', '..Y..', '.....', 'Y...Y'],
    sweat0: ['.k.', 'kTk', 'kkk'],
    sweat1: ['.k.', 'kTk', 'wTT', 'kkk'],
  };
  const FX = {
    dust: [['dust0', 70], ['dust1', 80], ['dust2', 90], ['dust3', 90]],
    crumbs: [['crumb0', 80], ['crumb1', 90]],
    hit: [['hit0', 60], ['hit1', 90]],
    spark: [['spark0', 90], ['spark1', 90], ['spark0', 90]],
    sweat: [['sweat0', 110], ['sweat1', 150]],
  };

  /* ---------- faces: the mascot's boxed eyes at two sizes, stamped by the engine so pupils can follow the pointer ---------- */
  const mirror = rows => rows.map(r => [...r].reverse().join(''));
  const EYE = {
    m: { w: 5, h: 6, box: ['.kkk.', 'kwwwk', 'kwwwk', 'kwwwk', 'kwwwk', '.kkk.'],
      shut: ['.....', '.....', '.....', 'kkkkk', '.....', '.....'], happy: ['.....', '.....', '.kkk.', 'k...k', '.....', '.....'],
      tight: ['.....', 'kk...', '..kk.', '....k', '..kk.', 'kk...'], sad: ['.....', '.....', 'k...k', '.kkk.', '.....', '.....'] },
    s: { w: 4, h: 5, box: ['.kk.', 'kwwk', 'kwwk', 'kwwk', '.kk.'],
      shut: ['....', '....', '....', 'kkk.', '....'], happy: ['....', '....', '.kk.', 'k..k', '....'],
      tight: ['....', 'kk..', '..kk', 'kk..', '....'], sad: ['....', '....', 'k..k', '.kk.', '....'] },
  };
  const MOUTH = { flat: ['kk'], smile: ['k..k', '.kk.'], grin: ['kkkk', 'kmmk', '.kk.'], o: ['.kk.', 'kmmk', '.kk.'], grit: ['kkkkk', 'kwkwk', 'kkkkk'], wavy: ['.kk.k', 'k..k.'], none: [] };

  const frameOf = f => Array.isArray(f) ? { rows: f } : f;
  const put = (g, rows, x, y) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== '.' && g[y + j] && g[y + j][x + i] !== undefined) g[y + j][x + i] = r[i]; });

  /* one column fewer or more in a row, near column at: through plain body colour, never through the outline; a row with none there (leaf, stem) moves over whole */
  function nudge(r, at, cut) {
    let c = -1;
    for (let d = 0; c < 0 && d < 5; d++) for (const x of [at + d, at - d]) if (c < 0 && r[x] && !'k.'.includes(r[x]) && (r[x - 1] || '.') !== '.' && (r[x + 1] || '.') !== '.' && r.filter(v => v !== '.').length > 7) c = x;
    if (c < 0) c = at < r.length / 2 ? 0 : r.length - 1;
    if (cut) r.splice(c, 1); else r.splice(c, 0, r[c]);
  }
  /* squash (q > 0) or stretch (q < 0) without scaling a pixel: rows and columns are dropped or repeated through the frame's plain middle (mid) */
  function bend(F, q) {
    let rows = F.rows.map(r => [...r]), eyes = (F.eyes || []).map(e => e.slice()), mouth = F.mouth && F.mouth.slice();
    const mid = F.mid;
    if (!q || !mid) return { rows, eyes, mouth };
    const n = Math.min(Math.abs(q), mid.r.length), m = Math.min(Math.abs(q), mid.c.length);
    const addRow = at => { rows.splice(at, 0, rows[at].slice()); };
    const each = (list, cut, axis) => list.slice().sort((a, b) => b - a).forEach(at => {
      if (axis) rows.forEach(r => nudge(r, at, cut));
      else if (cut) rows.splice(at, 1); else addRow(at);
      const d = cut ? -1 : 1, move = p => { if (p[axis ? 0 : 1] > at) p[axis ? 0 : 1] += d; };
      eyes.forEach(move);
      if (mouth) move(mouth);
    });
    each(mid.r.slice(0, n), q > 0, false);
    each(mid.c.slice(0, m), q < 0, true);
    return { rows, eyes, mouth };
  }

  /* one sprite as a grid of palette letters: body, then face, then lean and turns */
  function gridOf(art, sp, dir) {
    const F = frameOf(art[sp.f] || ART[sp.f]);
    if (!F) throw new Error('no frame ' + sp.f);
    let { rows: g, eyes, mouth } = bend(F, sp.q | 0);
    const w = g[0].length;
    if (sp.flip) { g = g.map(r => r.reverse()); }
    const E = EYE[F.eye || 'm'], state = sp.eye || F.look || 'open';
    if (state !== 'none') eyes.forEach(([ex, ey], i) => {
      const x = sp.flip ? w - ex - E.w : ex, left = sp.flip ? i === eyes.length - 1 : i === 0;
      const skin = F.skin || (g[ey + E.h] || g[ey])[x + (E.w >> 1)] || '.';
      if (state === 'open' || state === 'wide' || state === 'half') {
        put(g, E.box, x, ey);
        const iw = E.w - 2, ih = E.h - 2;
        // the wide eye keeps the pupil's size and place; what widens it is the pupil going thin, like the mascot's
        const cx = iw === 3 ? 1 + dir[0] : dir[0] ? (dir[0] > 0 ? 1 : 0) : (left ? 1 : 0);
        const ph = state === 'wide' ? 1 : 2, cy = Math.max(0, Math.min(ih - ph, 1 + dir[1]));
        for (let p = 0; p < ph; p++) g[ey + 1 + cy + p][x + 1 + cx] = 'k';
        if (state === 'half') for (let j = 0; j < 3; j++) for (let c = 0; c < E.w; c++) if (g[ey + j]) g[ey + j][x + c] = j === 2 ? 'k' : skin;
      } else put(g, (state === 'tight' || state === 'shut') && !left ? mirror(E[state]) : E[state], x, ey);
    });
    const M = MOUTH[sp.mouth || F.lips || 'flat'];
    if (mouth && M.length && sp.eye !== 'none') put(g, M, (sp.flip ? w - 1 - mouth[0] : mouth[0]) - (M[0].length >> 1) + (sp.flip && M[0].length % 2 === 0 ? 1 : 0), mouth[1]);
    if (sp.up) g.reverse();
    if (sp.lean) {
      const pad = Math.abs(sp.lean), H = g.length;
      g = g.map((r, j) => { const k = Math.round(sp.lean * (H - 1 - j) / (H - 1)) + pad; return [...Array(k).fill('.'), ...r, ...Array(2 * pad - k).fill('.')]; });
    }
    return g;
  }

  /* ---------- where a stage can stand without touching words or pictures ---------- */
  function textRects(el) {
    const out = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (!n.data.trim()) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const b of r.getClientRects()) if (b.width && b.height) out.push(b);
    }
    return out;
  }
  const beside = (el, way) => { let e = el; while (e && !e[way]) e = e.parentElement; return e && e[way]; };
  const PLACE = {
    /* the white band under a picture, down to the next words. The caption is in it: nothing is ever drawn over its text (keep) */
    under({ frame, host, page, def }) {
      const f = frame.getBoundingClientRect(), cap = host.querySelector('figcaption'), lines = cap ? textRects(cap) : [];
      const after = beside(host, 'nextElementSibling');
      // the next words, or the next picture if that comes first
      const words = after ? [...textRects(after), ...[after, ...after.querySelectorAll('*')].filter(e => /^(IMG|VIDEO|IFRAME|svg|CANVAS)$/.test(e.tagName)).map(e => e.getBoundingClientRect()).filter(r => r.height)] : [];
      let b = (words.length ? Math.min(...words.map(r => r.top)) : after ? after.getBoundingClientRect().top : f.bottom + 70) - 3;
      // a caption that runs in over the creature (a phone): the band grows until the creature stands clear below it
      const over = lines.filter(k => k.right > f.right - (def.w + 4) * PX), pad = parseFloat(host.style.paddingBottom) || 0;
      const need = over.length ? Math.max(0, Math.ceil(((def.h || 36) + 4) * PX - (b - pad - Math.max(...over.map(k => k.bottom))))) : 0;
      if (need !== pad) { host.style.paddingBottom = need ? need + 'px' : ''; b += need - pad; }
      return { l: f.left, t: f.bottom + 1, r: page.right, b, end: f.right, foot: 3, keep: lines };
    },
    /* on the top edge of a picture, coming up from behind it */
    top({ frame, host, page }) {
      const f = frame.getBoundingClientRect(), before = beside(host, 'previousElementSibling'), lines = before ? textRects(before) : [];
      const last = lines.length ? Math.max(...lines.map(r => r.bottom)) : f.top - 40;
      return { l: f.left, t: Math.max(last + 2, f.top - 96), r: page.right, b: f.top, end: f.right, foot: 0 };
    },
    /* the empty margin right of a heading or paragraph; there is none on a phone */
    margin({ frame, page, def }) {
      const f = frame.getBoundingClientRect(), right = Math.max(...textRects(frame).map(r => r.right)) + 24;
      if (page.right - right < def.w * PX) return null;
      return { l: right, t: f.top - 24, r: page.right, b: f.bottom, end: page.right - 24, foot: 3 };
    },
  };

  /* ---------- a stage: one creature's canvas, its senses and the helpers its script uses ---------- */
  class Stage {
    constructor(def, mount) {
      Object.assign(this, { def, mount, id: 'critter:' + def.id, art: def.art, pal: Object.assign({}, PAL, def.pal), sprites: [], run: 0, busy: false, gone: false, isNear: false, inView: false, p: null });
      const box = this.box = document.createElement('span');
      box.className = 'crit';
      box.setAttribute('aria-hidden', 'true');
      this.cv = document.createElement('canvas');
      this.hit = document.createElement('i');
      box.append(this.cv, this.hit);
      this.ctx = this.cv.getContext('2d');
      // a press that was already told as 'down' and 'up' is not told again as a tap
      this.hit.addEventListener('click', e => { if (this.pressed) this.pressed = false; else this.tapped(e.clientX, e.clientY); });
      if (def.hold) this.holds();
    }
    /* def.hold: 'down', 'drag' and 'up' in place of 'tap'; held is true in between. On a phone a scroll ends the press ('drag': only an up or down one does) */
    holds() {
      const hit = this.hit;
      if (this.def.hold === 'drag') hit.style.touchAction = this.touch = 'pan-y';
      hit.addEventListener('pointerdown', e => {
        if (this.gone || e.button || this.held) return;
        this.p = this.at(e.clientX, e.clientY);
        this.held = this.pressed = true;
        this.finger = e.pointerId;
        try { hit.setPointerCapture(e.pointerId); } catch (err) { /* already up */ }
        this.setNear(true, e.pointerType === 'touch' ? 'touch' : 'pointer');
        this.fire('down', Object.assign({ sprite: this.nearest(this.p.x) }, this.p));
      });
      hit.addEventListener('pointermove', e => { if (this.held && e.pointerId === this.finger) { this.p = this.at(e.clientX, e.clientY); this.fire('drag', this.p); this.draw(); } });
      const up = e => { if (!this.held || e.pointerId !== this.finger) return; this.held = false; if (e.type !== 'pointerup') this.pressed = false; this.fire('up', this.p); };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => hit.addEventListener(t, up));
      hit.addEventListener('contextmenu', e => { if (this.held) e.preventDefault(); });
    }

    /* measure and (re)place; false when there is no room */
    layout() {
      const { root } = this.mount, found = [...root.querySelectorAll(this.def.anchor)], frame = found[found.length - 1];
      if (!frame) return false;
      const host = frame.closest('figure') || frame, place = typeof this.def.place === 'function' ? this.def.place : PLACE[this.def.place || 'under'];
      const page = root.getBoundingClientRect();
      if (!page.width) return false;
      const r = place({ frame, host, page, root, def: this.def, textRects });
      if (!r || r.r - r.l < this.def.w * PX || r.b - r.t < 32) return false;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      if (this.box.parentNode !== host) host.appendChild(this.box);
      const h = host.getBoundingClientRect(), l = Math.ceil(r.l), t = Math.ceil(r.t);
      const w = Math.floor((r.r - l) / PX), H = Math.floor((r.b - t) / PX), key = [w, H, Math.round(l - h.left), Math.round(t - h.top)].join();
      if (key === this.key) return true;
      this.key = key;
      this.w = w;
      this.h = H;
      this.floor = H - (r.foot | 0);
      this.end = Math.min(w, Math.floor((r.end - l) / PX));   // the picture's right edge; past it is page margin up to the window frame
      this.keep = (r.keep || []).map(k => [Math.floor((k.left - l) / PX) - 2, Math.floor((k.top - t) / PX) - 1, Math.ceil(k.width / PX) + 4, Math.ceil(k.height / PX) + 2]);
      this.cv.width = w;
      this.cv.height = H;
      // whole screen pixels, so the art stays crisp whatever fraction the figure starts on
      this.box.style.cssText = `left:${l - h.left - host.clientLeft}px;top:${t - h.top - host.clientTop}px;width:${w * PX}px;height:${H * PX}px`;
      return true;
    }

    start() {
      this.run++;
      this.sprites = [];
      this.waiter = this.early = null;
      this.moved = null;
      this.busy = this.isNear = this.held = this.pressed = false;
      this.scrolls = 0;
      this.d = 1e9;   // screen px from the pointer to the creature
      if (!qa && !this.gone) this.gone = gone().includes(this.id);
      const live = this.guard(), still = mq.matches;
      const script = this.gone ? this.def.after : still ? this.def.still : this.def.run;
      Promise.resolve(script && script.call(this.def, live)).catch(err => { if (err !== STOP) console.error(err); });
      this.draw();
    }
    /* the script talks to a view of the stage that dies with its run: after a restart or a dismissal its next step never comes */
    guard() {
      const run = this.run, stage = this;
      return new Proxy(this, { get(t, k) {
        if (stage.run !== run) throw STOP;
        const v = t[k];
        return typeof v === 'function' ? v.bind(t) : v;
      } });
    }
    live(run, fn) { return (...a) => { if (this.run === run) fn(...a); }; }
    stop() { this.run++; this.waiter = null; clearInterval(this.lids); }
    remove() { this.stop(); this.box.remove(); stages.delete(this); }

    /* ----- drawing ----- */
    /* x = the middle, y = the row the feet stand on (default: the floor); sink = rows below the ground, hidden by it */
    sprite(f, props) {
      const sp = Object.assign({ f, x: 0, y: null, z: 0, sink: 0, q: 0, hot: true, eye: '', mouth: '', look: 'pointer' }, props);
      sp.set = p => { Object.assign(sp, p); this.draw(); return sp; };
      sp.remove = () => { this.sprites = this.sprites.filter(o => o !== sp); this.draw(); };
      this.sprites.push(sp);
      this.draw();
      return sp;
    }
    look(sp) {
      if (Array.isArray(sp.look)) return sp.look;
      if (sp.look !== 'pointer' || !this.p || !this.isNear) return [0, 0];
      const dx = this.p.x - sp.x, dy = this.p.y - ((sp.y ?? this.floor) - 9);
      return [Math.abs(dx) < 5 ? 0 : Math.sign(dx), Math.abs(dy) < 9 ? 0 : Math.sign(dy)];
    }
    draw() { if (!this.queued) { this.queued = true; Promise.resolve().then(() => { this.queued = false; this.paint(); }); } }
    paint() {
      const { ctx, w, h } = this;
      if (!w) return;
      ctx.clearRect(0, 0, w, h);
      const hot = [1e9, 1e9, -1e9, -1e9];
      const dots = (cx, half) => { for (let j = 0; j < 2; j++) for (let i = -half; i <= half; i++) if (((i + half + j * 2) & 3) === 0) { ctx.fillStyle = PAL.q; ctx.fillRect(cx + i, this.floor + 1 + j, 1, 1); } };
      for (const sp of [...this.sprites].sort((a, b) => a.z - b.z)) {
        if (sp.hidden) continue;
        const g = gridOf(this.art, sp, this.look(sp)), gh = g.length, gw = g[0].length, foot = sp.y ?? this.floor;
        const x0 = Math.round(sp.x) - (gw >> 1), y0 = Math.round(foot + sp.sink) - gh;
        if (sp.shadow && this.def.shadow !== false) dots(Math.round(sp.x), Math.max(3, (typeof sp.shadow === 'number' ? sp.shadow : gw >> 1) - 1 - Math.round(Math.max(0, this.floor - foot) / 3)));
        const cut = sp.clip ?? (sp.sink > 0 ? foot : h), from = sp.from ?? 0;   // clip: nothing below this row; from: nothing above it
        for (let j = 0; j < gh; j++) {
          const y = y0 + j;
          if (y < from || y >= cut || y >= h) continue;
          for (let i = 0; i < gw; i++) { const c = g[j][i]; if (c !== '.') { ctx.fillStyle = this.pal[c] || '#F0F'; ctx.fillRect(x0 + i, y, 1, 1); } }
        }
        if (sp.hot && y0 < cut) { hot[0] = Math.min(hot[0], x0); hot[1] = Math.min(hot[1], Math.max(0, y0)); hot[2] = Math.max(hot[2], x0 + gw); hot[3] = Math.max(hot[3], Math.min(h, cut)); }
      }
      for (const k of this.keep) ctx.clearRect(...k);
      // the only part that takes a click: the creature and a finger's width around it, never past the stage (so never over words)
      const H = this.hot = hot[2] > hot[0] ? hot : null;
      if (H) {
        const pad = 6, l = Math.max(0, H[0] - pad), t = Math.max(0, H[1] - pad), r = Math.min(w, H[2] + pad), b = Math.min(h, H[3] + pad);
        this.hit.style.cssText = `left:${l * PX}px;top:${t * PX}px;width:${(r - l) * PX}px;height:${(b - t) * PX}px${this.touch ? ';touch-action:' + this.touch : ''}`;
      }
      this.hit.hidden = !H || this.gone;
    }

    /* ----- time and movement: everything is stepped, held 50 to 180 ms a frame ----- */
    wait(ms) { const run = this.run; return new Promise(res => setTimeout(this.live(run, res), ms)); }
    /* [[{props}, ms], ...] on one sprite, one after the other */
    async play(sp, steps) { for (const [p, ms] of steps) { if (p) sp.set(p); if (ms) await this.wait(ms); } }
    /* an arc in frames of 50 ms: {x, y, h: height, ms, air: props while up, land: props on the ground} */
    async hop(sp, { x = sp.x, y, h = 5, ms = 200, air = { q: -1 }, land = { q: 1 } } = {}) {
      const x0 = sp.x, y0 = sp.y ?? this.floor, y1 = y ?? y0, n = Math.max(2, Math.round(ms / 50));
      for (let i = 1; i <= n; i++) {
        const k = i / n;
        sp.set(i < n ? Object.assign({ x: Math.round(x0 + (x - x0) * k), y: Math.round(y0 + (y1 - y0) * k - 4 * h * k * (1 - k)) }, air) : Object.assign({ x, y: y1, q: 0 }, land));
        await this.wait(i < n ? 50 : 70);
      }
      sp.set({ q: 0 });
    }
    /* on foot: frames alternate every step; dist art px a step */
    async walk(sp, x, { frames, step = 2, ms = 60, bob = 1 } = {}) {
      const base = sp.y ?? this.floor, dir = Math.sign(x - sp.x);
      for (let i = 0; Math.abs(x - sp.x) > 0; i++) {
        const nx = Math.abs(x - sp.x) <= step ? x : sp.x + dir * step;
        sp.set(Object.assign({ x: nx, y: base - (i % 2 ? bob : 0) }, frames ? { f: frames[i % frames.length] } : {}));
        await this.wait(ms);
      }
      sp.set({ y: base });
    }
    /* up out of the ground (to 0) or back into it (to the frame's height), rows at a time */
    async rise(sp, to = 0, { step = 3, ms = 50 } = {}) {
      while (sp.sink !== to) { sp.set({ sink: Math.abs(to - sp.sink) <= step ? to : sp.sink + Math.sign(to - sp.sink) * step }); await this.wait(ms); }
    }
    /* a short effect: dust, crumbs, hit, spark, sweat; x is its middle, y its bottom row */
    async fx(name, x, y = this.floor, props) {
      const sp = this.sprite(FX[name][0][0], Object.assign({ x, y, z: 50, hot: false }, props));
      for (const [f, ms] of FX[name]) { sp.set({ f }); await this.wait(ms); }
      sp.remove();
    }

    /* ----- senses ----- */
    /* the next of these to happen: 'near', 'away', 'tap', 'move', 'scroll' (dy), 'range' (the pointer moved, however far off: see s.d), 'idle' (idle ms have passed: s.next(1500, 'tap')), and with def.hold 'down', 'drag', 'up'. near and away answer at once when already true; a tap made up to 0.7 s early (a press: 1.2 s) still counts */
    next(...types) {
      if (typeof types[0] === 'number') {
        const ms = types.shift(), got = this.next(...types), W = this.waiter;
        return Promise.race([got, new Promise(res => setTimeout(this.live(this.run, () => { if (this.waiter === W) this.waiter = null; res({ type: 'idle' }); }), ms))]);
      }
      if (this.early && types.includes(this.early.type) && performance.now() - this.early.t < (this.early.type === 'down' ? 1200 : 700)) { const e = this.early; this.early = null; return Promise.resolve(e); }
      if (types.includes('near') && this.isNear) return Promise.resolve({ type: 'near', ...this.p });
      if (types.includes('away') && !this.isNear) return Promise.resolve({ type: 'away' });
      const run = this.run;
      return new Promise(res => { this.waiter = { types, res: this.live(run, res) }; });
    }
    fire(type, data) {
      const e = Object.assign({ type, t: performance.now() }, data), W = this.waiter;
      if (W && W.types.includes(type)) { this.waiter = null; W.res(e); } else if (type === 'tap' || type === 'down') this.early = e;
    }
    at(cx, cy) { const r = this.cv.getBoundingClientRect(); return { x: Math.round((cx - r.left) / PX), y: Math.round((cy - r.top) / PX) }; }
    /* the nearest creature on the stage to a point */
    nearest(x, list = this.sprites.filter(s => s.hot && !s.hidden)) { return list.reduce((a, s) => !a || Math.abs(s.x - x) < Math.abs(a.x - x) ? s : a, null); }
    setNear(on, how) {
      if (this.isNear === on) return;
      this.isNear = on;
      this.how = how;
      clearInterval(this.lids);
      // a blink now and then, only while somebody is there
      if (on && !mq.matches) this.lids = setInterval(() => { const up = this.sprites.filter(s => !s.eye); up.forEach(s => s.set({ eye: 'shut' })); setTimeout(() => up.forEach(s => { if (s.eye === 'shut') s.set({ eye: '' }); }), 90); }, 2900);
      this.draw();
      this.fire(on ? 'near' : 'away', on ? this.p : null);
      if (on && window.OS) OS.emit('critter:near', { stage: this });
    }
    sense(cx, cy) {
      if (!this.hot || this.gone) return;
      const old = this.p ? this.sprites.map(s => this.look(s).join()).join(';') : '';
      this.p = this.at(cx, cy);
      const H = this.hot, dx = Math.max(H[0] - this.p.x, 0, this.p.x - H[2]), dy = Math.max(H[1] - this.p.y, 0, this.p.y - H[3]), d = this.d = Math.hypot(dx, dy) * PX, near = this.def.near || NEAR;
      this.setNear(d <= (this.isNear ? near + FAR - NEAR : near) || !!this.held, 'pointer');
      this.fire('range', this.p);
      if (this.isNear) {
        this.fire('move', this.p);
        if (this.moved) this.moved(this.p);
        if (this.sprites.map(s => this.look(s).join()).join(';') !== old) this.draw();
      }
    }
    leftPage() { this.d = 1e9; if (this.how === 'pointer' && !this.held) this.setNear(false); this.fire('range', this.p); }
    tapped(cx, cy) {
      if (this.gone) return;
      this.p = this.at(cx, cy);
      this.setNear(true, touchOnly() ? 'touch' : 'pointer');
      this.fire('tap', Object.assign({ sprite: this.nearest(this.p.x) }, this.p));
    }

    /* ----- the ends ----- */
    found() { this.busy = true; if (window.FINDS) FINDS.found(this.id); }
    /* it has gone, and stays gone for this visit */
    leave() { this.gone = true; this.busy = false; clearInterval(this.lids); if (!qa) gone(this.id); this.paint(); }
  }
  const STOP = { stop: true };
  function gone(add) {
    try {
      const list = JSON.parse(sessionStorage.getItem('tos_gone') || '[]');
      if (add && !list.includes(add)) { list.push(add); sessionStorage.setItem('tos_gone', JSON.stringify(list)); }
      return list;
    } catch (e) { return []; }
  }

  /* ---------- pages: a project window's content, or the page itself ---------- */
  /* someone who sent the mascot away has answered for his relatives too */
  const dismissed = () => { try { return sessionStorage.getItem('buddyGone') === '1'; } catch (e) { return false; } };
  class Mount {
    constructor(root, scroller, page) {
      Object.assign(this, { root, scroller, page, stages: [], last: null });
      const view = scroller === window ? null : scroller;
      this.io = new IntersectionObserver(es => es.forEach(e => {
        const s = this.stages.find(o => o.box === e.target);
        if (!s) return;
        s.inView = e.isIntersecting;
        if (s.inView) this.settle(); else s.setNear(false);
      }), { root: view });
      let tick = 0, top = null;
      const where = () => scroller === window ? scrollY : scroller.scrollTop;
      const sense = () => { tick = 0; if (this.last) this.stages.forEach(s => { if (s.inView) s.sense(...this.last); }); };
      const soon = () => { if (!tick) tick = requestAnimationFrame(sense); };
      root.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; this.last = [e.clientX, e.clientY]; soon(); }, { passive: true });
      root.addEventListener('pointerleave', () => { this.last = null; this.stages.forEach(s => s.leftPage()); });
      scroller.addEventListener('scroll', () => { const y = where(), dy = top === null ? 0 : y - top; top = y; this.stages.forEach(s => { if (s.inView) { s.scrolls++; s.fire('scroll', { dy }); } }); soon(); this.settle(); }, { passive: true });
      let wait = 0;
      this.ro = new ResizeObserver(() => { clearTimeout(wait); wait = setTimeout(() => this.fit(), 120); });
      this.ro.observe(root);
      if (document.fonts) document.fonts.ready.then(() => this.fit());
    }
    /* no hover on a phone: a creature in the middle third of the screen notices once the page has been still for a second */
    settle() {
      clearTimeout(this.stillT);
      if (!touchOnly()) return;
      this.stillT = setTimeout(() => {
        const v = this.scroller === window ? { top: 0, height: innerHeight } : this.scroller.getBoundingClientRect();
        this.stages.forEach(s => {
          if (!s.inView || s.gone || !s.hot) return;
          const r = s.hit.getBoundingClientRect(), mid = (r.top + r.height / 2 - v.top) / v.height;
          if (mid > 1 / 3 && mid < 2 / 3) s.setNear(true, 'touch');
        });
      }, 1000);
    }
    add(def) {
      if (this.stages.some(s => s.def === def)) return;
      const s = new Stage(def, this);
      this.stages.push(s);
      this.fitOne(s);
    }
    fitOne(s) {
      const key = s.key;
      if (dismissed() || !s.layout()) { if (s.box.isConnected && !s.busy) { this.io.unobserve(s.box); s.stop(); s.box.remove(); s.key = null; stages.delete(s); } return; }
      if (!stages.has(s)) { stages.add(s); this.io.observe(s.box); }
      // a new shape restarts a creature that is waiting; one in the middle of its act carries on
      if (key !== s.key && !s.busy) s.start(); else s.draw();
    }
    fit() { this.stages.forEach(s => this.fitOne(s)); }
    hide() { this.stages.forEach(s => { s.busy = false; this.io.unobserve(s.box); s.stop(); s.box.remove(); s.key = null; stages.delete(s); }); }
  }

  /* ---------- loading ---------- */
  const me = document.currentScript, asked = new Map();
  /* on the desktop a page's creature is fetched when its window first opens; the versions are stamped on this file's tag by tools/bump_assets.py */
  let versions = {};
  try { versions = JSON.parse((me && me.dataset.pages) || '{}'); } catch (e) { /* none */ }
  function mount(root, scroller, page) {
    const m = new Mount(root, scroller, page);
    mounts.add(m);
    (defs.get(page) || []).forEach(d => m.add(d));
    if (window.OS) load(page);
    return m;
  }
  /* fetch a page's creature, once. Its art is in defs when the promise is done (the garden, the procession and the portrait use it too) */
  function load(page) {
    if (!asked.has(page)) asked.set(page, !versions[page] ? Promise.resolve() : new Promise(done => {
      const s = document.createElement('script');
      s.src = `/discover/critters/${page}.js?v=${versions[page]}`;
      s.onload = () => done();
      s.onerror = () => { asked.delete(page); s.remove(); done(); };   // the next one to ask tries again
      document.head.appendChild(s);
    }));
    return asked.get(page);
  }

  window.CRITTERS = {
    add(def) {
      const list = defs.get(def.page) || [];
      list.push(def);
      defs.set(def.page, list);
      mounts.forEach(m => { if (m.page === def.page) m.add(def); });
    },
    mount, load, Stage, PAL, ART, EYE, gridOf, PX,
    get defs() { return [...defs.values()].flat(); },
  };

  document.head.insertAdjacentHTML('beforeend', '<style>.crit{position:absolute;z-index:1;display:block;margin:0;pointer-events:none;overflow:hidden}.crit canvas{display:block;width:100%;height:100%;image-rendering:pixelated}.crit i{position:absolute;display:block;pointer-events:auto;cursor:default;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}.crit i[hidden]{display:none}@media print{.crit{display:none}}</style>');

  if (window.OS) {
    OS.on('page', w => { mount(w.root, w.scroller, w.slug); });
    OS.on('mascot:hide', () => mounts.forEach(m => m.hide()));
    OS.on('mascot:show', () => mounts.forEach(m => m.fit()));
  } else {
    const page = location.pathname.replace(/^.*\//, '').replace(/\.html$/, ''), root = document.querySelector('main');
    if (root && /\/projects\//.test(location.pathname)) mount(root, window, page);
  }
  mq.addEventListener('change', () => stages.forEach(s => { if (!s.busy) s.start(); }));

  /* ?qa on a local server: drive a creature without a mouse */
  if (qa) window.__critters = {
    stages, get: id => [...stages].find(s => s.def.id === id),
    near: (id, on = true) => __critters.get(id).setNear(on, 'qa'),
    tap(id, x) { const s = __critters.get(id), r = s.cv.getBoundingClientRect(); s.tapped(r.left + (x ?? (s.hot[0] + s.hot[2]) / 2) * PX, r.top + (s.hot[1] + s.hot[3]) / 2 * PX); },
    restart(id) { const s = __critters.get(id); s.gone = false; s.start(); },
  };
})();
