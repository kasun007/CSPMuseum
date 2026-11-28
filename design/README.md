# Museum design — source files

The museum design is here as working code, not just pictures.

| Folder | What it is |
| --- | --- |
| `museum-concept/` | The three.js scenes and HTML pages that produced the 7 concept images: marble portico, Hall 1 gallery (navy walls, reflective marble floor, gold frames, coffered ceiling, busts, stanchions), Socrates exhibit panel, primary text display cases, the 3D museum plan with the gold tour route, the Study Socrates page and the Sri Lanka page |
| `atlas-prototype/` | The Philosophy Atlas prototype: 3D timeline, 3D/2D knowledge network, 7 modules, search, glossary, progress |
| `../docs/images/concepts/` | The 7 rendered concept images (PNG) |

## Viewing them

The scenes load textures, so they must be served, not opened as files:

```bash
cd design
python3 -m http.server 8080
# then open http://localhost:8080/museum-concept/  and  http://localhost:8080/atlas-prototype/
```

## Using them in the build

In Phases 4–6, tell Claude Code to read `design/museum-concept/scene.html` and port its geometry, materials, lighting and camera positions into React Three Fiber components (`src/three/objects/*`, `src/three/scenes/*`). Measurements, colours and light values in that file are the reference for design.md's "3D art direction". The concept uses three.js r128 globals; the real build uses the current three.js through React Three Fiber.

Add `&clean=1` to any scene URL to hide the interface and see only the 3D design, e.g. `museum-concept/scene.html?s=hall&clean=1`.

## Walkthrough prototype

`walkthrough/index.html` is a playable version. Serve it the same way: `http://localhost:8080/walkthrough/`. Use it as the reference for Phase 5 (movement, camera, hall layout) and Phase 6 (tours).

Click **Take a guided tour** and a visitor walks up the steps, through the bronze doors, into the domed **rotunda** with its timeline mosaic, and on through all seven halls. They stop at each portrait to read its wall label. **Enter the museum** makes the same walk faster, then hands over to **Walk myself** (W A S D, drag to look, click a portrait, E to open it).

### What the walkthrough shows (2026-11-27)

- **Era styles.** Each hall has its own era, set by one row of the `STYLE` table at the top of the museum code: walls, trim, floor, frames, benches and light. The table is reproduced in `docs/design.md` → *Era styles*.
- **Rotunda.** Between the vestibule and Hall 1. Its floor mosaic shows the seven syllabus periods and their dates from `data/seed/content.json`. It has a coffered dome with an oculus, and a greyed doorway to the wing for Halls 8–11, signed "To be curated".
- **Doorways and halls.**
  - Doorways have carved lintels with "Hall N · title · dates" and a 0.15 m step.
  - Every hall has two benches, an alcove for its key thinker, and windows onto a night garden.
- **Exhibits.**
  - Frames change by era. Hall 1's thinkers stand as stand-in busts in wall niches.
  - Every portrait has a 0.3 × 0.2 m paper wall label: name, dates, one sentence from `content.json`, credit or "Stand-in".
  - Cases hold an open book, a page and one small generic object.
- **Interface.**
  - Panels are CSP card-in-card; the bottom bar is navy glass.
  - The interface fades while walking.
  - A large hall title docks into the corner.
  - A gold pointer ring names what it is over.
  - Transitions fade to navy with the destination's name.
- **People.**
  - The visitor you follow is a cartoon person: big round head, simple smiling face, hair, a navy shirt with the gold scarf.
  - Everyone else is a smooth, faceless mannequin in CSP neutrals.
  - A guard by every doorway, visitors sitting on benches, pairs talking.
  - All of them idle slowly and block the way in Walk myself.
- **Textures.** CC0 sets in `walkthrough/assets/textures/`, with sources and licences in `CREDITS.md`. If a set is missing, the walkthrough falls back to drawn textures.
- **Lightweight mode and reduced motion.**
  - Lightweight mode (the default under 760 px) drops shadows, reflections, light shafts and normal maps.
  - Reduced motion replaces glides with cuts, skips the hall-title animation and the doorway fade, and stills the figures.

Screenshots of each hall, the rotunda, a wall label and an open exhibit, at 1440 × 900 and 390 × 844, are in `walkthrough/screens/`. Playwright tests: `pnpm test:walkthrough`.
