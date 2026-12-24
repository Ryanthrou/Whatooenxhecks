# Review — contact sheet, round 1 (rebuilt)

Sheet: `review/contact-sheet.jpg` — 3 scenes × 4 frames.

## What changed from the lost first attempt

The first version of this film existed only as a transcript. Three of its problems are
fixed here:

1. **Oppenheimer was not recognisable.** The first build tried a sculpted 3D head, then a
   hand-painted vector portrait. Neither read. Scene 1 now renders the supplied photograph
   as a halftone plate — the likeness is the photograph.
2. **The bomb was an anonymous drum.** Scene 2 is now drawn from the supplied photograph:
   the bulbous egg casing, the box tail shroud and the A-frame cradle, revolved as a
   wireframe and cut away to the implosion assembly.
3. **The town was "low-poly slop".** Scene 3 is a 2.5D axonometric miniature with painted
   surfaces — tile courses on every roof slope, plaster and timber facades, shoji-style
   window grids, cast shadows, river with ripples, poles and catenary wires, a pagoda and a
   torii.

Also fixed from the earlier notes: the model had 16 lenses while the card claimed 32 — the
card now matches the assembly; and the `×24 TIME-LAPSE` pill is gone, replaced by a small
time code in the corner.

## Verified

`node tools/check-text.mjs` → **15 frames, 54 boxes, 0 overflow, 0 overlaps** against a
24 px safe area.

## Still weak — fix before the full render

1. **Scene 3 destruction.** The rubble is still fairly uniform: every destroyed building
   becomes a slab of similar footprint. It needs per-building variation in footprint,
   collapse direction and standing walls, plus debris thrown outward rather than settled
   in place. This is the weakest part of the film.
2. **Scene 3 smoke.** Smoke columns are present but thin; the firestorm should read from
   the first frame of the blast, not build slowly.
3. **Scene 3 palette.** Under the blast the ground drifts warm/cream. It should hold
   bone / ink / ember like Scenes 1–2.
4. **Scene 2 timing.** At 2.8 s the cutaway and the readouts arrive fast. Fine for the
   hologram language, but the four value chips are only readable for ~0.4 s each.
5. **No sound at all** — score, voice and SFX are all still to do.
6. Scene 3 runs ~7–8 s per frame under software rendering; the full 10 s render will take
   roughly 5–8 minutes unless the per-object tilt-shift blur is batched.

## Next step (step 2, after approval)

Full 240-frame render, then sound: Openverse SFX bed (licence + creator in `CREDITS.md`),
the Oppenheimer line as voice, and a score cut to the 120 BPM grid.
