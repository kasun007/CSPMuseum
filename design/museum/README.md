# CSP virtual museum — three.js kit

The Colombo School of Philosophy museum (built in Blender) as a drop-in for any three.js site:
entrance, rotunda, CSP Library and Halls 1–7 as one connected building.

## What's inside

| Folder | Contents |
| --- | --- |
| `museum/` | One file per area (`entrance`, `rotunda`, `library`, `hall-1` … `hall-7`) in two forms: `.gltf` + `.bin`, and `.json` (same glTF with the geometry embedded, for hosts that cannot serve `.gltf`/`.bin`). `textures/` is shared by all areas. |
| `src/CSPMuseum.js` | Loads the areas, places them, and gives you doors, walkable floor, portraits and book cases. |
| `example/index.html` | A complete first-person walk: forecourt → doors open → rotunda → halls and library. |
| `vendor/three/` | three.js r187 and the add-ons the kit uses (MIT licence), so the example runs offline. |

## Try the example

```bash
cd csp-museum-threejs
python3 -m http.server 8080        # or: npx serve
# open http://localhost:8080/example/
```

It must be served over http(s), not opened as a file.

## Use it in your own three.js site

Copy `museum/` and `src/CSPMuseum.js` into your project. If you use npm, install three (`npm i three`) and
serve the Draco decoder (`node_modules/three/examples/jsm/libs/draco/gltf/`) from a public folder.

```js
import * as THREE from 'three';
import { CSPMuseum } from './CSPMuseum.js';

const museum = new CSPMuseum({
  baseUrl: '/museum/',          // where the area files are
  ext: 'gltf',                  // or 'json'
  dracoPath: '/draco/',         // folder with draco_decoder.js / .wasm
  // areas: ['entrance', 'rotunda', 'hall-1'],   // load only some areas
  // lights: 'full' | 'basic' | 'none',
});
await museum.load(renderer, progress => console.log(progress));   // progress 0…1
scene.add(museum.group);
museum.addLightsTo(scene);      // skip if you light the scene yourself
```

### What the museum object gives you

| Member | Use |
| --- | --- |
| `group` | The whole building (`THREE.Group`). Move, scale or rotate it freely. |
| `spawn.forecourt / rotunda / hall1 / library` | Good starting positions (floor height included). |
| `setDoors(t)` | Opens the bronze doors: 0 closed, 1 open. Animate it yourself. |
| `isWalkable(x, z)` | False for walls, closed doors, ropes, plinths, benches and tables. Use it for collisions. |
| `floorHeight(x, z)` | 0 outside, steps up to 1.5 inside. Add eye height (≈ 1.7). |
| `hallAt(z)` | 1–7 inside a hall, 0 elsewhere. |
| `portraits` | 41 entries: `{ hall, index, name, dates, standIn, mesh, position, facing }`. |
| `cases` | 12 book cases: `{ hall, title, author, mesh, position }`. |
| `pickables` | Meshes to raycast for clicking portraits and books (`userData.portrait` / `userData.book`). |
| `dispose()` | Frees all GPU memory when you leave the page. |

`isWalkable`, `floorHeight` and `hallAt` assume the group's default placement; if you move the group,
convert positions with `museum.group.worldToLocal()` first (and rotate by π, as the group is turned
half a turn).

### Coordinates

Metres, Y up. Forecourt at +Z, doors at z ≈ −4, rotunda centre z = −24, Hall 1 starts at z = −37,
each hall is 44 m long running toward −Z. The library lies west of the rotunda (x ≈ −11 … −33).
Ground outside y = 0; all floors inside y = 1.5.

## Swapping in real portraits

Each portrait is a mesh named `H<hall>_Canvas_<n>` (also in `museum.portraits[i].mesh`). Replace its texture:

```js
const tex = await new THREE.TextureLoader().loadAsync('/portraits/kant.jpg');
tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false;   // glTF UV convention
museum.portraits.find(p => p.name === 'Immanuel Kant').mesh.material =
  new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
```

Only use images with a recorded credit and licence (public domain or CSP permission). Until then the
stand-ins must stay labelled as stand-ins.

## Performance

About 15 MB on first load: 7 MB of geometry and 8 MB of shared textures, cached after that. To make it lighter:
- load areas on demand (`areas: ['entrance','rotunda']`, then add halls as the visitor walks),
- use `lights: 'basic'` on phones,
- turn on gzip/Brotli for `.gltf`, `.bin` and `.json` on your server, and long cache headers.

The lighting is real-time; baked lighting from Blender (softer and more realistic) can be added later
without changing this API.

## Credits and licences

- Museum design and models: Colombo School of Philosophy virtual museum project.
- Textures: Poly Haven, CC0 — see `museum/TEXTURE-CREDITS.txt`.
- three.js and add-ons: MIT — see `vendor/three/LICENSE`.
