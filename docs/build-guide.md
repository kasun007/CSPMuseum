# Virtual Museum of Philosophy — Build Guide for Claude Code

Nov 25, 2026 · @Kasun

## How to use this guide

Build the project in ten phases, one Claude Code session per phase: paste that phase's prompt, let Claude Code work, check the acceptance list, commit, then move on.

### Before the first session

> This starter folder already contains steps 2–5: the docs, the seed content, the brand files and `CLAUDE.md`. You only need steps 1 and 6.

1. Create an empty folder, for example `csp-virtual-museum`, and run `git init` in it.
2. Create `docs/` and save into it, as Markdown (export from the Docs menu):
   - `docs/requirements.md` — the Requirements tab of *The Virtual Museum of Philosophy — Requirements*
   - `docs/design.md` — its Design tab
   - `docs/build-guide.md` — this document
3. Save the seed content file `content.json` (46 philosophers, 7 modules, 82 links, 10 verified videos) as `data/seed/content.json`.
4. Download from the CSP design system into `public/brand/`: `logo-owl.jpg`, `tokens.css`, the two font files, and the book covers in `assets/Books/`.
5. Copy the CLAUDE.md section below into `CLAUDE.md` at the repo root.
6. Start Claude Code in the folder: `claude`.

### Each session

1. Run `/clear` so the session starts fresh; Claude Code reads `CLAUDE.md` automatically.
2. Paste the phase prompt exactly as written.
3. When Claude Code proposes a plan, read it before approving. Use plan mode (Shift+Tab) for Phases 2, 5 and 6, the largest.
4. When it finishes, go through the phase's acceptance list yourself in the browser (`pnpm dev`).
5. Ask Claude Code to run `pnpm check` (types, lint, tests) and fix anything red.
6. Commit with the phase name: `git commit -m "Phase 3: syllabus"`.

### Rules for every phase

- One phase per session. If a session runs long, ask Claude Code to write progress into `docs/progress.md`, then `/clear` and continue.
- Never let Claude Code invent content. Facts come only from `data/seed/content.json`, the CMS, or text you supply; missing content is shown as a labelled placeholder.
- Don't accept AI-generated portraits as real ones. Portraits stay as labelled stand-ins until licensed images are supplied.

## Build order

Each phase builds on the one before: the content model (Phase 2) feeds every page, and the museum (Phases 5–6) reuses the quality tiers and 3D objects from the timeline (Phase 4).

![Build order: 10 phases](images/build-order.png)

Phases 3 and 4 can be swapped if you want to see 3D sooner; nothing else should run out of order.

## Stack

Use the current stable release of each tool at the start of Phase 0 and pin the versions in `package.json`; Claude Code should check each library's current docs rather than rely on memory.

| Layer | Choice | Decision |
| --- | --- | --- |
| Runtime | Node.js LTS, pnpm | One package manager for the whole repo |
| Framework | Next.js (App Router) + TypeScript (strict) | Static pages for the syllabus; the museum loads on its own route |
| CMS | Payload CMS, inside the same Next.js app | CSP staff edit content and translations; licence fields required on images |
| Database | PostgreSQL (Supabase-hosted) | Shared by Payload and the app |
| Accounts and progress | Supabase Auth + a `progress` table | Optional sign-in; progress kept locally until then |
| 3D | three.js, React Three Fiber, drei | Scenes as React components |
| Collision | @react-three/rapier | Walls and plinths block movement |
| Camera tours | Spline paths in code; Theatre.js only if tours need visual authoring | Start simple |
| 3D assets | glTF (Draco or Meshopt) with KTX2 textures, made in Blender | Small files, fast loads |
| Device detection | detect-gpu | Chooses full, simplified or lightweight mode |
| Styling | CSP `tokens.css` + CSS Modules; Tailwind optional, mapped to tokens | Brand identical to csp.lk |
| Motion | Motion (Framer Motion) | Page and panel transitions |
| i18n | next-intl, `/en` and `/si` routes | Bilingual, place kept on switch |
| Search | MiniSearch, index built at build time | Small corpus, no search server |
| Tests | Vitest, Playwright, axe-core | Unit, end-to-end, accessibility |
| Hosting | Vercel (or Cloudflare) + CDN for 3D assets | Static pages at the edge |

## Repository structure

The target layout once all phases are done; each phase lists which parts it creates.

