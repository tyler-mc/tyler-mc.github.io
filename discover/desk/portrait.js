/* Family portrait: with ten things found, of any kind, there is a flash, and an old photograph is lying on the desktop. Him in the middle, and whoever has
   been met: beside him, on the bench behind, on the floor in front. Everybody stood very still, and he blinked.
   It is a wallpaper from then on (Control Panel). It never replaces one that was chosen: then it is only in the list. A newcomer is in the next print */
(() => {
  if (!window.CAST || !window.BITS) return;
  const KEY = 'portrait', NEED = 10, SEEN = 'tos_portrait', M = OS.mascot;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
  const earned = () => FINDS.count() >= NEED;

  /* ---------- old ink ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = v => '#' + v.map(n => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')).join('');
  const TONES = ['#2A1D14', '#5B422C', '#927150', '#C9AB7F', '#F3E4C2'].map(rgb), aged = new Map();
  /* halfway to brown: everybody can still be told apart */
  function age(h) {
    if (!aged.has(h)) {
      const c = rgb(h), l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255 * 4, i = Math.min(3, Math.floor(l)), t = TONES[i].map((v, n) => v + (TONES[i + 1][n] - v) * (l - i));
      aged.set(h, hex(c.map((v, n) => v * .42 + t[n] * .58)));
    }
    return aged.get(h);
  }

  /* ---------- who stands where. Greedy from the middle outwards: beside him, then the bench, then the floor, then a second bench ---------- */
  const ROWS = [{ n: 'mid', up: 0, gap: 18, late: 0 }, { n: 'back', up: 25, gap: 13, late: 34 }, { n: 'front', up: -13, gap: 17, late: 62 }, { n: 'top', up: 49, gap: 2, late: 400 }];
  /* many on a small print: one of each, without their things */
  const alone = (id, ps) => id === 'peas' || ps.length < 2 ? ps : id === 'sofa' ? [['acorn', 0, 0]] : ps.filter(p => p[1] === 0 || id === 'halves');
  function group(ids, half, tight) {
    const rows = ROWS.map(r => ({ ...r, side: [r.gap, r.gap], who: [] }));
    for (const id of ids) {
      const pieces = (tight ? alone(id, CAST.stand(id)) : CAST.stand(id)).map(([f, dx, up, o]) => [f, dx, up, { ...o, eye: '' }]), b = CAST.size(id, pieces), w = b.l + b.r;
      let best = null;
      rows.forEach(r => [0, 1].forEach(s => { const cost = r.side[s] + r.late + s * .1 + (r.n === 'front' && b.h > 24 ? 60 : 0) + (r.side[s] + w > half ? 9000 + r.side[s] * 9 : 0); if (!best || cost < best.cost) best = { cost, r, s }; }));
      const { r, s } = best, at = r.side[s];
      r.who.push({ id, pieces, x: s ? -(at + b.r) : at + b.l, h: b.h });
      r.side[s] += w + 1;
    }
    return rows;
  }
  /* a stand with a fern on it, for a side that would be empty */
  function fern(R, x, y) {
    R(x - 6, y - 20, 13, 2, '#2A1D14'); R(x - 5, y - 19, 11, 1, '#927150'); R(x - 1, y - 18, 3, 16, '#2A1D14'); R(x, y - 18, 1, 15, '#7A5C3E'); R(x - 5, y - 3, 11, 3, '#2A1D14'); R(x - 4, y - 2, 9, 1, '#927150');
    R(x - 4, y - 27, 9, 7, '#2A1D14'); R(x - 3, y - 26, 7, 5, '#A9815A'); R(x - 3, y - 26, 2, 5, '#C9AB7F');
    [[-9, -30, -5, -34], [9, -30, 5, -34], [-6, -36, -3, -38], [6, -36, 3, -38], [0, -40, 0, -38]].forEach(([dx, dy, mx, my]) => {
      for (let i = 0; i <= 12; i++) { const t = i / 12, u = 1 - t, a = Math.round(x + 2 * u * t * mx + t * t * dx), b = Math.round(y + u * u * -27 + 2 * u * t * my + t * t * dy); R(a - 1, b, 3, 2, '#3E4A38'); R(a, b, 1, 1, '#8A9272'); }
    });
  }

  function photo(half, small) {
    const ids = CAST.met().filter(CAST.def), rows = group(ids, half, small && ids.length > 9), used = r => Math.max(...r.side), any = n => rows.find(r => r.n === n).who.length;
    const mid = rows[0], bare = [0, 1].filter(s => mid.side[s] === mid.gap), BORDER = 6;
    const wide = Math.max(38, ...rows.filter(r => r.who.length).map(used), bare.length ? 36 : 0) + 9;
    const w = 2 * (wide + BORDER) + 1, high = any('top') ? 80 : any('back') ? 60 : 48, floor = any('front') ? 20 : 11, h = BORDER + 9 + high + floor + 11;
    const cv = document.createElement('canvas'), c = cv.getContext('2d'), cx = w >> 1, gy = BORDER + 9 + high, B = OS.art.B8, R = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x, y, a, b); };
    cv.width = w; cv.height = h;
    // the print, with a cut edge
    R(0, 0, w, h, '#F1E7CE');
    // the studio: a painted cloth, lighter behind them, curtains, and boards
    const l = BORDER, t = BORDER, W = w - 2 * BORDER, Ht = h - BORDER - 11, back = gy - 5, im = c.createImageData(W, Ht - t), d = im.data;
    const NIGHT = TONES.slice(0, 4).map((v, i) => v.map(n => n * (i ? .92 : 1)));
    for (let y = 0; y < Ht - t; y++) for (let x = 0; x < W; x++) {
      const dx = (x - W / 2) / (W / 2), yy = y + t, b = (B[(y & 7) * 8 + (x & 7)] + .5) / 64;
      let v = yy < back ? 2.75 - 1.15 * dx * dx - 1.1 * Math.abs((yy - gy + 32) / 58) + .25 * Math.sin(x / 13 + y / 7) : 2.1 - .9 * Math.abs(dx) - ((x + ((yy - back) >> 2) * 17) % 34 === 0 ? 1.1 : 0) - ((yy - back) % 4 === 0 ? .7 : 0);
      if (yy >= back && yy < back + 2) v = .3;
      const e = Math.min(x, W - 1 - x);
      if (yy < back && e < 11) v = 1 + .9 * Math.sin(e * 1.5) - .5 * (e > 9 ? 2 : 0);
      const i = Math.max(0, Math.min(2, Math.floor(v))), q = v - i > b ? i + 1 : i, k = (y * W + x) * 4, C = NIGHT[Math.max(0, Math.min(3, q))];
      d[k] = C[0]; d[k + 1] = C[1]; d[k + 2] = C[2]; d[k + 3] = 255;
    }
    c.putImageData(im, l, t);
    const bench = (up, far) => { const y = gy - up; R(cx - far, y, far * 2 + 1, 4, '#2A1D14'); R(cx - far + 1, y + 1, far * 2 - 1, 1, '#B08E63'); R(cx - far + 1, y + 2, far * 2 - 1, 1, '#7A5C3E'); for (const x of [cx - far + 3, cx + far - 5]) R(x, y + 4, 3, up - 4, '#2A1D14'); };
    const shade = (x, y, r) => { for (let j = 0; j < 2; j++) for (let i = -r; i <= r; i++) if ((i + r + j) % 2 === 0) R(Math.round(x) + i, y + j, 1, 1, '#2A1D14'); };
    const stand = r => r.who.slice().sort((a, b) => Math.abs(b.x) - Math.abs(a.x)).forEach(p => { shade(cx + p.x, gy - r.up, 8); CAST.paint(c, p.id, p.pieces, cx + p.x, gy - r.up, age); });
    for (const n of ['top', 'back']) { const r = rows.find(q => q.n === n); if (r.who.length) { bench(r.up, Math.min(wide - 2, used(r) + 2)); stand(r); } }
    bare.forEach(s => fern(R, cx + (s ? -27 : 27), gy + 1));
    stand(mid);
    // him: the best hat he has on, and his eyes shut
    const him = document.createElement('canvas'), hc = him.getContext('2d');
    him.width = MASCOT.W; him.height = MASCOT.H;
    MASCOT.drawBuddy(hc, { f: 'idle', blink: 1, dir: [0, 0], happy: 0, stage: M.look.stage, hop: 0, sleep: 0, hat: M.look.hat, mask: M.look.mask, air: 1 });
    const px = hc.getImageData(0, 0, him.width, him.height).data;
    shade(cx, gy + 2, 13);
    for (let y = 0; y < him.height; y++) for (let x = 0; x < him.width; x++) { const i = (y * him.width + x) * 4; if (px[i + 3] > 99) R(cx - MASCOT.CX + x, gy + 2 - MASCOT.SOLE + y, 1, 1, age(hex([px[i], px[i + 1], px[i + 2]]))); }
    stand(rows.find(r => r.n === 'front'));
    // years in a drawer: specks, two scratches, a turned corner
    let sd = 41;
    const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < w * h / 700; i++) R(l + Math.floor(rnd() * W), t + Math.floor(rnd() * (Ht - t)), 1, 1, i % 3 ? '#E3CFA4' : '#2A1D14');
    for (const [x, y, n] of [[l + W * .16, t + 5, 16], [l + W * .87, gy - 30, 12]]) for (let i = 0; i < n; i++) if (i % 5 !== 3) R(Math.round(x + i * .3), Math.round(y) + i, 1, 1, '#E3CFA4');
    for (let x = 0; x < w; x += 4) { c.clearRect(x + (x % 3), 0, 2, 1); c.clearRect(x + ((x + 1) % 3), h - 1, 2, 1); }
    for (let y = 0; y < h; y += 4) { c.clearRect(0, y + (y % 3), 1, 2); c.clearRect(w - 1, y + ((y + 1) % 3), 1, 2); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9 - i; j++) { if (i + j < 8) c.clearRect(w - 1 - i, h - 1 - j, 1, 1); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (i + j > 7 && i < 9 && j < 9 && i + j < 16) R(w - 1 - i, h - 1 - j, 1, 1, i + j === 8 ? '#8E7350' : '#D8C7A2');
    return cv;
  }

  /* ---------- the wallpaper: the teal desktop with the print on it ---------- */
  const TEAL = [[0, 128, 128], [0, 104, 106], [0, 76, 80]];
  let asked = false, spot = null;
  function draw(ctx, W, H) {
    const im = ctx.createImageData(W, H), d = im.data, B = OS.art.B8;
    for (let y = 0; y < H; y++) { const t = y / Math.max(1, H - 1) * 2, i = Math.min(1, Math.floor(t)); for (let x = 0; x < W; x++) { const c = t - i > (B[(y & 7) * 8 + (x & 7)] + .5) / 64 ? TEAL[i + 1] : TEAL[i], k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } }
    ctx.putImageData(im, 0, 0);
    if (CAST.met().some(id => !CAST.def(id)) && !asked) { asked = true; CAST.load().then(() => { if (OS.wall.key === KEY) OS.wall.build(); }); return; }   // drawn once they are here
    const phone = OS.phone(), D = OS.desk.getBoundingClientRect(), edge = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()).filter(r => r.width);
    const p = photo(phone ? Math.floor(W / 4) - 18 : 102, phone);
    let x, y, k;
    if (phone) {   // under the name
      const top = Math.max(0, ...edge('.icon,.phid').map(r => r.bottom - D.top)) + 12;
      k = Math.max(2, Math.min(4, Math.floor(Math.min((W - 16) / p.width, Math.max(p.height * 2, H - top - 20) / p.height))));
      x = Math.max(4, Math.min(Math.round((W - p.width * k) / 2), W - 84 - p.width * k)); y = Math.round(Math.max(top, Math.min(H - p.height * k - 8, top + (H - top - p.height * k) / 2 - 20)));
      if (y + p.height * k > H - 4) y = H - 4 - p.height * k;
    } else {   // between Read Me and the icons, or as far to that side as it goes
      const right = Math.min(W - 24, ...edge('#icons .icon').map(r => r.left - D.left)) - 28, left = 952;
      k = Math.max(2, Math.min(6, Math.floor(Math.min(Math.min(780, right - 24) / p.width, H * .64 / p.height))));
      const w = p.width * k;
      x = Math.round(right - left > w ? left + (right - left - w) / 2 : right - w); y = Math.round((H - p.height * k) * .46);
    }
    ctx.imageSmoothingEnabled = false;
    // its shadow, and four paper corners that hold it
    const w = p.width * k, h = p.height * k;
    ctx.fillStyle = '#00393B';
    for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) if (((i + j) >> 1) % 2 === 0 || i < w - 9 * k) { if (i > w - 9 * k && j > h - 9 * k) continue; if (i > w - 4 * k || j > h - 4 * k) ctx.fillRect(x + i + 3 * k, y + j + 3 * k, 2, 2); }
    ctx.drawImage(p, x, y, w, h);
    ctx.fillStyle = '#1A1716';
    for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) for (let i = 0; i < 9; i++) { const n = 9 - i; ctx.fillRect(a ? x + w - n * k + k : x - k, b ? y + h - i * k : y + i * k - k, n * k, k); }
    spot = { x, y, w, h };
  }

  /* ---------- earning it ---------- */
  let listed = false, seen = !!get(SEEN), chose = !!get('tos_wall'), over = false;   // kept here too: storage may be blocked
  OS.on('wall', ({ key }) => { if (key !== KEY) chose = true; });
  function list() {
    if (listed) return;
    listed = true;
    OS.wall.add(KEY, 'Family portrait', draw);
    document.querySelectorAll('#w-cpanel [data-g="wall"]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === OS.wall.key)));
  }
  async function flash() {
    await CAST.load();
    if (over) return;
    seen = true;
    put(SEEN, '1');
    list();
    if (chose) return;   // someone picked a wallpaper while this waited
    const f = document.createElement('div');
    if (!OS.reduce) {
      f.setAttribute('aria-hidden', 'true');
      f.style.cssText = 'position:absolute;inset:0;z-index:19;pointer-events:none;background:#FFFBEA';   // over the desktop, never over a window someone is reading
      OS.desk.appendChild(f);
      if (!M.busy && !M.trapped && !M.hidden) M.play([[{ blink: 1 }, 620], [{ dir: [0, 0] }, 260], [{ blink: 1 }, 110], [{}, 160], [{ blink: 1 }, 110], [{ dir: [-1, -1] }, 1200], [M.RESET, 0]]);
    }
    OS.wall.set(KEY);
    document.querySelectorAll('#w-cpanel [data-g="wall"]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === KEY)));
    if (OS.reduce) return;
    await OS.wait(110);
    for (const o of [.7, .42, .2]) { f.style.opacity = o; await OS.wait(80); }
    f.remove();
  }
  function check() {
    if (over || !earned()) return;
    if (seen || chose) { seen = true; put(SEEN, '1'); list(); return; }
    // after the procession, if that is waiting too; and where some of it will be seen
    CAST.soon('portrait', () => !BITS.alone() && !(OS.phone() && OS.win.front) && CAST.open(OS.desk.clientHeight * .3, OS.desk.clientHeight * .6) >= .2, flash);
  }
  if (!earned() && OS.wall.key === KEY) { OS.wall.set('teal'); chose = false; try { localStorage.removeItem('tos_wall'); } catch (e) { /* storage blocked */ } }
  check();
  FINDS.on(id => {
    check();
    if (id.startsWith('critter:') && OS.wall.key === KEY && listed) { asked = false; OS.wall.build(); }
  });
  OS.on('quit', () => { over = listed = true; });

  if (OS.qa) window.__portrait = { photo, get spot() { return spot; } };
})();
