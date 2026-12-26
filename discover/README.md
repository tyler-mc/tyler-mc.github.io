# discover/

Things for a visitor to find, on the desktop and on the static pages. Each lives in its own file here; `os.js` only gives them hooks.

| File | Loaded on |
|---|---|
| `finds.js` | the desktop, and every static page that has a discovery |
| `critters.js` | the desktop, and every case study that has a creature |
| `everywhere.js` | the desktop and every static page with `finds.js`: the mascot in the console, and counting `print` (the seed itself is in `print.css`) |
| `critters/<slug>.js` | one creature: its direct page, and the desktop when that project's window first opens |
| `desk/*.js` | the desktop, after `os.js`, in alphabetical order |
| `desk/bits.js` | `window.BITS`, for the other desk modules: a sprite in any box, small effects, `spot()` for bare desktop, `alone()` when the mascot was dismissed |
| `pages/<name>.js` | the static page of that name (`404`, `press-kit`, `simple`, a case study slug) |

**Adding a file:** put it in the right folder, then run `python3 tools/build_shell.py && python3 tools/bump_assets.py`. The tags and versions are written for you. On the desktop these files are fetched after `os.js` has started, so they never hold it up; `discover:ready` (a window event, and `window.__discover`) says all have run. Run `bump_assets.py` again after each edit.

## Rules

- Show, don't tell: no hints, badges, tooltips or new words.
- Nothing takes focus, covers words, moves what is on screen, or loops while nobody is near.
- `prefers-reduced-motion`: a still result with the same feedback. Phones: no hover.
- Every storage key starts with `tos_`. Reset Memory then clears it.
- Only add to the DOM what you remove again. Never edit another module's file.

## Finds

`FINDS.found(id)` when it happens: saves the id, sends one `TK.discover(id)`, returns true the first time ever. Do not call `TK.discover` as well.
`has(id)`, `list(prefix)` (oldest first), `count(prefix)`, `on(fn)` (each new id), `reset()` (finds only), `wipe()` (all the site remembers).
Ids: `critter:<id>` for creatures; anything else short and lower case.

## The desktop bridge: `window.OS`

A `desk/` module is an IIFE that starts with `if (!window.OS) return;`. Its members are listed at `window.OS=` near the end of `os.js`. The main ones:

- `desk`, `projects`, `phone()`, `canHover`, `reduce` (read it each time), `busy` (something else has the screen: wait).
- `win`: `all[id]` `{el, open, …}`, `order`, `front` (an id), `make open close focus min restore accent zoomRects`.
- `mascot`: `look` is his live drawing state (`act away lure trash` serve `desk/act.js`, below). `play([[{look}, ms], …])`, `say(text, ms)`, `sayOnce`, `hush`, `ledges()`, `hopOnto(id, foot, at)` (id null: back to his corner on the floor; at: 0 to 1 along it), `drop`, `over`, `show(on)`, `hat`, `mask`. Check `mascot.busy` and `mascot.trapped` before you use him.
- `plants`: `all`, `add sprout bloom wither crumble remove`, `draw steps place nudge burst`, `heap sow`, `compost`, `count`, `regrow(state, x, y, col)` (one that stood there before: no fall, no count, no event).
- `wall.add(key, label, draw(ctx, w, h))`, `wall.set(key)`, `wall.moon` (where the night one has its moon); `saver.start('seeds' | 'nap')`; `eighties.set(on)`.
- `menu(id, fn)`: `fn` returns items for the end of that menu each time it opens, `[label, action, key, disabled]` or `'-'`. Ids: `seed file view window special`. Phones only have `seed`.
- `achievement(label, fn)`: a row in Achievements; `fn` returns its number. It gives back a function that refreshes the open window.
- `art`, `anim`, `wait`, `lerp`, `ghost`, `burstAt`: the desktop's own helpers.

**Events:** `const off = OS.on(name, fn)`. Your handler gets one object.

