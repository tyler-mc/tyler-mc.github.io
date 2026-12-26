/**
 * Moving diagrams on the case studies. A figure with data-play="<scene>" plays once when about half of it is on screen, for 2 to 4 s,
 * and ends on the drawing exactly as it is in the page: the motion is laid over the SVG with element.animate() and a few temporary
 * shapes, and all of it is removed at the end. Moving the mouse onto it again, or a tap, replays it.
 * Without JavaScript, with reduced motion and in print the page's own drawing is what shows.
 *
 * Used by the pages themselves and by the desktop's project windows (loadRw in os.js), which rename ids: shapes are found by class
 * (mv-*), never by id. Positions are read from the drawing, so one scene serves the wide and the narrow version.
 */
(() => {
  if (window.DIAGRAMS) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const live = new Set();

  /* ---------- easing and small geometry ---------- */
  const E = {
    line: k => k,
    in: k => k * k,
    out: k => 1 - (1 - k) * (1 - k),
    io: k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k),
    grope: k => k - Math.sin(k * Math.PI * 6) * .042,   // slows, hurries, slows again
  };
  const mix = (a, b, k) => a + (b - a) * k;
  const num = (el, name) => parseFloat(el.getAttribute(name));
  const mid = el => { const b = el.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const move = (x, y) => `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
  const about = ([x, y], s, r = 0) => `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg) translate(${-x}px, ${-y}px)`;

  /* ---------- a run: keyframe tracks (one per element and property, times in seconds) and temporary shapes ---------- */
  class Run {
    constructor(dur) { this.dur = dur; this.tracks = new Map(); this.temps = []; this.anims = []; }
    /* keys: [time, value, easing of the stretch that follows] */
    track(el, prop, keys) {
      if (!this.tracks.has(el)) this.tracks.set(el, {});
      const t = this.tracks.get(el);
      (t[prop] = t[prop] || []).push(...keys);
    }
    /* values worked out along the way: f(0..1), about 40 a second */
    sweep(el, prop, t0, t1, f, ease = 'line', hold = false) {
      const n = Math.max(2, Math.ceil((t1 - t0) * 40)), keys = [];
      for (let i = 0; i <= n; i++) keys.push([mix(t0, t1, i / n), f(E[ease](i / n)), hold ? 'steps(1, end)' : 'linear']);
      this.track(el, prop, keys);
    }
    temp(el, before) {
      [el, ...el.querySelectorAll('*')].forEach(e => [...e.classList].forEach(c => c.startsWith('mv-') && e.classList.remove(c)));   // never found again as the drawing's own shape
      before.parentNode.insertBefore(el, before);
      this.temps.push(el);
      return el;
    }
    copy(el) { const c = el.cloneNode(true); return this.temp(c, el.nextSibling || el); }
    make(tag, attrs, before) { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); return this.temp(el, before); }

    /* gone from the first moment until time t (a shape the scene brings in) */
    until(els, t, fade = .1, out = .16) {
      [].concat(els).forEach(el => { const o = +getComputedStyle(el).opacity; this.track(el, 'opacity', [[0, o], [out, 0], [t, 0], [t + fade, o]]); });
    }
    /* a shape that exists only between t0 and t1 */
    during(el, t0, t1, fade = .08) { this.track(el, 'opacity', [[0, 0], [t0, 0], [t0 + .01, 1], [t1, 1], [t1 + fade, 0]]); return el; }
    pop(el, t, from = 1.7, at = mid(el), len = .18) { this.track(el, 'transform', [[t, about(at, from), 'cubic-bezier(.2, .8, .3, 1)'], [t + len, about(at, 1)]]); }

    /* a line draws itself from its start; dashes and arrowhead are kept. faint: what shows of it before that */
    draw(path, t0, t1, { ease = 'line', faint = 0, out = .16, head = true } = {}) {
      const L = path.getTotalLength(), cs = getComputedStyle(path), o = +cs.opacity, pen = this.copy(path);
      const dash = cs.strokeDasharray === 'none' ? null : cs.strokeDasharray.split(/[\s,]+/).map(parseFloat);
      const upTo = len => {
        if (!dash) return `${len.toFixed(2)}px ${(L + 9).toFixed(2)}px`;
        const list = [];
        for (let at = 0, i = 0; at < len; at += dash[i++ % dash.length]) list.push(Math.min(dash[i % dash.length], len - at));
        if (!list.length) list.push(0);
        if (list.length % 2 === 0) list.pop();
        return list.map(v => v.toFixed(2) + 'px').join(' ') + ` ${(L + 9).toFixed(2)}px`;
      };
      this.track(path, 'opacity', [[0, o], [out, faint * o], [t1 - .001, faint * o], [t1, o]]);
      this.track(pen, 'opacity', [[0, 0], [t0, 0], [t0 + .02, o], [t1, o], [t1 + .001, 0]]);
      this.sweep(pen, 'strokeDasharray', t0, t1, k => upTo(k * L), ease, !!dash);
      const id = (path.getAttribute('marker-end') || '').match(/#([^")]+)/);
      pen.removeAttribute('marker-end');
      if (!id || !head) return;
      // the arrowhead rides the tip of the line and lands on the drawn one
      const m = path.ownerSVGElement.querySelector(`[id="${id[1]}"]`), tip = document.createElementNS(NS, 'g');
      [...m.children].forEach(c => tip.appendChild(c.cloneNode(true)));
      this.temp(tip, pen.nextSibling || pen);
      const s = num(m, 'markerWidth') / m.viewBox.baseVal.width, rx = num(m, 'refX'), ry = num(m, 'refY');
      this.track(tip, 'opacity', [[0, 0], [t0, 0], [t0 + .02, o], [t1, o], [t1 + .001, 0]]);
      let turn = null;
      this.sweep(tip, 'transform', t0, t1, k => {
        const p = path.getPointAtLength(k * L), a = path.getPointAtLength(Math.max(0, k * L - 1)), b = path.getPointAtLength(Math.min(L, Math.max(1, k * L)));
        let deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        if (turn !== null) deg += Math.round((turn - deg) / 360) * 360;
        turn = deg;
        return `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px) rotate(${deg.toFixed(2)}deg) scale(${s}) translate(${-rx}px, ${-ry}px)`;
      }, ease);
    }
    /* el (drawn at home) travels a path; via: it starts from home and joins the path's start */
    ride(el, path, t0, t1, { ease = 'line', home = mid(el), via = false, back = 0 } = {}) {
      const L = path.getTotalLength() - back, p0 = path.getPointAtLength(0), lead = via ? Math.hypot(p0.x - home[0], p0.y - home[1]) : 0;
      this.sweep(el, 'transform', t0, t1, k => {
        const d = k * (L + lead);
        if (d < lead) return move((p0.x - home[0]) * d / lead, (p0.y - home[1]) * d / lead);
        const p = path.getPointAtLength(d - lead);
        return move(p.x - home[0], p.y - home[1]);
      }, ease);
    }

    start() {
      const D = this.dur;
      this.tracks.forEach((props, el) => {
        // a shape that is cleared away first stays as drawn until it is gone, whatever it does later
        const gone = props.opacity && props.opacity[0][1] > 0 && props.opacity.find(k => k[1] === 0 && k[0] < .2);
        for (const prop in props) {
          const keys = props[prop].map((k, i) => [k, i]).sort((a, b) => a[0][0] - b[0][0] || a[1] - b[1]).map(k => k[0]);
          if (gone && prop === 'transform' && keys[0][0] > gone[0]) keys.unshift([0, 'none'], [gone[0], 'none'], [gone[0] + .001, keys[0][1]]);
          if (keys[0][0] > 0) keys.unshift([0, keys[0][1]]);
          if (keys[keys.length - 1][0] < D) keys.push([D, keys[keys.length - 1][1]]);
          this.anims.push(el.animate(keys.map(([t, v, ease]) => ({ offset: Math.min(1, Math.max(0, t / D)), [prop]: v, easing: ease || 'linear' })), { duration: D * 1000 }));
        }
      });
      live.add(this);
      return Promise.all(this.anims.map(a => a.finished)).then(() => this.stop(), () => {});
    }
    stop() {
      live.delete(this);
      this.anims.forEach(a => a.cancel());
      this.temps.forEach(el => el.remove());
      this.anims = [];
      this.temps = [];
    }
  }

  /* ---------- the scenes. q and qa look inside one drawing; t is when the scene starts ---------- */
  const looks = svg => [s => svg.querySelector(s), s => [...svg.querySelectorAll(s)]];

  /* Bully: the token goes to another enemy, and only the one who holds it goes red, steps in and strikes. The rest hold their line. */
  function bully(r, svg) {
    const [q, qa] = looks(svg);
    const you = qa('.mv-you'), C = [num(you[0], 'cx'), num(you[0], 'cy')];
    const lead = qa('.mv-lead'), foes = qa('.mv-foe'), lines = qa('.mv-line'), ticks = qa('.mv-tick'), arrow = q('.mv-strike'), token = qa('.mv-token');
    const at = el => { const x = num(el, 'cx') - C[0], y = num(el, 'cy') - C[1]; return { r: Math.hypot(x, y), a: Math.atan2(y, x) }; };
    const L = at(lead[0]), NEAR = L.r, HIT = 35, REST = at(foes[0]).r;
    const RED = getComputedStyle(lead[0]).fill, WHITE = getComputedStyle(foes[0]).fill;
    const spin = a => `rotate(${((a - at(foes[0]).a) * 180 / Math.PI).toFixed(3)} ${C[0]} ${C[1]})`;
    // the leader without the token stands like the others: further out, white, behind a dashed line of his own
    const hold = [lines[0], ticks[0]].map(el => { const c = r.temp(el.cloneNode(true), lead[0]); c.setAttribute('transform', spin(L.a)); return c; });
    const cast = [{ els: lead, body: lead[0], ...L, stop: hold, arrow, leads: true }].concat([1, 2].map(i => {
      const c = r.temp(arrow.cloneNode(true), foes[i]), p = at(foes[i]);
      c.setAttribute('transform', `rotate(${((p.a - L.a) * 180 / Math.PI).toFixed(3)} ${C[0]} ${C[1]})`);
      return { els: [foes[i]], body: foes[i], ...p, stop: [lines[i], ticks[i]], arrow: c };
    }));
    const T = mid(token[0]), off = [T[0] - C[0] - Math.cos(L.a) * L.r, T[1] - C[1] - Math.sin(L.a) * L.r];
    const spot = (w, d) => [C[0] + Math.cos(w.a) * d + off[0], C[1] + Math.sin(w.a) * d + off[1]];
    const carry = (t, p, s = 1, ease) => token.forEach(el => r.track(el, 'transform', [[t, `translate(${(p[0] - T[0]).toFixed(2)}px, ${(p[1] - T[1]).toFixed(2)}px)` + (el === token[0] ? ` translate(${T[0]}px, ${T[1]}px) scale(${s}) translate(${-T[0]}px, ${-T[1]}px)` : ''), ease]]));
    const step = (w, t, d, ease) => w.els.forEach(el => r.track(el, 'transform', [[t, move(Math.cos(w.a) * (d - w.r), Math.sin(w.a) * (d - w.r)), ease]]));
    const strike = (w, t) => {   // from the near spot: in, contact, back
      step(w, t, NEAR, 'cubic-bezier(.6, 0, .9, .5)'); step(w, t + .17, HIT); step(w, t + .22, HIT, 'ease-out'); step(w, t + .42, NEAR);
      carry(t, spot(w, NEAR), 1, 'cubic-bezier(.6, 0, .9, .5)'); carry(t + .17, spot(w, HIT)); carry(t + .22, spot(w, HIT), 1, 'ease-out'); carry(t + .42, spot(w, NEAR));
      const kick = move(-Math.cos(w.a) * 4, -Math.sin(w.a) * 4);
      you.forEach(el => r.track(el, 'transform', [[t + .16, move(0, 0)], [t + .19, kick], [t + .24, kick, 'ease-out'], [t + .4, move(0, 0)]]));
    };
    const take = (w, t) => {     // the token arrives: red, his line opens, he steps in
      r.track(w.body, 'fill', [[t - .02, WHITE], [t + .06, RED]]);
      w.stop.forEach(el => r.track(el, 'opacity', [[t - .02, 1], [t + .08, 0]]));
      r.track(w.arrow, 'opacity', [[t + .1, 0], [t + .2, 1]]);
      step(w, t + .04, REST, 'ease-out'); step(w, t + .24, NEAR);
      carry(t, spot(w, REST)); carry(t + .04, spot(w, REST), 1, 'ease-out'); carry(t + .24, spot(w, NEAR));
    };
    const drop = (w, t) => {     // the token leaves: white, he goes back behind his line
      r.track(w.body, 'fill', [[t, RED], [t + .1, WHITE]]);
      r.track(w.arrow, 'opacity', [[t, 1], [t + .08, 0]]);
      step(w, t, NEAR, 'ease-out'); step(w, t + .28, REST);
      w.stop.forEach(el => r.track(el, 'opacity', [[t + .16, 0], [t + .28, 1]]));
    };
    const pass = (a, b, t0, t1) => {   // round the outside, never over the player; the label waits for the next holder
      r.track(token[1], 'opacity', [[t0, 1], [t0 + .06, 0], [t1 - .02, 0], [t1 + .06, 1]]);
      const p = spot(a, NEAR), z = spot(b, REST), pol = v => [Math.hypot(v[0] - C[0], v[1] - C[1]), Math.atan2(v[1] - C[1], v[0] - C[0])];
      const [r0, a0] = pol(p), [r1, a1] = pol(z), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), n = Math.ceil((t1 - t0) * 40);
      for (let i = 0; i <= n; i++) {
        const k = i / n, e = E.io(k), rad = mix(r0, r1, e) + Math.sin(Math.PI * k) * 24, ang = a0 + da * e;
        carry(mix(t0, t1, k), [C[0] + Math.cos(ang) * rad, C[1] + Math.sin(ang) * rad], 1 + Math.sin(Math.PI * k) * .35);
      }
    };
    const [A, B, D] = cast;
    hold.forEach(el => r.track(el, 'opacity', [[0, 0]]));
    [B, D].forEach(w => { r.track(w.arrow, 'opacity', [[0, 0]]); r.track(w.body, 'fill', [[0, WHITE]]); });
    strike(A, .25);
    drop(A, .8); pass(A, B, .8, 1.15); take(B, 1.15); strike(B, 1.45);
    drop(B, 1.95); pass(B, D, 1.95, 2.3); take(D, 2.3); strike(D, 2.6);
    drop(D, 3.1); pass(D, A, 3.1, 3.6); take(A, 3.6);
  }

  /* Tactical Strike: each base type runs its own line, one row after another. An enemy that has left shows as a dashed outline,
     the way the drawing already shows it for cover to cover. */
  function enemies(r, svg) {
    const [q] = looks(svg);
    const parts = name => { const g = q(name); return { g, foe: g.querySelector('rect.red-fill'), way: g.querySelector('.red[marker-end]'), you: [...g.querySelectorAll('circle')].pop() }; };
    const outline = foe => { const o = r.temp(foe.cloneNode(true), foe); o.setAttribute('class', 'red'); o.setAttribute('style', 'stroke-width:1.5;stroke-dasharray:3 2'); return o; };
    const HOME = 3.55;
    const run = (name, t0, t1, ease) => {
      const p = parts(name), box = outline(p.foe), end = p.way.getPointAtLength(p.way.getTotalLength()), y = mid(p.you), d = Math.hypot(y[0] - end.x, y[1] - end.y) || 1;
      r.draw(p.way, t0, t1, { ease, faint: .22, head: false });
      r.ride(p.foe, p.way, t0, t1, { ease, via: true });
      r.track(box, 'opacity', [[0, 0], [t0, 0], [t0 + .12, 1], [HOME + .1, 1], [HOME + .3, 0]]);
      const kick = move((y[0] - end.x) / d * 4, (y[1] - end.y) / d * 4);
      r.track(p.you, 'transform', [[t1, move(0, 0)], [t1 + .03, kick], [t1 + .08, kick, 'ease-out'], [t1 + .24, move(0, 0)]]);
      // the row goes back to the drawing: he fades at the end of his line and is home again
      r.track(p.foe, 'opacity', [[0, 1], [HOME - .1, 1], [HOME + .05, 0], [HOME + .12, 0], [HOME + .3, 1]]);
      r.track(p.foe, 'transform', [[HOME + .06, move(end.x - mid(p.foe)[0], end.y - mid(p.foe)[1])], [HOME + .061, move(0, 0)]]);
    };
    run('.mv-charge', .3, .85, 'in');
    run('.mv-hide', 1.15, 1.7, 'io');   // waits behind the cover all the time the first one charges

    const c = parts('.mv-cover'), first = c.g.querySelector('rect.red'), range = c.g.querySelector('.ink-thin'), away = mid(first).map((v, i) => v - mid(c.foe)[i]);
    r.track(c.foe, 'opacity', [[0, 1], [.14, 0], [.16, 0], [.3, 1]]);
    r.track(c.foe, 'transform', [[.14, move(0, 0)], [.15, move(...away)], [1.95, move(...away)]]);
    const hop = 26, n = 14;
    for (let i = 1; i <= n; i++) { const k = E.io(i / n); r.track(c.foe, 'transform', [[1.95 + .5 * i / n, move(away[0] * (1 - k), away[1] * (1 - k) - Math.sin(Math.PI * k) * hop)]]); }
    r.draw(c.way, 1.95, 2.45, { ease: 'io', faint: .22, head: false });
    r.draw(range, 2.45, 2.75);

    run('.mv-flank', 2.55, 3.3, 'io');
  }

  /* Deflector: the bullet comes in, the swing meets it, it goes back. */
  const bullet = (r, svg, t0, t1, ease, size) => {
    const [q] = looks(svg), b = q('.mv-bullet'), way = q('.mv-trail'), home = mid(b), p0 = way.getPointAtLength(0);
    r.draw(way, t0, t1, { ease });
    r.until(b, t0, .02);
    r.sweep(b, 'transform', t0, t1, k => `${move((p0.x - home[0]) * (1 - k), (p0.y - home[1]) * (1 - k))} ${about(home, mix(size, 1, k))}`, ease);
  };
  const burst = (r, els, t, c) => { r.until(els, t, .04); els.forEach(el => r.pop(el, t, .35, c, .2)); };
  const deflect = [
    (r, svg, t) => {
      const [, qa] = looks(svg), s = qa('.mv-spark'), w = s[0].ownerSVGElement.querySelector('.mv-trail').getPointAtLength(0);
      burst(r, s, t + .1, [w.x + 2, w.y - 2]);
      bullet(r, svg, t + .14, t + .85, 'in', .25);
    },
    (r, svg, t) => {
      const [q, qa] = looks(svg);
      bullet(r, svg, t, t + .42, 'in', .3);
      qa('.mv-swing').forEach(el => r.draw(el, t + .2, t + .52, { ease: 'out' }));
      r.until(q('.mv-swing-tip'), t + .5, .04);
      burst(r, qa('.mv-spark'), t + .42, mid(q('.mv-bullet')));
    },
    (r, svg, t) => bullet(r, svg, t + .05, t + .75, 'out', 2.25),
  ];

  /* Drum Gun: each act draws its own sound wave, and the wave changes as the hand moves. */
  const gunAt = (x, y, a) => `translate(${x}px, ${y}px) rotate(${a}deg)`;
  const pose = g => g.getAttribute('transform').match(/-?[\d.]+/g).map(Number);
  const kick = (r, g, t) => { const p = pose(g), a = p[2] * Math.PI / 180, on = gunAt(...p), off = gunAt(p[0] + Math.cos(a) * 8, p[1] + Math.sin(a) * 8, p[2] - 5); r.track(g, 'transform', [[t, on], [t + .05, off, 'ease-out'], [t + .25, on]]); };
  const drum = [
    (r, svg, t) => {
      const [q, qa] = looks(svg), g = q('.mv-gun'), p = pose(g);
      kick(r, g, t + .15);
      burst(r, qa('.mv-spark'), t + .15, [p[0], p[1]]);
      r.draw(q('.mv-shot'), t + .15, t + .27);
      r.draw(q('.mv-wave'), t + .22, t + .8, { ease: 'out' });
    },
    (r, svg, t) => {
      const [q, qa] = looks(svg);
      burst(r, qa('.mv-spark'), t + .1, [150, 78]);
      r.draw(q('.mv-wave'), t + .15, t + .7, { ease: 'out' });
    },
    (r, svg, t) => {
      const [q] = looks(svg), g = q('.mv-gun'), [x, y, a] = pose(g);
      const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), hold = [x + 34 * c - 12 * s, y + 34 * s + 12 * c];   // the trigger
      r.sweep(g, 'transform', t + .05, t + .65, k => `${about(hold, 1, -360 * (1 - k))} ${gunAt(x, y, a)}`, 'io');   // one turn, with the arrow
      r.draw(q('.mv-turn'), t + .05, t + .65, { ease: 'io' });
      r.until(q('.mv-turn-tip'), t + .63, .03);
      r.draw(q('.mv-wave'), t + .35, t + .85);
    },
    (r, svg, t) => {
      const [q, qa] = looks(svg), guns = qa('.mv-gun'), P = guns.map(pose), waves = qa('.mv-wave'), hand = guns[2], beat = .4;
      r.until(guns[0], t + .3, .08); r.until(guns[1], t + .3 + beat, .08);
      waves.forEach((w, i) => r.draw(w, t + .12 + beat * i, t + .4 + beat * i, { ease: 'out' }));
      const go = (i, time) => r.track(hand, 'transform', [[time, gunAt(...P[i]), 'ease-in-out']]);
      r.track(hand, 'transform', [[0, gunAt(...P[2])]]);
      r.track(hand, 'opacity', [[0, 1], [.12, 1]]);
      const shot = (i, time) => { const [x, y, a] = P[i], b = a * Math.PI / 180; go(i, time); r.track(hand, 'transform', [[time + .04, gunAt(x + Math.cos(b) * 8, y + Math.sin(b) * 8, a - 5), 'ease-out']]); go(i, time + .16); };
      go(2, Math.max(0, t - .25)); go(0, t + .05);
      shot(0, t + .1); shot(1, t + .1 + beat); shot(2, t + .1 + beat * 2);
      r.draw(q('.mv-sweep'), t + .26, t + .1 + beat * 2, {});
      r.until(q('.mv-sweep-tip'), t + .08 + beat * 2, .04);
    },
  ];

  /* Petra's Planet, before: everyone loads in somewhere else and wanders off alone. */
  function apart(r, svg, t) {
    const [q] = looks(svg), rings = [...q('.mv-loads').children], dots = [...q('.mv-dots').children], ways = [...q('.mv-trails').children];
    [3, 0, 5, 1, 4, 2].forEach((i, n) => {
      const at = t + .2 + n * .1, c = [num(rings[i], 'cx'), num(rings[i], 'cy')];
      r.until(rings[i], at, .05); r.pop(rings[i], at, 2.4, c, .22);
      r.track(dots[i], 'opacity', [[0, 1], [.14, 0], [at + .08, 0], [at + .12, 1], [t + 1.72, 1], [t + 1.84, 0], [t + 1.86, 0], [t + 2, 1]]);
      const L = ways[i].getPointAtLength(ways[i].getTotalLength());
      r.draw(ways[i], at + .25, at + 1);
      r.ride(dots[i], ways[i], at + .25, at + 1, { home: c });
      r.track(dots[i], 'transform', [[t + 1.845, move(L.x - c[0], L.y - c[1])], [t + 1.85, move(0, 0)]]);
    });
  }
  /* after: all of them load into the hub, then leave in groups. */
  function together(r, svg, t) {
    const [q] = looks(svg), hub = q('.mv-hub'), H = [num(hub, 'cx'), num(hub, 'cy')], dots = [...q('.mv-crowd').children], ways = [...q('.mv-routes').children];
    const xy = d => [num(d, 'cx'), num(d, 'cy')], off = d => Math.hypot(xy(d)[0] - H[0], xy(d)[1] - H[1]);
    const goers = dots.filter(d => off(d) > 27), stay = dots.filter(d => off(d) <= 27);
    const order = [];
    for (let i = 0; i < 8; i++) order.push(stay[i], goers[(i * 3) % 8]);
    const LEAVE = t + 1.05;
    order.forEach((d, i) => {
      const at = t + .1 + i * .045, c = xy(d);
      r.until(d, at, .03);
      if (stay.includes(d)) { r.pop(d, at, 2.6, c, .16); return; }
      // he waits in the hub on the side his group will leave by
      const n = goers.indexOf(d), mate = goers[n ^ 1], m = [(c[0] + xy(mate)[0]) / 2 - H[0], (c[1] + xy(mate)[1]) / 2 - H[1]], a = Math.atan2(m[1], m[0]);
      const side = Math.sign((c[0] - H[0]) * -m[1] + (c[1] - H[1]) * m[0]) * 4.6, s = [H[0] + Math.cos(a) * 20 - Math.sin(a) * side - c[0], H[1] + Math.sin(a) * 20 + Math.cos(a) * side - c[1]];
      r.track(d, 'transform', [[at, `${move(...s)} ${about(c, 2.6)}`, 'ease-out'], [at + .16, `${move(...s)} ${about(c, 1)}`], [LEAVE, `${move(...s)} ${about(c, 1)}`, 'ease-in-out'], [LEAVE + .6, `${move(0, 0)} ${about(c, 1)}`]]);
    });
    r.track(hub, 'transform', [[t + .05, about(H, 1)], [t + .15, about(H, 1.12), 'ease-out'], [t + .5, about(H, 1)]]);
    ways.forEach(w => r.draw(w, LEAVE + .05, LEAVE + .65, { ease: 'io' }));
  }

  /* Horizon Worlds: time runs along the arrow; the cycles fill side by side and each one ends in a decision. */
  function cycles(r, svg) {
    const [q, qa] = looks(svg), axis = q('.mv-time').getBBox(), x0 = axis.x, x1 = axis.x + axis.width, y1 = axis.y, bars = qa('.mv-bar'), T0 = .25, T1 = 3.4;
    const when = x => mix(T0, T1, (x - x0) / (x1 - x0)), top = Math.min(...bars.map(b => b.getBBox().y)) - 8;
    const id = 'mv-now-' + (cycles.n = (cycles.n || 0) + 1), wide = x1 - x0 + 20;
    const clip = r.make('clipPath', { id }, svg.firstChild), pane = document.createElementNS(NS, 'rect');
    for (const [k, v] of Object.entries({ x: x0 - 10, y: 0, width: wide, height: y1 + 20 })) pane.setAttribute(k, v);
    clip.appendChild(pane);
    r.track(pane, 'transform', [[0, move(-wide + 10, 0)], [T0, move(-wide + 10, 0)], [T1, move(10 - wide + (x1 - x0), 0)]]);
    bars.forEach(b => {
      const c = r.copy(b), solid = b.classList.contains('paper');
      c.setAttribute('clip-path', `url(#${id})`);
      r.track(b, 'opacity', [[0, 1], [.16, solid ? .16 : 0], [T1, solid ? .16 : 0], [T1 + .001, 1]]);
      r.track(c, 'opacity', [[0, 0], [.16, 1], [T1, 1], [T1 + .001, 0]]);
    });
    const now = r.make('path', { class: 'red', d: `M${x0} ${top}V${y1}`, style: 'stroke-width:1.5' }, q('.mv-call'));
    r.track(now, 'transform', [[T0, move(0, 0)], [T1, move(x1 - x0, 0)]]);
    r.track(now, 'opacity', [[0, 0], [T0 - .08, 0], [T0, 1], [T1, 1], [T1 + .15, 0]]);
    qa('.mv-call').forEach((d, i) => {
      const t = when(mid(d)[0]);
      r.until(d, t, .03);
      r.track(d, 'transform', [[t, `${move(0, -20)} ${about(mid(d), 1.5)}`, 'cubic-bezier(.5, 0, .9, .6)'], [t + .14, `${move(0, 0)} ${about(mid(d), 1)}`]]);
      qa('.mv-v' + i).forEach(el => r.until(el, t + .16, .06));
    });
  }

  /* Fireteam Bravo 3: before, an even run with a word from the operator at every step. Then the track breaks and the way on is found. */
  function tracks(r, svg) {
    const [q, qa] = looks(svg), drops = qa('.mv-drop'), old = q('.mv-old'), fresh = q('.mv-new'), loose = q('.mv-loose'), O0 = .2, O1 = 1.5;
    const span = old.getTotalLength(), a = old.getPointAtLength(0), pace = span / (O1 - O0);
    const team = before => r.make('circle', { class: 'ink-fill', cx: 0, cy: 0, r: 7, style: 'stroke:var(--bg-primary);stroke-width:2' }, before);
    const one = r.during(team(drops[0]), O0, O1 + .1);
    svg.insertBefore(one, qa('.mv-node').pop().nextSibling);
    r.ride(one, old, O0, O1, { home: [0, 0] });
    qa('.mv-node').forEach((n, i) => {
      const c = [num(n, 'cx'), num(n, 'cy')], t = O0 + Math.hypot(c[0] - a.x, c[1] - a.y) / pace;
      r.draw(drops[i], Math.max(.17, t - .16), Math.max(.2, t - .02));
      r.track(n, 'transform', [[t - .02, about(c, 1)], [t + .04, about(c, 1.28), 'ease-out'], [t + .24, about(c, 1)]]);
    });
    const N0 = 1.75, N1 = N0 + fresh.getTotalLength() / pace, BREAK = N1 + .4, END = 3.75;
    const two = r.during(team(loose), N0, END, .12);
    svg.insertBefore(two, loose.nextSibling);
    r.ride(two, fresh, N0, N1, { home: [0, 0] });
    const stop = fresh.getPointAtLength(fresh.getTotalLength()), dir = Math.abs(stop.x - fresh.getPointAtLength(0).x) > 1 ? [1, 0] : [0, 1], p = loose.getPointAtLength(0);
    [-7, 0, -4, 0].forEach((d, i) => r.track(two, 'transform', [[N1 + .05 + i * .06, move(stop.x + dir[0] * d, stop.y + dir[1] * d)]]));
    r.track(two, 'transform', [[BREAK - .02, move(stop.x, stop.y)]]);
    r.sweep(two, 'transform', BREAK, BREAK + .12, k => move(mix(stop.x, p.x, k), mix(stop.y, p.y, k)));
    r.ride(two, loose, BREAK + .13, END, { ease: 'grope', home: [0, 0] });
    r.draw(loose, BREAK + .13, END, { ease: 'grope', head: false });
    r.until(qa('.mv-break'), N1 - .01, .02);
    qa('.mv-break').forEach((b, i) => r.track(b, 'transform', [[N1, about(mid(b), 1.7)], [N1 + .07, about(mid(b), 1)], [N1 + .1, move(0, 0) + ' ' + about(mid(b), 1, i ? 12 : -12)], [N1 + .16, move(0, 0) + ' ' + about(mid(b), 1, i ? -7 : 7)], [N1 + .24, about(mid(b), 1)]]));
    r.until(qa('.mv-wrong'), N1 + .02, .04);
  }

  /* Journey to Foundation, the problem: talk keeps arriving while you do nothing, then a menu. */
  function waiting(r, svg, t) {
    const [q, qa] = looks(svg);
    qa('.mv-talk').forEach((p, i) => r.draw(p, t + .1 + i * .36, t + .38 + i * .36));
    r.draw(q('.mv-wait'), t + .2, t + 1.5);
    qa('.mv-menu').forEach(el => r.until(el, t + 1.58, .05));
    r.draw(q('.mv-pick'), t + 1.75, t + 2, { ease: 'out' });
  }
  /* the intent: one look from the NPC, you come alive and answer, and it goes on between the two of you. */
  function acting(r, svg, t) {
    const [q, qa] = looks(svg), see = q('.mv-see'), reply = q('.mv-reply'), you = q('.mv-alive');
    r.draw(see, t + .1, t + .4);
    r.track(you, 'opacity', [[0, 1], [.16, .15], [t + .4, .15], [t + .48, 1]]);
    r.draw(reply, t + .55, t + .8, { ease: 'out' });
    r.until(qa('.mv-reply-text'), t + .55, .08);
    const beat = (path, t0, cls) => {
      const L = path.getTotalLength(), d = r.during(r.make('circle', { class: cls, cx: 0, cy: 0, r: 5 }, path.nextSibling || path), t0, t0 + .24, .05);
      r.sweep(d, 'transform', t0, t0 + .24, k => { const p = path.getPointAtLength(k * L); return move(p.x, p.y); }, 'io');
    };
    beat(see, t + .95, 'ink-fill'); beat(reply, t + 1.22, 'red-fill'); beat(see, t + 1.49, 'ink-fill'); beat(reply, t + 1.76, 'red-fill');
  }

  /* FORM: the surreal world alone tips the beam, each layer of mechanics tips it back, and it is brought to rest level. */
  function balance(r, svg) {
    const [q, qa] = looks(svg), beam = q('.mv-beam').getBBox(), P = [beam.x + beam.width / 2, beam.y + beam.height], stack = q('.mv-stack'), layers = [...stack.children];
    const T = .65, GAP = 1.15 / (layers.length - 1), last = T + GAP * (layers.length - 1), N = layers.length;
    // the beam's angle over time: minus is down on the left
    const tilt = [[0, 0], [.18, 0], [.45, -5.4], [.6, -5]];
    layers.forEach((l, i) => { const a = -5 + 7.4 * (i + 1) / N; tilt.push([T + GAP * i, tilt[tilt.length - 1][1]], [T + GAP * i + .1, a + .7], [T + GAP * i + .2, a]); });
    tilt.push([last + .4, 2.4], [last + .7, -2.2], [last + .98, 1.3], [last + 1.22, -.7], [last + 1.42, .3], [last + 1.6, 0]);
    const turn = a => about(P, 1, a);
    qa('.mv-world, .mv-beam, .mv-stack').forEach(el => r.track(el, 'transform', tilt.map(([t, a]) => [t, turn(a), 'ease-in-out'])));
    const vial = q('.mv-vial').getBBox(), room = vial.width / 2 - vial.height / 2 - 1;
    r.track(q('.mv-bubble'), 'transform', tilt.map(([t, a]) => [t, `${turn(a)} ${move(Math.max(-room, Math.min(room, -a * room / 4)), 0)}`, 'ease-in-out']));
    layers.forEach((l, i) => {
      const t = T + GAP * i;
      r.track(l, 'opacity', [[0, 1], [.16, 0], [t - .16, 0], [t - .1, 1]]);
      r.track(l, 'transform', [[t - .16, move(0, -34), 'cubic-bezier(.5, 0, .9, .6)'], [t, move(0, 0)]]);
    });
  }

  /* ---------- which scene plays where. A part is a stretch of the drawing (from, to: 0..1 of its height) that waits for its own turn
     on screen: stacked before-and-after drawings on a phone are two of them. ---------- */
  const whole = (dur, run) => [{ dur, run }];
  const SCENES = {
    bully: () => whole(3.95, bully),
    enemies: () => whole(3.95, enemies),
    hub: narrow => narrow ? [{ to: .48, dur: 2.1, run: (r, s) => apart(r, s, 0) }, { from: .48, dur: 2, run: (r, s) => { r.draw(s.querySelector('.mv-next'), .05, .2); together(r, s, .15); } }]
      : whole(4, (r, s) => { apart(r, s, 0); r.draw(s.querySelector('.mv-next'), 1.8, 2); together(r, s, 2.05); }),
    cycles: () => whole(3.9, cycles),
    tracks: () => whole(3.95, tracks),
    drama: narrow => narrow ? [{ to: .5, dur: 2.2, run: (r, s) => waiting(r, s, .1) }, { from: .52, dur: 2.3, run: (r, s) => acting(r, s, .1) }]
      : whole(4, (r, s) => { waiting(r, s, 0); acting(r, s, 1.92); }),
    balance: () => whole(3.6, balance),
  };
  // storyboards: the frames light up in turn when they stand side by side, and play one by one when they are stacked
  const BOARDS = { deflector: { acts: deflect, at: [.2, 1.15, 1.95], end: [1.15, 1.95, 3] , dur: 3.1 }, drumgun: { acts: drum, at: [.2, 1.05, 1.8, 2.7], end: [1.05, 1.8, 2.7, 3.9], dur: 4 } };
  function board(host, b) {
    const svgs = [...host.querySelectorAll('svg')], rects = svgs.map(s => s.getBoundingClientRect());
    if (rects[0].top !== rects[1].top) return svgs.map((s, i) => ({ el: s, dur: b.end[i] - b.at[i] + .35, run: r => b.acts[i](r, s, .2) }));
    return [{ el: host, dur: b.dur, run: r => svgs.forEach((s, i) => {
      b.acts[i](r, s, b.at[i]);
      r.track(s, 'opacity', i ? [[0, 1], [.16, .4], [b.at[i] - .12, .4], [b.at[i], 1]] : [[0, 1]]);
    }) }];
  }

  function mount(root, scroller) {
    root.querySelectorAll('[data-play]').forEach(host => {
      const name = host.dataset.play;
      if (host._played || !(SCENES[name] || BOARDS[name]) || !host.animate) return;
      const played = host._played = {}, runs = {};
      const parts = () => {
        if (BOARDS[name]) return board(host, BOARDS[name]);
        const svg = [...host.querySelectorAll('svg')].find(s => s.getClientRects().length);
        return svg ? SCENES[name](svg.classList.contains('dg__narrow')).map(p => ({ el: svg, ...p })) : [];
      };
      const where = p => { const b = p.el.getBoundingClientRect(); return { top: b.top + b.height * (p.from || 0), bottom: b.top + b.height * (p.to || 1), size: b.height * ((p.to || 1) - (p.from || 0)) }; };
      const view = () => { const v = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: innerHeight }; return { top: Math.max(0, v.top), bottom: Math.min(innerHeight, v.bottom) }; };
      const seen = p => { const b = where(p), v = view(), h = Math.min(b.bottom, v.bottom) - Math.max(b.top, v.top); return b.size > 0 && (h >= b.size * .5 || h >= (v.bottom - v.top) * .6); };
      const play = (p, key) => {
        if (still.matches || runs[key]) return;
        played[key] = 1;
        const run = runs[key] = new Run(p.dur), over = () => { if (runs[key] === run) runs[key] = null; };
        try { p.run(run, p.el); run.start().then(over); } catch (err) { run.stop(); over(); }   // whatever fails, the drawing stays
      };
      const key = (p, i, all) => all.length + ':' + i;   // the layout is part of the key: turned to landscape, a phone has other parts
      const look = () => parts().forEach((p, i, all) => { if (!played[key(p, i, all)] && seen(p)) play(p, key(p, i, all)); });
      const again = y => parts().forEach((p, i, all) => { const b = where(p); if (played[key(p, i, all)] && seen(p) && y >= b.top && y <= b.bottom) play(p, key(p, i, all)); });
      // the observer says when the drawing is near; a tall one on a phone can then scroll by with no change in how much of it shows, so parts follow the scroll
      let near = false, tick = 0;
      new IntersectionObserver(es => { near = es[es.length - 1].isIntersecting; look(); }, { root: scroller || null, threshold: [0, .25, .5, .75] }).observe(host);
      (scroller || window).addEventListener('scroll', () => { if (near && !tick) tick = requestAnimationFrame(() => { tick = 0; look(); }); }, { passive: true });
      still.addEventListener('change', () => { if (!still.matches) look(); });
      // a real move onto the drawing, not the page scrolling under a resting mouse
      let fresh = false;
      host.addEventListener('pointerenter', e => { fresh = e.pointerType === 'mouse'; });
      host.addEventListener('pointermove', e => { if (fresh && (e.movementX || e.movementY)) { fresh = false; again(e.clientY); } });
      host.addEventListener('click', e => again(e.clientY));
    });
  }

  const rest = () => [...live].forEach(r => r.stop());
  still.addEventListener('change', () => { if (still.matches) rest(); });
  addEventListener('beforeprint', rest);

  window.DIAGRAMS = { mount };
  if (document.querySelector('main [data-play]')) mount(document.querySelector('main'));
})();
