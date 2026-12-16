# Progress

- [x] Phase 0 — Project setup
- [x] Phase 1 — Brand tokens, app shell, English and Sinhala
- [x] Phase 2 — Content model and seed data
- [x] Phase 3 — Syllabus
- [x] Phase 4 — Timeline and knowledge network
- [x] Phase 5 — Museum core
- [ ] Phase 6 — Exhibits, primary texts and guided tours
- [ ] Phase 7 — Sri Lanka, search, progress and videos
- [ ] Phase 8 — Lightweight mode, accessibility, performance, tests
- [ ] Phase 9 — Deployment and handover

## Notes

### Phase 1
- Tokens moved to `src/styles/tokens.css`; fonts self-hosted from `src/styles/fonts` via `next/font/local` (`src/app/fonts.ts`).
- `messages/si.json` is intentionally empty: no Sinhala UI strings have been supplied by CSP yet.
  Every string falls back to English and `pnpm dev` logs a "missing translation" warning. Never machine-translate.
- Language switch keeps path, query and hash (`src/lib/locale-path.ts`, unit-tested).
- Reduced motion and lightweight mode live in `src/lib/preferences.ts` (localStorage + device setting).
- Review page: `/en/styleguide`.

### Phase 2
- Payload 3 at `/admin`, localized (en default, si falls back to en).
- Database: local SQLite file `data/csp.db` unless `DATABASE_URL` is a `postgres://` URL (Supabase).
- `pnpm seed` upserts by slug (idempotent): 46 profiled philosophers + 6 name-only records
  (Saussure, Lévi-Strauss, Badiou, Meillassoux, Harman, and Freud because links refer to him),
  7 periods, 30 movements, 37 concepts, 32 glossary terms, 82 links, 10 videos, 11 halls, 11 books, 9 tours,
  CSP courses/publications/events, CSP covers as Media (credit + licence recorded).
- Media requires alt, credit, licence and source; a portrait must reference such a media item
  (`scripts/verify-cms.ts` checks the refusal).
- `data/seed/halls.json`, `books.json`, `tours.json` are **drafts** (see their `_meta`): titles and minimum lists come
  from the requirements; summaries, narration and legal-text links are empty until CSP supplies them.
- **Open:** Russell, Wittgenstein and Arendt are profiled but not named in any hall; left unplaced for CSP to decide.
- Project Gutenberg was down for maintenance on 2026-11-25, so no legal-text links could be verified.
- CMS edits clear the content cache and revalidate all static pages (`src/cms/hooks.ts`).

### Phase 3
- Static pages in /en and /si: `/syllabus`, `/syllabus/[module]` (7), `/philosophers` (filters), `/philosophers/[slug]` (52),
  `/glossary` (A–Z + filter + concepts), `/reading`.
- Study page objectives, arguments and discussion questions are the module's items that mention the thinker; when none
  match, the card shows "To be added" (no per-philosopher objectives exist in the seed yet).
- "Back to museum" uses `?from=<hall>&pos=<x,z,yaw>` when present, else the philosopher's hall.
- Progress (localStorage) powers module bars, "Mark as complete" and gold checks.
- Playwright: `tests/e2e/syllabus.spec.ts` (every module, five study pages, both locales, axe clean).

### Phase 4
- `src/three/quality.ts`: detect-gpu (benchmarks self-hosted in `public/benchmarks`) → full / simplified / light;
  override with `?quality=` or the Lightweight mode toggle (localStorage).
- `/timeline`: R3F scene (dynamic import, no SSR): seven marble platforms joined by a gold line, a stand-in bust per
  thinker spaced by birth year (blended with rank to avoid clumps); prev/next/overview and ← →; hover card; selection
  draws links (influence solid gold, critique dashed bronze, affinity dotted). Side list of buttons is the keyboard path.
  2D lifespan chart (piecewise axis, period bands) is always present and is the default under 760 px / light.
- `/network`: 3D graph (x = time, clusters by movement) and 2D SVG with focusable nodes; filters per link kind plus
  computed "shared movement" (off by default); selecting isolates links and lists evidence notes. `?focus=<slug>`.
- 3D text uses `src/three/objects/TextPlane.tsx` (canvas texture in Work Sans) — no external font fetch.
- R3F disposes geometries/materials on unmount; TextPlane disposes its texture.

### Phase 5
- **Design source:**
  - The entrance follows `design/museum-concept/scene.html`.
  - The halls follow the approved walkthrough, `design/walkthrough/index.html` (starter update, 2026-11-26).
- **Building:** Halls 1–7 are one continuous gallery, 7 × 44 m. Doorway walls have gold frames and are signed on both sides.
- **Hall fittings:**
  - Portraits are 0.78 × the concept size, with a soft halo.
  - Display cases stand opposite their author's portrait.
  - Two busts flank each far door, with brass posts along the walls.
  - A few spotlights follow the visitor.
- **Visitor:**
  - A generic figure (not a likeness), seen from behind, with an Eye view toggle.
  - On Enter, the visitor walks up the portico steps.
- **Guided walk:**
  - On by default; stops at each portrait and case with a "Now viewing" card.
  - The card's line is the first sentence of the CMS bio, or "Profile to be added".
  - Controls: Pause, Speed 1×/2×/4×, Walk myself (W/S walk, A/D turn, drag to look), Back to entrance.
  - The end card says "You have walked from Thales to the present".
- **Additions to the design, from the requirements and build guide:**
  - **Keys:** M toggles the map; E opens the viewed portrait's study page.
  - **URL:** `?pos=` (relative to the hall) restores the spot in "Walk myself" mode, and the URL follows the hall being walked.
  - **2D:** 2D gallery by default on phones and in the light tier; a keyboard portrait list with "Walk here"; a flat page for the world-wing halls.
  - **Reduced motion:** turns the guided walk off; "Walk here" cuts instead of walking.
- **Data changes:**
  - `halls.json` uses the approved hall lists and order, plus the walkthrough's ranges (Hall 5 1900–1960, Hall 6 1910–1990).
  - Pythagoras, Zeno, Plotinus, Ockham, Berkeley, Rousseau and Habermas are now `unplaced` (open question for CSP).
  - `books.json` gains hall/beside placement, display-case captions, missing dates and stand-in cover colours from the walkthrough, plus *Summa Theologiae* (Hall 2).
- **Portraits:** the walkthrough's per-period bust drawings are **not** used. Portraits use `public/brand/stand-in-bust.svg` with the stand-in label (CLAUDE.md rule).
- **Name plates:** moved 0.1 m forward. In the walkthrough they sit behind the dado and are hidden.
- **Tooling:** Rapier physics was removed; collisions use the walkthrough's simple rules (`walkLayout.ts`, unit-tested).
- **Placeholder:** the selection card is a stand-in until the Phase 6 ExhibitPanel.

### Walkthrough prototype — doors and the outside-in tour (2026-11-26)
- `design/walkthrough/index.html` changes:
  - **Doors:** real main doors replace the glowing plane (`makeDoors`). There are two hinged bronze-navy leaves with gold frames, raised panels and ring handles, and warm light leaks through the gap and under the leaves. A lit vestibule sits behind them.
  - **Opening:** `openDoors` / `closeDoors` animate the leaves with ease-in-out and raise the interior light. A soft synthesised sound plays only if Sound is on (off by default).
  - **Guided tour:** "Take a guided tour" now starts outside. The visitor crosses the forecourt and climbs the steps, the doors open, the visitor walks through and the view fades into Hall 1, where the guided walk continues. The narration bar has an aria-live subtitle, Pause tour and Skip intro; Space pauses and Esc skips.
  - **Enter the museum:** same sequence, 1.5× faster, no narration; ends in Walk myself mode.
  - **Hall 1:** the entry doors stand open onto the night forecourt.
  - **Back to entrance:** the visitor steps out and the doors close behind them.
  - **Reduced motion:** the device setting, the site toggle or `?reduced=1` shows the doors open for 1 s, then cuts in.