```text
csp-virtual-museum/
├── CLAUDE.md
├── docs/
│   ├── requirements.md
│   ├── design.md
│   ├── build-guide.md
│   └── progress.md
├── data/
│   └── seed/
│       ├── content.json          # philosophers, modules, links, videos
│       ├── books.json            # primary text exhibition
│       ├── tours.json            # 9 guided tours
│       └── halls.json            # hall layout and portrait order
├── public/
│   ├── brand/                    # logo-owl.jpg, fonts, covers
│   └── models/                   # .glb halls, portico, plinth, bust
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── page.tsx          # museum entrance (home)
│   │   │   ├── museum/[hall]/    # first-person halls
│   │   │   ├── texts/            # primary text exhibition
│   │   │   ├── tours/            # tour picker and player
│   │   │   ├── timeline/
│   │   │   ├── network/
│   │   │   ├── syllabus/[module]/
│   │   │   ├── philosophers/[slug]/   # study pages
│   │   │   ├── videos/  reading/  glossary/  progress/
│   │   │   └── sri-lanka/
│   │   └── (payload)/admin/      # CMS
│   ├── cms/collections/          # Payload collection configs
│   ├── components/
│   │   ├── csp/                  # header, footer, pills, cards, bands
│   │   ├── museum/               # HUD, minimap, exhibit panel, tour bar
│   │   └── syllabus/
│   ├── three/
│   │   ├── scenes/               # Entrance, Hall, TextExhibition, TourPlan, Timeline, Network
│   │   ├── objects/              # PortraitFrame, Bust, DisplayCase, Column
│   │   ├── controls/             # FirstPerson, Touch, TourCamera
│   │   └── quality.ts            # full / simplified / light tiers
│   ├── lib/                      # content queries, search index, progress
│   ├── i18n/  messages/en.json  messages/si.json
│   └── styles/tokens.css
├── scripts/seed.ts               # loads data/seed into Payload
└── tests/  e2e/  a11y/  unit/
```

## CLAUDE.md

Copy this block into `CLAUDE.md` at the repo root; Claude Code reads it at the start of every session.

```markdown
# CSP Virtual Museum of Philosophy

A bilingual (English/Sinhala) learning site for the Colombo School of Philosophy:
a first-person 3D museum, a 3D timeline and a structured syllabus, all linked.

## Read first
- docs/requirements.md — what to build (source of truth for scope)
- docs/design.md — how it looks and behaves (screens, tokens, 3D direction)
- docs/build-guide.md — phases and acceptance lists
- docs/progress.md — what is done; update it at the end of every session
- design/museum-concept/scene.html — the approved 3D museum design as working three.js
  code (portico, halls, frames, busts, display cases, tour plan); port it, don't redesign it
- design/atlas-prototype/ — earlier prototype of the timeline, network and syllabus

## Commands
- pnpm dev — run locally (http://localhost:3000)
- pnpm check — typecheck + lint + unit tests (must pass before commit)
- pnpm test:e2e — Playwright
- pnpm seed — load data/seed into Payload

## Non-negotiable content rules
- Never invent facts, quotations, books, dates, video links or affiliations.
- All content comes from Payload (seeded from data/seed). Missing content =
  a visible "To be added" placeholder, never made-up text.
- Never generate or fetch portraits. Use public/brand/stand-in-bust.svg with the
  label "Stand-in — licensed portrait to come" until an image with credit and
  licence is entered in the CMS.
- Nobody is shown as CSP-affiliated unless the record says csp_confirmed = true.

## Brand rules (CSP design system)
- Use src/styles/tokens.css variables only. No new colours.
- Work Sans for Latin, Noto Sans Sinhala for Sinhala. No serif headings.
- Gold (--color-accent) for one highlighted word per heading and small accents only.
- Pills for every control, cards with borders (no drop shadows), sentence case.
- Photographs grayscale; book covers in true colour.

## Code conventions
- TypeScript strict. Server components by default; "use client" only where needed.
- 3D lives in src/three; every scene must render in three quality tiers
  (full, simplified, light) and must have a 2D HTML equivalent.
- Every user-facing string goes through next-intl (messages/en.json, si.json).
- Respect reduced motion (useReducedMotion + the site's own toggle).
- Every interactive element reachable by keyboard; axe tests must pass.
- Small commits per task; never commit secrets (.env*).
```

## Phase 0 — Project setup

Result: an empty Next.js app that builds, with linting, tests and CI in place.

**You do first:** create a Supabase project (free tier is enough to start) and copy its database URL, project URL and anon key.

**Prompt for Claude Code**

