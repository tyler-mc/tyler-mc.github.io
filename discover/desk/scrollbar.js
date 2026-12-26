/* At the end of a page, press the scrollbar's down arrow once more (or keep turning the wheel). The thumb bounces; behind it a worm looks out of the gap,
   and if you go on it pushes the thumb up. Only the picture of the thumb moves: the page stays where it is */
(() => {
  if (!window.BITS) return;
  const desk = OS.desk, { wait } = BITS;
  const pal = { P: '#F2BE8E', p: '#D9925C', H: '#FFE2C2' };
  // seven art px: all there is between the walls of a scrollbar
  const EYES = { up: ['kkkPkkk', 'kwkkkwk', 'kwwkwwk', 'kwwkwwk', 'kkkPkkk'], left: ['kkkPkkk', 'kwwkwwk', 'kkwkkwk', 'kwwkwwk', 'kkkPkkk'], shut: ['kPPPPPk', 'kPPPPPk', 'kkkPkkk', 'kPPPPPk', 'kPPPPPk'], push: ['kPPPPPk', 'kkPPPkk', 'kPkPkPk', 'kkPPPkk', 'kPPPPPk'] };
  const worm = (eyes, mouth) => ['.kkkkk.', 'kHHPPPk', ...EYES[eyes], mouth, ...Array.from({ length: 22 }, (_, i) => i % 3 === 2 ? 'kpppppk' : 'kHPPPpk')];
  const art = { up: worm('up', 'kPPkPpk'), left: worm('left', 'kPPkPpk'), shut: worm('shut', 'kPPkPpk'), push: worm('push', 'kPkwkpk') }, LONG = 60;
  const state = new WeakMap();
  const atEnd = b => b.scrollHeight - b.clientHeight > 1 && b.scrollTop + b.clientHeight >= b.scrollHeight - 2;
  const barOf = b => b.parentNode.querySelector(':scope > .vsb');

  function press(body) {
    const bar = barOf(body), thumb = bar && bar.querySelector('.thm');
    if (!bar || !thumb.offsetHeight || OS.phone()) return;
    let s = state.get(body);
    if (!s) {
      state.set(body, s = { n: 0, run: 0, last: 0 });
      // the page moves on: everything back at once
      body.addEventListener('scroll', () => { if (s.up !== undefined && !atEnd(body)) { s.run++; s.lock = false; s.n = 0; clear(s, thumb.style); } }, { passive: true });
    }
    if (s.lock) return;
    const now = performance.now();
    if (now - s.last > 12000) s.n = 0;   // it was a while ago: start again
    s.last = now;
    s.n = Math.min(3, s.n + 1);
    act(body, thumb, s, BITS.alone() ? 1 : s.n).catch(console.error);
  }

  function clear(s, st) {
    st.maxHeight = st.marginTop = st.transform = '';
    s.up = undefined;
    if (s.worm) { s.worm.remove(); s.box.remove(); s.worm = null; }
  }
  async function act(body, thumb, s, n) {
    const run = ++s.run, st = thumb.style, h = thumb.offsetHeight;
    const on = () => s.run === run && atEnd(body);
    const thm = (squash, up) => { st.maxHeight = squash ? h - squash + 'px' : ''; st.marginTop = squash ? squash + 'px' : ''; st.transform = up ? `translateY(${-up}px)` : ''; s.up = up; };
    const end = () => { if (s.run === run) { s.lock = false; clear(s, st); } };
    const say = f => s.worm && s.worm.set({ f });
    /* the thumb's lower edge goes from up to up, and the worm's head stays against it */
    const go = async list => { for (const [up, ms, squash = 0] of list) { if (!on()) return false; thm(squash, up); if (s.worm) s.worm.set({ y: s.H + LONG - up }); if (ms) await wait(ms); } return on(); };
    s.lock = true;
    if (OS.reduce) {
      if (n > 1) { if (!s.worm) out(); thm(0, n > 2 ? 44 : 22); s.worm.set({ f: 'up', y: s.H + LONG - s.up }); FINDS.found('scrollbar'); }
      s.lock = false;
      await wait(1600);
      end();
      return;
    }
    const from = s.up || 0;
    if (!from) await go([[0, 50, 6], [0, 40, 3], [6, 45], [4, 45], [0, 50, 4], [2, 40], [0, 30]]);
    if (n < 2 || !on()) { s.lock = false; end(); return; }
    if (!s.worm) out();
    if (n === 2) {
      say('shut');
      if (!await go([[5, 50], [12, 50], [19, 60], [24, 60], [22, 80]])) return end();
      s.lock = false;
      say('up'); await wait(420);
      if (s.run !== run) return;
      FINDS.found('scrollbar');
      for (const [f, ms] of [['left', 620], ['shut', 90], ['left', 700], ['up', 420]]) { say(f); await wait(ms); if (s.run !== run) return; if (!on()) return end(); }
      s.lock = true;
      await go([[16, 60], [9, 60], [3, 60], [0, 60]]);
    } else {
      // it puts its back into it
      FINDS.found('scrollbar');
      say('push');
      await go([[Math.max(8, from - 4), 90, 3], [18, 60], [24, 60], [22, 70], [30, 70], [28, 60], [37, 70], [35, 60], [42, 80], [41, 60], [44, 70], [42, 70], [44, 70], [42, 70], [44, 70]]);
      say('left'); await wait(520);
      if (!on()) return end();
      say('up'); await wait(260);
      if (!on()) return end();
      say('push');
      await go([[43, 60], [36, 45], [24, 45], [10, 45], [0, 60, 6], [5, 50], [2, 40], [0, 40, 3], [0, 30]]);
      if (on()) s.n = 1;
    }
    end();

    function out() {
      const trk = thumb.parentNode;
      s.H = trk.clientHeight;
      s.box = document.createElement('div');
      s.box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
      trk.insertBefore(s.box, thumb);
      s.worm = new BITS.Sprite(s.box, art, pal, { f: 'shut', x: 8, y: s.H + LONG });
    }
  }

  /* the arrow: each press at the end, and again and again while it is held there */
  desk.addEventListener('pointerdown', e => {
    const dn = e.target.closest && e.target.closest('.vsb .dn');
    if (!dn || e.button) return;
    const body = dn.closest('.wbw').querySelector(':scope > .wbody');
    if (atEnd(body)) press(body);
    const t = setInterval(() => { if (atEnd(body)) press(body); }, 900), up = () => { clearInterval(t); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }, true);
  /* the wheel: only a turn that starts at the end, not one that runs into it */
  let last = 0;
  desk.addEventListener('wheel', e => {
    const body = e.target.closest && e.target.closest('.wbody'), fresh = e.timeStamp - last > 160;
    last = e.timeStamp;
    if (!body || e.deltaY <= 0 || e.ctrlKey) return;
    if (fresh && atEnd(body)) press(body);
  }, { capture: true, passive: true });
})();
