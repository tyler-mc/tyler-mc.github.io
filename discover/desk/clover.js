/* How I Work: every principle that is opened adds a leaf to a small clover at the end of the status bar. The fourth makes it whole, and it turns round once */
(() => {
  if (!window.BITS) return;
  const { wait } = BITS, KEY = 'tos_clover', K = 2, C = 4;
  const el = OS.win.all.how && OS.win.all.how.el, list = el && el.querySelector('.hw'), foot = el && el.querySelector('.wfoot span:last-child');
  if (!list || !foot) return;
  const PAL = { L: '#3DD16F', l: '#25A551', d: '#0F6B37', H: '#A6F2BC' };
  // one leaf as it opens, pointing up (its tip is next to the middle), and the same leaf pointing to a corner
  const UP = [null, ['.....', '.....', '..L..', '..d..'], ['.....', '.L.L.', '.LlL.', '..d..'], ['.L.L.', 'HLlLL', '.LlL.', '..d..']];
  const CORNER = ['.LH.', 'LlLL', 'LLlL', '.LLd'];
  const SIZE = 9, STEM = [[1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0]];   // down to the right, then clockwise

  const leaves = [0, 0, 0, 0], opened = new Set();
  try { JSON.parse(sessionStorage.getItem(KEY) || '[]').forEach(i => { if (i >= 0 && i < 4 && !opened.has(i)) { leaves[opened.size] = 3; opened.add(i); } }); } catch (e) { /* none */ }

  /* turn: in eighths, clockwise; stem: how much of it there is */
  function rows(turn, stem) {
    const g = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
    const put = (a, x, y) => a.forEach((r, j) => r.forEach((c, i) => { if (c !== '.') g[y + j][x + i] = c; }));
    const odd = turn % 2;
    leaves.forEach((n, i) => {
      if (!n) return;
      let a = (odd ? CORNER : UP[n]).map(r => [...r]);
      const q = (i + ((turn - odd) / 2)) % 4;
      for (let j = 0; j < q; j++) a = BITS.quarter(a);
      if (odd) put(a, q === 1 || q === 2 ? 5 : 0, q === 2 || q === 3 ? 5 : 0);
      else put(a, [2, 5, 2, 0][q], [0, 2, 5, 2][q]);
    });
    const [dx, dy] = STEM[turn % 8];
    for (let i = 0; i <= stem; i++) g[C + dy * i][C + dx * i] = 'd';
    return g.map(r => r.join(''));
  }

  const art = {};
  let plant = null, queue = Promise.resolve();
  const draw = (turn = 0, stem = 4, props) => {
    art.now = rows(turn, stem);
    if (!plant) { foot.style.cssText = 'position:relative;flex:none;width:20px;height:16px'; plant = new BITS.Sprite(foot, art, PAL, { f: 'now', k: K, x: 10, y: 18 }); }
    plant.set({ y: 18, ...props });
  };
  /* on a phone the mascot says hello over this corner first */
  const clear = () => !(OS.phone() && document.documentElement.classList.contains('phw') && document.getElementById('buddy').classList.contains('talk')) && !el.hidden;

  async function grow(n) {
    for (const t0 = performance.now(); !clear() && performance.now() - t0 < 20000;) await wait(120);
    if (OS.reduce) { leaves[n] = 3; draw(); if (n === 3) FINDS.found('clover'); return; }
    if (!n) for (const s of [1, 2, 3, 4]) { draw(0, s); await wait(50); }
    for (const s of [1, 2, 3]) { leaves[n] = s; draw(0, 4, { y: s === 2 ? 16 : 18 }); await wait(80); }
    if (n < 3) return;
    FINDS.found('clover');
    await wait(260);
    // round once: quick off the mark, slow to settle
    for (const [t, ms] of [[7, 90], [0, 60], [1, 50], [2, 50], [3, 50], [4, 55], [5, 60], [6, 75], [7, 95], [0, 130], [1, 110], [0, 0]]) { draw(t); await wait(ms); }
    const s = new BITS.Sprite(foot, {}, null, { f: 'spark0', k: K, x: -6, y: 8 });
    await s.steps([[{ f: 'spark0' }, 90], [{ f: 'spark1' }, 100], [{ f: 'spark0' }, 80]]);
    s.remove();
  }

  /* every principle opened makes the window longer: it stops at the edge of the desktop and scrolls from there, so its status bar stays in sight */
  const fit = () => { el.style.maxHeight = OS.phone() || el.hidden ? '' : Math.max(260, OS.desk.clientHeight - el.offsetTop - 6) + 'px'; };
  OS.on('window:open', e => { if (e.el === el) fit(); });
  OS.on('window:drag', e => { if (e.el === el) el.style.maxHeight = ''; });
  OS.on('window:drop', e => { if (e.el === el) fit(); });
  addEventListener('resize', fit);

  if (opened.size) draw();
  list.addEventListener('click', e => {
    fit();
    const b = e.target.closest('.hb'), row = b && b.closest('.hr');
    if (!row || b.getAttribute('aria-expanded') !== 'true') return;
    const i = +row.dataset.i;
    // all of what was just opened, if there is room for it
    const body = el.querySelector('.wbody'), r = row.getBoundingClientRect(), v = body.getBoundingClientRect();
    if (r.bottom > v.bottom) body.scrollTop += Math.min(r.bottom - v.bottom, r.top - v.top);
    if (opened.has(i) || opened.size > 3) return;
    const n = opened.size;
    opened.add(i);
    try { sessionStorage.setItem(KEY, JSON.stringify([...opened])); } catch (err) { /* memory only */ }
    queue = queue.then(() => grow(n)).catch(console.error);
  });
})();
