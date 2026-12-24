# Review — iteration 2

## What was checked

- **Mute test.** Each of the seven beats reads without sound: match, face, city,
  core, clock, shadows, date.
- **Poster test.** Every frame on the contact sheet is a composed still. The
  weakest is 5.85 (deliberate black) and 8.62 (see below).
- **Text.** `tools/check-text.mjs`: 15 frames, 30 boxes, 0 overflow, 0 overlaps,
  minimum height 44.0 px (4.1% of frame).
- **Circle.** The centre of frame is the circle in all seven acts: ember
  (x 960, y 632), lens/core (960, 540), clock (960, 540). The Act 1 ember sits
  slightly below centre because it is held in front of the face; everything else
  is exact.

## What is working

The match cut from the face into the fire is the film. The dot field does not
change cadence across the cut, so it reads as one surface being pushed through.
Act 3's lens ripple and the 11:01 rack focus both do what they were designed to
do, and the 11:01 → 11:02 cut is the quietest, worst moment in the film, which
is right.

## What is not good enough yet

1. **8.62, the wave.** Debris is flying but the street does not visibly break:
   tiles peel off nothing, the screens do not burst. It needs the near roof and
   the doorway to fail, not a scatter of rectangles.
2. **Act 5's middle distance.** The town behind the tram is a green band with
   roof shapes. At 7.4 it is soft enough to pass; at 6.3 it is not.
3. **The wall.** Plaster and boards read, but the doorway is flat. It needs a
   step, a worn sill and something inside.
4. **The torii.** It is small and cropped at the left edge. It should be
   legible as one-legged, which is the whole point of including it.
5. **Act 2 at 2.95.** The city reads as a grid, but the fire front is still
   closer to "ignition" than "a city burning".

## Next

Say go and step 3 is: fix 1–5 above, then render 240 frames at 24 fps, then
build the sound bed to the locked picture. If you would rather I fix the weak
beats first and hold the render, that is also fine — none of them block the
edit.

## Round 3 — what these stills are and are not

The three stills exist to test one thing each: can the photograph survive being
only halftoned, does a real shadow map carry the bicycle's shadow without the
bicycle, and does a 3D casing read as a bomb rather than a pod.

Honest state:

1. **Face.** The halftone is clean and the shadow edge is right, but the
   retouched wall on the left is still too empty and slightly too bright; it
   needs real wall texture rather than a vertical-gradient fill. The cigarette
   ember macro and the pull-back to his hand are not built.
2. **Core.** The exploded view reads, but the lens blocks still look like cast
   plaster cones rather than pressed explosive, and the core's light spill is
   too warm. A section cut was tried four ways and read as a bowl each time.
3. **Shadows.** The technique works — one light, one shadow map, invisible
   bicycle still casting. But the figure is a mannequin, not a person, and the
   bleach is too warm to separate "bleached" from "wood" at a glance.
4. **Footage.** Ember, sparks, smoke, dust and the Trinity flash are not in the
   film. Pexels is blocked here; Commons and Internet Archive are reachable. No
   ffmpeg, so frames come out of the browser.
