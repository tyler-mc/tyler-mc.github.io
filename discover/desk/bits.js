/* What the small discoveries on the desktop share: window.BITS. Sprites that stand in any box (the bar, a window, the desktop), drawn from the
   creature engine's art (rows, eyes, mouth: discover/README.md), and a search for bare ground. Loaded before the modules that use it (alphabetical order). */
(() => {
  if (!window.OS || !window.CRITTERS) return;
  const wait = OS.wait, frame = () => new Promise(requestAnimationFrame);
  const quarter = g => Array.from({ length: g[0].length }, (_, y) => Array.from({ length: g.length }, (_, x) => g[g.length - 1 - x][y]));   // clockwise
  function paint(cv, g, pal) {
    cv.width = g[0].length; cv.height = g.length;
    const c = cv.getContext('2d');
    g.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') { c.fillStyle = pal[r[x]] || '#F0F'; c.fillRect(x, y, 1, 1); } });
  }

  /* x = the middle, y = the feet, in px of the box it is in; k = screen px per art px; t = quarter turns; fixed: x and y are the screen's; from, clip: nothing above or below this y */
  class Sprite {
    constructor(box, art, pal, props) {
      this.art = art; this.pal = Object.assign({}, CRITTERS.PAL, pal); this.alive = true;
      this.cv = document.createElement('canvas');
      this.cv.className = 'bit';
      this.cv.setAttribute('aria-hidden', 'true');
      box.appendChild(this.cv);
      Object.assign(this, { x: 0, y: 0, k: 2, q: 0, t: 0, eye: '', mouth: '', look: [0, 0], z: 0 }, props);
      this.draw();
    }
    set(p) { Object.assign(this, p); this.draw(); return this; }
    draw() {
      if (!this.alive) return;
      const k = this.k;
      let g = CRITTERS.gridOf(this.art, this, this.look);
      for (let i = ((this.t % 4) + 4) % 4; i; i--) g = quarter(g);
      const w = g[0].length, h = g.length, top = Math.round(this.y / k) * k - h * k;
      if (this.from != null || this.clip != null) g = g.map((r, j) => (this.from != null && top + j * k < this.from) || (this.clip != null && top + j * k >= this.clip) ? r.map(() => '.') : r);
      const key = g.map(r => r.join('')).join('|');
      if (key !== this.key) { this.key = key; paint(this.cv, g, this.pal); }
      this.cv.style.cssText = `width:${w * k}px;height:${h * k}px;left:${Math.round(this.x / k) * k - (w >> 1) * k}px;top:${top}px;z-index:${this.z}${this.fixed ? ';position:fixed' : ''}`;
    }
    remove() { this.alive = false; this.cv.remove(); }
    async steps(list) { for (const [p, ms] of list) { if (p) this.set(p); if (ms) await wait(ms); } }
    /* an arc, h px above the higher end; spin: quarter turns on the way */
    async leap({ x = this.x, y = this.y, h = 16, air, spin = 0, ms }) {
      const x0 = this.x, y0 = this.y, t0 = this.t, top = Math.min(y0, y) - h, up = Math.sqrt(y0 - top), dn = Math.sqrt(y - top), T = ms || Math.max(170, 15 * (up + dn)), kp = up / (up + dn), s = performance.now();
      for (let q = 0; q < 1 && this.alive;) {
        q = Math.min(1, (await frame() - s) / T);
        this.set({ ...air, t: t0 + Math.round(q * spin), x: x0 + (x - x0) * q, y: q < kp ? y0 + (top - y0) * (1 - (1 - q / kp) ** 2) : top + (y - top) * ((q - kp) / (1 - kp)) ** 2 });
      }
      this.set({ x, y });
    }
  }
  const FX = { dust: [['dust0', 70], ['dust1', 80], ['dust2', 90], ['dust3', 90]], hit: [['hit0', 60], ['hit1', 90]], sweat: [['sweat0', 110], ['sweat1', 170]], crumbs: [['crumb0', 80], ['crumb1', 90]] };
  async function fx(box, name, x, y, props) { const s = new Sprite(box, {}, null, { f: FX[name][0][0], x, y, ...props }); await s.steps(FX[name].map(([f, ms]) => [{ f }, ms])); s.remove(); }

  /* the visitor sent the mascot away: that goes for his relatives too */
  const alone = () => { try { return sessionStorage.getItem('buddyGone') === '1'; } catch (e) { return false; } };

  /* bare desktop near a point, in desktop px, with room for a flower. under: a window may stand on it */
  function spot(x0, y0, d, under) {
    const D = OS.desk.getBoundingClientRect(), W = D.width, H = D.height;
    const no = [...document.querySelectorAll(`.icon,.phid,#strip,#buddy${under ? '' : ',.win'}`)].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - D.left, r.top - D.top, r.right - D.left, r.bottom - D.top]);
    for (let i = 0; i < 160; i++) {
      const x = Math.round(x0 + (i % 5 === 4 ? -d : d) * (60 + Math.random() * (90 + i * 6))), y = Math.round(y0 + 110 + Math.random() * (150 + i * 3));
      if (x < 34 || x > W - 34 || y < 80 || y > H - 14 || OS.plants.crowd(x, y)) continue;
      if (!no.some(([l, t, r, b]) => x + 28 > l && x - 28 < r && y + 8 > t && y - 62 < b)) return { x, y };
    }
    return null;
  }

  document.head.insertAdjacentHTML('beforeend', '<style>.bit{position:absolute;display:block;pointer-events:none;image-rendering:pixelated}@media print{.bit{display:none}}</style>');
  window.BITS = { Sprite, fx, paint, quarter, wait, frame, alone, spot };
})();
