/* What the visitor has found, remembered between visits and shared by the desktop and the static pages (contract: discover/README.md).
   FINDS.found(id) is true the first time ever; ids are kept in the order they were found, in localStorage 'tos_found'. */
(() => {
  if (window.FINDS) return;
  const KEY = 'tos_found', subs = [];
  let list = [], wiped = false;
  const load = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || '[]');
      if (Array.isArray(saved)) list = saved.filter(id => typeof id === 'string');
    } catch (e) { /* storage blocked: memory only */ }
  };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage blocked */ } };
  load();
  // another tab found something
  addEventListener('storage', e => { if (e.key === KEY && !wiped) load(); });

  const of = prefix => prefix ? list.filter(id => id.startsWith(prefix)) : list.slice();
  const drop = (which, mine) => { try { const store = window[which]; Object.keys(store).filter(mine).forEach(key => store.removeItem(key)); } catch (e) { /* storage blocked */ } };

  window.FINDS = {
    found(id) {
      if (wiped) return false;
      load();   // finds from another tab are never overwritten
      if (list.includes(id)) return false;
      list.push(id);
      save();
      if (window.TK) TK.discover(id);
      subs.forEach(fn => { try { fn(id); } catch (e) { console.error(e); } });
      return true;
    },
    has: id => list.includes(id),
    list: of,
    count: prefix => of(prefix).length,
    on(fn) { subs.push(fn); },
    /* forget the finds only */
    reset() { list = []; try { localStorage.removeItem(KEY); } catch (e) { /* storage blocked */ } },
    /* forget everything the site remembers, the game save included. Every site key starts with tos_, so a new one is covered by itself.
       'umami.disabled' stays: it is the visitor's own choice not to be counted. Reload straight after.
       here: only what this tab keeps for itself (another tab has done the rest, and told this one through 'tos_wiped'). */
    wipe(here) {
      wiped = true;
      list = [];
      if (!here) {
        try { localStorage.setItem('tos_wiped', Date.now()); } catch (e) { /* storage blocked */ }
        drop('localStorage', key => key.startsWith('tos_'));
      }
      drop('sessionStorage', key => /^(tos_|tk:)/.test(key) || ['stripC', 'buddyGone', 'buddyPos'].includes(key));
    },
  };
})();
