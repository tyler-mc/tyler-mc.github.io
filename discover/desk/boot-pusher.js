/* Any boot after the first: somebody is behind the loading bar, pushing it. At the end there is no more bar. The boot takes as long as it always does */
(() => {
  if (!window.BITS || !window.FINDS) return;
  const boot = document.getElementById('boot'), bar = boot.querySelector('.bar'), fill = bar.querySelector('i'), { wait, frame } = BITS, KEY = 'tos_booted';
  /* a hazelnut, seen from the side, head down */
  const nut = foot => ({ rows: [
    '.....hThh.......', '......hnTh......', '......nn........', '....kkkkkkk.....', '..kkUUUUUUUkk...', '.kUUuUUuUUuUUk..', 'kUuUUuUUuUUuUUk.', 'kvUvUvUvUvUvUvk.', '.kHAAAAAAAAAdk..', '.kHAAAAAAAAAdk..', '.kHAAAAAAAAAdk..', '.kAAAAAAAAAAdk..', '.kAAAAAAAAAddk..', '..kAAAAAAAddk...', '...kkddddkk.....', '.....kkkk.......',
    ...foot,
  ], eyes: [[5, 8], [9, 8]], eye: 's', mouth: [10, 13], skin: 'A', mid: { r: [11, 9], c: [7, 5] } });
  const art = { a: nut(['...kUUk..kk.....', '...kkkk.........']), b: nut(['.....kUUk.......', '.....kkkk.......']) }, pal = { A: '#D8A062', H: '#F2CD97', d: '#A8703A' };

  let known = false;
  try { known = localStorage.getItem(KEY) === '1'; localStorage.setItem(KEY, '1'); } catch (e) { /* storage blocked */ }
  OS.on('boot:start', ({ n }) => { if (n > 1) frame().then(push).catch(console.error); });
  // this page's own boot began before this file was read
  if (known && !boot.hidden) push().catch(console.error);

  async function push() {
    if (OS.reduce || BITS.alone() || boot.hidden) return;   // with reduced motion there is no boot card
    const B = bar.getBoundingClientRect(), k = 2, top = B.top + 1, a = new BITS.Sprite(boot, art, pal, { f: 'a', k, x: -99, y: top + 14, clip: top, lean: 3, eye: 'tight', mouth: 'grit', look: [1, 0], z: 1, fixed: true });
    FINDS.found('boot-pusher');
    let i = 0, x = 0;
    // its head is at the front edge of the red
    while (!boot.hidden && !boot.classList.contains('done')) {
      const w = fill.getBoundingClientRect().width;
      x = B.left + Math.max(6, w) - 12;
      if (w >= B.width - 3) break;
      a.set({ f: i++ & 4 ? 'a' : 'b', x, y: top + 14 + (i & 4 ? 0 : 2) });
      await frame();
    }
    if (!boot.contains(a.cv)) return;
    // the desktop may already be up: it goes on over it, on to nothing, and down
    document.body.appendChild(a.cv);
    const y0 = top + 14;
    a.z = 10001;
    a.clip = null;
    a.set({ f: 'a', lean: 0, x: B.right + 14, y: y0, eye: 'wide', mouth: 'o', look: [0, 0] }); await wait(130);
    a.set({ look: [0, 1] }); await wait(170);
    a.set({ look: [0, 0], q: -2 });
    const t0 = performance.now(), y1 = innerHeight + 60;
    while (a.y < y1) { const t = Math.max(0, await frame() - t0) / 1000; a.set({ y: y0 + 1500 * t * t }); }
    a.remove();
  }
})();
