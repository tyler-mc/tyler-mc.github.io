// A contact sheet of a creature's art: every frame and every expression at 4x on the page colour, beside the mascot.
//   PLAYWRIGHT_PATH=/path/to/playwright/index.mjs node tools/critter_sheet.mjs <out dir> [page ...]
// It also fails on rows of unequal width and on letters with no colour.
import {readFile, readdir, mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const [out, ...only] = process.argv.slice(2);
if (!out) { console.error('usage: node tools/critter_sheet.mjs <out dir> [page ...]'); process.exit(2); }
const lib = await import(process.env.PLAYWRIGHT_PATH ? pathToFileURL(process.env.PLAYWRIGHT_PATH).href : 'playwright');
const browser = await (lib.default ?? lib).chromium.launch();
await mkdir(out, {recursive: true});
const pages = only.length ? only : (await readdir(ROOT + '/discover/critters')).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3));
let bad = 0;
for (const page of pages) {
  const p = await browser.newPage({viewport: {width: 1240, height: 400}});
  await p.setContent('<body style="margin:0;background:#F4F4EF;font:12px monospace"><main></main></body>');
  for (const f of ['mascot/atlas.classic.js', 'discover/critters.js', `discover/critters/${page}.js`]) await p.addScriptTag({content: await readFile(path.join(ROOT, f), 'utf8')});
  const problems = await p.evaluate(() => {
    const bad = [], root = document.querySelector('main');
    for (const d of CRITTERS.defs) {
      const row = document.createElement('div'); row.style.cssText = 'display:flex;flex-wrap:wrap;gap:14px;align-items:flex-end;padding:14px'; root.append(row);
      const show = (g, pal, name) => { const box = document.createElement('div'), c = document.createElement('canvas'); c.width = g[0].length; c.height = g.length; c.style.cssText = `width:${c.width * 4}px;height:${c.height * 4}px;image-rendering:pixelated;display:block`; const x = c.getContext('2d');
        g.forEach((r, j) => r.forEach((ch, i) => { if (ch === '.') return; if (!pal[ch]) bad.push(`${d.id} ${name}: no colour for "${ch}"`); x.fillStyle = pal[ch] || '#F0F'; x.fillRect(i, j, 1, 1); })); box.append(c, name); row.append(box); };
      const b = document.createElement('canvas'); b.width = 40; b.height = 64; b.style.cssText = 'width:160px;height:256px;image-rendering:pixelated;margin:-90px 0 0'; row.append(b);
      MASCOT.drawBuddy(b.getContext('2d'), {f: 'idle', blink: 0, dir: [0, 0], happy: 0, stage: 1, hop: 0, sleep: 0, hat: 0});
      const pal = {...CRITTERS.PAL, ...d.pal};
      for (const [name, F] of Object.entries(d.art)) {
        const rows = Array.isArray(F) ? F : F.rows;
        if (new Set(rows.map(r => r.length)).size > 1) bad.push(`${d.id} ${name}: rows of ${[...new Set(rows.map(r => r.length))]} px`);
        show(CRITTERS.gridOf(d.art, {f: name}, [0, 0]), pal, name);
      }
      const face = Object.keys(d.art).find(k => d.art[k].eyes);
      if (face) for (const o of [{dir: [1, 0]}, {dir: [-1, -1]}, {eye: 'shut'}, {eye: 'half'}, {eye: 'happy', mouth: 'smile'}, {eye: 'tight', mouth: 'grit'}, {eye: 'wide', mouth: 'o'}, {eye: 'sad', mouth: 'wavy'}, {q: 1}, {q: 2}, {q: -1}, {q: -2}, {lean: 3}, {flip: true}, {up: true}])
        show(CRITTERS.gridOf(d.art, {f: face, ...o}, o.dir || [0, 0]), pal, Object.entries(o).map(([k, v]) => k + ':' + v).join(' '));
    }
    return [...new Set(bad)];
  });
  bad += problems.length;
  problems.forEach(x => console.log('BAD', x));
  await p.screenshot({path: `${out}/${page}.png`, fullPage: true});
  console.log(`${out}/${page}.png`);
  await p.close();
}
await browser.close();
process.exit(bad ? 1 : 0);
