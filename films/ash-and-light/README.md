# ash and light

A ten-second film on the disastrous consequences of the atomic bomb, made entirely in
code. Three styles cut together: a 1-bit dither portrait, a sci-fi hologram of the
device, and a tilt-shift miniature of the town it destroys.

This folder is the film project. It lives here, under `films/`, deliberately **not** in
`.agents/skills/`, so it is not loaded into every conversation the way a skill is.

## Status

**Step 1 of 2 — contact sheet built, awaiting approval.** No video has been rendered yet,
and there is no sound (no score, no voice, no SFX). See `REVIEW.md` for the honest list of
what is still weak.

![contact sheet](review/contact-sheet.jpg)

## What the ten seconds do

| | Scene | Style | Beat |
|---|---|---|---|
| 0.0–4.6 | **THE WORD** | 1-bit dither | Oppenheimer's plate is lit; the Gita verse typeset beside it; ink floods it. |
| 4.6–7.4 | **THE MACHINE** | sci-fi hologram | The Fat Man casing scans in, cuts away to the lens array and Pu-239 core, goes critical. |
| 7.4–10.0 | **THE TOWN** | tilt-shift miniature | Nagasaki at 11:02; flash, blast wave, fires, smoke, aftermath. |

House style: bone `#E8E2D2`, ink `#111417`, ember `#E2603C`, cool `#7E9EA4`, stage
`#080A0C`. SF Pro Display, tracking −4%. No pills, no pill subtitles. Ember is withheld
from Scene 1 so the first orange in the film is the first fire.

## Render

Requires Node 20+, `playwright-core` with a chromium build, and the SF Pro Display fonts
in `fonts/` (see `fonts/README.md`).

```bash
npm install                       # playwright-core
node tools/render.mjs 2.2 6.4 9.1 --out stills/test     # stills at given times
node tools/render.mjs --range 0:10:0.5                   # sample the whole film
node tools/check-text.mjs                                # text overflow / overlap check
node tools/render.mjs --sheet --page sheet.html --size 2400x1440   # rebuild contact sheet
```

`index.html` exposes `window.render(t)`, `window.TEXTS(t)` and `window.READY`; the render
tool drives it with playwright and screenshots each frame.

## Structure

```
index.html          the film page (one canvas, all three scenes)
sheet.html          the contact sheet layout
src/main.js         timeline + scene dispatch
src/palette.js      palette, easing, seeded RNG
src/type.js         SF Pro loading and tracked typesetting
src/dither.js       Bayer 8x8 ordered dither + ink flood
src/s1-word.js      1-bit dither scene
src/s2-machine.js   hologram scene (axonometric wireframe + HUD)
src/s3-town.js      tilt-shift miniature scene (axonometric town, destruction)
refs/               the two supplied reference photographs
fonts/              SF Pro Display (not committed — see fonts/README.md)
tools/              render + text-check harness
stills/sheet/       frames used by the contact sheet
review/             contact sheet output
```

## Why it is built this way

The first attempt at this film was lost with its sandbox and only survived as a transcript.
Two of its failures are designed out here:

1. **A modelled 3D head cannot survive a 1-bit threshold.** At 960 wide against an 8×8 Bayer
   matrix a sculpted skull collapses into a bright mask with two holes. Scene 1 now
   reproduces the supplied photograph as a halftone plate instead, so the likeness is exact.
2. **Text painted into the dithered art turns to grey mush.** The verse is typeset in solid
   ink beside the plate, where the dither cannot touch it.

Scene 3 is drawn in 2.5D axonometry with painted surfaces — tile courses, plaster, timber,
water, cast shadows — rather than untextured 3D boxes, because the first build's town read
as flat low-poly geometry.