```text
Read CLAUDE.md and docs/build-guide.md (sections Stack, Repository structure, Phase 0).

Set up the project in this folder:
1. Scaffold Next.js (App Router, TypeScript strict, src/ directory, ESLint) with pnpm.
   Check the current stable versions of Next.js, React, Payload, three, @react-three/fiber,
   @react-three/drei, @react-three/rapier, next-intl, motion, minisearch, detect-gpu,
   vitest, @playwright/test and @axe-core/playwright, and pin them in package.json.
2. Add Prettier, Vitest, Playwright (Chromium + WebKit + a mobile viewport) and axe.
3. Add scripts: dev, build, start, check (tsc --noEmit + eslint + vitest run), test:e2e, seed.
4. Create .env.example with DATABASE_URL, PAYLOAD_SECRET, NEXT_PUBLIC_SUPABASE_URL,
   NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SITE_URL. Add .env* to .gitignore
   except .env.example.
5. Create the empty folder tree from the Repository structure section.
6. Add a GitHub Actions workflow that runs pnpm install, pnpm check and pnpm build on push.
7. Create docs/progress.md with a checklist of Phases 0–9 and tick Phase 0.
Do not add any UI yet beyond a placeholder home page.
```

**Acceptance**

- [ ] `pnpm dev` serves a page at localhost:3000
- [ ] `pnpm check` and `pnpm build` pass
- [ ] `.env.example` exists; no real secret is committed
- [ ] CI runs green on the first push

## Phase 1 — Brand tokens, app shell, English and Sinhala

Result: every page shares the CSP header, footer, fonts and colours, in `/en` and `/si`.

**You do first:** place `tokens.css`, the Work Sans and Noto Sans Sinhala font files and `logo-owl.jpg` in `public/brand/`.

**Prompt for Claude Code**

```text
Read CLAUDE.md, docs/design.md (Visual system, Components) and build-guide Phase 1.

1. Move public/brand/tokens.css to src/styles/tokens.css and load it globally. Self-host
   Work Sans and Noto Sans Sinhala with next/font/local; set --font-sans and --font-si.
2. Set up next-intl with locales en (default) and si, routes /en/... and /si/...,
   messages/en.json and messages/si.json. Mark Sinhala content lang="si".
   For si strings I have not supplied, show the English text and log a
   "missing translation" warning in development. Never machine-translate.
3. Build CSP components in src/components/csp, matching design.md exactly:
   SiteHeader (owl logo 44px + "Colombo School of Philosophy" over
   "කොළඹ දර්ශන ගුරුකුලය", nav: Museum, Syllabus, Timeline, Primary texts,
   Philosophy in Sri Lanka, Courses -> https://csp.lk/en/courses/index.html; search slot;
   language switch that keeps the current path), FooterColophon (logo 64px, links to
   csp.lk courses, books, highlights, blog, Eidos by CSP on YouTube), Tag, SectionHeading
   (supports one <em className="hl"> gold word), PillButton (ink | paper | outline),
   Card (card-in-card), ManuscriptBand (navy panel), BookCard.
4. Add a reduced-motion context: reads prefers-reduced-motion and a header toggle,
   stored in localStorage.
5. Make a /[locale]/styleguide page showing every component and token for review.
6. Unit-test the language switch path logic.
Update docs/progress.md.
```

**Acceptance**

- [ ] Styleguide page matches the CSP design system (colours, Work Sans, pills, card-in-card)
- [ ] Switching language on any page keeps you on the same page
- [ ] Sinhala text renders in Noto Sans Sinhala with taller line height
- [ ] Keyboard focus ring visible on every control

## Phase 2 — Content model and seed data

Result: all content lives in Payload, editable at `/admin`, seeded from `data/seed/`.

**You do first:** put `content.json` in `data/seed/`; fill `.env` with the Supabase database URL and a long random `PAYLOAD_SECRET`.

**Prompt for Claude Code (use plan mode)**

