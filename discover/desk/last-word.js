/* About: the text has distilled into its sentence. Stay on it for a few seconds and a mustard seed walks in along the last line, sits down on the last word
   and reads it too. When the text comes back it ducks away behind the line */
(() => {
  if (!window.BITS) return;
  const { wait } = BITS, STAY = 4000, K = 2;
  const pal = { P: '#EDBE3F', p: '#FBE28C', d: '#B9851C' };
  const body = low => ({ rows: [
    '.....hTTh.....',
    '......nTh.....',
    '....kkkkkk....',
    '..kkppPPPPkk..',
    '.kppPPPPPPPdk.',
    '.kpPPPPPPPPdk.',
    '.kPPPPPPPPPdk.',
    '.kPPPPPPPPPdk.',
    '.kPPPPPPPPPdk.',
    ...low], eyes: [[3, 4], [7, 4]], eye: 's', mouth: [7, 9], skin: 'P', mid: { r: [8, 5], c: [6, 8] } });
  const legs = feet => body(['.kPPPPPPPddk.', '..kPPPPPddk..', '...kkkkkkk...', ...feet]);
  const art = {
    stand: legs(['...kUk..kUk...', '...kkk..kkk...']), a: legs(['..kUk....kUk..', '..kkk....kk...']), b: legs(['.....kUUk.....', '.....kkkk.....']),
    sit: body(['.kPPPPPPPddk..', 'kUUkPPPPPkUUk.', 'kkkkkkkkkkkkk.']),
  };
  let now = null;

  /* the last piece of the sentence. The words that flew in stay where they landed; only with reduced motion is it the poem itself */
  function tail(card, poem) {
    const all = [...(poem.offsetParent ? poem.children : card.querySelectorAll('.keyword-clone'))].filter(e => e.textContent.trim() && e.style.visibility !== 'hidden').map(e => ({ e, r: e.getBoundingClientRect() }));
    const low = Math.max(...all.map(p => p.r.top));
    return all.filter(p => p.r.top > low - 6).sort((p, q) => q.r.right - p.r.right)[0];
  }
  /* where the last word is, in px of the card: its right end, its baseline and the top of its small letters */
  function word(card, poem) {
    const p = tail(card, poem), t = p && p.e.firstChild;
    if (!t || !t.data) return null;
    const r = document.createRange(), s = t.data.trimEnd(), C = card.getBoundingClientRect(), cs = getComputedStyle(p.e), c = document.createElement('canvas').getContext('2d');
    r.setStart(t, Math.max(0, s.length - 1)); r.setEnd(t, s.length);
    const b = r.getBoundingClientRect();
    c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = c.measureText('x'), up = m.fontBoundingBoxAscent, base = b.top + b.height * up / (up + m.fontBoundingBoxDescent);
    return { right: b.right - C.left, base: base - C.top, top: base - m.actualBoundingBoxAscent - C.top };
  }

  OS.on('about:poem', ({ card, poem }) => { if (!BITS.alone()) read(card, poem).catch(console.error); });
  OS.on('about:reset', () => { if (now) now.leave().catch(console.error); });

  async function read(card, poem) {
    const on = () => poem.isConnected && !card.closest('.win').hidden;
    if (now) now.gone();
    for (const t0 = performance.now(); performance.now() - t0 < STAY;) { await wait(120); if (!on()) return; }
    // a phone shows part of the card: wait until the line is on screen
    const view = card.closest('.wbody');
    for (;;) { const l = tail(card, poem), v = view.getBoundingClientRect(); if (l && l.r.top > v.top + 20 && l.r.bottom < v.bottom - 20 && !document.hidden) break; await wait(200); if (!on()) return; }
    const at = word(card, poem);
    if (!at) return;
    const box = document.createElement('div'), edge = card.clientWidth + 16;
    box.style.cssText = 'position:absolute;inset:0 -16px 0 0;overflow:hidden;pointer-events:none';
    card.style.isolation = 'isolate';
    card.appendChild(box);
    const seat = at.right - 12, floor = at.base + 1, a = new BITS.Sprite(box, art, pal, { f: 'stand', k: K, x: edge + 14, y: floor, flip: true, look: [-1, 0] });
    let off = false;
    const me = now = {
      gone() { off = true; a.remove(); box.remove(); if (now === me) now = null; },
      /* the words are back: it was only borrowing the seat. Away behind them, never in front */
      async leave() {
        if (off) return;
        off = true;
        if (now === me) now = null;
        box.style.zIndex = '-1';
        if (OS.reduce) { me.gone(); return; }
        a.set({ eye: 'wide', mouth: 'o', q: -1 });
        await wait(70);
        // down behind the line it sat on, before anyone has found their place again
        for (const d of [4, 12, 22]) { a.set({ q: 0, y: at.top + d, clip: at.base }); await wait(40); }
        me.gone();
      },
    };
    const go = async list => { for (const [p, ms] of list) { if (off) return false; a.set(p); await wait(ms); } return !off; };

    if (OS.reduce) { a.set({ f: 'sit', x: seat, y: at.top, look: [-1, 1], mouth: 'smile' }); FINDS.found('last-word'); return; }
    // in along the line
    for (let i = 0; a.x > at.right + 18; i++) if (!await go([[{ x: Math.max(at.right + 18, a.x - 8), f: i % 2 ? 'b' : 'a', y: floor }, 62]])) return;
    if (!await go([[{ f: 'stand', look: [-1, -1] }, 260], [{ q: 2 }, 80]])) return;
    // up, low enough to stay clear of the line above
    a.set({ q: 0 });
    await a.leap({ x: seat, y: at.top, h: 1, ms: 200, air: { f: 'sit' } });
    if (!await go([[{ q: 1 }, 80], [{ q: 0 }, 240]])) return;
    FINDS.found('last-word');
    // line by line, left to right, down to the one it sits on
    const n = poem.children.length;
    for (let i = 0; i < n; i++) { const y = i < n - 2 ? -1 : i < n - 1 ? 0 : 1; if (!await go([[{ look: [-1, y] }, 380], [{ look: [y > 0 ? -1 : 1, y] }, 320]])) return; }
    await go([[{ eye: 'shut' }, 420], [{ eye: 'happy', mouth: 'smile', q: 1 }, 150], [{ q: 0 }, 150], [{ q: 1 }, 150], [{ q: 0 }, 900], [{ eye: 'open', look: [-1, 0] }, 0]]);
  }
})();