| Name | Data |
|---|---|
| `window:open close min restore drop` | `id, el` |
| `window:drag` | `id, el, x, y` |
| `page` | a project window has its content: `id, el, slug, root, scroller`. Pages already open are replayed to a late listener |
| `plant:add sprout bloom gone` · `plant:eat compost` | `p` · `p, kind` |
| `plant:fall`* · `plant:draw`* · `heap:sow`* | `p` · `cv, st, fr, col, pulled, kind` · `p, fromSeed` |
| `desk:down`* · `desk:click`* | `e` · `e, x, y` |
| `mascot:poke`* · `mascot:land`* | `x` · `far, host` |
| `mascot:press` | `e, press`: a press on him begins. Set `press.quiet` and it is no poke, `press.slop` (px) before it is a drag |
| `critter:near` | `stage`: a case study creature has noticed someone |
| `rock:under`* | `at, el, patch`: a window that stood still was dragged off and there is room for something on the ground there (`rock.js`) |
| `mascot:grab` · `mascot:hat` · `mascot:mask` · `mascot:climb show hide` | `carry` · `hat` · `on` · nothing |
| `about:poem reset` · `80s` · `wall` | `card, poem` · `on` · `key` |
| `saver:stop` · `simple:open close` | `kind, seeds, x, y` · `el` |
| `boot:start` · `boot:end` | `n, el` · nothing |
| `quit` | the desktop is about to go, for Restart or Reset Memory: save nothing after it |

\* Return `true` to claim it: the desktop then skips its own response. Claim only what you handle; every other handler still runs.

Modules load after `os.js`, so the first boot has begun and Read Me may be open: look at `OS.win.all` as well as listening. For something missing, add a one-line `emit` or member to `os.js`.

## Moving the mascot: `window.ACT` (`desk/act.js`)

For anything longer than a `mascot.play`. Whatever the visitor does ends a scene at once.

- `ACT.free()`: he can take part now. `ACT.seen()`: no window covers him. `await ACT.until(test, ms)`.
- `ACT.scene(async s => { ... }, after)`: `s.pose(look)` (from his rest), `s.wait(ms)`, `s.steps([[look, ms], …])`, `s.frame()`, `s.lift(x, y)`. `after(false)` when it was cut short.
- `ACT.walk(s, x, stop)`, `ACT.jump`, `ACT.stepOff(s, d)`, `ACT.where()`, `ACT.ground(x, y)`, `ACT.head()`: desktop px.
- `new ACT.Actor(art, pal, props)`: a sprite with a face, drawn like a creature; `set steps leap run ride off remove`. `ACT.thing(rows)`: an object in the mascot's colours.
- `ACT.on('poke' | 'land', order, fn)`: use these, not the `mascot:` events, so that one module at a time answers.
- `ACT.scare(actor, d)`: the skull mask gives it a fright.

New faces, hats, colours and effects go straight into `MASCOT.FACES`, `HATS`, `MB`, `ANIM_FX` at load.

## Plants: `window.FLORA` (`desk/botany.js`)

- `FLORA.kind(name, { draw(e), w, h, gr, keep, init })`, then `FLORA.set(p, name, own)`: a plant drawn in its own way. `e.base(col)` draws the ordinary one to work from; `recolour(canvas, { '#from': '#to' })`.
- `FLORA.on('fall' | 'sow', order, fn)`: use these, not `plant:fall` and `heap:sow`. Lowest order first; the first to return true has the seed. `fall` is only for seeds planted by hand.
- `land(x, y)` (a seed already on the ground), `bare(x, y, box)`, `open()` (flowers in bloom), `head(p)`, and for a visitor on wings `fly`, `sip`, `glint`.

A new plant kind that must survive a reload goes in the list in `desk/garden.js`. A Trash item's `data-info` is what its footer says.

## Everybody met so far: `window.CAST` (`desk/cast.js`)

For what shows the creatures together: `garden-bed.js`, `parade.js`, `portrait.js`. A new creature needs a line in `WHO` there (page, how it stands, how it walks) and a short act and a still in `garden-bed.js`.

- `CAST.met()`: ids, oldest first, without `critter:`. `await CAST.load()` fetches their art; only then `def stand walk wide size paint`.
- `CAST.soon(key, test, fn)`: runs `fn` once the desktop has been quiet and `test()` holds. Queued ones take turns.
- `CRITTERS.load(page)`: one creature's file, once. `CRITTERS.Stage`: the engine's stage, to extend for another place.

