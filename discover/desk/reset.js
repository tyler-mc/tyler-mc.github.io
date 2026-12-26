/* Special > Reset Memory…: after a yes, forget everything the site remembers (finds, garden, looks, the game save) and start fresh.
   A phone has no Special menu, so there it is at the end of the seed menu. */
(() => {
  if (!window.OS || !window.FINDS) return;
  let box = null, back = null;
  function build() {
    box = document.createElement('div');
    box.hidden = true;
    box.id = 'askw';
    box.innerHTML = '<div class="alert" role="alertdialog" aria-modal="true" aria-labelledby="askt"><div class="al-in"><div class="al-ico"><canvas width="40" height="64" aria-hidden="true"></canvas></div>' +
      '<p id="askt">Start over? Your finds, garden, settings and game progress will be erased.</p><div class="al-btns" style="gap:12px"><button class="btn bev" type="button" data-yes>Reset</button><span class="ring"><button class="btn bev" type="button" data-no>Cancel</button></span></div></div></div>';
    document.body.appendChild(box);
    MASCOT.drawBuddy(box.querySelector('canvas').getContext('2d'), { f: 'idle', face: 'worry', blink: 0, dir: [0, 0], happy: 0, stage: 0, hop: 0, hat: OS.mascot.look.hat });
    box.querySelector('[data-no]').addEventListener('click', close);
    box.querySelector('[data-yes]').addEventListener('click', () => {
      OS.quit();
      FINDS.wipe();
      history.replaceState(history.state, '', location.pathname + location.search);   // not back into the window the link opened
      location.reload();
    });
    box.addEventListener('pointerdown', e => { if (!e.target.closest('button')) e.preventDefault(); });   // a press beside the buttons leaves the focus on them
    // the dialog keeps the keys, wherever the focus is: Escape says no, Tab goes between the two buttons
    document.addEventListener('keydown', e => {
      if (box.hidden) return;
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { e.preventDefault(); [...box.querySelectorAll('button')].find(b => b !== document.activeElement).focus(); }
    }, true);
  }
  const show = on => { box.hidden = !on; box.style.cssText = on ? 'position:fixed;inset:0;z-index:9500;display:grid;place-items:center;background:var(--chk4)' : ''; };
  function close() { show(false); back.focus({ preventScroll: true }); }
  function open() {
    if (!box) build();
    back = document.querySelector(`#mbar [data-menu="${OS.phone() ? 'seed' : 'special'}"]`);   // the item itself is gone once its menu shuts
    show(true);
    box.querySelector('[data-no]').focus();
  }
  /* reset in another tab: this one starts over too, or it would write its garden and its game back */
  addEventListener('storage', e => { if (e.key === 'tos_wiped' && e.newValue) { OS.quit(); FINDS.wipe(true); location.reload(); } });
  const item = ['Reset Memory…', open];
  OS.menu('special', () => ['-', item]);
  OS.menu('seed', () => OS.phone() ? ['-', item] : []);
})();
