# Assets

Everything in the film is public domain or CC0. Nothing here is stock or
licensed material. Files live in `refs/` and `tex/`; each is committed at the
size used.

## Photograph

| Used in | File | Source | Licence |
| --- | --- | --- | --- |
| Act 1 (whole plate) | `refs/oppenheimer-westcott-1946.jpg` | [J. Robert Oppenheimer at the Guest Lodge, Oak Ridge, in 1946](https://commons.wikimedia.org/wiki/File:J._Robert_Oppenheimer_at_the_Guest_Lodge,_Oak_Ridge,_in_1946.jpg) — Ed Westcott, U.S. Government photographer | Public domain (work of a federal employee) |

Original: <https://upload.wikimedia.org/wikipedia/commons/1/1e/J._Robert_Oppenheimer_at_the_Guest_Lodge%2C_Oak_Ridge%2C_in_1946.jpg>
2985 × 3754. Cropped to the head and shoulders and reduced to a 520 × 292
luminance field at load; the halftone is generated from it at runtime.

This is the photograph named in the brief. It has no hat, so the "brim shadow"
is drawn as a falling band of shadow over the brow rather than a hat we would
have had to invent.

## Textures (all CC0 1.0)

Downloaded from ambientCG as 1K JPG and reduced to the colour map only.

| File | Asset | URL | Licence |
| --- | --- | --- | --- |
| `tex/paper.jpg` | Paper001 | <https://ambientcg.com/view?id=Paper001> | CC0 1.0 |
| `tex/wood.jpg` | Wood066 | <https://ambientcg.com/view?id=Wood066> | CC0 1.0 |
| `tex/rooftile.jpg` | RoofingTiles001 | <https://ambientcg.com/view?id=RoofingTiles001> | CC0 1.0 |
| `tex/plaster.jpg` | PaintedPlaster017 | <https://ambientcg.com/view?id=PaintedPlaster017> | CC0 1.0 |
| `tex/concrete.jpg` | Concrete034 | <https://ambientcg.com/view?id=Concrete034> | CC0 1.0 |
| `tex/asphalt.jpg` | Asphalt012 | <https://ambientcg.com/view?id=Asphalt012> | CC0 1.0 |
| `tex/fabric.jpg` | Fabric019 | <https://ambientcg.com/view?id=Fabric019> | CC0 1.0 |

Paper is multiplied under the halftone for fibre; plaster and wood carry the
wall; roof tile carries the town roofs; asphalt the road; concrete the rubble
and the clock grime; fabric is held back for the laundry when the street is
rebuilt further.

## Drawn, not sourced

Acts 2, 3, 4, 6 and 7 contain no third-party imagery. The city from above, the
implosion sphere, the lens ring, the wall, the clock, the debris and the
one-legged Sanno torii are all drawn in code.

Reference consulted for the torii and the street, not used as image data:

- Sanno Shrine one-legged torii, Nagasaki — <https://commons.wikimedia.org/wiki/Category:Sann%C5%8D_Shrine_(Nagasaki)>
- Nagasaki before the bombing, U.S. National Archives still collection — <https://www.archives.gov/research/arc>

## Sound (step 3 — not yet acquired)

Only CC0 will be used. Sources to draw from, all filtered to CC0:

- Freesound, CC0 filter — <https://freesound.org/search/?f=license%3A%22Creative+Commons+0%22>
- Specific files will be listed here with URL and licence when the bed is built.

Planned: match strike, paper, rising drone, 32 metal clicks (one per lens),
cicadas, clock tick, a hard silence, a delayed sub boom, ash and wind.

## Fonts

SF Pro Display (Regular, Medium, Bold, Semibold Italic, Light Italic) is
supplied by the client in `fonts/` and is **not** redistributed in this
repository — see `fonts/README.md`. The committed stills and contact sheet were
rendered with the real files present.

## Round 3 — technique change

### Renderer

| Library | Version | URL | Licence |
| --- | --- | --- | --- |
| three.js | 0.160.1 | <https://github.com/mrdoob/three.js> | MIT |

Vendored at `vendor/three.module.js`. WebGL 2 runs through ANGLE/SwiftShader in
the capture browser, so the 3D stills render headless with no GPU.

### Stills pipeline

- `stills.html?shot=face|core|shadows` — one page, three scenes.
- `node tools/stills.mjs face core shadows` → `review/round3/*.jpg` at 1920×1080.
- The face is still 2D (a halftone of the photograph); core and shadows are real
  three.js scenes with shadow-mapped lighting.

### Not yet acquired — footage

The brief asks for real footage for the ember, sparks, smoke, dust and the
Trinity flash. None of it is in the film yet, and none of it is in these three
stills. Status of the sources from this machine:

| Source | Status | Notes |
| --- | --- | --- |
| Pexels | HTTP 403 | blocked from this host, no API key |
| Mixkit | HTTP 200 | reachable, free licence, no key needed |
| Wikimedia Commons | HTTP 200 | public-domain Trinity and Hiroshima material |
| Internet Archive | HTTP 200 | public-domain US government film |

There is no ffmpeg on this machine, so frames must be pulled by decoding video
in the browser (`<video>` → canvas). That works for WebM/VP9; H.264 from Mixkit
may not decode in this Chromium build. Plan: Commons/Archive WebM first.

Nothing from these sources is used until it is downloaded, and every file will
be logged here with URL and licence before it enters a frame.

### What the three stills actually are

- **face.jpg** — the Westcott photograph, cropped, the hanging iron ring and its
  shadow retouched out, halftoned at 4 px with no drawn additions. The hard
  shadow is a single straight edge crossing the eyes. The face itself is not
  repainted.
- **core.jpg** — three.js. Grey metal casing, 32 tapered lens blocks on the
  truncated-icosahedron faces, a core that is emissive white. Shown as an
  exploded view rather than a section, because a section through a closed shell
  read as a bowl at every angle tried.
- **shadows.jpg** — three.js. One directional light high and camera left, 4096
  shadow map. The bicycle mesh has `colorWrite` and `depthWrite` off, so it
  occludes nothing and writes no colour, but still renders into the shadow map:
  that is how its shadow survives with no bicycle. Wall bleached by raising the
  key light until the lit surface clips; shadowed wall keeps its wood.
