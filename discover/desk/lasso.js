/* Press on the bare desktop and drag: a dotted selection box. Icons in it are selected; plants in it go navy and stand to attention, and when you let go they
   sway together. Catch the mascot and he goes navy too, looks at himself, and shakes it off. Mouse and pen only. The box runs behind the windows */
(() => {
  if (!window.ACT || !window.BITS) return;
  const { wait } = BITS, desk = OS.desk, P = OS.plants, M = OS.mascot, NAVY = '#000080', SLOP = 5;
  document.head.insertAdjacentHTML('beforeend', `<style>.lasso{position:absolute;z-index:6;pointer-events:none;--a:var(--ink) 0 2px,#FFF3E6 2px 4px;background:repeating-linear-gradient(90deg,var(--a)) 0 0/100% 2px no-repeat,repeating-linear-gradient(90deg,var(--a)) 0 100%/100% 2px no-repeat,repeating-linear-gradient(0deg,var(--a)) 0 0/2px 100% no-repeat,repeating-linear-gradient(0deg,var(--a)) 100% 0/2px 100% no-repeat}
body.lassoing,body.lassoing *{-webkit-user-select:none!important;user-select:none!important}</style>`);

  /* every other pixel navy, as on a selected icon */
  let chk = null;
  function tint(c, w, h, k = 1) {
    if (!chk) { chk = document.createElement('canvas'); chk.width = chk.height = 2; const x = chk.getContext('2d'); x.fillStyle = NAVY; x.fillRect(0, 0, 1, 1); x.fillRect(1, 1, 1, 1); }
    c.globalCompositeOperation = 'source-atop';
    const p = c.createPattern(chk, 'repeat');
    if (k !== 1) p.setTransform(new DOMMatrix([k, 0, 0, k, 0, 0]));
    c.fillStyle = p;
    c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'source-over';
  }

  /* ---------- a plant in the box: a copy that can lean, drawn from the plant as it is at that moment ---------- */
  const caught = new Map(), PAD = 4;
  class Copy {
    constructor(p) { this.p = p; this.cv = document.createElement('canvas'); this.cv.className = 'bit'; this.cv.setAttribute('aria-hidden', 'true'); this.up = 2; this.lean = 0; this.navy = true; this.t = 0; p.el.parentNode.appendChild(this.cv); }
    get ok() { const p = this.p; return !this.over && P.all.has(p) && !p.pulled && !p.el.classList.contains('drag') && this.cv.parentNode === p.el.parentNode; }
    draw() {
      const { p, cv } = this, el = p.el, wide = parseFloat(getComputedStyle(el).width), k = P.PX * el.width / wide, w = el.width, h = el.height, c = cv.getContext('2d');   // k: canvas px per plant px
      const gr = Math.round((p.gr || 16) * k) - 2 * k, L = this.lean, W = w + 2 * PAD * k, H = h + 2 * k;
      cv.width = W; cv.height = H;
      cv.style.cssText = `left:${parseFloat(el.style.left) - PAD * P.PX}px;top:${parseFloat(el.style.top) - 2 * P.PX}px;width:${W / k * P.PX}px;height:${H / k * P.PX}px`;
      for (let y = 0; y < h; y += k) { const s = y < gr ? Math.round(L * (gr - y) / gr) : 0; c.drawImage(el, 0, y, w, k, (PAD + s) * k, y + (y < gr ? (2 - this.up) * k : 2 * k), w, k); }
      if (this.up) for (let i = 0; i < this.up; i++) { const s = 0; c.drawImage(el, 0, gr - k, w, k, (PAD + s) * k, gr + (1 - i) * k, w, k); }   // the stem is that much longer
      if (this.navy) tint(c, W, H, k);
      el.style.opacity = '0';
    }
    end() { if (this.over) return; this.over = true; this.cv.remove(); this.p.el.style.opacity = ''; caught.delete(this.p); }
  }
  async function hold(c) {
    if (!OS.reduce) { c.up = 0; c.draw(); await wait(40); c.up = 2; }
    for (let i = 0; !c.free; i++) { if (!c.ok) { c.end(); return; } if (i) c.up = OS.reduce ? 1 : i === 1 ? 2 : 1; c.draw(); await wait(70); }
  }
  async function sway(all) {
    all.forEach(c => { c.free = true; });
    const list = OS.reduce ? [[0, 500]] : [[1, 70], [2, 90], [3, 130], [2, 80], [0, 70], [-2, 80], [-3, 130], [-2, 80], [0, 70], [2, 90], [2, 110], [0, 80], [-1, 100], [0, 60]];
    for (let i = 0; i < list.length; i++) {
      for (const c of all) { if (c.over) continue; if (!c.ok) { c.end(); continue; } c.lean = list[i][0]; c.up = 0; c.navy = OS.reduce || i < 7; c.draw(); }
      await wait(list[i][1]);
    }
    all.forEach(c => c.end());
  }

  /* ---------- the mascot in the box ---------- */
  let him = null;
  function catchHim() {
    const cv = document.createElement('canvas'), src = M.canvas, c = cv.getContext('2d');
    cv.className = 'bit';
    cv.setAttribute('aria-hidden', 'true');
    src.after(cv);
    const me = him = { level: 1, held: true, off() { if (me.gone) return; me.gone = true; cv.remove(); if (him === me) him = null; } };
    const copy = () => {
      if (me.gone) return;
      if (M.hidden) { me.off(); return; }
      const w = src.width, h = src.height;
      if (cv.width !== w) cv.width = w;
      if (cv.height !== h) cv.height = h;
      c.clearRect(0, 0, w, h);
      c.drawImage(src, 0, 0);
      tint(c, w, h, Math.max(1, Math.round(w / M.CELL_W)));
      if (me.level < 1) c.clearRect(0, 0, w, Math.round(h * (1 - me.level)));    // it comes off from the leaf down
      cv.style.cssText = `left:${src.offsetLeft}px;top:${src.offsetTop}px;width:${src.offsetWidth}px;height:${src.offsetHeight}px;transform:${src.style.transform || 'none'}`;
      requestAnimationFrame(copy);
    };
    copy();
    ACT.scene(async s => {
      if (!OS.reduce) await s.steps([[{ lv: 'T2', ft: 'together', arms: [180, 0], face: 'huh' }, 80]]);
      while (me.held) { s.pose({ lv: 'T1', ft: 'together', arms: [200, 340], dir: [0, 0] }); await s.wait(60); }
      if (me.gone) return;
      if (OS.reduce) { s.pose({ dir: [0, 1], face: 'huh' }); await s.wait(1300); return; }
      await s.steps([[{ dir: [0, 0] }, 160], [{ dir: [0, 1], face: 'huh' }, 420], [{ dir: [-1, 1], turn: 2, flip: 1, arms: [210, 20] }, 340], [{ dir: [-1, 1], turn: 2, arms: [210, 20] }, 340], [{ lv: 'S2', face: 'strain' }, 150]]);
      // like a wet dog
      const at = ACT.where(), k = ACT.px();
      for (let i = 0; i < 12; i++) {
        const d = i % 2 ? 1 : -1;
        s.pose({ lv: i % 4 < 2 ? 'S1' : 'rest', face: 'strain', lean: 3, flip: d < 0 ? 1 : 0, arms: d > 0 ? [150, 0] : [180, 30] });
        me.level = Math.max(0, 1 - (i + 1) / 11);
        if (i < 10) for (const e of [d, -d]) { const y = at.y - (30 - i * 3) * k, b = new BITS.Sprite(desk, { f: i % 3 ? ['n'] : ['nn', 'nn'] }, { n: NAVY }, { f: 'f', k, x: at.x + e * 12 * k, y, z: 4998 }); b.leap({ x: at.x + e * (24 + Math.random() * 14) * k, y: at.y - Math.random() * 3 * k, h: (3 + Math.random() * 7) * k, ms: 330 + Math.random() * 120 }).then(() => b.remove()); }
        await s.wait(62);
      }
      me.off();
      await s.steps([[{ lv: 'T1', blink: 1 }, 120], [{ lv: 'rest', dir: [0, 1] }, 260], [{ face: 'relief' }, 620]]);
    }, () => me.off());
  }

  /* ---------- the box ---------- */
  OS.on('desk:down', ({ e }) => {
    if (e.pointerType === 'touch' || e.button || OS.busy || OS.phone()) return;
    const D = desk.getBoundingClientRect(), x0 = e.clientX - D.left, y0 = e.clientY - D.top, id = e.pointerId;
    let box = null;
    const inside = (r, X) => r.width && r.left - D.left < X.r && r.right - D.left > X.l && r.top - D.top < X.b && r.bottom - D.top > X.t;
    const move = n => {
      if (n.pointerId !== id) return;
      if (!(n.buttons & 1)) { end(); return; }
      const x = Math.max(0, Math.min(D.width, n.clientX - D.left)), y = Math.max(0, Math.min(D.height, n.clientY - D.top));
      if (!box) {
        if (Math.hypot(x - x0, y - y0) < SLOP) return;
        box = document.createElement('div');
        box.className = 'lasso';
        box.setAttribute('aria-hidden', 'true');
        desk.appendChild(box);
        document.body.classList.add('lassoing');
      }
      const X = { l: Math.min(x, x0), r: Math.max(x, x0), t: Math.min(y, y0), b: Math.max(y, y0) };
      Object.assign(box.style, { left: X.l + 'px', top: X.t + 'px', width: Math.max(2, X.r - X.l) + 'px', height: Math.max(2, X.b - X.t) + 'px' });
      if (X.r - X.l > 24 && X.b - X.t > 24) FINDS.found('lasso');
      document.querySelectorAll('#icons .icon').forEach(i => i.classList.toggle('sel', !!inside(i.querySelector('.ic').getBoundingClientRect(), X)));
      for (const p of P.all) {
        // the middle of the plant, over the ground
        const py = p.y - 6 * P.PX, isIn = p.x > X.l && p.x < X.r && py > X.t && py < X.b, c = caught.get(p);
        if (isIn && !c && !p.pulled && ['seed', 'sprout', 'bloom', 'glow'].includes(p.st)) { const n = new Copy(p); caught.set(p, n); hold(n).catch(console.error); }
        else if (!isIn && c && !c.free) c.end();
      }
      if (!M.hidden) {
        const r = M.el.getBoundingClientRect(), mx = r.left - D.left + r.width / 2, my = r.top - D.top + r.height * .72, isIn = mx > X.l && mx < X.r && my > X.t && my < X.b;
        if (isIn && !him && ACT.free()) catchHim();
        else if (!isIn && him && him.held) { him.held = false; him.off(); }
      }
    };
    const end = n => {
      if (n && n.pointerId !== id) return;
      removeEventListener('pointermove', move, true);
      ['pointerup', 'pointercancel'].forEach(k => removeEventListener(k, end, true));
      removeEventListener('blur', stop);
      if (!box) return;
      box.remove();
      document.body.classList.remove('lassoing');
      if (him) him.held = false;
      sway([...caught.values()].filter(c => !c.free)).catch(console.error);
    };
    const stop = () => end();
    addEventListener('pointermove', move, true);
    ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, end, true));
    addEventListener('blur', stop);
  });
})();