```text
Read CLAUDE.md, docs/requirements.md (Content and accuracy rules → Content model)
and build-guide Phase 2. Inspect data/seed/content.json to learn its shape.

1. Install Payload into this Next.js app with the Postgres adapter, admin at /admin.
   Enable localization with locales en and si (en is the fallback).
2. Create collections in src/cms/collections (localized fields marked *):
   - Periods: slug, order, title*, rangeLabel*, start, end, difficulty, intro*,
     background*, questions*[], movements (rel), objectives*[], terms*[],
     arguments*[{name,text}], selfcheck*[{q,a}], discussion*[], reading[], videos (rel)
   - Philosophers: slug, name*, fullName*, born, died (nullable), datesLabel*, period (rel),
     hall (rel), place*, schools (rel Movements), difficulty, bio*, contributions*[],
     concepts*[], works[{title*, year}], criticisms*, understand*, reading[],
     referenceUrl, portrait (rel Media), cspConfirmed (bool, default false)
   - Movements, Concepts, GlossaryTerms, Videos (title, series, length, description*,
     philosophers rel, links[{label, source, url}], relatedReading, verifiedOn date)
   - Links: from (rel), to (rel), kind (influence | critique | affinity), note*
   - Halls: slug, number, title*, period (rel), philosophers (ordered rel), wing (main | world)
   - Books: slug, title*, author (rel), firstPublished, background*, arguments*,
     importance*, related (rel), introductions[], legalTexts[{label, url, licence}],
     cover (rel Media)
   - Tours: slug, title*, stops[{hall, philosopher?, book?, narration*, audio?}]
   - Publications (CSP's own books), Events (date, title*, line*), Courses (title*, duration, url)
   - Media: upload with required fields credit, licence, sourceUrl; alt*.
     Validation: a portrait cannot be published without credit + licence.
3. Write scripts/seed.ts that loads data/seed/content.json into these collections
   (idempotent: upsert by slug). Create halls from the hall table in
   docs/requirements.md (Virtual museum → Exhibition halls). Philosophers named there
   but missing from content.json (Saussure, Lévi-Strauss, Badiou, Meillassoux, Harman)
   get a record with name only and every other field marked "To be added".
   Halls 8–11 are created empty.
4. Write typed query helpers in src/lib/content.ts (getPeriod, getPhilosopher,
   getHall, getLinksFor, getBooks, getTours, ...), with unit tests against the seed.
Update docs/progress.md.
```

**Acceptance**

- [ ] `pnpm seed` runs twice without duplicates
- [ ] `/admin` shows 46 profiled philosophers plus the five name-only records, 7 periods, 82 links, 10 videos
- [ ] Saving a portrait without credit or licence is refused
- [ ] Switching the admin to Sinhala shows empty fields that fall back to English on the site

## Phase 3 — Syllabus

Result: the seven modules, a study page per philosopher, glossary and reading list, all as static pages in both languages.

**Prompt for Claude Code**

```text
Read CLAUDE.md, docs/requirements.md (Academic syllabus), docs/design.md
(Screens → 4 · Philosopher study page) and build-guide Phase 3.

Build with server components and static generation (generateStaticParams for every
period and philosopher, both locales):
1. /[locale]/syllabus — the seven modules in study order, each with progress bar.
2. /[locale]/syllabus/[module] — all module sections from the Periods collection:
   intro, background, questions, movements, key philosophers (cards), terminology,
   key arguments, reading, videos, objectives, self-assessment (answer revealed on
   click, <details>), discussion; section links at top; previous / next module.
3. /[locale]/philosophers/[slug] — the study page laid out as design.md screen 4:
   breadcrumb back to the museum hall; hero with tag "Study <name>", heading with one
   gold word, lead; side card (commitment, prerequisite, Begin unit, Back to museum);
   cards for objectives, historical background, method/key concepts;
   ManuscriptBand "Read the originals first" with works, primary reading, arguments to
   reconstruct, video; closing cards: discussion, related philosophers (from Links,
   labelled by kind), further reading; plus "Understand their philosophy" and criticisms.
   Fields missing in the CMS show "To be added" — never invented text.
4. /[locale]/philosophers — gallery with filters: period, movement, difficulty.
5. /[locale]/glossary (A–Z, filter) and /[locale]/reading (by module, then per philosopher).
6. "Back to museum" reads ?from=<hall>&pos=<x,z,yaw> from the URL and links back to it.
7. Playwright: visit every module and five philosopher pages in both locales; axe passes.
Update docs/progress.md.
```

**Acceptance**

- [ ] All 7 modules and every philosopher page build statically in `/en` and `/si`
- [ ] Study Socrates matches the concept image for screen 4
- [ ] Name-only philosophers show "To be added", not made-up text
- [ ] Self-assessment answers stay hidden until clicked

## Phase 4 — Timeline and knowledge network

Result: the 3D timeline, its 2D lifespan twin, and the network with four link types and a 2D switch.

**Prompt for Claude Code**

