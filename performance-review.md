# Performance review — CSP virtual museum (three.js r187 + Blender assets)

Date: 2026-12-13. Page: `/museum/index.html` (default version Futuristic). Measured on an Apple M4 Mac against the local
dev server. Targets assumed (not specified): **desktop 60 fps, mid-range mobile 30 fps**.

## 1. Summary

| Area | Score | Why |
|---|---|---|
| Assets | **Needs work** | First-view payload 3.4 MB (mobile target < 3 MB); the logo plaque is 3.54 MB with no Draco; people not Draco-compressed; 373k landscape triangles |
| Rendering | **Good** (desktop) / **Needs work** (draw calls) | 60 fps, p95 16.7 ms, no jank; but 501 draw calls at the entrance on desktop (target < 300), 249 in the mobile profile (target < 100) |
| Loading | **Good** desktop / **Poor** mobile | Museum visible in 0.27 s on desktop; **17.8 s** on the Lighthouse-style mobile profile (slow 4G 1.6 Mbit/s, 4× CPU) |
| Backend | **Good** | Static files only (Next serves `public/museum`); cache headers set; no API on the museum's path |

**Top 3 fixes**

1. **A lighter entrance for phones** (all textures ≤ 512 px): 3.20 → 1.87 MB (Futuristic), 3.77 → 2.19 MB (Contemporary). Together with fix 2, the mobile first view drops from **17.8 s to 10.8 s** (measured).
2. **Draco-compress the logo plaque and the people**: plaque 3.54 → 0.39 MB, teacher 0.90 → 0.23 MB, visitor 0.47 → 0.14 MB (made with Blender's own exporter; checked: they load, animate and render).
3. **Cut draw calls at the entrance**: ambient occlusion repeats the whole scene (~240 of the 501 calls) and the shadow pass adds 115. Run AO only indoors (or only when the visitor stands still), and let only large objects cast shadows.

**Update (2026-12-13): fixes 1, 2 and 3 are applied, plus on-demand loading and the Blender fixes (§4: far trees, lettering, library parts) — entrance draw calls 501 → 228, triangles 1.63 M → 0.55 M.** Fixes 1 and 2: — phones and tablets load `entrance-mobile.glb`, and the plaque and people are Draco-compressed; measured on the mobile profile: museum visible 17.8 → 10.7 s.

## 2. Measurements

Method: Playwright + Chrome (Metal GPU). Lighthouse could not be run here (it would have to be downloaded with `npx`,
which this environment does not allow), so its metrics were measured directly: LCP / CLS / long tasks (TBT) with
`PerformanceObserver`, bytes from the network log, frame times with the sampler from the brief (600 frames while
walking), `renderer.info` for draw calls and GPU memory. Network: no cache.

| Metric | Desktop | Mobile profile (Moto G4 viewport, slow 4G 1.6 Mbit/s / 150 ms, 4× CPU) | Mobile, with the suggested assets (fixes 1 + 2) |
|---|---|---|---|
| Museum visible (first 3D view) | **0.27 s** | **17.8 s** | **10.8 s** |
| Rotunda, hall 1 and library loaded | 0.73 s | 58.9 s | 46.5 s |
| First-view download | 3.4 MB | 3.4 MB | 1.97 MB |
| LCP (the loading card) | 0.08 s | 0.41 s | — |
| TBT | 85 ms (Good) | 346 ms (Needs work) | — |
| CLS | 0 | 0.023 | — |
| JS downloaded | 0.32 MB | 0.32 MB | — |
| Total downloaded (incl. walking all halls) | 33.9 MB | 31.1 MB | — |
| Avg fps / p95 frame / jank (entrance) | 60 / 16.7 ms / 0 | 60 / 16.7 ms / 0 * | — |
| Avg fps / p95 frame / jank (hall 1) | 60 / 16.8 ms / 0 | 59.7 / 16.7 ms / 1 * | — |
| Draw calls (entrance / hall 1) | 483–501 / 272 | 249 / 140 | — |
| Triangles drawn (entrance / hall 1) | 1.63 M / 0.68 M | 0.83 M / 0.34 M | — |
| GPU memory after two laps of all 7 halls | 187 geometries, 63 textures — stable | 194 / 64 — stable | — |

\* The mobile profile throttles the CPU and network but renders on the Mac's GPU, so its frame rates are not a phone's.
LCP here is the loading card (HTML), not the 3D view: the useful number is "museum visible".

Draw calls at the entrance (desktop): main pass 131 · shadow pass 115 · ambient occlusion ≈ 240 · bloom/output/vignette ≈ 15.

## 3. Findings (by impact)

### F1 — First-view download too large for phones (Assets / Loading) — high impact
- Evidence: the entrance is 3.20 MB (Futuristic) / 3.77 MB (Contemporary), 2.2–2.6 MB of it textures; at 1.6 Mbit/s that alone is ~17 s.
- Fix: serve a phone copy with textures capped at 512 px:
  ```
  python3 scripts/optimize-glb.py design/museum/futuristic/entrance.glb design/museum/futuristic/entrance-mobile.glb --max 512
  python3 scripts/optimize-glb.py design/museum/contemporary/entrance.glb design/museum/contemporary/entrance-mobile.glb --max 512
  ```
  (already made: `perf/suggested/*-entrance-mobile.glb`), and in `app/main.js` load `entrance-mobile.glb` when `MOBILE` is true (the early fetch in `index.html` needs the same choice).
- Gain (measured with fix F2): mobile first view 17.8 → 10.8 s.

### F2 — Uncompressed extras: the logo plaque and the people (Assets) — high impact
- Evidence: `extras/csp-logo-plaque.glb` 3.54 MB, 84,748 triangles, no Draco — loaded for one small floor plaque (`app/main.js:159`); `teacher.glb` 0.90 MB, `visitor.glb` 0.47 MB, no Draco.
- Fix: re-export with Draco (Blender 5.3, headless, on copies — script used: `export_draco_mesh_compression_enable=True`, level 6, position 14 / normal 10 / UV 12 bits). Results in `perf/suggested/`: plaque 0.39 MB, teacher 0.23 MB, visitor 0.14 MB.
- Apply: copy them over `design/museum/{futuristic,contemporary}/extras/csp-logo-plaque.glb` and `design/museum/assets/people/`.
- Gain: −4.2 MB in the background downloads; with F1, part of the 17.8 → 10.8 s.

### F3 — Draw calls at the entrance (Rendering) — medium impact
- Evidence: 501 calls on desktop (target < 300); ambient occlusion repeats the scene (≈ 240 calls, `app/effects.js:18`), the shadow pass 115 (every mesh casts, `app/main.js:94`; 4096 shadow map, `app/environment.js:39`).
- Fix: (a) AO only indoors — set `effects.ao` from the visitor's outdoor factor (outdoors the sun's shadows already give the depth); (b) cast shadows only from large objects (columns, walls, trees, palms, lamp posts — not grass, kerbs, lettering, small props); (c) 2048 shadow map is usually enough for the ±45 m box.
- Gain: (a) ≈ −240 calls outdoors; (b) roughly −60 shadow calls.

