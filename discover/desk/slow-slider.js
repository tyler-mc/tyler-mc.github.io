/* Work: somebody is holding on to the handle of the icon-size slider. Move it and the snail stretches; stop and it catches up. At the largest size it gets off */
(() => {
  if (!window.BITS || OS.phone()) return;
  const { wait } = BITS, K = 2, el = OS.win.all.work && OS.win.all.work.el, box = el && el.querySelector('.slide'), range = box && box.querySelector('input'), bar = el && el.querySelector('.wtool');
  if (!range || !bar) return;
  const pal = { P: '#EDC094', p: '#C48E5E', S: '#DB8E3E', s: '#F8D08F', D: '#8E5320' };
  // facing right, 9 rows: a seed with a spiral, then the neck as long as it has to be, then the head
  const SHELL = ['..kkkk...', '.kssSSk..', 'kssDDSSk.', 'ksDSSDSk.', 'ksDSDDSk.', 'kSSDSSDk.', 'TkSSSSkPP', 'nPPPPPPPP', 'kkkkkkkkk'];
  const EYE = { right: ['kwwkwwk', 'kwkkwkk', 'kwkkwkk'], down: ['kwwkwwk', 'kwwkwwk', 'kkwkkwk'], shut: ['kPPkPPk', 'kPPkPPk', 'kkkPkkk'], wide: ['kwwkwwk', 'kwwkwwk', 'kwkkwkk'] };
  const head = eye => ['kkkkkkk', ...EYE[eye], 'kkkkkkk', 'kPPPPPk', 'PPPPkPk', 'PPPPPPk', 'kkkkkkk'], HEAD = 7, REST = 3;
  const IN = ['....', '....', '....', '....', '....', '.kkk', 'PkPk', 'PPPk', 'kkkk'];   // drawn in
  function rows({ neck = REST, eye = 'right', shut }) {
    if (shut) return SHELL.map((r, j) => r + IN[j].slice(1));
    const thin = neck > 10;
    const N = ['', '', '', '', '', thin ? '.' : '.', thin ? '.' : 'k', 'P', 'k'], h = head(eye);
    return SHELL.map((r, j) => r + (N[j] || '.').repeat(neck) + h[j]);
  }

  const art = {};
  let a = null, face = 1, at = 0, neck = 0, hide = 0, last = 0, run = 0, gone = false, from = range.value, old = 0;
  const handle = (v = range.value) => { const r = range.getBoundingClientRect(), b = box.getBoundingClientRect(), w = 11; return r.left - b.left + w / 2 + (v - range.min) / (range.max - range.min) * (r.width - w); };
  /* at: the back of the shell, on the far side of the handle. Its mouth is always at the handle */
  const back = x => x - face * (6 + (SHELL[0].length + REST + HEAD) * K);
  const track = () => { const r = range.getBoundingClientRect(), b = box.getBoundingClientRect(); return Math.round(r.top - b.top + r.height / 2) + 2; };
  function draw(props) {
    art.now = rows(props);
    const w = art.now[0].length * K;
    a.set({ f: 'now', flip: face < 0, x: Math.round(face > 0 ? at : at - w) + (w >> 1), ...props.set });
  }
  range.addEventListener('input', () => {
    if (gone || BITS.alone() || !range.offsetWidth) return;
    old = handle(from);
    from = range.value;
    const x = handle(), d = Math.sign(x - old);
    if (!d) return;
    if (!a) {
      box.style.position = 'relative';
      a = new BITS.Sprite(box, art, pal, { f: (art.now = rows({ shut: true }), 'now'), k: K, y: track(), z: 1 });
      face = d; at = old - d * 10;             // it was behind the handle all along
      FINDS.found('slider');
    } else if (d !== face) { face = d; hide = 3; const r = range.offsetLeft, to = back(x), was = old - d * 14; at = (to - was) * d > 0 ? was : to; at = d > 0 ? Math.max(r - 2, at) : Math.min(r + range.offsetWidth + 2, at); }   // it turns round in its shell
    old = x;
    last = performance.now();
    if (OS.reduce) { at = back(x); draw({}); if (range.value === range.max) off().catch(console.error); return; }
    if (!run) follow().catch(console.error);
  });

  async function follow() {
    run = 1;
    try {
      for (let still = 0; !gone;) {
        const goal = back(old);
        let gap = Math.max(0, (goal - at) * face);
        if (hide > 0) { hide--; draw({ shut: true }); await wait(50); continue; }
        const held = performance.now() - last < 170;
        if (!held && gap > 0) { const step = Math.min(gap, Math.max(K, Math.round(gap * .3 / K) * K)); at += face * step; gap -= step; }
        neck = REST + Math.round(gap / K);
        draw({ neck, eye: gap > 24 ? 'wide' : 'right' });
        if (!gap && !held) { if (++still > 2) break; } else still = 0;
        await wait(held ? 33 : 55);
      }
      if (gone) return;
      draw({ eye: 'shut' }); await wait(110); draw({});
      if (range.value === range.max && performance.now() - last > 300) { run = 0; await off(); }
    } finally { run = 0; }
    if (!gone && performance.now() - last < 120 && Math.abs(back(old) - at) > 1) follow().catch(console.error);
  }

  /* the end of the line: it lets go, drops to the floor of the bar and goes its own way */
  async function off() {
    if (gone) return;
    if (OS.reduce) { gone = true; await wait(1500); a.remove(); return; }
    draw({ eye: 'down' });
    await wait(420);
    if (range.value !== range.max || !range.offsetWidth) { draw({}); return; }
    gone = true;
    const b = box.getBoundingClientRect(), B = bar.getBoundingClientRect(), floor = Math.round(B.bottom - b.top), end = b.width + 4, clip = document.createElement('div');
    clip.style.cssText = `position:absolute;left:0;right:0;top:-12px;height:${floor + 12}px;overflow:hidden;pointer-events:none`;
    box.appendChild(clip); clip.appendChild(a.cv);
    const y0 = a.y + 12, y1 = floor + 12;
    draw({ shut: true, set: { y: y0 } }); await wait(130);
    for (const q of [.12, .4, .75, 1]) { draw({ shut: true, set: { y: y0 + (y1 - y0) * q } }); await wait(40); }
    BITS.fx(clip, 'dust', a.x - 12, y1);
    draw({ shut: true, set: { y: y1 } }); await wait(240);
    for (const n of [0, 2, REST]) { draw({ neck: n, set: { y: y1 } }); await wait(70); }
    while (at < end) {
      // reach, hold, and the house comes after
      for (const n of [5, 7, 9]) { draw({ neck: n }); await wait(60); }
      for (const n of [7, 5, REST]) { at += 2 * K; draw({ neck: n }); await wait(60); }
      await wait(50);
    }
    a.remove(); clip.remove();
  }
})();