- **Geometry added:**
  - a stylobate under the colonnade, which the prototype lacked (the visitor would have floated between the top step and the doors);
  - an opening in the portico back wall.
- **Shader warm-up:** shaders are pre-compiled behind the loading screen, so the cut into Hall 1 doesn't stall.
- **Tests:** `pnpm test:walkthrough` (`playwright.walkthrough.config.ts`, `tests/walkthrough/intro.spec.ts`) runs 6 tests on desktop 1440×900 and mobile 390×844, all passing. A `window.__walk.state()` hook exposes the scene state to the tests. Screenshots are in `design/walkthrough/screenshots/`.
- **Build guide:** the Phase 5 and 6 prompts and acceptance lists now include the doors, the outside-in tour and reduced motion. The real app's museum does not have the doors or the outside-in tour yet; they are for Phases 5–6 follow-up.

### App — doors and the outside-in entry (2026-11-26)
- **What's ported:** the walkthrough's doors and entry sequence are now in the Next.js app.
  - `src/three/objects/Doors.tsx` holds the doors.
  - `EntranceScene` adds the opening, stylobate, light leaks and vestibule, warm door lights that rise as the doors open, and a `Sequence` controller.
  - `EntranceView` adds the narration bar, Space/Esc and the fade.
- **Home page:**
  - **Take a guided tour:** starts outside, the doors open, and the visitor goes on into Hall 1 and the guided walk.
  - **Enter the museum:** the same sequence 1.5× faster with no narration, arriving at `?walk=self` in Walk myself mode.
  - **Back to entrance:** goes to `/?exit=1`, where the visitor steps out and the doors close.
  - **Hall 1:** the entry doors stand open onto the night forecourt.
- **Reduced motion:** the doors are shown open for 1 s, then it cuts in.
- **Phones:** the 2D default is unchanged, so the pills go straight to Hall 1.
- **Quality override:** `?quality=` is carried into the museum.
- **Test hook:** `?debug=1` exposes `window.__cspEntrance.state()` for Playwright.
- **Tests:** `tests/e2e/entrance-doors.spec.ts` has 5 tests, all passing.
- **Note:** against the dev server, the reduced-motion cut is decided within 1.5 s; the Hall 1 page load is extra time.

### Entrance fix and first real images (2026-11-26)
- **Entrance fix:** the entrance is now 3D whenever the browser has WebGL. Before, a plain visit detected the "light" tier, showed no 3D, and the pills jumped straight to Hall 1, so the walk and doors were never seen. A pill pressed before the quality check finishes is now queued. A regression test covers a plain visit.
- **Portraits:** Socrates (a library bust labelled "Socrates") and Aristotle (a statue with an "ARISTOTELES" banner) use photos the site owner supplied.
  - Two other supplied photos were not used. One is St Peter in St Peter's Square, not a philosopher; the other is an unlabelled seated statue.
- **Further reading:** four books supplied with their covers form a "Further reading" shelf (`shelf: further`, author as text) in Hall 1, opposite Thales, Socrates, Heraclitus and Parmenides. Titles and authors are as printed on the covers; publication details and captions are to be added.
- **OPEN, before launch:** all six images are marked `pending` in `data/portraits/media.json`.
  - Their credit and licence read "to be confirmed", and visitors see that wording.
  - CSP must record each photo's source page and licence (e.g. the Unsplash photographer and link) and get or confirm cover permission, then remove `pending`.

### CSP Library (2026-11-26)
- **The room:** `/[locale]/museum/library` is a walkable reading room (`src/three/scenes/LibraryScene.tsx`). It has dark wood bookcases, a wood floor, a coffered ceiling, a reading table with brass lamps and a gold "CSP Library" sign.
- **The books:** CSP's own publications stand face-out in six lit niches; click one, or use "Walk here", for its card. The cards show title, authors, price, launch date, cover credit and a link to csp.lk. Other shelves hold untitled decorative spines only, so no titles are invented.
- **2D shelf:** the same books as an HTML shelf, in true-colour covers, is the default on phones and in the light tier, and the keyboard route.
- **Links:** reached from the museum hall bar ("CSP Library"), the museum map and the museum index.
- **Data:** everything comes from the Publications collection (seeded from `data/seed/sri-lanka.json`). Missing authors, prices and launch dates read "To be added".
- **Still to do:** the Philosophy in Sri Lanka page (Phase 7) should reuse this shelf.
- **Tests:** `tests/e2e/library.spec.ts` (3 tests).

### Video Theatre (2026-11-26)
- **The room:** `/[locale]/museum/theatre` is a small cinema (`src/three/scenes/TheaterScene.tsx`): raked velvet seats, a stage, a gold-trimmed proscenium, curtains and a 16:9 screen.
  - The screen shows the chosen video's thumbnail and title.
  - **Play** lays a privacy-enhanced YouTube player (`youtube-nocookie.com`) exactly over the 3D screen, and the house lights dim. Stop or Esc removes it.
  - A cross-origin video can't be a WebGL texture, hence the HTML player over the screen.
- **2D view:** a plain 16:9 player above the programme. It's the default on phones and in the light tier.
- **Programme:**
  - Every video has Play and "Watch on YouTube".
  - `?v=<id>` selects a video.
  - Sinhala titles are marked `lang="si"`.
- **Data:** `data/seed/eidos.json` holds the 15 most recent uploads from the Eidos channel's public RSS feed, read on 2026-11-26.
  - Titles, IDs, dates and descriptions are copied as published.
  - Videos have new `youtubeId`, `published` and `channel` fields, so older uploads can be added in the CMS by YouTube ID.
  - Only verified videos with `channel = eidos` appear.
- **Links:** reached from the museum index, the hall bar and the museum map.
- **Tests:** `tests/e2e/theatre.spec.ts` (3 tests).
- **Phase 9 note:** a Content-Security-Policy must allow `frame-src https://www.youtube-nocookie.com` and `img-src https://i.ytimg.com`.
- **Walk in and sit (update):** the visitor (the generic figure from the Library) now walks in through a lit door at the back onto an entrance landing.
  - **Moving around:** W/S walk and A/D turn, or drag to look.
  - **Sitting down:** click any free seat, press E beside one, or press "Take a seat" (row 4, seat 1). The visitor walks down the aisle and along the row, turns, and sits.
  - **Watching:** seated, the view is just behind the visitor's head, or through their eyes with "Eye view". The YouTube player appears on the screen only once they're seated.
  - **Play while standing:** finds a seat first.
  - **Stand up:** E or "Stand up" stops the film.
