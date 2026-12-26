/* 404: "Nothing planted here", and then something is. Click the bare teal and a seed falls; it always comes up, and it flowers when it is tapped, or by itself.
   The mascot in the dialog is awake: his eyes follow the pointer, a poke makes him flinch, and once there is a flower that is what he looks at.
   Until somebody moves or taps he is a picture (images/os/mascot-404.png): only then is his real art fetched */
(() => {
  const alertBox = document.querySelector('.os-alert'), img = alertBox && alertBox.querySelector('img');
  if (!img) return;
  const mq = matchMedia('(prefers-reduced-motion: reduce)'), found = id => { if (window.FINDS) FINDS.found(id); };
  document.head.insertAdjacentHTML('beforeend', `<style>
    #field{position:absolute;left:0;top:0;width:0;height:0}
    #field canvas{position:absolute;width:48px;height:66px;image-rendering:pixelated;pointer-events:none}
    #field canvas.up{pointer-events:auto;-webkit-tap-highlight-color:transparent}
    #field i{position:absolute;border:2px solid #7FE0D3;pointer-events:none}
    .os-alert{z-index:1}
    .awake{position:absolute;width:80px;height:128px;image-rendering:pixelated;pointer-events:none}
    @media print{#field{display:none}}
  </style>`);

  /* ---------- the garden: the desktop's own seed, sprout and flower (os.js drawPlant), without the ones that fail ---------- */
  const W = 16, H = 22, PX = 3, GROUND = 16, PETAL = ['#FF3333', '#FFD36B', '#7FE0D3', '#CCCCFF', '#FF9A8E', '#FFFFFF'];
  function draw(p, st, fr) {
    const c = p.el.getContext('2d'), R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    c.clearRect(0, 0, W, H);
    const soil = () => { R(3, 16, 10, 2, '#3A2414'); R(4, 15, 8, 1, '#5A3A1E'); R(5, 14, 6, 1, '#5A3A1E'); R(6, 14, 2, 1, '#7A5230'); R(11, 16, 1, 1, '#241608'); };
    const seedAt = y => { R(6, y + 1, 4, 5, '#7A4A1E'); R(7, y, 2, 1, '#7A4A1E'); R(7, y + 5, 2, 1, '#5A3410'); R(7, y + 1, 1, 2, '#C99A5A'); R(5, y + 2, 1, 3, '#5A3410'); R(10, y + 2, 1, 3, '#5A3410'); };
    const stem = h => { R(7, 15 - h, 2, h, '#1F9D55'); R(8, 15 - h, 1, h, '#157A41'); };
    const leaf = (left, y) => { if (left) { R(4, y, 3, 2, '#3DD16F'); R(3, y + 1, 1, 1, '#3DD16F'); R(5, y + 2, 2, 1, '#2BB05A'); } else { R(9, y, 3, 2, '#3DD16F'); R(12, y + 1, 1, 1, '#3DD16F'); R(9, y + 2, 2, 1, '#2BB05A'); } };
    if (st === 'seed') {
      if (fr <= 2) { seedAt([-8, 0, 6][fr]); if (fr === 2) R(5, 16, 6, 2, '#3A2414'); }
      else if (fr === 3) { soil(); R(2, 14, 2, 1, '#7A5230'); R(12, 13, 2, 1, '#7A5230'); seedAt(7); }
      else { soil(); R(6, 11, 4, 3, '#7A4A1E'); R(7, 10, 2, 1, '#7A4A1E'); R(7, 11, 1, 2, '#C99A5A'); R(5, 12, 1, 2, '#5A3410'); R(10, 12, 1, 2, '#5A3410'); }
    } else if (st === 'sprout') {
      soil(); const h = [2, 4, 6, 8][fr]; stem(h); if (fr >= 2) leaf(true, 16 - h); if (fr >= 3) leaf(false, 18 - h);
    } else {
      soil(); stem(fr === 3 ? 10 : 9); leaf(true, 10); leaf(false, 8);
      const y = fr === 3 ? 4 : 5, x = 8, col = p.col, eye = '#FFD94A';
      if (fr === 0) { R(x - 1, y - 1, 3, 3, col); R(x, y - 2, 1, 1, '#157A41'); }
      else if (fr === 1) { R(x - 2, y - 2, 5, 5, col); R(x - 1, y - 1, 3, 3, eye); }
      else if (fr === 3) { R(x - 4, y - 1, 9, 3, col); R(x - 1, y - 4, 3, 9, col); R(x - 3, y - 3, 7, 7, col); R(x - 1, y - 1, 3, 3, eye); }
      else { R(x - 3, y - 1, 7, 3, col); R(x - 1, y - 3, 3, 7, col); R(x - 2, y - 2, 5, 5, col); R(x - 1, y - 1, 3, 3, eye); }
    }
  }
  /* frames one after the other; reduced motion: the last one at once */
  function steps(p, st, frames, ms, done) {
    clearTimeout(p.t);
    let i = mq.matches ? frames.length - 1 : 0;
    const tick = () => { draw(p, st, frames[i++]); if (i < frames.length) p.t = setTimeout(tick, ms); else if (done) done(); };
    tick();
  }

  const field = document.createElement('div'), plants = [];
  field.id = 'field';
  field.setAttribute('aria-hidden', 'true');
  document.body.appendChild(field);
  let col = Math.random() * PETAL.length | 0;

  function plant(x, y) {
    // a flower is taller than a seed: one planted just under the dialog moves down, clear of it
    const b = alertBox.getBoundingClientRect(), top = b.top + scrollY, foot = b.bottom + scrollY + 6;
    if (x > b.left - 24 && x < b.right + 28 && y > top && y - GROUND * PX < foot) y = foot + GROUND * PX;
    const wide = document.documentElement.clientWidth, deep = Math.max(innerHeight, document.documentElement.scrollHeight);
    x = Math.max(26, Math.min(wide - 26, x));
    y = Math.max(document.querySelector('.os-bar').offsetHeight + scrollY + 52, Math.min(deep - 20, y));
    if (plants.some(q => Math.abs(q.x - x) < 36 && Math.abs(q.y - y) < 22) || plants.length >= 80) return;
    const el = document.createElement('canvas'), p = { el, x, y, st: 'seed', col: PETAL[col++ % PETAL.length] };
    el.width = W; el.height = H;
    el.style.left = Math.round(x - W * PX / 2) + 'px';
    el.style.top = Math.round(y - GROUND * PX) + 'px';
    el.style.zIndex = Math.round(y);
    field.appendChild(el);
    plants.push(p);
    found('planted');
    steps(p, 'seed', [0, 1, 2, 3, 4], 110);
    if (!mq.matches) [.6, 1.2, 1.7].forEach((k, i) => setTimeout(() => {
      const z = Math.round(28 * k), r = document.createElement('i');
      r.style.cssText = `left:${x - z / 2}px;top:${y - z / 2}px;width:${z - 4}px;height:${z - 4}px`;
      field.appendChild(r);
      setTimeout(() => r.remove(), 45);
    }, i * 45));
    watch(p);
    setTimeout(() => sprout(p), 1900 + (plants.length > 1 ? Math.random() * 1500 : 0));
  }
  function sprout(p) {
    p.st = 'sprout';
    p.el.classList.add('up');
    steps(p, 'sprout', [0, 1, 2, 3], 130);
    p.g = setTimeout(() => bloom(p), 4200);   // nobody has to know that it can be tapped
  }
  function bloom(p) {
    if (p.st !== 'sprout') return;
    clearTimeout(p.g);
    p.st = 'bloom';
    p.el.classList.remove('up');
    steps(p, 'bloom', [0, 1, 3, 2], 100, () => watch(p));
  }
  field.addEventListener('click', e => { const p = plants.find(q => q.el === e.target); if (p) bloom(p); });

  const bare = t => t === document.body || t === document.documentElement;
  document.addEventListener('click', e => { if (bare(e.target) && !e.defaultPrevented) plant(e.pageX, e.pageY); });
  // quick planting is not a double click on the nearest word
  document.addEventListener('mousedown', e => { if (e.detail > 1 && bare(e.target)) e.preventDefault(); });

  /* ---------- the mascot ---------- */
  /* the picture is his 40x64 cell at 2x, cut at (4, 24) */
  let cv = null, M = null, at = null, flower = null, seed = null, busy = false, t = 0, asked = false;
  const look = { stage: 0, so: 1, f: 'idle', dir: [0, 0] };
  const paint = more => M.drawBuddy(cv.getContext('2d'), Object.assign({}, look, more));

  function wake() {
    if (asked) return;
    asked = true;
    const s = document.createElement('script');
    s.src = img.dataset.atlas;
    s.onload = () => {
      M = window.MASCOT;
      if (!M) return;
      cv = document.createElement('canvas');
      cv.width = M.W; cv.height = M.H;
      cv.className = 'awake';
      cv.setAttribute('aria-hidden', 'true');
      const put = () => { cv.style.left = img.offsetLeft - 8 + 'px'; cv.style.top = img.offsetTop - 48 + 'px'; };
      put();
      addEventListener('resize', put);
      alertBox.appendChild(cv);
      // one blink, and he is with you
      paint({ blink: 1 });
      img.style.opacity = '0';
      busy = true;
      setTimeout(() => { busy = false; gaze(); lids(); if (poked) { poked = false; poke(at ? at.x : 0); } }, mq.matches ? 0 : 130);
    };
    document.head.appendChild(s);
  }
  /* what he looks at: the seed on its way down, then the flower, then you */
  function gaze() {
    if (!M || busy) return;
    const r = img.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + 36, p = seed || flower;
    const to = p ? { x: p.x - scrollX, y: p.y - scrollY - (p.st === 'bloom' ? 32 : 10) } : at;
    const dx = to ? to.x - cx : 0, dy = to ? to.y - cy : 0;
    look.dir = to ? [Math.abs(dx) < 14 ? 0 : Math.sign(dx), Math.abs(dy) < 16 ? 0 : Math.sign(dy)] : [0, 0];
    paint({ happy: flower && !seed ? 1 : 0 });
    if (at && !p && Math.hypot(dx, dy) < 260) found('awake');
  }
  function watch(p) {
    if (p.st === 'bloom') { flower = p; if (seed === p) seed = null; } else seed = p;
    gaze();
    if (p.st === 'bloom') cheer();
    else setTimeout(() => { if (seed === p && p.st === 'seed') { seed = null; gaze(); } }, 1200);
  }
  /* frames of [look, ms]; reduced motion: the one marked true, held */
  function act(frames) {
    if (!M) return;
    clearTimeout(t);
    busy = true;
    if (mq.matches) frames = [[frames.find(f => f[2])[0], 900]];
    const next = () => { const f = frames.shift(); if (!f) { busy = false; gaze(); return; } paint(f[0]); t = setTimeout(next, f[1]); };
    next();
  }
  /* the first flower is worth a small hop */
  let cheered = false;
  function cheer() {
    if (cheered || !M) return;
    cheered = true;
    const d = look.dir;
    act([[{ dir: d, happy: 1, f: 'squash' }, 90], [{ dir: d, happy: 1, f: 'stretch', hop: 4, arms: [150, 30] }, 120, true], [{ dir: d, happy: 1, f: 'squash' }, 70], [{ dir: d, happy: 1 }, 60], [{ dir: d, happy: 1, f: 'stretch', hop: 4, arms: [150, 30] }, 120], [{ dir: d, happy: 1, f: 'squash' }, 70]]);
  }
  /* the desktop's poke: away from the side it came from, back, and a look */
  let poked = false;
  function poke(x) {
    found('awake');
    if (!M) { poked = true; return; }
    const r = img.getBoundingClientRect(), flip = x > r.left + r.width / 2 ? 1 : 0;
    act([[{ flip, face: 'huh', pose: 'ground:2', arms: [150, 30] }, 110], [{ flip, face: 'huh', pose: 'ground:3', arms: [190, 350] }, 150], [{ face: 'huh' }, 1200, true]]);
  }
  function lids() { setInterval(() => { if (busy || mq.matches || document.hidden) return; paint({ blink: 1 }); setTimeout(() => { if (!busy) gaze(); }, 110); }, 4200); }

  img.addEventListener('click', e => { at = { x: e.clientX, y: e.clientY }; wake(); poke(e.clientX); });
  img.addEventListener('dragstart', e => e.preventDefault());
  addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; at = { x: e.clientX, y: e.clientY }; wake(); gaze(); }, { passive: true });
  addEventListener('pointerdown', e => { at = { x: e.clientX, y: e.clientY }; wake(); gaze(); }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { at = null; gaze(); });
})();
