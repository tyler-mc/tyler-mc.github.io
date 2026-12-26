/**
 * Case-study pages - the back link returns to the grid where the visitor left
 * it, the arrow keys step between projects, clips play while on screen, and the
 * next project waits at the foot of the page. (spin.html uses the clips too.)
 */
(() => {
  // Read live, never cached: the visitor can change the setting mid-visit
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* Analytics (analytics.js): how far down a case study got and for how long (visible time), sent when the tab is hidden or
     closed; under 3 s is a glance. Depth is 0/25/50/75/100. The desktop's project windows do the same in os.js. */
  const TK = window.TK;
  const slug = /\/projects\//.test(location.pathname) ? location.pathname.replace(/^.*\//, '').replace(/\.html$/, '') : '';
  const reading = { t0: performance.now(), max: 0, vid: false,
    depth() {
      const doc = document.documentElement;
      return Math.min(100, Math.floor((scrollY + innerHeight) / doc.scrollHeight * 4) * 25);
    },
    end() {
      if (this.t0 === null) return;
      const secs = Math.round((performance.now() - this.t0) / 1000);
      this.t0 = null;
      this.max = Math.max(this.max, this.depth());
      if (secs >= 3) TK.track('project_read', { slug, depth: this.max, secs: Math.min(secs, 1800), direct: 1 });
    },
    video() { if (!this.vid) { this.vid = true; TK.track('video', { slug }); } } };
  if (TK && slug) {
    TK.onHide(() => reading.end());
    document.addEventListener('visibilitychange', () => { if (!document.hidden && reading.t0 === null) { reading.t0 = performance.now(); reading.max = 0; } });
    addEventListener('scroll', () => { reading.max = Math.max(reading.max, reading.depth()); }, { passive: true });
    document.addEventListener('play', (e) => {
      if (e.target.tagName === 'VIDEO' && !e.target.hasAttribute('data-auto')) reading.video();
    }, true);
  } else {
    reading.end = reading.video = () => {};
  }

  const back = document.querySelector('.case-study__back');
  let fromHome = false;
  try {
    const ref = new URL(document.referrer);
    fromHome = ref.origin === location.origin && /\/(index\.html)?$/.test(ref.pathname);
  } catch (e) { /* no referrer */ }

  // A page opened in a new tab has nothing to go back to, so the link stays a normal link
  if (back && fromHome && history.length > 1) {
    back.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      history.back();
    });
  }

  // Deep-dive pages: the rail marks the section in view
  const railLinks = Array.from(document.querySelectorAll('.cs-rail a'));
  if (railLinks.length) {
    const sections = railLinks.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    let ticking = false;
    const update = () => {
      ticking = false;
      const line = window.innerHeight * 0.35;
      let current = null;
      sections.forEach(section => {
        if (section.getBoundingClientRect().top <= line) current = section;
      });
      railLinks.forEach(a => a.classList.toggle('is-current', !!current && a.getAttribute('href') === '#' + current.id));
    };
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(update);
    }, { passive: true });
    update();
  }

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    // Only from an idle page: not while something has focus, text is selected or the caret is moving
    if (document.activeElement && document.activeElement !== document.body) return;
    const selection = window.getSelection();
    if (selection && selection.type === 'Range') return;
    const selector = e.key === 'ArrowLeft' ? '.case-study__nav-link:not(.case-study__nav-link--next)'
      : e.key === 'ArrowRight' ? '.case-study__nav-link--next' : null;
    const link = selector && document.querySelector(selector);
    if (link) link.click();
  });

  // Looping clips: a clip plays only while it is on screen (Firefox would run every autoplay clip on the page at once),
  // never against a pause the visitor made, and not by itself under reduced motion. Every one has a pause button.
  const clips = Array.from(document.querySelectorAll('video[autoplay]'));
  // v._want: true or false once the visitor has pressed the button, undefined while the page decides
  const run = (video) => {
    const go = video._seen && (video._want === undefined ? !still.matches : video._want);
    if (!go) video.pause();
    else if (video.paused) video.play().catch(() => {});
  };
  const watcher = new IntersectionObserver(entries => entries.forEach(entry => {
    entry.target._seen = entry.isIntersecting && entry.intersectionRatio >= 0.2;
    run(entry.target);
  }), { threshold: [0, 0.2] });
  clips.forEach(video => {
    video.setAttribute('data-auto', '');
    video.removeAttribute('autoplay');
    video.muted = true;
    video.pause();
    watcher.observe(video);
    const figure = video.closest('figure');
    if (!figure) return;
    figure.classList.add('has-video-toggle');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'video-toggle';
    const sync = () => {
      const playing = !video.paused;
      button.setAttribute('aria-label', playing ? 'Pause clip' : 'Play clip');
      button.setAttribute('aria-pressed', String(!playing));
    };
    button.addEventListener('click', () => {
      video._want = video.paused;
      if (video._want) { video.play().catch(() => {}); reading.video(); }
      else video.pause();
    });
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    sync();
    figure.appendChild(button);
  });
  if (clips.length) {
    addEventListener('pageshow', () => clips.forEach(run));
    still.addEventListener('change', () => clips.forEach(video => {
      if (still.matches && video._want) video._want = undefined;
      run(video);
    }));
  }

  // In-page jumps (the "On this page" list) glide for 400 ms at most; a long page would otherwise take seconds
  let glide = 0;
  const stopGlide = () => cancelAnimationFrame(glide);
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(type => addEventListener(type, stopGlide, { passive: true }));
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest && e.target.closest('a[href^="#"]');
    const target = link && document.getElementById(link.getAttribute('href').slice(1));
    if (!target) return;
    e.preventDefault();
    stopGlide();
    const from = window.scrollY;
    // Let the browser do the real jump (history entry, focus order), then travel to where it landed
    if (location.hash !== link.hash) location.hash = link.hash;
    target.scrollIntoView({ behavior: 'instant', block: 'start' });
    if (still.matches || window.scrollY === from) return;
    window.scrollTo({ top: from, behavior: 'instant' });
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    let start = null;
    const step = (now) => {
      if (start === null) start = now;
      const k = Math.min(1, (now - start) / 380);
      if (k < 1) {
        // Measured every frame: pictures loading on the way move the destination
        const to = target.getBoundingClientRect().top + window.scrollY - margin;
        window.scrollTo({ top: from + (to - from) * (1 - Math.pow(1 - k, 3)), behavior: 'instant' });
        glide = requestAnimationFrame(step);
      } else target.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    glide = requestAnimationFrame(step);
  });

  // iOS Safari shows :active (the pressed look) only when something listens for touches
  document.addEventListener('touchstart', () => {}, { passive: true });

  // Page to page the title tab holds its place; when it is scrolled out of sight it does not fly in from off screen
  const placeTab = () => document.querySelectorAll('.os-tbar, .os-ttl').forEach(el => {
    const box = el.getBoundingClientRect();
    el.style.viewTransitionName = box.bottom > 0 && box.top < window.innerHeight ? '' : 'none';
  });
  addEventListener('pageswap', placeTab);
  addEventListener('pagereveal', placeTab);

  // The next project, shown as a small window: dithered at rest, clear under the pointer (on touch, while in view)
  const next = document.querySelector('.case-study__nav-link--next[data-art]');
  const title = next && next.querySelector('.case-study__nav-title');
  if (title) {
    const box = (name) => { const el = document.createElement('span'); el.className = name; return el; };
    const win = box('cs-next__win'), bar = box('cs-next__bar'), art = box('cs-next__art');
    const img = new Image(), canvas = document.createElement('canvas');
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    canvas.setAttribute('aria-hidden', 'true');
    win.style.setProperty('--acc', next.dataset.acc);
    win.style.setProperty('--acc-ink', next.dataset.ink);
    bar.appendChild(title);
    art.append(img, canvas);
    win.append(bar, art);
    next.appendChild(win);
    next.classList.add('cs-next');
    next.closest('.case-study__nav').classList.add('has-next-card');

    // Ordered dither, three levels a channel, on a half-size canvas over the picture; "clear" counts 0..16 holes per 4x4
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    let pixels = null, clear = 0, goal = 0, timer = 0;
    const paint = () => {
      if (!pixels) return;
      const data = pixels.data, w = pixels.width;
      for (let i = 0, p = 0; i < data.length; i += 4, p++) data[i + 3] = BAYER[((p / w | 0) & 3) * 4 + (p % w & 3)] < clear ? 0 : 255;
      ctx.putImageData(pixels, 0, 0);
    };
    const draw = () => {
      const w = Math.ceil(art.clientWidth / 2), h = Math.ceil(art.clientHeight / 2);
      if (!img.complete || !img.naturalWidth || w < 4 || h < 4) return;
      canvas.width = w;
      canvas.height = h;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight), sw = w / scale, sh = h / scale;
      ctx.filter = next.dataset.lift || 'none';
      ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, w, h);
      ctx.filter = 'none';
      try { pixels = ctx.getImageData(0, 0, w, h); } catch (err) { pixels = null; canvas.width = 0; }
      if (pixels) {
        const data = pixels.data;
        for (let i = 0, p = 0; i < data.length; i += 4, p++) {
          const t = (BAYER[((p / w | 0) & 3) * 4 + (p % w & 3)] + 0.5) / 16;
          for (let c = 0; c < 3; c++) data[i + c] = Math.floor(data[i + c] / 255 * 2 + t) * 127.5;
        }
        paint();
      }
      art.classList.add('is-ready');
    };
    const show = (on) => {
      goal = on ? 16 : 0;
      clearInterval(timer);
      if (still.matches) { clear = goal; paint(); return; }
      timer = setInterval(() => {
        clear += Math.sign(goal - clear) * 2;
        paint();
        if (clear === goal) clearInterval(timer);
      }, 28);
    };
    img.addEventListener('load', draw);
    new ResizeObserver(draw).observe(art);
    img.src = next.dataset.art;
    if (window.matchMedia('(hover: none)').matches) {
      new IntersectionObserver(entries => entries.forEach(entry => show(entry.intersectionRatio >= 0.6)), { threshold: [0, 0.6] }).observe(art);
    } else {
      next.addEventListener('pointerenter', () => show(true));
      next.addEventListener('pointerleave', () => show(next.matches(':focus-visible')));
      next.addEventListener('focus', () => show(true));
      next.addEventListener('blur', () => show(false));
    }
  }

  // Design documents open large in a window of their own, out of the thumbnail; the link stays as the fallback
  const docs = Array.from(document.querySelectorAll('.cs-doc a'));
  if (docs.length && window.HTMLDialogElement) {
    const make = (tag, name) => { const el = document.createElement(tag); el.className = name; return el; };
    const dialog = make('dialog', 'doc-win'), bar = make('div', 'doc-bar'), ttl = make('span', 'doc-ttl');
    const close = make('button', 'os-x'), body = make('div', 'doc-body'), img = new Image();
    const name = document.querySelector('.os-ttl') || document.querySelector('h1');
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    ttl.textContent = name ? name.textContent.trim() : '';
    dialog.setAttribute('aria-label', ttl.textContent);
    bar.append(ttl, close);
    body.appendChild(img);
    dialog.append(bar, body);
    document.body.appendChild(dialog);
    let from = null, running = false;
    // Three outlines, a few frames each, as the desktop's windows do
    const rects = (a, b, done) => {
      if (still.matches) { done(); return; }
      let finished = 0;
      running = true;
      for (let j = 0; j < 3; j++) {
        const r = make('i', 'doc-zr');
        let i = 0;
        const step = () => {
          if (i > 5) { r.remove(); if (++finished === 3) { running = false; done(); } return; }
          const k = 1 - Math.pow(1 - i / 5, 2);
          ['left', 'top', 'width', 'height'].forEach(p => { r.style[p] = Math.round(a[p] + (b[p] - a[p]) * k) + 'px'; });
          if (!r.isConnected) document.body.appendChild(r);
          i++;
          setTimeout(step, 28);
        };
        setTimeout(step, j * 18);
      }
    };
    const size = () => { dialog.style.width = Math.min(img.width + 24, window.innerWidth - (window.innerWidth > 700 ? 48 : 8), 1100) + 'px'; };
    const shut = () => {
      if (!dialog.open) return;
      const a = dialog.getBoundingClientRect();
      dialog.close();
      const to = from && from.getBoundingClientRect();
      if (to && to.bottom > 0 && to.top < window.innerHeight) rects(a, to, () => {});
      if (from) from.focus({ preventScroll: true });
    };
    // On a phone the window covers the screen, so the system Back gesture closes it
    const leave = () => { if (history.state && history.state.doc) history.back(); else shut(); };
    close.addEventListener('click', leave);
    dialog.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) leave(); });
    img.addEventListener('click', () => body.classList.toggle('full'));
    window.addEventListener('popstate', shut);
    docs.forEach(a => a.addEventListener('click', (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const thumb = a.querySelector('img');
      if (!thumb || !thumb.complete || !thumb.naturalWidth) return;
      e.preventDefault();
      if (running || dialog.open) return;
      from = a;
      img.src = a.href;
      img.alt = thumb.alt;
      img.width = thumb.naturalWidth;
      img.height = thumb.naturalHeight;
      body.classList.remove('full');
      size();
      // Measured open, then closed again until the outlines have got there
      dialog.showModal();
      const to = dialog.getBoundingClientRect();
      dialog.close();
      rects(a.getBoundingClientRect(), to, () => {
        dialog.showModal();
        body.scrollTo(0, 0);
        if (window.matchMedia('(max-width: 700px)').matches) history.pushState({ doc: 1 }, '');
      });
    }));
  }
})();
