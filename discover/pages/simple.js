/* Simple view, the page: the full stop at the end moves by itself (plain.css); this only gives a finger something to press, and counts it.
   In the Simple view over the desktop, discover/desk/still-here.js does the same */
(() => {
  const dot = document.querySelector('.pl-dot');
  if (!dot) return;
  const met = () => { if (window.FINDS) FINDS.found('full-stop'); };
  dot.addEventListener('pointerenter', met);
  dot.addEventListener('click', met);
})();