```text
Read CLAUDE.md, docs/requirements.md (3D timeline and knowledge network),
docs/design.md (Visual system, Interaction and motion) and build-guide Phase 4.

1. src/three/quality.ts: use detect-gpu to pick "full" | "simplified" | "light";
   allow override from a ?quality= param and a Lightweight mode toggle (localStorage).
2. /[locale]/timeline: React Three Fiber scene loaded with next/dynamic (ssr:false).
   Seven floating platforms in order, joined by a gold line; each philosopher a node
   (use the Bust component, a stand-in) on its period's platform, spaced by date.
   Controls: orbit, zoom, previous/next period buttons and ← → keys, overview.
   Hover tooltip: name, dates, movement, one line of bio. Select: draw that thinker's
   links (influence solid gold, critique dashed bronze, affinity dotted grey).
   Side list of the period's philosophers as buttons (keyboard and screen-reader path).
3. 2D lifespan chart (SVG, piecewise time axis, bars per philosopher, bands per period)
   under the 3D view; default view on screens under 760px and in light mode.
4. /[locale]/network: 3D graph (x = time, nodes clustered by movement) with a toggle
   to a 2D SVG diagram. Filters for each link kind plus "shared movement" (computed
   from schools, off by default). Selecting a node isolates its links and lists
   each link's evidence note.
5. Reduced motion: no glides or auto-rotate; cut instead.
6. Dispose three.js resources on route change. Playwright: both views load, a node
   can be selected by keyboard.
Update docs/progress.md.
```

**Acceptance**

- [ ] Timeline shows all seven periods in order with every philosopher
- [ ] The 2D chart lists the same people with correct dates
- [ ] Each link kind is distinguishable without colour (line pattern)
- [ ] Network works fully by keyboard in 2D mode

## Phase 5 — Museum core

Result: the entrance and Halls 1–7 can be walked in first person, with portraits on the walls and a 2D gallery fallback.

**You do first:** decide whether a 3D artist will model the portico and halls in Blender. If not, Claude Code builds them from primitives (as in the concept images) and you replace them later with `.glb` files of the same names.

**Prompt for Claude Code (use plan mode)**

```text
Read CLAUDE.md, docs/design.md (Screens 1–2, 3D art direction, Interaction and motion),
docs/requirements.md (Virtual museum) and build-guide Phase 5.
Port the entrance and hall from design/museum-concept/scene.html (s=entrance, s=hall):
keep its geometry, materials, colours, light values and camera positions.
Port the walk, the visitor, the doors and the outside-in entry from
design/walkthrough/index.html (makeDoors, openDoors, startIntro, toEntrance).

1. Home /[locale] = museum entrance scene: marble portico (fluted columns, stepped
   base, entablature with gold inscription "COLOMBO SCHOOL OF PHILOSOPHY", owl logo
   medallion in the pediment, lit doorway), night lighting per design.md. HTML overlay:
   SiteHeader, tag, "The virtual museum of philosophy" (gold "philosophy"), the
   tagline, pills Enter the museum / Take a guided tour / Lightweight mode.
   Main doors (src/three/objects/Doors): two bronze-navy leaves (close to color-ink)
   with a thin gold frame, two raised panels and a gold ring handle each, hinged on
   their outer edges; closed at first, warm light leaking from the gap and under them;
   a short lit vestibule (marble floor, navy walls, warm light) behind. openDoors(1.8 s)
   swings both leaves ~100° inward with ease-in-out while the interior light rises.
   Enter = the visitor walks across the forecourt (z ≈ +22), climbs the steps (feet
   follow each step), stops ~2 m from the doors, the doors open, the visitor walks
   through, then a 0.7 s fade into Hall 1; the visitor then walks by themselves
   (Walk myself). No narration, 1.5× the tour's walking speed.
   Reduced motion (device or site toggle): no walk or camera glide outside; the doors
   show open for 1 s, then a cut into Hall 1. Lightweight: same sequence, no
   reflections, one interior light. Optional soft door sound only if Sound is on
   (off by default).
2. src/three/objects: Column, PortraitFrame (gold frame, mat, image texture or the
   stand-in, paper name plate with name + dates, its own spotlight), Bust (stand-in),
   Plinth, Doorway (shows next hall name). Each loads a .glb from public/models
   if present, else builds from primitives.
3. Hall scene generated from the Halls collection: gallery about 14 × 44 m, navy
   walls, marble floor (subtle reflection only in "full"), gold dado rail, coffered
   ceiling with skylight strip, portraits alternating both walls ~9.5 m apart in the
   hall's order, bust at centre, stanchions, doorway to the next hall. Lazy-load the
   next hall when the visitor nears the doorway; fade between halls. Hall 1's entry
   wall carries the same pair of doors, standing open, with the night forecourt
   (dark-blue gradient, two lamp-post glows) visible through them. "Back to
   entrance" fades out, shows the visitor stepping outside and the doors closing
   behind them, then the entrance overlay returns.
4. Controls (src/three/controls): FirstPerson (W A S D / arrows, mouse look with
   optional pointer lock, eye height 1.7 m, @react-three/rapier walls), Touch
   (left joystick + drag to look, or tap floor hotspots in "simplified").
   E or click on the portrait under the reticle = select (Phase 6 opens the panel;
   for now log it). M toggles the minimap.
5. HUD overlay (src/components/museum): hall tag "Hall N of 7", hall name with gold
   word, date range and portrait count; reticle; "Look at a portrait" hint card with
   the name in view; bottom-left pills Guided tour / Halls / Lightweight mode with key
   hints; bottom-right minimap of all halls (8–11 shown, greyed if empty) with your dot.
6. Save position to the URL (?pos=x,z,yaw) so study pages can return you to it.
7. 2D fallback /[locale]/museum/[hall]?view=2d: a gallery grid of the same portraits
   with the same select behaviour; default in "light" quality and under 760px.
8. A visible portrait list beside the canvas for keyboard and screen readers.
Update docs/progress.md.
```

