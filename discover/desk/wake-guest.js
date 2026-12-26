/* Only for someone who has finished Wake Up ('tos_wake' is done): under the window that has stood still for a while (rock.js) lies not the pill bugs but one of
   the creatures from down there, asleep. The light wakes it. It finds the window again and goes back to bed under it.
   The game's own art, fetched only then */
(() => {
  if (!window.BITS) return;
  const { wait } = BITS, done = () => { try { return localStorage.getItem('tos_wake') === 'done'; } catch (e) { return false; } };
  let art = null;
  const fetchArt = () => art || (art = import('/game/enemyart.js').catch(() => null));
  // by the time a window has been dragged off, the drawing is here
  OS.on('window:drag', () => { if (done()) fetchArt(); });
  OS.on('rock:under', ({ at, el, patch }) => {
    if (!done()) return false;
    FINDS.found('wake-guest');
    visit(at, el, patch).catch(console.error);
    return true;
  });

  async function visit(at, win, patch) {
    const G = await fetchArt();
    if (!G) { patch.fade(); return; }
    const K = 3, N = 48, cv = document.createElement('canvas'), c = cv.getContext('2d'), W = OS.desk.clientWidth;
    cv.width = cv.height = N;
    cv.className = 'bit';
    cv.setAttribute('aria-hidden', 'true');
    OS.desk.appendChild(cv);
    /* the game's Mossback, as the game would draw it. t: its clock (0: eyes shut), p: how far it has walked, d: the way it heads */
    let x = at.x, y = at.y, d = -1;
    const far = { x: 9e3, y: 9e3, dead: 0, hide: 0 };
    const draw = ({ t = 60, p = 0, mood = '', up = 0, low = 0 } = {}) => {
      c.clearRect(0, 0, N, N);
      const e = { k: 'moss', x: 18, y: 18 - up, w: 12, h: 12, cx: 0, len: 12, p, gx: 0, gy: 1, mx: d, my: 0 };
      if (mood === 'see') e.fd = { st: 'alert', t: 0 };
      G.drawCreature(c, { p: far, mode: 'play' }, e, 0, 0, t, true, 0);
      if (low) { const im = c.getImageData(0, 0, N, 29 - low); c.clearRect(0, 0, N, 29); c.putImageData(im, 0, low); }   // breathing out: its back sinks a pixel
      cv.style.cssText = `width:${N * K}px;height:${N * K}px;left:${Math.round(x - N * K / 2)}px;top:${Math.round(y - N * K / 2)}px;z-index:2`;
    };
    draw({ t: 0 });
    if (OS.reduce) { await wait(3000); cv.remove(); patch.fade(); return; }
    for (const low of [1, 0, 1]) { await wait(430); draw({ t: 0, low }); }
    await wait(260);
    // one look at the ceiling that is not there
    draw(); await wait(520); draw({ t: 0 }); await wait(240); draw(); await wait(200);
    draw({ mood: 'see', up: 2 }); await wait(110); draw({ mood: 'see' }); await wait(620);
    // after its roof
    patch.fade();
    const roof = () => { const r = win.getBoundingClientRect(), D = OS.desk.getBoundingClientRect(); return r.width ? { l: r.left - D.left, r: r.right - D.left, t: r.top - D.top, b: r.bottom - D.top } : null; };
    let p = 0;
    for (let i = 0; i < 400; i++) {
      const R = roof(), gx = R ? Math.max(R.l + 60, Math.min(R.r - 60, x)) : (x < W / 2 ? -90 : W + 90), gy = R ? Math.max(R.t + 60, Math.min(R.b - 50, y)) : y, dx = gx - x, dy = gy - y, far = Math.hypot(dx, dy);
      if (far < 8 || x < -80 || x > W + 80) break;
      if (Math.abs(dx) > 6) d = Math.sign(dx);
      x += dx / far * 7; y += dy / far * 7; p += 1.6;
      draw({ p: p % 12, mood: i < 6 ? 'see' : '' });
      await wait(45);
    }
    draw({ t: 0 });
    await wait(500);
    cv.remove();
  }
})();
