/* Simple view is the page without the desktop, and without the mascot ("you know if you click on this I go away"). He did not go far: his leaf comes up over
   the bottom edge, then his eyes. He looks left, looks right, and is down again at the first scroll. Only where there are no words, so on a phone he
   waits until the page has stopped at a place with room. Once a visit */
(() => {
  if (!window.OS || !window.MASCOT) return;
  const M = OS.mascot, G = window.MASCOT, { wait } = OS;
  const K = 3, TOP = 21, UP = 28;                 // screen px per art px; the row his leaf starts on, and how many rows come over the edge (down to his eyes)
  let done = false, now = null;

  /* the page's own full stop (plain.css), counted here as discover/pages/simple.js does on simple.html */
  const met = e => { if (e.target.closest && e.target.closest('.pl-dot')) FINDS.found('full-stop'); };

  /* a stretch of the bottom edge with nothing written in it: beside the column if there is room, else where the lines are short */
  function room(sv, k) {
    const w = 30 * k, top = innerHeight - UP * k - 6, wide = sv.clientWidth, taken = [];
    const walk = document.createTreeWalker(sv, NodeFilter.SHOW_TEXT);
    for (let n; (n = walk.nextNode());) {
      if (!n.data.trim()) continue;
      const box = n.parentElement.getBoundingClientRect();
      if (box.bottom < top || box.top > innerHeight) continue;
      const r = document.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width && q.bottom > top && q.top < innerHeight) taken.push([q.left, q.right]);
    }
    sv.querySelectorAll('img,button,summary').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && q.bottom > top && q.top < innerHeight) taken.push([q.left, q.right]); });
    const right = Math.max(0, ...taken.map(t => t[1])), free = wide - 6 - right;
    if (free < w + 8) return null;
    return Math.round(right + Math.min(free / 2, 30 * k));   // his middle: near the text, as if he were reading along
  }

  function peek(sv) {
    const k = OS.phone() ? 2 : K, x = room(sv, k);
    if (x == null) return false;
    done = true;
    FINDS.found('still-here');
    const box = document.createElement('div'), cv = document.createElement('canvas'), c = cv.getContext('2d');
    box.setAttribute('aria-hidden', 'true');
    box.style.cssText = `position:fixed;left:${x - 20 * k}px;bottom:0;width:${40 * k}px;height:${44 * k}px;overflow:hidden;pointer-events:none;z-index:1`;
    cv.width = 40; cv.height = 64;
    cv.style.cssText = `position:absolute;left:0;top:0;width:${40 * k}px;height:${64 * k}px;image-rendering:pixelated;pointer-events:auto;clip-path:inset(${TOP * k}px ${7 * k}px 0)`;
    box.appendChild(cv);
    sv.appendChild(box);
    const base = { ...M.RESET, stage: Math.max(1, M.look.stage), hat: M.look.hat, mask: M.look.mask, so: 1, air: 1, blink: 0, dir: [0, 0], arms: [false, false] };
    const pose = p => G.drawBuddy(c, Object.assign({}, base, p));
    // rows of him above the edge
    const rise = n => { cv.style.transform = `translateY(${(44 - TOP - n) * k}px)`; };
    const me = now = { on: true, gone: false, x: 0, y: 0 };
    const nap = async ms => { await wait(ms); if (!me.on) throw me; };
    const steps = async (from, to, ms) => { const n = Math.sign(to - from) * 4; for (let i = from; i !== to;) { i = Math.abs(to - i) < 4 ? to : i + n; me.at = i; rise(i); await wait(ms); if (!me.on && to > from) throw me; } };
    const gaze = e => { if (!me.free) return; const q = cv.getBoundingClientRect(), dx = e.clientX - q.left - 20 * k, dy = e.clientY - q.top - 45 * k; const d = [Math.abs(dx) < 40 ? 0 : Math.sign(dx), Math.abs(dy) < 40 ? 0 : Math.sign(dy)]; if (d.join() !== me.d) { me.d = d.join(); pose({ dir: d }); } };
    const down = async fast => {
      if (me.gone) return;
      me.on = me.free = false; me.gone = true;
      sv.removeEventListener('scroll', off); sv.removeEventListener('pointermove', gaze);
      pose({ face: fast ? 'huh' : 0, dir: [0, 1] });
      if (!OS.reduce) await steps(me.at, 0, 35);
      box.remove();
      now = null;
    };
    const off = () => down(false);
    me.off = () => { me.on = false; me.gone = true; sv.removeEventListener('scroll', off); sv.removeEventListener('pointermove', gaze); box.remove(); now = null; };
    sv.addEventListener('scroll', off, { passive: true });
    sv.addEventListener('pointermove', gaze, { passive: true });
    cv.addEventListener('click', () => down(true));
    (async () => {
      pose({ dir: [0, 0] });
      me.at = 0;
      rise(0);
      if (OS.reduce) { me.at = UP; rise(UP); me.free = true; return; }
      await steps(0, 8, 70);              // a leaf
      await nap(620);
      await steps(8, UP, 55);             // and the rest, as far as the eyes
      await nap(260);
      pose({ dir: [-1, 0] }); await nap(720);
      pose({ blink: 1 }); await nap(90);
      pose({ dir: [1, 0] }); await nap(720);
      pose({ blink: 1 }); await nap(90);
      pose({ dir: [0, 0] });
      me.free = true;
    })().catch(e => { if (e !== me) console.error(e); });
    return true;
  }

  let el = null, t = 0;
  const later = ms => { clearTimeout(t); if (!done) t = setTimeout(() => { if (el && !done && !document.hidden) peek(el); }, ms); };
  const scrolled = () => later(700);
  OS.on('simple:open', e => {
    e.el.addEventListener('pointerover', met);
    e.el.addEventListener('click', met);
    if (done || M.hidden) return;
    el = e.el;
    el.addEventListener('scroll', scrolled, { passive: true });
    later(1500);
  });
  OS.on('simple:close', e => {
    clearTimeout(t);
    e.el.removeEventListener('scroll', scrolled);
    el = null;
    if (now) now.off();
  });
})();