**Acceptance**

- [ ] Entrance matches concept image 1; Enter leads into Hall 1
- [ ] Enter: the visitor walks up the steps; the doors open (~100°) before the visitor reaches them and the visitor never passes through a closed leaf; the visitor arrives in Hall 1 in Walk myself mode
- [ ] Hall 1 shows the entry doors open onto the night forecourt; Back to entrance closes the doors behind the visitor and restores the overlay
- [ ] Reduced motion: doors shown open, then a cut into Hall 1 within 2 s, with no camera glide; no console errors
- [ ] Visitor can walk Halls 1–7 without passing through walls
- [ ] Every portrait shows name plate and stand-in label where no licensed image exists
- [ ] Phone shows the 2D gallery by default; lightweight 3D can be switched on
- [ ] Desktop holds a smooth frame rate in "full" (target agreed in requirements)

## Phase 6 — Exhibits, primary texts and guided tours

Result: selecting a portrait opens its exhibit; books can be explored and read; nine tours run end to end.

**You do first:** supply `data/seed/books.json` and `data/seed/tours.json` (Claude Code can draft the structure, but every fact and the narration text must come from you or be checked by CSP).

**Prompt for Claude Code (use plan mode)**

```text
Read CLAUDE.md, docs/design.md (Screens 3, 5, 6), docs/requirements.md (Exhibit panel,
Primary text exhibition, Guided tours) and build-guide Phase 6.
Port the exhibit panel, display cases and museum plan from design/museum-concept/scene.html
(s=exhibit, s=books, s=tours).

1. ExhibitPanel (src/components/museum): opens over the blurred hall when a portrait is
   selected; card-in-card, left portrait on navy with credit/licence line, right paper
   panel: tag (hall), name, dates + movement, then two columns — biography, major ideas,
   arguments and concepts | primary texts, influence (from Links), criticisms, watch
   (Videos). Buttons: Follow connections (opens network filtered to this person),
   Read the texts (primary text exhibition at their book), Explore this philosopher
   (camera moves toward portrait, paper fades in, go to /philosophers/[slug]?from=&pos=).
   Esc / Close returns focus to the hall at the same spot. Focus trapped while open.
2. Primary text exhibition /[locale]/texts: room of plinths with glass cases, one
   book per case (cover texture from the CMS, true colour), spotlight per case.
   Selecting a case opens the BookPanel (design.md screen 5): author and dates, title,
   background, main arguments, why it matters, related philosophers, introductions,
   "Read the original text" (legalTexts link, licence shown) and "Explore <author>".
   HTML list of all books beside the canvas. Seed books from data/seed/books.json;
   any book without legal text links shows "No legally available text listed yet".
3. Outside-in guided tour ("Take a guided tour" on the entrance; port startIntro from
   design/walkthrough/index.html): hide the overlay; a navy narration bar shows the tour
   name "A walk through the history of philosophy", the stop label, the subtitle
   (also in an aria-live region), Pause tour and Skip intro. The visitor starts on the
   forecourt; the camera eases from the hero view to a third-person shot (~2.4 m up,
   5 m back). Foot of the steps: "The Colombo School of Philosophy — the virtual museum
   of philosophy." Up the steps, a 1 s pause ~2 m from the doors: "Enter the history
   of thought." openDoors() while the camera rises and pulls back; the visitor walks
   through, the camera follows, 0.7 s fade into Hall 1, then the guided walk through
   Halls 1–7 continues. Pause tour freezes everything, including the doors mid-swing;
   Skip intro (Esc) cuts to Hall 1; Space pauses; Enter on the pill starts it.
   Reduced motion: as for Enter (doors open 1 s, cut), no auto-advance.
4. Tours /[locale]/tours: tour list (design.md screen 6) with a 3D overhead plan of the
   museum and the route drawn as a glowing gold line; stops as lit points.
   Tour player: camera follows an eased spline between stops inside the halls; at each
   stop the narration bar shows subtitles (and plays audio if present), with Pause
   tour, Next stop and Leave tour (visitor keeps control at that spot). Reduced motion
   = cut between stops, no auto-advance.
5. Playwright: run the outside-in tour (desktop 1440×900 and mobile 390×844): starts
   outside (z > 15); door rotation reaches ~100° before the visitor reaches the
   doorway; Hall 1 of 7 after the fade and the walk reaches the first portrait; Pause
   freezes position; Skip intro lands in Hall 1; reduced motion reaches Hall 1 within
   2 s; no console errors. Open Socrates' exhibit, go to his study page, come back to the same hall
   position; run one tour to the end; open Kant's book and its original-text link.
Update docs/progress.md.
```

