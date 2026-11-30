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

## The museum (design/museum)

The Blender-built CSP museum as a three.js kit (r187, Draco glTF). `index.html` is the walkthrough in it: guided tour with the rigged visitor and narration, free walk in eye or visitor view, media.json portraits and covers.
The site's home opens it at `/museum/index.html`. The kit's own notes are in `design/museum/README.md`; tests are in
`tests/walkthrough/museum.spec.ts`.

## Walkthrough prototype

`walkthrough/index.html` is a playable version. Serve it the same way: `http://localhost:8080/walkthrough/`. Use it as the reference for Phase 5 (movement, camera, hall layout) and Phase 6 (tours).

Click **Take a guided tour** and a visitor starts at the top of the steps. The bronze doors swing open (about 3 s) and the visitor walks through them into the domed **rotunda** with its timeline mosaic, and on through all seven halls. They stop at each portrait to read its wall label. **Enter the museum** makes the same walk faster, then hands over to **Walk myself** (W A S D, drag to look, click a portrait, E to open it).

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

### Realism pass (2026-11-30)

The full rules are in `docs/design.md` → *Realism*.

- **Quality tiers.** Full (desktop), simplified (`?quality=simplified`: no post-processing, fewer props) and light (phones and Lightweight mode: none of the heavy effects).
- **Wear.**
  - Floor tiles each with their own cut and tint, darker grout, a polished walking band and grime at the skirting.
  - Cracks in Halls 1–2, dust on top surfaces and fingerprints on the case glass.
  - Frames hung slightly by hand.
- **Fittings.**
  - In the halls: exit signs, floor plaques, extinguishers, sprinklers, vents, sockets, thermostats, security cameras and black track lights aimed at the portraits.
  - In the rotunda: an information desk with staff, a cloakroom, toilets and a "With thanks" donor wall (blank plates).
  - "Please do not touch" cards, and a stand sign closing Halls 8–11.
- **Colombo.**
  - Outside: palms and frangipani, a laterite wall, wet paving, a passing tuk-tuk, a night skyline and a warm haze.
  - An open courtyard between Hall 3 and Hall 4, with verandas, terracotta roofs, a reflecting pool and the sky.
- **Lens (full tier).** Soft contact shading, depth of field when you stop at an exhibit, low bloom and a warm/cool grade. Eye adaptation between spaces, and a small head bob in Eye view.
- **Sound.** Off until the Sound pill is used; all generated in the page (see `walkthrough/assets/audio/CREDITS.md`). It includes room tone and reverb per space, footsteps matched to the floor, murmurs, crickets and traffic outside, and rain.
- **Visitors.** A school group, a couple, a sketcher, a student with a phone and patrolling guards. People step aside as you pass.
- **Time and weather.**
  - Light follows the time in Colombo, or pick one with **Time**.
  - Monsoon rain from the same card.
  - `?time=morning|midday|golden|evening|night` and `?rain=1` work in the URL.
- **Debugging.** `?debug=1` shows frame time and draw calls.
- **Blender models.** Columns, pilasters, the coffered dome, cornices, frames, benches, busts, people and trees are modelled in Blender (`walkthrough/blender/make_models.py` → `walkthrough/assets/models/`), in the full and simplified tiers.

Screenshots of each hall, the rotunda, a wall label, an open exhibit, the forecourt, the information desk, a worn floor, the courtyard at night, a portrait in focus, the school group, golden hour and the rain, at 1440 × 900 and 390 × 844, are in `walkthrough/screens/`. Playwright tests: `pnpm test:walkthrough`.
