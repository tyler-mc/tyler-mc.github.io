/* Petra's Planet: an acorn whose small suitcase holds a whole sofa ("A couch can't fit in a backpack.") */
(() => {
  const acorn = foot => ({
    rows: [
      '.............hhh......',
      '...........hhTTTh.....',
      '..........hTTnnTTh....',
      '..........hnhhhhnh....',
      '...........n....h.....',
      '.........kknkk........',
      '.......kkcccCCkk......',
      '.....kkccCcCcCCCkk....',
      '...kkccCcCcCcCcCCDkk..',
      '..kccCcCcCcCcCcCcCDDk.',
      '..kcCcCcCcCcCcCcCDCDk.',
      '..kDCDCDCDCDCDCDCDDDk.',
      '...kkkkkkkkkkkkkkkkk..',
      '...kaaAAAAAAAAAAAAdk..',
      '...kaAAAAAAAAAAAAAdk..',
      '...kAAAAAAAAAAAAAAdk..',
      '...kAAAAAAAAAAAAAAdk..',
      '...kAAAAAAAAAAAAAAdk..',
      '...kAAAAAAAAAAAAAAdk..',
      '...kAAAAAAAAAAAAAddk..',
      '....kooAAAAAAAAoodk...',
      '.....kkddddddddkk.....',
      ...foot,
    ],
    eyes: [[5, 14], [13, 14]], eye: 'm', mouth: [11, 20], skin: 'A', mid: { r: [20, 9], c: [10, 9] },
  });
  const dive = legs => ({
    rows: [
      ...legs,
      '....kkkkkkkkkkkkkk....',
      '...kaaaAAAAAAAAAAdk...',
      '...kaAAAAAAAAAAAAdk...',
      '...kAAAAAAAAAAAAAdk...',
      '...kAAAAAAAAAAAAAdk...',
      '...kAAAAAAAAAAAAAdk...',
      '...kAAAAAAAAAAAAAdk...',
      '...kAAAAAAAAAAAAAdk...',
      '..kkkkkkkkkkkkkkkkkk..',
      '..kDCDCDCDCDCDCDDDk...',
      '...kcCcCcCcCcCcCDk....',
    ], mid: { r: [8, 7], c: [10, 9] },
  });
  const suitcase = {
    lid: [
      '.....kkkkk.....',
      '.....k...k.....',
      '.kkkkkkkkkkkkk.',
      'kLYLLLLLLLLLYSk',
      'kYYPPPPPPPPPYYk',
      'kPPPPPPYPPPPPSk',
    ],
    base: [
      'kPPPPPPYPPPPPSk',
      'kPPPPPPPPPPPPSk',
      'kYYPPPPPPPPPYYk',
      'kSYSSSSSSSSSYSk',
      '.kkkkkkkkkkkkk.',
    ],
  };
  const seam = 'kkkkkkkkkkkkkkk';
  CRITTERS.add({
    id: 'sofa', page: 'petras-planet', anchor: 'img[src*="Petra_Shot3"]', w: 84, h: 36,
    pal: { c: '#C98F55', C: '#9A6334', D: '#6E4324', A: '#E2A653', a: '#F7CE86', d: '#B8772F',
      P: '#4A7FC1', L: '#86B4E6', S: '#2D5489', l: '#F1E9D2',
      F: '#8E6BC9', f: '#BBA0EA', G: '#5E4296' },
    art: {
      acorn: acorn(['....kUUUkkkkkkUUUk....', '....kkkkk....kkkkk....']),
      acornL: acorn(['...kUUUkkkkkkkkUUk....', '...kkkkk..............']),
      acornR: acorn(['....kUUkkkkkkkkUUUk...', '..............kkkkk...']),
      kickL: acorn(['.....kUkkkkkkkkUk.....', '....kUUk......kk......', '....kkkk..............']),
      kickR: acorn(['.....kUkkkkkkkkUk.....', '......kk......kUUk....', '..............kkkk....']),
      // head first in the case: what shows is its underside and two short legs
      diveA: dive(['..kkkk..........kkkk..', '.kUUUUk........kUUUUk.', '..kkUUk........kUUkk..', '....kUUk......kUUk....']),
      diveB: dive(['......kkkk..kkkk......', '.....kUUUUkkUUUUk.....', '......kkUUkkUUkk......', '.......kUUkkUUk.......']),
      box: { rows: [...suitcase.lid, seam, ...suitcase.base], mid: { r: [8, 4], c: [3, 11] } },
      boxAjar: { rows: [...suitcase.lid, seam, seam, seam, seam, seam, ...suitcase.base], eyes: [[3, 6], [8, 6]], eye: 's' },
      boxOpen: { rows: [
        '.kkkkkkkkkkkkk.',
        'kSSSSSSSSSSSSSk',
        'kSlllllllllbSSk',
        'kSlllllllllbSSk',
        'kSlllllllllbSSk',
        'kSbbbbbbbbbbSSk',
        seam, 'k1111111111111k', 'kkkkkkkYkkkkkkk',
        ...suitcase.base,
      ], mid: { r: [10, 3], c: [3, 11] } },
      sofa: { rows: [
        '.....kkkkkkkkkkkkkkkkkkkkkkkkkk.....',
        '....kffffffffffffkfffffffffffffk....',
        '....kfFFFFFFFFFFGkfFFFFFFFFFFFGk....',
        '....kfFFFFFFFFFFGkfFFFFFFFFFFFGk....',
        '....kfFFFFGGFFFFGkfFFFFGGFFFFFGk....',
        '.kkkkkFFFFkkFFFFGkfFFFFkkFFFFFkkkkk.',
        'kfffffkFFFFFFFFFGkfFFFFFFFFFFkfffffk',
        'kfFFFGkFFFFFFFFFGkfFFFFFFFFFFkfFFFGk',
        'kfFFFGkGGGGGGGGGGkGGGGGGGGGGGkfFFFGk',
        'kfFFFGkkkkkkkkkkkkkkkkkkkkkkkkfFFFGk',
        'kfFFFGkffffffffffkfffffffffffkfFFFGk',
        'kfFFFGkFFFFFFFFFGkFFFFFFFFFFFkfFFFGk',
        'kfFFFGkFFFFFFFFFGkFFFFFFFFFFFkfFFFGk',
        'kFFFFGkkkkkkkkkkkkkkkkkkkkkkkkFFFFGk',
        'kGGGGGkGGGGGGGGGGGGGGGGGGGGGGkGGGGGk',
        '.kkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkkk.',
        '...kkk........................kkk...',
      ], mid: { r: [7, 3], c: [12, 24] } },
      sofaS: [
        '...kkkkkkkk...',
        '..kffffffffk..',
        '..kFFFFFFFFk..',
        'kkkFFFFFFFFkkk',
        'kfkkkkkkkkkkfk',
        'kFkFFFFFFFFkFk',
        'kGkGGGGGGGGkGk',
        'kkkkkkkkkkkkkk',
      ],
    },

    async run(s) {
      const cx = s.end - 14, sx = cx - 29, F = s.floor, rim = F - 5;   // the suitcase, the sofa's place left of it, the rim of the open case
      const box = s.sprite('box', { x: cx, shadow: 7 });
      for (;;) {
        await s.next('near');
        await s.play(box, [[{ q: 1 }, 60], [{ f: 'boxAjar', q: 0, y: F - 2 }, 120], [{ y: F }, 0]]);
        if ((await s.next('tap', 'away')).type === 'tap') break;
        await s.wait(260);
        box.set({ f: 'box' });
      }
      s.found();
      // out it comes, twice the size of its luggage
      box.set({ f: 'boxOpen', q: 0, z: 0 });
      const a = s.sprite('acorn', { x: cx, y: F + 9, clip: rim, z: 2, look: [0, 0], mouth: 'smile' });
      await s.play(a, [[{}, 50], [{ y: F - 3 }, 50]]);
      a.set({ clip: undefined, shadow: 8 });
      await s.hop(a, { x: cx - 20, y: F, h: 2, ms: 200 });
      await s.play(a, [[{ look: [1, 1], mouth: '' }, 150], [{ q: 1 }, 80]]);
      // in head first
      a.set({ shadow: 0, up: true, eye: 'none', q: 0, f: 'kickL', x: cx - 9, y: F - 7 });
      await s.wait(60);
      a.set({ up: false, x: cx, y: F, clip: rim });
      for (const [dy, f] of [[0, 'diveA'], [1, 'diveB'], [0, 'diveA'], [1, 'diveB']]) { a.set({ y: F + dy, f }); await s.wait(70); }
      // it is stuck: two tugs, then all at once
      s.fx('sweat', cx + 11, F - 14);
      for (const [dy, q, ms] of [[-3, 1, 120], [0, 0, 70], [-4, 2, 160], [1, 0, 60]]) { a.set({ y: F + dy, f: dy < 0 ? 'diveB' : 'diveA', q: dy < 0 ? -1 : 0 }); box.set({ q }); await s.wait(ms); }
      box.set({ q: 0 });
      a.set({ clip: undefined, f: 'kickR', eye: 'wide', q: 0, mouth: 'o', look: [0, 1], x: cx - 6, y: F - 8 });
      const sofa = s.sprite('sofaS', { x: cx - 2, y: F - 9, z: 1 });
      s.fx('spark', cx, F - 13);
      await s.wait(60);
      a.set({ x: cx - 16, y: F - 9 });
      sofa.set({ f: 'sofa', x: cx - 17, y: F - 9, q: -1 });
      await s.wait(60);
      a.set({ x: cx - 25, y: F - 9, f: 'kickL' });
      sofa.set({ x: sx, y: F, q: 2, shadow: 17 });
      s.fx('dust', sx - 21, F); s.fx('dust', sx + 20, F, { flip: true });
      await s.wait(80);
      // the acorn comes down on the cushions
      sofa.set({ q: 0 });
      a.set({ x: sx, y: F - 9 });
      await s.wait(60);
      a.set({ y: F - 3, f: 'acorn', q: 2, eye: 'tight', mouth: 'flat' });
      sofa.set({ q: 1 });
      await s.wait(100);
      await s.play(a, [[{ y: F - 9, q: -1, eye: 'happy', mouth: 'smile' }, 90], [{ y: F - 5, q: 0 }, 0]]);
      sofa.set({ q: 0 });
      await s.play(a, [[{}, 330], [{ q: 1 }, 90], [{ q: 0 }, 300]]);
      // down again, and one push puts it all back
      const lx = sx - 26;
      await s.hop(a, { x: lx, y: F, h: 4, ms: 150, air: { eye: '', mouth: '', look: [1, 0], q: 0 } });
      a.set({ shadow: 8, lean: 3, eye: 'tight', mouth: 'grit', x: lx + 1 });
      await s.wait(110);
      for (let i = 1; i <= 3; i++) { a.set({ x: lx + 1 + i * 5, f: i % 2 ? 'acornL' : 'acornR' }); sofa.set({ x: sx + i * 5, q: i > 1 ? -1 : 0 }); await s.wait(50); }
      sofa.set({ f: 'sofaS', x: cx, y: F - 6, q: 0, shadow: 0, clip: rim });
      await s.wait(50);
      sofa.set({ y: F + 2 });
      await s.wait(50);
      sofa.remove();
      box.set({ f: 'box', q: 2 });
      a.set({ lean: 0, f: 'acorn', eye: '', mouth: 'flat' });
      await s.wait(90);
      await s.play(box, [[{ q: -1 }, 80], [{ q: 0 }, 60]]);
      // luggage on its head, off behind the window frame
      await s.walk(a, cx - 16, { frames: ['acornL', 'acornR'], step: 4, ms: 45 });
      a.set({ q: 1, x: cx - 4, f: 'acorn' });
      box.set({ x: cx - 4, y: F - 15, z: 3, shadow: 0 });
      await s.wait(80);
      a.set({ q: 0, mouth: 'smile' });
      box.set({ y: F - 16 });
      for (let i = 0; a.x < s.w + 14; i++) {
        a.set({ x: a.x + 4, y: F - (i % 2), f: i % 2 ? 'acornL' : 'acornR' });
        box.set({ x: a.x + (i % 2 ? 1 : 0), y: F - 16 - (i % 2 ? 0 : 1) });
        await s.wait(55);
      }
      s.leave();
    },

    /* reduced motion: the same joke in three stills */
    async still(s) {
      const cx = s.end - 14, box = s.sprite('box', { x: cx, shadow: 7 });
      for (;;) {
        await s.next('near');
        box.set({ f: 'boxAjar' });
        if ((await s.next('tap', 'away')).type === 'tap') break;
        box.set({ f: 'box' });
      }
      s.found();
      box.set({ f: 'boxOpen' });
      s.sprite('sofa', { x: cx - 29, shadow: 17 });
      s.sprite('acorn', { x: cx - 29, y: s.floor - 5, z: 1, eye: 'happy', mouth: 'smile' });
      s.leave();
    },
  });
})();