Kept: `tos_bed` (creatures that have settled in), `tos_parade` (the last march shown), `tos_portrait`.

## A creature

```js
(() => {
  if (!window.CRITTERS) return;
  CRITTERS.add({
    id: 'sofa', page: 'petras-planet',
    anchor: 'img[src*="Petra_Shot3"]',   // the picture it lives by, below the first screen
    w: 84, h: 36,                        // art px its act needs: across, and up from the floor
    pal: { a: '#E3A24F' },               // its own colours, on top of CRITTERS.PAL
    art: { idle: { rows: [...], eyes: [[5, 14], [13, 14]], eye: 'm', mouth: [11, 20], mid: { r: [16], c: [10] } } },
    async run(s) { ... s.found(); ... s.leave(); },
    async still(s) { ... },              // reduced motion
    after(s) { ... },                    // optional: what is left later in the same visit
  });
})();
```

**Place:** `under` (default) is the band below the picture, to the page's right edge. If a caption runs into it, as on a phone, the band grows by what `h` needs. `top` stands on the picture's top edge, `margin` right of the text (never on a phone), or give a function. `s.end` is the picture's right edge, `s.w` the page's: walk past `s.w` to leave. With no room there is no creature.

**Art:** rows of palette letters, `.` is clear, 1 art px = 2 screen px, 16 to 24 px tall. Ink outline `k`, teal leaf `T n h`, brown shoes, no red. Leave the eyes and mouth out of the rows: the engine stamps them, so they blink and follow the pointer. Eyes `m` 5x6 or `s` 4x5. `mid` lists the plain rows and columns that squash and stretch may drop or repeat.

**Script:** `const a = s.sprite('idle', { x, y, z, shadow })`, `a.set({...})`, `a.remove()`. `x` is its middle, `y` its feet (default `s.floor`).
Sprite props: `f q flip up lean sink clip from look hot hidden`, `eye` (`open shut happy tight sad half wide none`), `mouth` (`flat smile grin o grit wavy none`). `q` above 0 squashes, below 0 stretches.
Steps: `wait(ms)`, `play(a, [[props, ms], …])`, `hop`, `walk`, `rise`, `fx('dust' | 'crumbs' | 'hit' | 'spark' | 'sweat', x, y)`.
Senses: `await s.next('near', 'away', 'tap', 'move', 'scroll')` gives the first to happen. Start with a number to give up after that long: `s.next(1500, 'tap')` may answer `idle`. `scroll` carries `dy`; `range` is any pointer move over the page, with the distance in `s.d` (screen px). `near` is a pointer within 60 px, or on a phone the creature in the middle third of a still screen for 1 s. `s.how` is `pointer` or `touch`; `s.nearest(x)` is the sprite there.
`near: 160` in the definition changes the 60 px. `hold: true` (or `'drag'`, which leaves only up and down scrolling to a finger) sends `down`, `drag` and `up` in place of `tap`, and `s.held` is true in between; wait for `tap` as well, for `?qa`. Never wait for `away` while nobody is near: it answers at once, and a loop on it hangs the page.

**Behaviour:** someone who comes once must get the payoff: any sensible poke moves it on, and one who only waits is shown what to do (`idle`). Hidden until near, notices, acts on a tap (about 3 s, steps of 50 to 180 ms), leaves. Call `found()` when the act starts and `leave()` at the end. One creature a page. All go when the mascot is dismissed. A restart ends the old run by itself: never keep your own timers.

## Checking

With `?qa` on localhost a creature that left comes back on reload, and `__critters` has `stages`, `get(id)`, `near(id, on)`, `tap(id, x)`, `restart(id)`.
Contact sheet of every frame and face beside the mascot (it fails on uneven rows and unknown colours):

    PLAYWRIGHT_PATH=<playwright/index.mjs> node tools/critter_sheet.mjs <out dir> [slug ...]

Then look at it in a window and on the direct page, at 1440x900 and 390x844 touch, and with reduced motion.