- **Seating:** the auditorium was rebuilt with rows on rising treads (each row's legroom on its own step) and 96 chairs with armrests. Five generic visitors already sit in the audience.
- **Code:** the layout is in `src/three/scenes/theaterLayout.ts` (unit-tested). `VisitorFigure` gained knees and a blendable seated pose (`motion.sit`).

### Walkthrough design pass — eras, rotunda, labels, interface, people (2026-11-27)
All in `design/walkthrough/` (the design prototype), in five commits.
- **Group 1, each hall has its own era.**
  - A `STYLE` table sets each hall's walls, trim, floor, frames, benches and light; see the *Era styles* table in `docs/design.md`.
  - Doorways have carved lintels with "Hall N · title · dates" in gold, a marble sill where the floor changes, and floors stepping 0.15 m up and down.
  - A domed **rotunda** sits between the vestibule and Hall 1:
    - a timeline mosaic of the seven `content.json` periods with their dates;
    - an oculus;
    - a greyed doorway to the wing for Halls 8–11, signed "To be curated".
    - Guided tours start here.
  - Every hall has two benches on the centre line and an alcove for its key thinker:
    - Plato, Aquinas, Kant, Hegel, Heidegger and Derrida, with name, dates and line from `content.json`;
    - Meillassoux is a name-only record, so his label reads "To be added".
  - Windows onto a night garden.
- **Group 2, light and materials.**
  - Era light: the hemisphere light, picture spots and skylight follow the visitor's hall.
  - CC0 texture sets (marble, travertine, oak parquet, concrete, wall fabric, stone) are in `assets/textures/`, with source and licence for each in `assets/textures/CREDITS.md`. They come from ambientCG and Poly Haven, downloaded 2026-11-27. If a set is missing, the drawn texture stays.
  - Full quality adds one shadow-casting light that follows the visitor, and a glow at each picture lamp.
- **Group 3, exhibits.**
  - Frames by era: carved gilt, heavier gilt in Hall 4, thin black on a paper mat in Halls 5–7.
  - Hall 1's thinkers stand in wall niches as stand-in busts (generic forms, no likeness).
  - A 0.3 × 0.2 m paper wall label beside every portrait: name, dates, the portrait's existing line from `content.json`, credit or "Stand-in".
  - A tour stop or a click moves the camera to read the label. The card is now an "Open exhibit · name" pill that opens a card-in-card panel.
  - Cases hold an open book (title page from the book record), a loose page and one generic object.
- **Group 4, interface.**
  - Quiet interface while walking (15% after 2 s).
  - One card-in-card panel style; navy glass only on the bottom bar.
  - The large hall title docks into the corner.
  - A gold pointer ring names what it is over.
  - Navy fades with the destination's name.
- **Group 5, people.**
  - Smooth, faceless mannequins in CSP neutrals.
  - A guard by every doorway, a visitor on a bench in Halls 1, 3, 5 and 7, and talking pairs in Halls 1, 4 and 7.
  - All idle slowly (still with reduced motion) and block the way in Walk myself.
- **Performance.**
  - Only five picture spots, which follow the visitor and also light the niches and alcoves.
  - Texture images are uploaded to the GPU as they arrive, so the first frame inside never stalls.
  - The entrance moon does not cast shadows.
  - With reduced motion, the still "doors open" frame is drawn once, so the cut is punctual.
- **Tests.** `tests/walkthrough/design.spec.ts` was added and `intro.spec.ts` updated: the tour now starts in the rotunda.
  - Both run at 1440 × 900 and 390 × 844, and every test fails on any console error.
  - **Result: 30 of 30 pass** (25 min, one browser at a time; `workers: 1` because two SwiftShader pages compete for the CPU and skew the timing checks). `pnpm check` passes.
  - Screenshots are in `design/walkthrough/screens/`: each hall, the rotunda, wall labels, an open exhibit, a display case, the pointer, people, and Lightweight mode.
- **Not yet ported** to the Next.js app (`src/three/…`). The app still has the previous hall design.

### Site uses the walkthrough for the tour (2026-11-27)
- **What changed:**
  - The home page's **Take a guided tour** opens the museum walkthrough with `?auto=1`, so the tour starts outside the doors.
  - **Enter the museum** opens it with `?enter=1`: the same walk, faster, then Walk myself.
  - The walkthrough is served from `public/walkthrough`, copied from `design/walkthrough` by `scripts/sync-walkthrough.mjs` on dev and build.
  - It is also embedded at `/museum/walkthrough`.
- **Shared settings:** the walkthrough honours the site's reduced-motion and Lightweight settings (`csp:reduced-motion`, `csp:lightweight`).
- **Way back:** its logo links back to the site.
- **Tests:** `tests/e2e/entrance-doors.spec.ts` now checks this handover. The app's own in-page door sequence is no longer used from the home page; its code is left in place.

### Walkthrough: CSP Library and supplied photos (2026-11-27)
- **CSP Library:** a reading room off the rotunda's east door, also reached by the **CSP Library** button and shown on the map.
  - It holds only CSP's six publications from `data/seed/sri-lanka.json`. Each stands face-out in its own lit bookcase, with spare copies of the same book; no other titles appear.
  - A book card shows title, authors, price and launch date ("To be added" when missing), the CSP cover credit, and **View on csp.lk**.
- **Supplied photos:**
  - Socrates and Aristotle (supplied 2026-11-26) hang in their Hall 1 niches in place of the stand-in bust. Their credit and licence are still to be confirmed.
  - Three test photos supplied on 2026-11-27 hang in the Descartes, Foucault and Butler frames. Every label and card says "Test image — not a portrait of this philosopher". **Replace them before launch.**

### Walkthrough: grander CSP Library (2026-11-28)
- **Room:**
  - Walnut panelling with raised panels and a gold chair rail, navy silk walls, and a walnut cornice.
  - The ceiling is 7 m with cream coffers in a walnut grid.
  - A brass chandelier hangs over the reading table.
- **East wall:** a marble fireplace. The CSP owl hangs above it in a gilt overmantel, with the "CSP Library" sign in gold over that.
- **Furnishings:**
  - Bookcases have cornices, plinths and brass picture lamps over each face-out book.
  - A navy-and-oxblood rug sits under the reading table, which has a baize top, leather chairs and green banker's lamps.
  - Two leather club chairs face the fire; there is a globe with only a plain grid and no map, a library ladder on a brass rail, and brass sconces on the walls.
- **Light:** the room is warm and dim (lower ambient light and follow spots, exposure 0.92).
  - Lightweight mode keeps everything except the fire light and the second ceiling light.
- **Content:** the library still holds only the six CSP books.

### Walkthrough: cartoon visitor (2026-11-28)
- The visitor you follow is now a cartoon person, made by `makeCartoon`.
  - Look: a big round head, a simple smiling face, dark hair, a navy shirt with the gold scarf, dark trousers and shoes.
  - Shading: toon shading, with an outline in full quality.
- It uses the same joints as the mannequins, so walking, sitting and idling are unchanged.
- Guards and other visitors stay faceless mannequins.

### Walkthrough realism pass (2026-11-29 – 2026-11-30)
Work in `design/walkthrough/`, one commit per group; the rules are in `docs/design.md` → *Realism*.

1. **Wear and imperfection.**
   - Quality tiers: full, simplified and light.
   - A small shader add-on: per-tile texture offset and tint with grout, a polished walking band and grime on the hall floors, and dust on top surfaces.
   - Smudged case glass, cracks in Halls 1–2, hand-hung frames and uneven rope sag.
2. **Fittings.**
   - In every hall: exit signs, floor plaques, extinguishers, sprinklers and vents (instanced), sockets, thermostats, cameras, and track lights holding the real spotlights.
   - In the rotunda: the information desk with staff, the cloakroom, toilets and the donor wall (blank plates).
   - "Please do not touch" cards, and the Halls 8–11 stand sign.
3. **Sri Lankan setting.**
   - The courtyard between Hall 3 and Hall 4, with a new layout model (`Z0`, `hallAt`, `DOORWALLS`). The tour walks the veranda.
   - Forecourt palms and frangipani, the laterite wall, wet paving, the road and tuk-tuk, the skyline and haze.
   - A night sky over both scenes.
4. **Camera and lens.**
   - EffectComposer in the full tier only: SAO, depth of field, bloom and a grade. This works around an r128 SAOPass bug.
   - Eye adaptation, head bob, distance culling (about 8,000 → 1,500 draw calls in a hall) and the `?debug=1` overlay.
5. **Paintings and objects.**
   - Canvas weave, craquelure and varnish in Halls 1–4; glass in Halls 5–7.
   - Page edges, a ribbon marker and aged paper on the books.
6. **Sound.**
   - Generated with Web Audio and off by default, with a volume popover.
   - Room tone and reverb per space, floor-matched footsteps and ambient layers.
   - `assets/audio/CREDITS.md`.
7. **Visitors.**
   - A school group, a couple, a sketcher, a student with a phone and patrolling guards.
   - More people in Halls 1 and 3, fewer in Halls 6–7.
   - People step aside and turn their heads.
8. **Time and weather.**
   - Five times following Asia/Colombo, and a Time card.
   - Monsoon rain: particles (not in the light tier), skylight streaks, pool ripples, a wet courtyard and rain sound.

**Tests.**
- New `tests/walkthrough/realism.spec.ts`.
- `design.spec.ts` and `intro.spec.ts` updated for the courtyard (halls placed with `__walk.hallZ`), the new crowd and a fixed time of day (night).
- The full guided-tour test runs in the simplified tier at speed 16, to keep software rendering manageable.

**Performance note.** Frame times measured in Playwright come from SwiftShader (software rendering on the CPU), so they say nothing about a laptop GPU. Draw calls are the useful number here. Check frame time on real hardware with `?debug=1`.

**Open:** the information desk, cloakroom and toilets are design dressing only; the donor wall stays blank until CSP supplies names it may publish.

### Walkthrough: Blender models (2026-12-01)
- `design/walkthrough/blender/make_models.py` builds 31 models in Blender 5.3, headless, into four files in `assets/models/` (about 5.5 MB): architecture, furniture, people and trees.
- The walkthrough loads them with three.js r128's GLTFLoader (`assets/GLTFLoader.js`, MIT) in the full and simplified tiers. Each replaces the drawn shape at the same size, so the tour, collisions and animation are unchanged. The light tier keeps the drawn geometry.
- Fixes along the way:
  - Organic shapes are fused with a voxel remesh.
  - The frames are double-sided.
  - The visitor's head is swapped in once the models arrive, because the visitor exists before they load.

### Site = the walkthrough only (2026-12-01)
- **Home:** the home page (`/`, `/en`, `/si`) now redirects to the walkthrough (`/walkthrough/index.html`).
- **Removed:**
  - Pages: the React Three Fiber museum halls and their 2D gallery, the theatre, the library page, the timeline, the network, the syllabus, the philosopher and reading pages, the glossary and the styleguide.
  - Code: their components (`src/components/museum|network|syllabus|timeline`, most of `src/components/csp`), `src/three/`, the content-store libraries and their e2e and unit tests.
  - Packages: `three`, `@react-three/*`, `detect-gpu`, `minisearch` and `motion`.
- **Kept:**
  - Payload CMS (`/admin`, API) and `data/seed`, the seed and media-import scripts.
  - The locale layout, and a simple 404 page that links back to the museum.
- **Tests:** a new `tests/e2e/site.spec.ts` checks the redirect and the 404. `pnpm check` passes with 20 unit tests.
- **To restore a page:** everything removed is in git history before this commit.

### Walkthrough: a short, visible entrance (2026-12-01)
- **Shorter start.** The guided tour and Enter the museum now start at the top of the steps, not across the forecourt.
  - The closed bronze doors are seen for about a second, then open slowly (about 1.7 s to 80%) while the visitor waits, and the visitor is inside in about 5 s.
  - With reduced motion the camera stays put and the scene cuts, as before.
- **Fix: Chrome skipped the doors.** Chrome still held the old site's saved reduced-motion setting (`csp:reduced-motion`), and the page that could switch it off had been removed.
  - The walkthrough no longer reads the old site's saved settings (`csp:reduced-motion`, `csp:lightweight`) and clears them on load.
  - Reduced motion now comes from the device setting or `?reduced=1`; Lightweight from the walkthrough's own button. This replaces the 2026-11-27 "shared settings" note.
- **Tests.** The entrance test runs in the simplified tier with the tour inside at 8×, because software rendering is now about 1 frame per second at full quality.

### Walkthrough: the supplied visitor (2026-12-01)
- **Source.** `~/Documents/CSP Museum/visitor.glb` is copied to `design/walkthrough/assets/models/visitor.glb`. It is a rigged cartoon man (18 bones) with Idle, Look and Walk animations.
- **Use.**
  - It replaces the drawn visitor in every tier, turned 180° to face the way the visitor walks.
  - An AnimationMixer blends Walk (timed to the footsteps), Idle and Look (while reading a label).
  - The stray Icosphere in the file is not shown.
  - The drawn visitor stays as a fallback if the file is missing.

### The museum: the Blender-built CSP museum kit (2026-11-30)
- **Source.** `~/Desktop/csp-museum-threejs.zip` is unpacked unchanged into `design/museum/`:
  - `museum/`: the entrance, rotunda, library and Halls 1–7 as Draco glTF;
  - `src/CSPMuseum.js`;
  - `vendor/three`: r187;
  - Poly Haven CC0 textures.
- **Data check.** The kit's 41 portrait names and dates match `data/seed/content.json`. Six thinkers without a profile show "Profile to be added". Every portrait is labelled "Stand-in — licensed portrait to come".
- **Page.** `design/museum/index.html` is the visitor's walk through it:
  - Look and feel: Work Sans, CSP tokens, pills and card-in-card.
  - Moving: drag to look, W A S D or the arrow keys, and on-screen walk pills for touch.
  - Go to menu: the rooms are reachable by keyboard.
  - Portraits and books: click one to open its card.
  - Doors: they open as you approach; with reduced motion they are simply shown open.
  - Quality tiers: full, simplified and light. Light is the default under 760 px or with Lightweight mode; it uses the basic light set, pixel ratio 1 and no antialiasing.
- **Site.** `/`, `/en` and `/si` now redirect to `/museum/index.html`.
  - `scripts/sync-walkthrough.mjs` copies `design/museum` to `public/museum`. It leaves out the kit's duplicate `.json` areas and its example.
  - The guided walkthrough stays at `/walkthrough/index.html`, linked from the museum's top bar.
- **Tests.**
  - `tests/walkthrough/museum.spec.ts`: 4 tests, passing at 1440×900 and 390×844.
  - `tests/e2e/site.spec.ts`: updated, 9 passing.
  - `pnpm check` passes.
- **Not yet carried over from the walkthrough:**
  - the guided tour and narration;
  - the visitor figure, other visitors and sound;
  - time of day;
  - the media.json portraits and covers.

### The walkthrough in the Blender museum (2026-11-30)
- **What moved in.** `design/museum/index.html` now carries the walkthrough's main features into the Blender-built building:
  - **Guided tour, 63 stops:** the steps, the rotunda, the CSP Library, then each hall's title, 41 portraits and 12 book cases in walking order, then the end card.
    - At the steps the visitor waits until the doors are seen to open.
    - Routes are planned (A* on a 0.5 m grid of the kit's walkable floor, then smoothed), so the visitor walks round benches, cases and walls.
    - Controls: Pause or Resume (Space), Next and Previous (→ and ←), Walk myself, and Esc to skip the entrance.
  - **Visitor:** the supplied rigged visitor (`design/walkthrough/assets/models/visitor.glb`) with Walk, Idle and Look. A third-person camera frames each exhibit over the visitor's shoulder.
  - **Free walk:** Eye view or Visitor view, the Go to menu, and click any exhibit for its card.
  - **Text:** `design/museum/data.js` is the walkthrough's HALLS and BOOKS text (from `data/seed`). Profiles not in the data show "Profile to be added".
  - **Media:** portraits and covers come from `design/walkthrough/media.json`.
    - Entered portraits replace the stand-in on the canvas, in grayscale and cropped to fit.
    - Their credit or test-image note shows in the panel.
    - After Finitude shows the CSP Sinhala-edition cover.
  - **Reduced motion:** the tour cuts between stops, and the doors are shown open.
- **Not carried over (yet):** other visitors, sound, time of day and weather.
- **The earlier walkthrough** (`/walkthrough/index.html`) stays, linked from the start card as "The earlier walkthrough".

### The museum gets the walkthrough's features; the walkthrough is removed (2026-12-01)
- **Added to `design/museum`:**
  - **Other visitors** (`src/people.js`): copies of the rigged visitor in varied clothes, skin tones and heights.
    - Some look at the walls between portraits (never at tour stops), one strolls each hall and waits for the visitor, and a few stand in the rotunda, the library and on the forecourt.
    - Light tier: fewer, with no strollers.
  - **Time of day and monsoon rain** (`src/sky.js`): Now in Colombo, Morning, Midday, Golden afternoon, Evening and Night.
    - The sky dome has its sun, moon and stars; the forecourt light and lamps change; the halls keep their own light.
    - Rain greys the sky; falling rain shows outside only, not in the light tier.
    - Set from the Time control, `?time=` or `?rain=1`.
  - **Sound** (`src/sound.js`): procedural and off until asked for, with a volume slider.
  - **The rest:** the museum map, large hall titles, tour speed 1× / 2× / 4×, Back to entrance (the doors close behind the visitor) and `?debug=1`.
- **Removed:** `design/walkthrough` (its page, assets, Blender script and old screenshots) and its tests (`design`, `intro` and `realism` specs).
  - Kept and moved into `design/museum`: `media.json`, `portraits/`, the CSP covers, `visitor.glb` and `IMAGES.md`.
  - `/walkthrough/index.html` now returns 404.
  - `scripts/sync-walkthrough.mjs` → `scripts/sync-museum.mjs`, `playwright.walkthrough.config.ts` → `playwright.museum.config.ts`, and `pnpm test:walkthrough` → `pnpm test:museum`.
  - `docs/design.md` sections that describe the walkthrough are now history.
- **Free walk shows the visitor** (third person) by default; Eye view is the option.
- **CSP Library shelf:** the six supplied book models (`design/museum/assets/models/csp-books/*.glb`) replace the kit's placeholder blocks `CSP_Book_0…5`, at the placeholder's size and tilt. The kit had put them on the shelf's wall side (only its plain back showed from the room), so the page turns them, with the gold title, half round the shelf to face the room.
  - Order (bottom row, then top): Philosophical Papers, Being and Thought, An Introduction to an Alternative Nalinism, Politics of Universality, The Realness of the Artistic Object, After Finitude (Sinhala edition).
  - Clicking a book shows its English and Sinhala titles and its authors from `data/seed/sri-lanka.json`; The Realness of the Artistic Object has no author in the seed, so it says "Author to be added".
  - A second set stands in a row on the reading table nearest the library door, facing everyone who comes in; the guided tour's CSP stop is in front of it.
  - In five of the files the spine title was exported away from its book; the page puts it back on the spine. Better fixed in Blender and re-exported.
- **Docker:** `Dockerfile`, `docker-compose.yml`, `docker/entrypoint.sh`, `.dockerignore`; see `docs/docker.md`.
  - `docker compose up --build` serves the site on :3000. SQLite lives in the `csp-db` volume and Payload uploads in `csp-media`; the first start seeds from `data/seed`.
  - Checked: the image builds; the first start seeds; a restart reuses the database; `/`, `/en`, `/si`, `/museum`, the CSP book models and `/admin` answer.
- **CSP logo** (supplied, `design/museum/assets/csp-logo.jpg` and `csp-logo-160.png`): as a round badge (the logo's light ground as a disc, the whole square logo inside it, nothing cut off): in the entrance pediment's medallion and in the round inlay at the centre of the rotunda floor (each in place of the kit's gold lettering), on the start card, in the room-name pill and as the page icon. The old low-resolution `logo-owl.jpg` copy in the museum is removed (the site's `public/brand/logo-owl.jpg` is unchanged).
- **Logo plaque and the forecourt start:** the supplied 3D plaque (`assets/models/csp-logo-plaque.glb`) is in the pediment's medallion and laid flat in the rotunda floor inlay (replacing the flat round badge there; the badge stays on the start card and the room pill). Free walk now starts 36 m out on the forecourt, looking up a little, so the whole front of the museum is in view.
- **Four museum designs** (each exported from its own Blender file, supplied in `Documents/CSP Museum`):
  - Original (`csp-museum-before-ancient.blend` → `design/museum/museum/`, Draco-compressed, ~24 MB)
  - Ancient (`csp-museum-ancient.blend` → `museum-ancient/`, ~72 MB, braziers with fire, amphorae, ruins)
  - Contemporary (`csp-museum.blend` → `museum-contemporary/`, ~71 MB, plinths and display cases in the rotunda, ruins outside)
  - Futuristic (`csp-museum-futuristic.blend` → `museum-futuristic/`, ~56 MB): grey stone, glowing step edges and pediment ring, and `future-effects.gltf` with a CSP owl hologram turning above the rotunda floor (its exported animation is played; still with reduced motion).
  - Chosen on the start card ("Museum design") or with the Design button in the top bar; changing it reloads the page. `?design=original|ancient|contemporary|futuristic`; the choice is remembered. Default: Contemporary, or Original in the light tier (smallest download).
  - All three use the same object names, so portraits, cases, doors, the CSP shelf and the logo plaques work in each. The props (`ancient-props.gltf`) are solid: their footprints are added to the walkable test.
  - The Ancient and Contemporary exports are not Draco-compressed. Re-exporting them from Blender with glTF "Compression" on would cut them to roughly the Original's size; then copy the files over.
  - Texture credits: the ten textures new in these versions have no credits yet (`museum-*/TEXTURE-CREDITS.txt` says "to be confirmed").
- **Doors** open in free walk only when the visitor reaches them (within about 2.5 m, outside or inside; a little faster than before) and close again behind them; before, they opened from 16 m out and stayed open once inside. Go to no longer forces them open.
- **Landscape** (re-exported Contemporary and Futuristic entrances, 2026-12-04, from `csp_landscape.py`): grass field and lawns, palms along the forecourt path, shade trees, far trees, hedges along the wings and flowering shrubs by the steps. Trunks, hedges and shrubs are solid. The export's `sky/` HDRI is not used: the museum keeps its own sky (time of day and rain).
- **Texture credits:** `textures/CREDITS.md` (supplied) now covers every texture; copied into each design folder's `TEXTURE-CREDITS.txt` (the Original's own file is read-only and already correct).
- **Stylized trees** (re-exported Contemporary and Futuristic entrances, 2026-12-04 10:14, `csp_add_trees.py`): the shade trees and the far tree line are now the StylizedTree asset (bark plus alpha-clipped leaf cards). Trunks stay solid (`*_Wood`). The tree asset's source and licence, and Bark Brown 02, are not yet in `CREDITS.md`: listed as "to be confirmed" in those two folders' `TEXTURE-CREDITS.txt`.
- **Realistic trees and bushes** (re-exported Contemporary and Futuristic entrances, 2026-12-04 10:41, `csp_realistic_veg.py`): branching trees (`RealTree_*`) and flowering bushes (`Bush_*`) replace the shade trees, hedges and shrubs; 2K willow bark and leaf cards. Trunks and bushes are solid. Bark Willow 02 and the leaf cards are not yet in `CREDITS.md`: listed as "to be confirmed".
- **Fix: doors opening by themselves** (Ancient, Contemporary, Futuristic). Their entrance exports carry a Blender `DoorsOpen_L/R` animation on the door pivots; since the Futuristic owl hologram, the page played every exported animation, so the doors swung open on a loop whatever the visitor did. Tracks on `Door_*` are now dropped (the page drives the doors); the owl still turns. The designs test checks the doors stay shut in all four.

### 2026-12-04 — The optimized museum (design/museum/index.html; the earlier page is classic.html)
- **Source:** `Documents/CSP Museum/web-optimized` → `design/museum/contemporary/`, `web-futuristic-optimized` → `design/museum/futuristic/` (copied unchanged; served at `/museum/contemporary/…` and `/museum/futuristic/…`). One Draco + WebP `.glb` per section; `museum-content.json` is the single source of truth for halls, hotspots, CSP books, the tour, spawn, eye height and UI strings.
- **Code:** `design/museum/app/` — `main.js` (wiring), `areas.js` (streaming), `optimize.js` (tree LOD, instancing, static merging, disposal), `wind.js`, `collision.js`, `controls.js`, `environment.js` (HDRI sky, sun, fog, time of day), `effects.js` (GTAO, bloom, vignette, dust), `audio.js`, `i18n.js`. three.js r187 add-ons (post-processing, shaders, HDRLoader) copied from the `three` dev dependency into `vendor/three/addons`.
- **Versions:** Futuristic is the default; the Contemporary/Futuristic toggle or `?v=contemporary` (reloads). Futuristic adds `future-effects.glb` (owl hologram animation played) and bloom.
- **Loading:** the loading screen (CSP name, `ui.en/si.loading`, progress) fades when `entrance.glb` and the sky are in; then rotunda, hall 1, library and props load in the background (loadOrder). Halls 2–7 load within ~25 m of their entry point (or from the hall before) and are disposed when more than two halls away.
- **Draw calls:** repeated trees/palms/bushes → 16 InstancedMeshes (212 instances); the 14 realistic trees are THREE.LODs (stylized tree beyond 35 m); static meshes merged per material (originals kept hidden for collisions and clicks); only the areas visible from the visitor's zone are drawn; the people's rigid parts merged per bone. Measured (Apple M4, 1440×900, AO on): entrance ~303, hall 1 ~257 draw calls, 60 fps; phone viewport (AO off) 135 / 114.
- **Movement:** first person with acceleration/deceleration, head-bob, collisions (knee and chest rays against walls, columns, cases, trunks, bushes), smooth step-up, no falls; click/tap the floor or a hotspot to glide there (eased); touch: joystick + drag to look + tap; Go to menu and a top-down mini-map (desktop). Doors open when the visitor reaches them.
- **Atmosphere:** HDRI sky (background + environment), ACES tone mapping, shadows; wind on leaves and grass (COLOR_0 data, also on instances); GTAO (switchable: "Shadows: soft/simple", off on phones); fog outdoors; dust indoors; vignette; birds outdoors; Morning / Sunset / Night (contemporary; Night uses the futuristic night sky, lamp globes lit); people (visitor, kid, teacher) standing in halls 1–2.
- **Content:** 53 glowing hotspot markers → glide → panel (philosophers: name, dates, hall intro, stand-in note; books: title, author); the hall intro on entering a hall; the six CSP books standing on the reading tables at 2.5× life size, facing the library door, each with a marker (clear of lamps and open books) → cover, both titles, "Read more on csp.lk"; the CSP logo plaque on the pediment and the rotunda floor; guided tour from `tour[]` with Web Speech (si-LK voice if present, else English), Next / Pause / Exit; English ⇄ Sinhala (remembered), Noto Sans Sinhala.
- **Problems in the supplied files:** both `entrance.glb` files have two textures with no image (M_Bark_Real colour and normal) — a GLTFLoader plugin skips them and the page gives the bark the 1K willow bark from `tree_asset/hyperreal` (`assets/textures/`). `csp-library-books.glb` is not used (no placement given).
- **To be supplied / checked:**
  - Sinhala for labels not in `museum-content.json` → `ui.si` (shown in English for now): Exit tour, Resume, Stop … of …, Morning, Sunset, Night, Contemporary, Futuristic, Sound on/off, Shadows soft/simple, Philosopher, Primary text, CSP publication, the stand-in note, the keyboard hint, Hall, More settings. The content file itself says its Sinhala is a draft to be reviewed.
  - Dates in `museum-content.json` where the seed had "Profile to be added": Saussure 1857 – 1913, Lévi-Strauss 1908 – 2009, Badiou b. 1937, Meillassoux b. 1967, Harman b. 1968 — please confirm the source.
  - Sound is synthesized (no CC0 recordings could be downloaded): see `design/museum/audio/README.md` for placeholders.
- **Tests:** `tests/museum/optimized.spec.ts` (8 tests × desktop and mobile); the earlier page's tests → `tests/museum/classic.spec.ts` (`/museum/classic.html`).
- **Lighting pass (2026-12-04, "over-bright, shadows washed out"):** HDRI stays the background (intensity 1; the night sky 0.35, turned half round so its bright moon is not beside the building) but lights the scene at `environmentIntensity` 0.45; ACES at exposure 0.8; sky fill 0.08–0.15, indoor fill ≤ 0.2; one sun (3, warm white; the night "moon" 1.4, cool) with 4096 shadows (2048 on phones) over a fixed ±45 m box covering the forecourt and the entrance, bias −0.0005, normalBias 0.02, radius 3 (r187 removed PCFSoftShadowMap; PCF is soft via the radius). Every mesh casts; only floors and ground receive. GTAO stronger (radius 1, blend 0.75). Lettering (M_TextGold) less mirror-like with a faint glow, lamp globes capped, bloom threshold 2 so only the futuristic glow strips, rings and hologram bloom.
  - The sun comes from the front and side: the pediment, plaque and lettering are lit and the columns' shadows fall back across the portico floor and the wall behind them; palms, trees and lamp posts throw shadows across the forecourt and the steps. Column shadows on the steps themselves are not possible with this building: a sun that would throw them forward leaves the whole stair in the shadow of the pediment roof or a wing (checked in the scene).
- **Latest entrance exports (2026-12-04 14:34 / 15:31):** `entrance.glb` updated in both versions. Contemporary: the round CSP owl plaque is now built into the pediment (`Pediment_Plaque`, csp_pediment_logo.py) with bronze lettering (`M_InscriptionBronze`). Futuristic: a new shield emblem (`Pediment_Emblem`, csp_future_emblem.py: gold owl, chrome bevel, lightning) and glowing lettering (`M_InscriptionGlow`, shown at half strength so the bloom does not smear it). The old medallion is gone, so the page no longer puts its own plaque on the pediment (the rotunda floor plaque stays), and the futuristic `Pediment_GlowRing` (future-effects.glb, not re-exported) is hidden, as the emblem replaces it. The two bark textures are still missing in both files (the page's workaround still applies). Entrance draw calls with AO: ~345 contemporary, ~394 futuristic (the new pediment parts).
- **Hologram owl (2026-12-04 22:00, csp_holo_owl.py):** futuristic `future-effects.glb` updated: a hologram owl emerges from the pediment emblem, flies a 10-second loop (flapping wings, a portal ring) and returns; all its clips play with the existing mixer (still with reduced motion). Its materials (H_OwlBody/Wire/Eyes/PortalRing, emissive 3–12) are shown at a third of their strength so the bloom keeps the owl's shape. The old `Pediment_GlowRing` is gone from this file.
- **The visitor and the map (2026-12-07):** you now walk as a person — the supplied visitor (visitor.glb, Walk/Idle animations) — seen from behind by a following camera that pulls in rather than pass through walls; "Eye view" switches to first person (remembered). The standing figure in hall 1 was the same model, so it was removed (the kid and the teacher stay). The desktop map is now upright (entrance at the top, halls running down) with each section's name beside it, in the current language, the current section in gold; clicking a section or its name goes there. New labels without Sinhala yet: Eye view, Visitor view.
- **Walking (2026-12-07, "smoother and more realistic; the man goes through the tables"):**
  - Collisions: three horizontal rays (knee 0.35, hip 0.72, chest 1.2 m) plus downward probes at the leading edge, so table tops, benches and case plinths block; the door leaves no longer block (they open as the visitor reaches them).
  - Clicks, hotspots, books, Go to and the tour travel like a walk: each leg that would cross furniture or a wall is replaced by a path round it (`collision.findPath`: A* on a 0.5 m grid, small solids by their boxes, walls by rays, then string-pulled with a line check that also probes low furniture); the visitor follows it with steering, speeds up gently and slows for the last metres. Short trips at walking pace (1.5 m/s); only long trips (over 25 m) cruise faster.
  - The person faces the way he walks (strafing turns him; backing up turns him round); walk and idle blend by the speed actually walked, and the walk's stride rate follows that speed (no sliding feet). Keyboard walking 1.5 m/s (Shift 3.4), gentler acceleration.
- **Faster loading (2026-12-07):** first view measured with an empty cache (Apple M4; network emulated in Chrome):

  | | before | after |
  |---|---|---|
  | local | 0.47 s | 0.22 s |
  | 50 Mbit/s | 1.56 s | 0.99 s |
  | 10 Mbit/s | 5.1 s | 3.7 s |

  - The page head preloads `museum-content.json` and `entrance.glb` and modulepreloads the app's modules (after the import map, which must come first or a reload cannot resolve "three"); the Draco decoder is fetched while the entrance downloads (`DRACOLoader.preload()`).
  - The entrance loads on its own; the museum shows as soon as it is in, with a plain sky (and blurred stand-in light) until the HDRI arrives; then the sky, the visitor, the other areas, and last the people, birds, the floor plaque and the bark texture (which used to compete with the entrance).
  - three.js minified for the new page (`vendor/three/three.module.min.js` + `three.core.min.js`, made with esbuild from the r187 files: 0.77 MB instead of 2.1 MB); the classic page keeps the originals.
  - `next.config.ts`: `/museum/*` is cached for an hour and then served from cache while revalidating (a week), instead of revalidating every file on every visit.
  - Still the biggest single item: `entrance.glb` (3.9 MB futuristic, 4.9 MB contemporary).
- **Smaller museum files (2026-12-07):** `scripts/optimize-glb.py` shrinks the images inside a .glb (meshes untouched): roughness/displacement ≤ 512 px, outdoor normal maps (grass, leaves, bark, concrete) 512 px, other normal maps ≤ 1024 px, 2K colour maps 1024 px, everything re-encoded as WebP and kept only if smaller; `--bark DIR` puts the willow bark into the textures that have no image. Run on every area .glb of both versions (not the Documents originals): the entrances 5.09 → 3.95 MB (contemporary) and 4.26 → 3.35 MB (futuristic), bark repaired; the other areas 39.9 → 32.1 MB. No visible difference in side-by-side screenshots. First view at 10 Mbit/s 3.7 → 3.0 s; rotunda, hall 1 and library ready 12.3 → 9.7 s; the first ~13 MB instead of ~16 MB. After a new Blender export, run it again: `python3 scripts/optimize-glb.py design/museum/<v>/<area>.glb design/museum/<v>/<area>.glb --bark design/museum/assets/textures`.
  - The realistic trees' trunks were tinted green and red by their COLOR_0 data (not colour): the bark no longer uses vertex colours.
- **Loading, round 3 (2026-12-13, "takes a lot of time to load"):** measured in Chrome and in WebKit (Safari's engine). Chrome was already fast; Safari froze for seconds compiling shaders.
  - Walking in through the doors froze WebKit for 2.3 s (26 new shader programs): the sun's `castShadow` was switched off indoors, which changes every material's shader. Now the sun always casts and indoors its shadow map is just not redrawn (`shadow.autoUpdate`), and every area, person, book, marker and the dust is compiled in the background as soon as it loads (`renderer.compileAsync`, against the effect composer's render target so the shaders match; in parallel where the browser has KHR_parallel_shader_compile — Safari and Chrome do). Going in now: 0 new programs, about 0.2 s in WebKit.
  - Safari did not match the `<link rel=preload>` hints and downloaded the content file and the entrance twice: the page head now fetches them itself (`window.__early`, with the loading bar on the entrance's bytes) and the app parses those bytes.
  - `scripts/sync-museum.mjs` is incremental (copies only new/changed files, removes deleted ones): 2.8 s → 0.09 s on each `pnpm dev`/`pnpm build` when nothing changed.
  - First frame now ~0.55 s in WebKit and ~0.35 s in Chrome on this Mac.
- **Phone entrance and compressed extras (2026-12-13, from performance-review.md fixes 1 and 2):**
  - `design/museum/{futuristic,contemporary}/entrance-mobile.glb`: the entrance with every texture at most 512 px (`scripts/optimize-glb.py … --max 512`): 1.87 MB / 2.19 MB instead of 3.35 / 3.95 MB. Phones and tablets load it (the same test in `index.html`'s early download and in `app/main.js`); desktop keeps the full one. After a new entrance export, make it again: `python3 scripts/optimize-glb.py design/museum/<v>/entrance.glb design/museum/<v>/entrance-mobile.glb --max 512`.
  - Draco-compressed (Blender 5.3 glTF exporter, on copies): `extras/csp-logo-plaque.glb` 3.54 → 0.39 MB (both versions), `assets/people/teacher.glb` 0.90 → 0.23 MB, `visitor.glb` 0.47 → 0.14 MB. Materials, animations and skins unchanged.
  - Measured (slow 4G 1.6 Mbit/s, 4× CPU, phone viewport): museum visible 17.8 → 10.7 s (3.4 → 1.97 MB); desktop unchanged (0.2 s).
- **On-demand loading, AO indoors, Blender fixes (2026-12-13):**
  - Each part loads when the visitor heads there: at the start only the entrance, the props and the futuristic effects; the rotunda as the visitor nears the steps (z > −16); the library and hall 1 once inside; halls 2–7 within ~25 m of their entry (or next to the hall the visitor is in); the kid and the teacher with their halls. A small "Loading…" note (`ui.loading`) shows while a part the visitor is heading for is still downloading. Go to / the tour start the destination's download at once.
  - Ambient occlusion only indoors (outdoors it drew the forecourt twice); the Shadows button still turns it off everywhere. Entrance draw calls 483–501 → 228.
  - Blender fixes (`scripts/blender/`): far trees (shared StylTree wood decimated to 35%, every other leaf card removed), the pediment lettering / owl relief / rim and the futuristic emblem's owl decimated to about a third, the library's small parts joined per material (403 → 108 parts). Futuristic re-exported from `_export_museum.blend` with the user's export settings (in memory, not saved); contemporary round-tripped through Blender from the project copies (the full `csp-museum.blend` exports more than the optimized export contained). Entrance triangles 429k → 348k (futuristic), 478k → 366k (contemporary). No visible difference side by side. Then `optimize-glb.py` (with the bark repair) and new phone entrances.
- **Fix (2026-12-13): the futuristic library's joined parts were stacked on one spot.** In `_export_museum.blend` the library collection is excluded until the export runs, so Blender had not evaluated those objects' world matrices; the join read stale ones and put every baluster, shelf board, drawer and chair of a group in one place (contemporary, round-tripped from the .glb, was right). `scripts/blender/perf_mods.py` now computes world matrices from the parent chain; the futuristic library and entrance were re-exported and checked (joined parts span the room again, e.g. balusters 20 m, chairs 12.7 m). The furniture test caught it (walking into a table no longer stopped at its chairs).
- **Help (2026-12-13):** a "Help" button opens "How to visit the museum", a plain-language guide for visitors who are not used to 3D: walking (keyboard and mouse, or the touch pad), exhibits and the glowing dots, the guided tour, Go to and the map, each button at the top, and what "Loading…" means. It opens by itself once on a first visit (remembered; `?help=0` turns that off). English only until CSP supplies a Sinhala text (no machine translation).
- **Book close-up (2026-12-14):** clicking a CSP book in the library walks the visitor to the nearest free spot in front of it (around chairs and tables), then the camera moves in close so the cover fills the view, and the book card opens. Closing the card, walking or dragging returns to the normal view. In Visitor view the person turns to face the book and bows their head to it, seen over their shoulder. Where chairs keep the person about 2 m back, the close-up view sits higher and zooms in a little so the book stays large.
- **Shorter walk to the door (2026-12-15):** the visitor now starts 27.5 m from the doors (spawn z −24, was −58; about 20 s of walking instead of 45 s), still with the whole front and the logo in view. Clicking the museum building from outside (doors, columns, front, lettering) walks the visitor up to the doors and in; clicking any other wall or object walks up to it. The walking pace is faster: 2.6 m/s (Shift 5; was 1.5 and 3.4), and click trips longer than 8 m go at up to 4 m/s, so start to inside takes about 8 s.
- **"Open book" signs (2026-12-15):** each CSP book in the library has a sign above it in the site's pill style (navy, gold border, a book icon, a bobbing gold arrow down to the book). Near books show "Open book"; far ones a small round book icon; overlapping signs give way to the nearest. Hovering a book lights its sign and shows the hand cursor. The signs are real buttons (keyboard, screen readers: "Open book: <title>"), hidden while a card is open; the arrow stops with reduced motion. "Open book" is English only until CSP supplies the Sinhala.
- **The opening and no walking backwards (2026-12-15):** when the museum opens, the camera starts on the CSP logo over the doors and closes in on it (2.6 s), comes back to the visitor (2 s), and he runs (5 m/s) to the doors and inside — about 12 s in all. Any key, click, tap or drag skips it; it waits until the first-visit Help is closed; not with reduced motion or `?intro=0`. The visitor never walks backwards: S, ↓ or the joystick pulled down turn him round (the view with him), then he walks forward; for any other direction (keys or a click behind him) he turns first and only moves as far as he faces that way.
- **Signs, close-ups and the map (2026-12-15):** every CSP book keeps its full "Open book" sign whenever it is in view in the library; signs that would overlap (books one behind another) are set side by side in a row, each with a thin gold line down to its own book; only the open book's sign steps aside for its close-up. The close-up is now just beside the visitor's head with the lens set so the book fills about 45% of the view. The map has an instruction line ("Click a room to go there"), "Go here: <room>" on hover, and on a trip "Going to: <room>" with a dotted line to a gold pin. The opening is timed by the clock from the first frame drawn.
- **No Guided tour button; turning after a card (2026-12-15):** the Guided tour button is removed from the museum (the tour code and tour[] stay, unused, for later; the classic page is unchanged). Closing a card (✕ or Esc) turns the visitor smoothly, without moving, to what comes next: the next exhibit in the hall, or after the last one on down the hall; in the library the next CSP book, after the last the door. Walking, turning keys or dragging take over at once. Also fixed: a stray spine-title offset in the book models had shifted their centre, so the close-up pointed beside the book.
- **Faster loading; no hologram owl (2026-12-16):** after a performance review (phone on slow 4G: the rotunda arrived 10 s after the opening ran the visitor into it). The rotunda now loads on its own right after the entrance; the library, the halls, the props and the extras wait for it (`want` in `areas.js`), and hall 1 starts once inside, after the library, without the "Loading…" note. Phones load the sky after the rotunda (the plain interim sky until then). The opening waits for the rotunda before the run (at most 20 s). Measured (Pixel 7 profile, 1.6 Mbit/s, 150 ms): rotunda ready 32.1 s → 16.8 s. Models, skies, images, sound and `vendor/` are cached for a week with 30 days' stale-while-revalidate (`next.config.ts`); code and content stay at an hour. The futuristic hologram owl (owl, wings, eyes, portal, beam, halo, rings) is removed as `future-effects.glb` loads, with its animation tracks; the step glows stay. (It still downloads with that file: removing it in Blender and re-exporting would save part of its 328 KB.) Still to do, needs a re-export: shared textures across the room files (8.7 MB of repeats), KTX2 textures, a lighter library.
- **Shared textures, lighter files (2026-12-16):** `scripts/glb-tools.py share` moves images that are byte-for-byte the same in two or more room files (rotunda, library, halls, ancient props; not the entrance, so the first view stays one download) to `design/museum/shared/textures/<name>-<hash>.webp`, and the rooms point to them; `<version>/textures.json` lists each room's, and `areas.js` fetches them alongside the room's .glb. About 10 MB per version left the room files (1.7 MB of shared images for both versions); a full desktop visit (entrance and all nine rooms) now downloads 12.2 MB, each file once. Phone on slow 4G: rotunda ready 18.2 s, library 30.2 s (was 42.7 s), sky 26.9 s (was 37.7 s). `scripts/glb-tools.py strip` took the hologram out of `futuristic/future-effects.glb` (327 KB → 6 KB; the runtime removal stays in case of a re-export). `scripts/hdr-resize.py` made 512 × 256 phone skies (`*_512.hdr`, 0.31–0.35 MB). The classic page removes the hologram too and loads the 380 KB Draco plaque. Fixed: hall 1 was loaded and disposed over and over from the far halls (the early hall 1 load now only runs outside the halls). After a new export from Blender, run `share` again on the new room files. Not done: KTX2 textures (no encoder installed: needs `toktx` or `basisu`).
- **Split entrance; the run no longer waits on the library (2026-12-16):** browser throttling runs (`perf/throttle.mjs`, DevTools presets, first visit, old = v1.2.0) showed the rotunda now arrives 2–32 s sooner everywhere, but the visitor got inside 3–13 s later: the library arrived during the run and its setup held it up. `enterMuseum` and the opening now prefetch only the rotunda; the library starts at the doors. The first view was then the slowest part, so each entrance is split with `scripts/glb-tools.py strip` into the building and ground (`entrance*.glb`) and the greenery (`entrance-plants*.glb`: RealTree, FarTree, Bush, Palm, Grass — all scene roots, so the split is clean; no data is in both). Desktop first-view file 3.2 → 1.5 MB (futuristic), 3.6 → 2.0 MB (contemporary); phones 1.8 → 0.7 / 2.0 → 0.9 MB. The plants load with the rotunda; tree LODs, wind and the bark texture are applied to whichever file has them (`afterFirstView` runs the bark texture at once if the first view is already up). After a new export, split again (the regex is in this note).
