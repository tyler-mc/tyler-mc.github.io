// Browser smoke test: the desktop boots, links land in front, and the game can be finished.
// The deploy waits for it (.github/workflows/static.yml).
//   npm install --no-save playwright && npx playwright install chromium firefox
//   node tools/smoke.mjs                 (or PLAYWRIGHT_PATH=/path/to/playwright/index.js)
// It serves the repo itself, blocks every request that leaves this machine, and exits 1 on any failure.
import http from 'node:http';
import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const lib = await import(process.env.PLAYWRIGHT_PATH ? pathToFileURL(process.env.PLAYWRIGHT_PATH).href : 'playwright');
const pw = lib.default ?? lib;
const MIME = {'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json',
  '.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.avif':'image/avif','.ico':'image/x-icon','.mp4':'video/mp4'};

const server = http.createServer(async (req, res) => {
  try {
    let file = path.join(ROOT, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!file.startsWith(ROOT)) throw 0;
    if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html');
    const body = await readFile(file);
    res.writeHead(200, {'content-type': MIME[path.extname(file)] || 'application/octet-stream'});
    res.end(body);
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const BASE = `http://127.0.0.1:${server.address().port}`;

const expect = (cond, what) => { if (!cond) throw new Error(what); };
/* the desktop is up and the boot splash has gone */
const booted = p => p.waitForFunction(() => window.__osBoot && document.querySelector('#boot').hidden, null, {timeout: 15000});
const front = p => p.evaluate(() => [...document.querySelectorAll('.win')].filter(w => !w.hidden)
  .sort((a, b) => b.style.zIndex - a.style.zIndex)[0]?.id);
async function land(p, url) { await p.goto(BASE + url); await booted(p); await p.waitForTimeout(900); }
/* unlock the game and open it (from a ?qa page, booting one if this page has not) */
async function play(p) {
  if (!p.url().includes('?qa')) await land(p, '/?qa');
  await p.evaluate(() => { __b.wake(); __b.suckMs = 50; __b.openGame(); });
  await p.waitForFunction(() => window.__game, null, {timeout: 30000});
  await p.waitForTimeout(500);
}

const TESTS = {
  async 'the desktop opens on Read Me'(p) {
    await land(p, '/');
    expect(await front(p) === 'w-readme', 'front window is ' + await front(p));
  },
  async 'deep links open in front'(p) {
    for (const [hash, id] of [['work', 'w-work'], ['contacts', 'w-contacts'], ['experience', 'w-career'], ['pistol-whip', 'w-pistol']]) {
      await p.goto('about:blank');
      await land(p, '/#' + hash);
      expect(await front(p) === id, `/#${hash}: front window is ${await front(p)}`);
    }
  },
  'deep link with reduced motion': {reducedMotion: 'reduce', async run(p) {
    await land(p, '/#work');
    await p.waitForTimeout(4500);   /* past the 4 s fallback guard */
    expect(await p.evaluate(() => document.documentElement.classList.contains('os')), 'fell back to the plain page');
    expect(await front(p) === 'w-work', 'front window is ' + await front(p));
  }},
  async 'a badly encoded hash does not freeze the boot'(p) {
    await land(p, '/#%');
  },
  async 'Next stays on the desktop'(p) {
    await land(p, '/#pistol-whip');
    await p.click('#stabs [data-id="pistol"]');   /* in front, whatever the deep link did */
    await p.locator('#w-pistol .case-study__nav-link--next').click();
    await p.waitForTimeout(1500);
    expect(new URL(p.url()).pathname === '/', 'left the desktop for ' + p.url());
    expect(await front(p) !== 'w-pistol', 'the next case study did not open');
  },
  async 'screen corner and hidden canvases'(p) {
    await land(p, '/');
    expect(await p.evaluate(() => document.querySelector('.scr.tr').getBoundingClientRect().width) === 5, 'top-right corner has grown');
    expect(await p.evaluate(() => [...document.querySelectorAll('canvas[hidden]')].every(c => getComputedStyle(c).display === 'none')), 'a hidden canvas is showing');
  },
  'the mascot hops in front of the windows': {viewport: {width: 1920, height: 1080}, async run(p) {
    await land(p, '/');
    await p.waitForTimeout(4000);   /* the old bug only dropped him once the page was over 4 s old */
    await p.click('#icons [data-open="work"]');
    await p.waitForFunction(() => document.querySelector('#buddy').classList.contains('falling'), null, {timeout: 15000, polling: 'raf'});
    await p.waitForTimeout(250);
    expect(await p.evaluate(() => document.querySelector('#buddy').classList.contains('falling')), 'dropped behind the windows mid-hop');
  }},
  async 'clips wait until they are on screen'(p) {
    /* record play() calls: the test browser may not decode H.264, so "paused" proves nothing */
    await p.addInitScript(() => { window.__plays = []; const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { window.__plays.push(this.currentSrc || this.querySelector('source')?.src); return play.call(this); }; });
    await land(p, '/#flourish');
    await p.waitForSelector('#w-flourish video', {state: 'attached'});
    await p.waitForTimeout(800);
    expect(await p.evaluate(() => window.__plays.length) === 0, 'a clip below the fold started');
    await p.evaluate(() => document.querySelector('#w-flourish video[data-auto]').scrollIntoView({block: 'center'}));
    await p.waitForFunction(() => window.__plays.length > 0, null, {timeout: 5000});
  },
  async 'a game file that fails to load gives the site back'(p) {
    await p.route(/\/game\/liquid\.js/, route => route.abort());
    await land(p, '/?qa');
    await p.evaluate(() => { __b.wake(); __b.suckMs = 50; __b.openGame(); });
    await p.waitForSelector('#alertw:not([hidden])', {timeout: 15000});
    expect(await p.evaluate(() => !document.querySelector('.gdk')), 'the desktop is still blacked out');
    expect(await p.evaluate(() => !document.querySelector('#buddy').hidden), 'the mascot was taken and not given back');
  },
  async 'a save from before a map edit does not trap him'(p) {
    /* a torch position that once existed in Ashfall and is now over lava */
    await p.addInitScript(() => { if (sessionStorage.seeded) return; sessionStorage.seeded = 1; localStorage.tos_wake = 'on';
      localStorage.tos_game = JSON.stringify({v: 6, lit: 1, items: {}, pieces: [0, 0, 0, 0], placed: [0, 0, 0, 0], torches: {}, latch: {}, seen: {}, cp: {room: 'm2', tx: 25, ty: 9}}); });
    await play(p);
    await p.waitForTimeout(3000);
    const s = await p.evaluate(() => { const s = __game.state(); return {cp: s.cp, dead: s.p.dead}; });
    expect(!(s.cp.room === 'm2' && s.cp.tx === 25) && !s.dead, 'respawn point ' + JSON.stringify(s));
  },
  async 'the game waits while you look away'(p) {
    await land(p, '/?qa');
    await play(p);
    await p.evaluate(() => __game.warp('hub'));   /* lit: until the torch, the dark covers the menu bar */
    await p.waitForSelector('.gdk', {state: 'detached'});
    const t = () => p.evaluate(() => __game.state().t);
    const moves = async () => { const a = await t(); await p.waitForTimeout(600); return await t() - a; };
    expect(await moves() > 20, 'not running while in front');
    await p.evaluate(() => __b.openWin('about'));
    await p.waitForTimeout(200);
    expect(await moves() === 0, 'ran on behind another window');
    await p.evaluate(() => __b.openWin('game'));
    await p.waitForTimeout(600);
    expect(await moves() > 20, 'did not resume');
    await p.click('#mbar [data-menu="wakeup"]');
    await p.waitForTimeout(200);
    expect(await moves() === 0, 'ran on with its menu open');
  },
  async 'Escape closes a menu without pausing the game'(p) {
    await land(p, '/?qa');
    await play(p);
    await p.evaluate(() => __game.warp('hub'));
    await p.waitForSelector('.gdk', {state: 'detached'});
    const moves = async () => { const a = await p.evaluate(() => __game.state().t); await p.waitForTimeout(600); return await p.evaluate(() => __game.state().t) - a; };
    await p.click('#mbar [data-menu="wakeup"]');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    expect(await moves() > 20, 'left paused after Escape closed the menu');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    expect(await moves() === 0, 'Escape with nothing open does not pause');
  },
  async 'Start Over from full screen leaves the night visible'(p) {
    await land(p, '/?qa');
    await play(p);
    await p.evaluate(() => __game.warp('hub'));
    await p.waitForSelector('.gdk', {state: 'detached'});
    await p.click('#mbar [data-menu="wakeup"]');
    await p.getByText('Full Screen', {exact: true}).click();
    await p.waitForSelector('#w-game.gfs');
    await p.click('#mbar [data-menu="wakeup"]');
    await p.getByText('Options…').click();
    await p.click('#w-wkopts [data-again]');
    await p.click('#w-wkopts [data-again]');
    await p.waitForSelector('.gdk');
    await p.waitForTimeout(500);
    expect(await p.evaluate(() => { const r = document.querySelector('#w-game canvas').getBoundingClientRect();
      return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#w-game'); }), 'the dark is drawn over the game');
  },
  async 'Start Over erases the save and begins again'(p) {
    await land(p, '/?qa');
    await play(p);
    await p.evaluate(() => __game.warp('hub'));
    await p.click('#mbar [data-menu="wakeup"]');
    await p.getByText('Options…').click();
    await p.click('#w-wkopts [data-again]');
    await p.click('#w-wkopts [data-again]');
    await p.waitForFunction(() => window.__game && __game.state().mode === 'intro' && !__game.state().lit, null, {timeout: 15000});
  },
  async 'Wake Up can be finished'(p) {
    await land(p, '/?qa#pistol-whip');
    await p.evaluate(() => { __b.wake(); __b.suckMs = 50; __b.openGame(); });
    await p.waitForFunction(() => window.__game, null, {timeout: 30000});
    await p.waitForTimeout(500);
    await p.evaluate(() => { __game.warp('hub'); for (const i of [0, 1, 2]) __game.place(i, 1); __game.piece(3, 1);
      const s = __game.state(); s.p.x = 423; s.p.y = 150; s.p.vy = 0; document.querySelector('#w-game').focus(); });
    await p.waitForFunction(() => localStorage.tos_wake === 'done', null, {timeout: 30000});
    await p.waitForFunction(() => document.querySelector('#buddy').classList.contains('falling'), null, {timeout: 15000, polling: 'raf'});
    await p.waitForTimeout(500);
    expect(await p.evaluate(() => document.querySelector('#buddy').classList.contains('falling')), 'came home standing still in mid-air');
    await p.waitForTimeout(2000);
    expect(await p.evaluate(() => document.querySelector('#w-pistol').hidden), 'the ending reopened the link the visitor arrived by');
  },
};

let failed = 0;
for (const name of ['chromium', 'firefox']) {
  const browser = await pw[name].launch();
  for (const [title, t] of Object.entries(TESTS)) {
    const opts = typeof t === 'function' ? {} : t, run = typeof t === 'function' ? t : t.run;
    const context = await browser.newContext({viewport: opts.viewport || {width: 1440, height: 900}, reducedMotion: opts.reducedMotion || 'no-preference'});
    await context.route(url => !url.href.startsWith(BASE) && /^https?:/.test(url.href), route => route.abort());
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    try {
      await run(page);
      expect(!errors.length, 'page errors: ' + errors.join(' | '));
      console.log(`  ok    ${name}  ${title}`);
    } catch (e) {
      failed++;
      console.log(`  FAIL  ${name}  ${title}\n        ${e.message.split('\n')[0]}${errors.length ? '\n        ' + errors.join(' | ') : ''}`);
    }
    await context.close();
  }
  await browser.close();
}
server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
