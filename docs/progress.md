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
- 3D follows `design/museum-concept/scene.html` (the design reference) as exactly as possible:
  - **Hall:** 15 × 8 × 44 m; navy walls with a marble dado, gold rail and cornice; skylight strip with marble beams every 5 m.
  - **Portraits:** 2.4 × 3 m in gold frames, each with a paper name plate and a warm spotlight.
  - **Fittings:** brass posts at ±4.6 m and a pedestal bust 20 m in.
  - **Camera and atmosphere:** eye height 3.4 m, 58° field of view, exponential fog.
  - **Entrance:** portico, steps, 10 fluted columns, gold inscription, pediment with navy tympanum and owl medallion, lamp posts, moonlight.
- The concept was written for three r128's legacy lighting. Light intensities are converted to physical units and tuned by screenshot against `docs/images/3d/*.png`.
- **Quality tiers:**
  - full: reflective floor, shadows, a spotlight per portrait, column uplights;
  - simplified: no reflections or shadows;
  - light: no spotlights; the 2D gallery is the default.
- **Routes:**
  - `/museum`: index of the 11 halls.
  - `/museum/[hall]`: the 3D hall, with a HUD, map (M), reticle and hint card. E or click selects a portrait, and a temporary card links to the study page.
  - **URL state:** `?pos=x,z,yaw` is kept in sync; `?view=2d` switches to the gallery.
  - **Hall transitions:** the next hall is prefetched near the door, with a fade on transition.
  - **Accessible route:** a keyboard portrait list with "Walk here" and "Explore".
- The selection card is a stand-in. Phase 6 replaces it with the full ExhibitPanel.
- World-wing halls (8–11) have no portraits yet and show "This hall is still being curated".