**Acceptance**

- [ ] Exhibit panel matches concept image 3 and has all fields from the requirements
- [ ] Explore this philosopher → study page → Back to museum returns to the same spot
- [ ] At least the 11 required books are on display, each with legal-text status shown
- [ ] All 9 tours run, pause, skip and can be left mid-way
- [ ] "Take a guided tour" begins outside: narration bar with subtitles (announced by screen readers), the doors open, the visitor enters Hall 1 and the guided walk continues; Pause freezes the doors mid-swing; Skip intro, Space and Esc work

## Phase 7 — Sri Lanka, search, progress and videos

Result: the Philosophy in Sri Lanka gallery, site-wide search, saved progress, and the video library.

**You do first:** enter CSP's courses, publications (with covers) and events in `/admin`, or confirm the seed list in the prompt.

**Prompt for Claude Code**

```text
Read CLAUDE.md, docs/design.md (Screen 7), docs/requirements.md (Philosophy in Sri Lanka,
Learning tools) and build-guide Phase 7.

1. /[locale]/sri-lanka as design.md screen 7, from the Courses, Publications and Events
   collections only. Hero question "What does it mean to live philosophically?" with gold
   "philosophically"; courses card with See courses (csp.lk) and Watch on Eidos by CSP;
   publications grid (BookCard, true-colour covers, price or launch date); navy band of
   events; a card "Sri Lankan intellectual history — a gallery to be curated with CSP";
   link to csp.lk. Show a person as CSP-affiliated only when cspConfirmed = true.
   If the collections are empty, seed only these items (confirmed on csp.lk):
   courses — The Deconstruction Course (6 months), Postmodernism (6 months);
   publications — Philosophical Papers (ed. Ranga Manupriya, Rs. 1,650), Being and
   Thought (Vangeesa Sumanasekara, Rs. 950), An Introduction to an Alternative Nalinism
   (Vangeesa Sumanasekara, Rs. 500), Politics of Universality (Ranga Manupriya, Waranga
   de Silva, Vangeesa Sumanasekara, Rs. 950); events — book launch 25 August 2026,
   opening ceremony remarks 10 October 2025, Sunday Observer interview 21 September 2025.
2. Search: build a MiniSearch index at build time per locale (philosophers, concepts,
   movements, periods, books, videos, glossary). Header search box with keyboard
   navigation; results show type and difficulty; a difficulty filter.
3. Progress: mark philosophers and modules complete; store in localStorage; if the
   visitor signs in (Supabase Auth, email magic link), sync to a progress table
   (user_id, item_type, item_slug, completed_at) with row-level security so each user
   sees only their own rows. /[locale]/progress page with per-module bars and
   "next in sequence". Gold check on completed name plates in the museum.
4. /[locale]/videos: cards with a generated thumbnail (navy block, gold play disc,
   philosopher names), title, series, length, description, source and channel, every
   verified link, related reading; filter by period; a separate "Search further"
   section of clearly labelled YouTube/BBC search links.
Update docs/progress.md.
```

**Acceptance**

- [ ] Sri Lanka page matches concept image 7 and lists only CSP-confirmed items
- [ ] Searching "Kant", "dialectic" or "existentialism" finds the right items
- [ ] Progress survives a reload and syncs after sign-in
- [ ] No video card links to an unverified URL

## Phase 8 — Lightweight mode, accessibility, performance, tests

Result: the site works on a mid-range phone, by keyboard and with a screen reader, and has automated checks for the main journeys.

**Prompt for Claude Code**

