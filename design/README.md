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

`walkthrough/index.html` is a playable version: click **Enter the museum** and a visitor walks up the steps, through the doors and along all seven halls, stopping at each portrait. Use it as the reference for Phase 5 (movement, camera, hall layout) and Phase 6 (tours). Serve it the same way: `http://localhost:8080/walkthrough/`.
