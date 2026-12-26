/* The two things that are on every page: whoever looks underneath meets the mascot (he is in the page source, tools/build_shell.py, and here he is in the
   console too, without a word), and whoever prints finds a seed at the end of the last sheet (print.css) */
(() => {
  const drawn = [...document.head.childNodes].find(n => n.nodeType === 8 && n.data.length > 200 && !/[a-z]/i.test(n.data));
  if (drawn) {
    const rows = drawn.data.replace(/^\s*\n|\s+$/g, '').split('\n'), part = (a, b) => rows.slice(a, b).join('\n'), ink = c => `color:${c};font:700 12px/1.15 ui-monospace,Menlo,Consolas,monospace`;
    console.log(`%c${part(0, 5)}\n%c${part(5, -3)}\n%c${part(-3)}`, ink('#2FA79B'), ink('#FF3333'), ink('#A2744A'));
  }
  addEventListener('beforeprint', () => { if (window.FINDS) FINDS.found('print'); });
})();