```text
Read CLAUDE.md, docs/design.md (Responsive, accessibility and Sinhala),
docs/requirements.md (Technical, performance and accessibility) and build-guide Phase 8.

1. Quality tiers: verify every 3D scene in full / simplified / light. Light = no shadows,
   no reflections, one light per room, half-resolution textures, lower pixel ratio.
   Show the tier and a switch in the HUD.
2. Assets: convert all .glb to Meshopt/Draco and textures to KTX2 (add a scripts/
   optimise-assets.ts using gltf-transform). Lazy-load per hall. Load three.js only on
   3D routes. Run the Next.js bundle analyser and remove anything unused from client bundles.
3. Accessibility: axe on every route in both locales; keyboard-only run of the full
   journey (entrance → hall → exhibit → study page → back); focus trap in panels;
   44px touch targets; alt text required for every Media item; subtitles on narration.
4. Sinhala: check every screen at /si with long labels; fix any clipping; line heights
   per the CSP Sinhala scale.
5. Tests (Playwright, desktop + mobile viewport): the museum-to-syllabus journey, one
   tour, search, language switch keeping place, progress persistence, reduced motion
   (no camera glide). Add Lighthouse CI on /en, /en/syllabus/ancient,
   /en/philosophers/socrates with budgets agreed in requirements.
6. Write docs/qa-report.md with results and anything still failing.
Update docs/progress.md.
```

**Acceptance**

- [x] Lighthouse accessibility 100 on reading pages; axe clean on every route
- [x] The full journey works keyboard-only
- [x] Lightweight mode loads the first hall on a mid-range phone within the agreed budget
- [x] All Playwright tests pass in CI

## Phase 9 — Deployment and handover

Result: a live site at the address CSP chooses, with an admin guide for the staff who maintain content.

**You do first:** decide the address (for example `museum.csp.lk` or `csp.lk/museum`) and get DNS access; create the Vercel (or Cloudflare) project.

**Prompt for Claude Code**

```text
Read CLAUDE.md and build-guide Phase 9.

1. Prepare production config: environment variables documented in .env.example,
   Payload media stored in Supabase Storage (or S3-compatible) with a CDN, 3D models
   and textures served with long cache headers, security headers (CSP policy that
   allows only our own origins and Supabase), sitemap.xml and robots.txt for both locales,
   Open Graph images per page.
2. Write docs/deploy.md: step-by-step deploy to Vercel (build command, env vars,
   domain, running pnpm seed against production once), rollback, and backups of the
   Postgres database.
3. Write docs/admin-guide.md for CSP staff (plain language, with screenshots taken via
   Playwright): add a philosopher, add a Sinhala translation, upload a licensed portrait
   (credit and licence required), add a book or tour, confirm an affiliation.
4. Add a /[locale]/about page with credits: image sources and licences (generated from
   Media), content sources, and the team.
Update docs/progress.md and tick Phase 9.
```

**Acceptance**

- [ ] Production site live on the chosen address in both languages
- [ ] A CSP staff member adds a philosopher using only the admin guide
- [ ] Credits page lists every image's source and licence
- [ ] A database backup and a rollback have each been tried once

## What people must supply

Claude Code can build every screen, but these inputs have to come from CSP or a specialist; each is needed by the phase shown.

| Item | Needed by | Who |
| --- | --- | --- |
| Supabase project, database URL, keys | Phase 0 | Developer |
| CSP `tokens.css`, fonts, owl logo, book covers | Phase 1 | CSP (from its design system) |
| Sinhala translations of UI strings | Phase 1, then ongoing | CSP |
| Seed content `content.json` | Phase 2 | Provided with this guide |
| Profiles for Saussure, Lévi-Strauss, Badiou, Meillassoux, Harman, and other Hall 7 thinkers | Phase 3 | CSP faculty |
| 3D models of portico, halls, plinths, busts (optional; primitives used until then) | Phase 5 | 3D artist |
| Licensed portraits with credit and licence | Phase 5, before launch | CSP (image clearance) |
| `books.json`: 11+ primary texts with facts and legal text links | Phase 6 | CSP faculty, checked against sources |
| `tours.json`: 9 tours, stops and narration (EN/SI) | Phase 6 | CSP faculty |
| Narration audio (optional) | Phase 6 | Voice talent |
| Content for halls 8–11 (Indian, Buddhist, Chinese, Islamic) | Release 2 | CSP faculty or invited specialists |
| Sri Lankan intellectual history text | Phase 7 | CSP faculty |
| Performance budgets (load time, frame rate) | Phase 8 | CSP and developer |
| Address, DNS access, hosting account | Phase 9 | CSP |
