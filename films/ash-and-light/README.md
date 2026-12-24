# ash and light

A ten-second film, 16:9, about the consequences of the atomic bomb. One circle
stays at the centre of frame throughout — ember, plutonium core, flash, clock
face — and every cut is a match cut through it. Three visual languages
(1-bit dither, hologram, tilt-shift miniature) are cut together as one piece
under a single finish.

Iteration 2. Rebuilt from the brief; supersedes the first pass.

![contact sheet](review/contact-sheet.jpg)

## Run it

```bash
node tools/render.mjs 1.2 3.4 7.4      # stills at given times -> stills/
node tools/render.mjs --range 0:10:0.5 # sample a range
node tools/render.mjs --sheet --page sheet.html --size 2376x3200
node tools/check-text.mjs              # overflow / overlap / 4% minimum
```

Open `index.html` for the live film (`window.render(t)`). Everything is canvas
2D; no runtime dependencies.

## Structure

```
src/film.js        timeline, seven acts, one finish
src/plate.js       1-bit dither: 4 px dots, screen-locked, 12 fps cadence
src/finish.js      35 mm grain, halation, gate weave, vignette
src/quote.js       the quote, word by word with the voice
src/clock.js       the wall clock (11:01 -> 11:02 -> broken)
src/acts/a1..a7    the seven beats
assets.md          every source and its licence
TREATMENT.md       the beat sheet and the reasoning
REVIEW.md          what works, what does not, what step 3 adds
```

## Status

Stills and the contact sheet are built and approved-pending. The film itself is
**not yet rendered** and **has no sound** — that is step 3, after sign-off on
this sheet.
