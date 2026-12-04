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

**Since 2026-12-04 the site opens the optimized museum** (`index.html` + `app/`, content from `<version>/museum-content.json`,
versions in `contemporary/` and `futuristic/`; see docs/progress.md). Futuristic is the default; switch with the toggle or `?v=contemporary`; the language
button (English ⇄ Sinhala, remembered); Morning / Sunset / Night in the contemporary version; `?debug=1` shows FPS and draw
calls. The page described below is kept as `classic.html` (four designs, the rigged-visitor tour).


The Blender-built CSP museum as a three.js kit (r187, Draco glTF) and the visit through it (`index.html`):
- the guided tour with the rigged visitor and narration;
- free walk in eye or visitor view;
- other visitors;
- time of day and monsoon rain;
- sound;
- the map and the large hall titles;
- portraits and covers from `media.json` (how to add them: `IMAGES.md`);
- four designs of the building, chosen on the start card or with the Design button:

| Design | Blender file (`Documents/CSP Museum`) | Export | In this folder |
| --- | --- | --- | --- |
| Original | `csp-museum-before-ancient.blend` | `web-before-ancient/` | `museum/` |
| Ancient | `csp-museum-ancient.blend` | `web-ancient/` | `museum-ancient/` |
| Contemporary | `csp-museum.blend` | `web/` | `museum-contemporary/` |
| Futuristic | `csp-museum-futuristic.blend` | `web-futuristic/` | `museum-futuristic/` |

To update a design, export it from Blender again (glTF Separate, with Compression on) and copy the `.gltf`, `.bin` and `textures/` over the folder's files.

The site's home opens it at `/museum/index.html`. The kit's own notes are in `README.md` in that folder. Tests: `pnpm test:museum` (`tests/museum/museum.spec.ts`).

The earlier procedural walkthrough (`design/walkthrough`) was removed on 2026-12-01. It is in git history before that date.