### F4 — Shader compile stalls in Safari (Rendering) — fixed in this session
- Evidence: walking in through the doors froze WebKit for 2.3 s (26 shader programs): switching `sun.castShadow` indoors changed every material's shader, and interior materials compiled only on first sight.
- Fix (applied): the sun always casts and indoors its shadow map is not redrawn (`app/environment.js`, `shadow.autoUpdate`); each area, person, book, marker and the dust is compiled in the background as it loads (`prewarm()` in `app/main.js`, `renderer.compileAsync` against the composer's render target; parallel via `KHR_parallel_shader_compile`).
- Gain (measured): going in 2.3 s → 0.2 s in WebKit, 0 new programs.

### F5 — Double downloads in Safari (Loading) — fixed in this session
- Evidence: Safari did not match the `<link rel=preload>` hints, so the content file and the 3.4 MB entrance downloaded twice.
- Fix (applied): the page head fetches both itself (`window.__early` in `index.html`) and the app parses those bytes (`app/areas.js`). Verified: one request each in WebKit and Chrome.

### F6 — Mobile main-thread work (Loading) — medium
- Evidence: TBT 346 ms on the 4× CPU profile; long tasks up to 235 ms (Draco decoding is in workers; the long tasks are scene processing — tree LODs, instancing, static merging — and first shader compiles).
- Fix: split `processArea()` work across frames (merge one material group per frame), or do the merging offline in the export (see Blender §4: join meshes by material), which also shrinks node counts.

### F7 — Per-frame allocations (Rendering) — low impact
Measured cost is small (frames stay at 16.7 ms), but they add garbage-collector work on phones:
- `app/environment.js:72` — `new THREE.Vector3(...cur.sunDir)` every frame → keep one vector, set it in `setTime()`.
- `app/main.js:563` — `cullAreas()` builds a new `Set` every frame → reuse one, or recompute only when the zone changes.
- `app/main.js:613` — `markers.concat(bookMarkers)` every frame → keep one combined array.
- `app/collision.js:44–45` — a new `Vector3` and two filtered arrays per collision check (several per frame); a check costs 0.037 ms against 468 solids — fine today; a small spatial grid would remove the scans if the scene grows.

### F8 — Already good (no action)
- Geometry Draco-compressed and textures WebP in all area files; textures ≤ 1024 px after `scripts/optimize-glb.py`; power-of-two sizes.
- Repeated meshes instanced (212 instances in 16 draws), tree LOD at 35 m, static meshes merged per material, areas culled by zone.
- Halls more than two away are disposed (`app/optimize.js:73`); GPU memory stable after two laps (no leak). The JS heap moved between 100 and 194 MB with garbage collection; no growth trend across laps.
- Pixel ratio capped (`app/main.js:32`: 1.5 on phones, 2 on desktop); AO off on phones (`app/main.js:53`).
- Caching: `/museum/*` cached an hour, then stale-while-revalidate a week (`next.config.ts`). `scripts/sync-museum.mjs` is now incremental (2.8 s → 0.09 s per `pnpm dev`, applied).
- Backend: no API on the museum path; large binaries are static files. In production, serve them from a CDN with Brotli/gzip for `.js`, `.json` and `.hdr` (GLB/WebP are already compressed).

## 4. Blender-side fixes (for the artist)

Audited headless (read only) from `csp-museum.blend` and `csp-museum-futuristic.blend`:

| Finding | Evidence | Fix in Blender |
|---|---|---|
| Landscape is the heaviest part of the export | `01b_Landscape` 373k triangles (64 far trees, 14 realistic trees, bushes, grass) → entrance.glb 429–478k triangles | Decimate the far trees (they are seen beyond 35 m) to ~30%; make the far tree line a few cards or one joined mesh |
| Pediment / plaque lettering very dense | `Pediment_Plaque_Lettering` 25,012 triangles; `CSP_Logo_Lettering` 25,012 | Decimate (Planar) or bake the lettering into the plaque's normal/colour map |
| Plaque and people exported without Draco | csp-logo-plaque.glb 3.54 MB, teacher.glb 0.90 MB | glTF export → Compression on (as for the areas) |
| People exported with Subdivision level 2 | Visitor*/Teacher* objects: SUBSURF 2 | Apply level 1 (or 0) for the web export |
| Kid model in many parts | kid.glb 159 primitives (95 hair strands) | Join the hair and body parts per material before export |
| Library in many parts | library.glb 403 primitives (balusters, chair parts, shelf boards) | Join static meshes per material (the page merges them at load, costing phone CPU — see F6) |
| Bark textures missing in the optimized entrance export | M_Bark_Real colour/normal textures have no image | Pack/relink the willow bark images before export (the project repairs its copies with `scripts/optimize-glb.py --bark`) |
| 2K leaf cards and bark displacement | leaf_cards_*_2k, bark_willow_02_disp_2k | Export at 1K; the displacement map is wired as roughness — use the rough map instead |
| Clean otherwise | no textures > 2048 px in the exports, no unused images/materials/meshes; armatures ≤ 29 bones for the web characters | — |

## 5. Assumptions and limits

- Targets assumed: desktop 60 fps, mid-range mobile 30 fps (not specified).
- Lighthouse and `gltf-transform` could not be installed (downloads are not allowed here); equivalent measurements were made with Playwright and a Python GLB inspector.
- The mobile profile emulates network and CPU but uses the Mac's GPU: real phone frame rates and GPU memory were not measured. Testing on a real mid-range Android phone is recommended.
- Measured against `next dev` on localhost; a production server/CDN will differ (compression, HTTP/2, caching).
- Applied after the review (on request): F1, F2, F3 (AO indoors only), on-demand loading of every part, and the Blender fixes for the far trees, the lettering and the library parts (`scripts/blender/`). Not applied: F6, F7, the remaining Blender items (kid model parts, people subdivision, 2K leaf cards).
- Applied in this session: F4, F5, the incremental sync and a loading-screen race fix (museum tests 18 passed, 2 desktop-only skips; site tests in Chrome and WebKit 8 passed; `pnpm check` passed).
