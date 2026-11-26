# Design document

Nov 25, 2026 · @Kasun

How the Virtual Museum of Philosophy looks and behaves, built on the Colombo School of Philosophy design system.

## Design principles

The site has two rooms that share one brand: a dark 3D **museum** that invites exploration, and calm paper **reading pages** for study. Moving from a portrait to its study page should feel like walking out of a gallery into a library.

1. **The school first.** CSP's logo, name stack, colours and Work Sans appear on every screen; nothing looks like a separate product.
2. **Read the originals.** Wherever a summary appears, the path to the primary text is one step away and visually stronger than further summaries.
3. **Gold means one thing.** Antique gold marks the single most important word or action on a screen, documented influence lines, and focus. Never body text.
4. **Atmosphere serves reading.** Cinematic lighting stays in the museum; any panel with more than two lines of text sits on paper with navy ink.
5. **Honest images.** Every portrait shows its source and licence; stand-ins are labelled as stand-ins.
6. **Same content, any device.** Every exhibit reachable in 3D is also reachable in 2D, by keyboard, and in Sinhala.

## Information architecture

The museum entrance is the home page; from it a visitor reaches three connected parts, and the header gives one-click access to each from anywhere.

![Site map: three parts, 16 sections](images/site-map.png)

The header navigation is: Museum · Syllabus · Timeline · Primary texts · Philosophy in Sri Lanka · Courses (to csp.lk), plus search and the language switch. Every philosopher appears in four places — portrait, exhibit panel, timeline node and study page — and each links to the other three.

## Visual system

All values come from the CSP design system (v3); the museum adds only 3D materials, never new UI colours.

### Colour

| Token | Value | Use |
| --- | --- | --- |
| color-ink | #14263a | Headings, filled buttons, dark panels, museum walls and HUD panels |
| color-ink-soft | #22384f | Hover on navy; borders on dark panels |
| color-text | #2b3138 | Body text on paper |
| color-muted | #5d6570 | Dates, labels, captions (not on navy) |
| color-paper | #f6f5f1 | Reading-page background; inner card panels; text on navy |
| color-surface | #ffffff | Cards, header bar, light pill buttons |
| color-line | #e3e1db | Card borders and dividers |
| color-accent | #a8834a | Antique gold: one highlighted heading word, frames, rails, dots (24 px and up as text) |
| color-accent-deep | #7d5f2c | Gold at text size: links, small labels, focus ring |
| color-tint | #efe8da | Sand: secondary text on navy, gradient ends |

Knowledge-network lines extend this: documented influence = solid gold; critique = dashed bronze; affinity = dotted grey; shared movement = faint grey. **Open question:** CSP to approve these as additions to its palette.

### Type

| Style | Size / line | Weight | Use |
| --- | --- | --- | --- |
| display | 58 / 64 px, −0.02em | 500 | One hero line per screen (entrance, page titles) |
| heading | 48 / 56 px, −0.02em | 400 | Section headings; one gold word allowed |
| title | 24 / 30 px | 500 | Card, book, philosopher and tour titles |
| lead | 20 / 30 px | 400 | Intro paragraphs |
| body | 16 / 24 px | 400 | Running text, max 38rem wide |
| small | 14 / 20 px | 400 | Card text, meta lines, plates |
| tag | 11 / 16 px, 0.06em, uppercase | 500 | Tag pill above headings |
| si-heading | 40 / 60 px | 500 | Sinhala headings (Noto Sans Sinhala) |
| si-body | 16 / 30 px | 400 | Sinhala running text |

### Space and shape

- 4 px base: 4, 8, 12, 16, 24, 32, 48, 64, 96 px. Sections 96 px apart (64 px on mobile).
- Radius: inputs 8 px, inner panels 16 px, cards 24 px, dark panels 30 px, every control a 100 px pill.
- Card-in-card: white card, 8 px padding, paper inner panel. Borders, not shadows (one float shadow for overlays).

### Imagery

- Portraits and photographs in black and white with raised contrast (`grayscale(1) contrast(1.1)`), so gold stays the only colour.
- Book covers in true colour.
- Every image carries a credit line in `small` under it or on its museum plate.

## Screens

Seven key screens define the experience; the concept image for each follows its description.

### 1 · Museum entrance

- Full-screen 3D portico at night: marble columns, stepped base, inscription "COLOMBO SCHOOL OF PHILOSOPHY" in gold on the entablature, the owl logo as a medallion in the pediment, warm light from the doorway.
- Header: logo + name stack left; English / සිංහල switch right.
- Bottom, over a navy gradient: tag pill, display line "The virtual museum of *philosophy*" (gold word), the tagline in quotes, then **Enter the museum** (paper pill with gold dot), **Take a guided tour** and **Lightweight mode** (outline pills).

![Concept: museum entrance](images/concepts/1-museum-entrance.png)

### 2 · Exhibition hall (first person)

- A long gallery: navy walls, marble floor with soft reflections, gold dado rail, coffered ceiling with a skylight strip, framed portraits lit by individual spots, a bust on a pedestal at the centre, a lit doorway to the next hall with its name.
- HUD: hall tag ("Hall 1 of 7"), hall name with one gold word, date range and portrait count; a centre reticle; a "Look at a portrait" card naming the portrait in view; bottom-left pills (Guided tour, Halls, Lightweight mode) with key hints; bottom-right minimap of all eleven halls with the visitor's dot.

![Concept: Hall 1, Ancient philosophy, first-person view](images/concepts/2-hall-1-ancient-philosophy.png)

### 3 · Exhibit panel

- Opens over the blurred hall as one white card-in-card: left, the portrait on navy with its credit; right, paper panel with tag, name (display), dates and movement, then two columns of fields (biography, major ideas, arguments and concepts | primary texts, influence, criticisms, watch).
- Actions bottom-right: **Follow connections**, **Read the texts** (outline pills), **Explore this philosopher** (navy pill, gold dot). Close returns to the same spot.

![Concept: Socrates exhibit panel (portrait is a labelled stand-in)](images/concepts/3-exhibit-socrates.png)

### 4 · Philosopher study page ("Study Socrates")

- Paper page with the standard header and a breadcrumb back to the museum.
- Hero: tag ("Study Socrates · Module 1"), heading with one gold word, lead paragraph; side card with commitment, prerequisite, **Begin unit** and **Back to museum**.
- Three cards: objectives, historical background, method. One navy band, "Read the originals first": the dialogues list, primary reading, arguments to reconstruct, video. Three closing cards: discussion, related philosophers, further reading.

![Concept: Study Socrates syllabus page](images/concepts/4-study-socrates-syllabus.png)

### 5 · Primary text exhibition

- 3D room of marble plinths with glass cases and gold trims, each holding one book under a spotlight; the selected case is lit more strongly.
- Right panel (card-in-card) for the selected book: author and edition dates, title, background, main arguments, why it matters, related philosophers, introductions; **Read the original text** (navy) and **Explore [author]**; the source of the legal text in `small`.

![Concept: primary text exhibition with Kant's Critique of Pure Reason selected](images/concepts/5-primary-text-exhibition.png)

### 6 · Guided tours and museum plan

- Left card: tag "Guided tours", heading "Choose a *route*", the nine tours as rows; the active tour a navy pill with gold dot; duration and narration languages below.
- Centre: 3D overhead plan of the museum (entrance, halls 1–7, halls 8–11, primary texts, Philosophy in Sri Lanka) with the tour route as a glowing gold line and stops as lit points; halls on the route tinted gold.
- Bottom: navy narration bar with play/pause disc, current stop, subtitle text, **Pause tour** and **Next stop**.

![Concept: guided tours and museum plan, From Kant to Hegel](images/concepts/6-guided-tours-and-museum-plan.png)

### 7 · Philosophy in Sri Lanka

- Paper page. Hero: tag, heading "What does it mean to live *philosophically*?", CSP introduction; side card with the courses running, **See courses** and **Watch on Eidos by CSP**.
- "Our *publications*": six book cards with true-colour covers, author, price or launch date.
- Navy band of recent activities (date, title, line). Two closing cards: the Sri Lankan intellectual history gallery (to be curated with CSP), and a link to csp.lk.

![Concept: Philosophy in Sri Lanka](images/concepts/7-philosophy-in-sri-lanka.png)

## 3D art direction

The working three.js source of every concept scene is in `design/museum-concept/` (see `design/README.md`); its values are the reference for this section.

![3D design: marble portico at night](images/3d/entrance.png)

![3D design: Hall 1 gallery](images/3d/hall.png)

![3D design: a portrait on the hall wall](images/3d/portrait-wall.png)

![3D design: primary text exhibition](images/3d/display-cases.png)

![3D design: overhead museum plan](images/3d/museum-plan.png)

The museum is a classical building rendered at night: marble is the brightest thing on screen, navy holds the space, gold appears only as trim and light.

| Element | Direction |
| --- | --- |
| Architecture | Greek-revival portico outside; inside, long galleries (about 14 × 44 m) with coffered ceilings, skylight strips, doorways between halls carrying the next hall's name |
| Walls | Matte navy close to `color-ink`, marble dado, thin gold rail |
| Floor | Large marble tiles with subtle veining and a soft reflection (about 20%) |
| Frames | Gold, slightly metallic, dark inner mat; name plate in paper with navy Work Sans |
| Sculpture | Marble busts on plinths at hall centres; where a real sculpture exists, a licensed scan or photograph replaces the stand-in |
| Lighting | Low cool ambient; one warm spot per portrait; a warm pool on each bust; cool moonlight and warm uplights outside; light fog for depth |
| Display cases | Marble plinth, gold trim, near-invisible glass edges, one spot per case |
| Camera | Eye height 1.7 m, field of view about 58°; smooth acceleration; tours use eased paths between stops |
| Atmosphere | Faint ambient sound (footsteps, room tone), off by default; no music under narration |

### Hall layout

- Portraits alternate on both long walls, about 9.5 m apart, at eye level.
- Velvet-rope stanchions keep a clear walking line down the centre.
- Each hall's entrance wall shows the hall name and dates; the far doorway leads to the next hall in study order.
- Halls 8–11 (Indian, Buddhist, Chinese, Islamic) form a wing of their own, reached directly from the entrance like the main loop, not appended after Hall 7, so they don't read as an afterthought. **Open question:** CSP to confirm the wing placement.

## Components

Reading-page components reuse the CSP system as they are; museum components are new and follow the same tokens.

| Component | Source | Used on |
| --- | --- | --- |
| SiteHeader (logo, name stack, nav, language switch) | CSP system | Every screen; on museum screens over the 3D view |
| Tag pill + SectionHeading | CSP system | Every page and panel heading |
| Pill buttons (navy, paper, outline) | CSP system | All actions |
| Card-in-card | CSP system | Study pages, exhibit panel, book panel, tour list |
| ManuscriptBand (navy panel) | CSP system | "Read the originals first", recent activities |
| BookCard | CSP system | Sri Lanka publications, reading lists |
| VideoList / video-thumb | CSP system | Watch sections, video library |
| FooterColophon | CSP system | Reading pages |
| Museum HUD (hall tag, reticle, hint card, key hints) | New | Halls |
| Minimap | New | Halls, tours |
| Portrait frame + name plate | New (3D) | Halls |
| Exhibit panel | New, from card-in-card | Over halls |
| Display case + book panel | New | Primary text exhibition |
| Tour list + narration bar | New | Guided tours |
| Connection graph (3D and 2D) | New | Knowledge network, exhibit "Follow connections" |
| Lifespan timeline (2D) | New | Timeline, phone default |
| Progress bar + completion mark | New | Modules, study pages, progress page |

## Interaction and motion

Motion is slow and purposeful: it moves the visitor through space and never decorates a reading page.

### Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Walk | W A S D or arrow keys | Left-thumb joystick, or tap a floor hotspot |
| Look | Mouse drag (pointer lock optional) | Drag with one finger |
| Open portrait | E or click when the reticle is on it | Tap the portrait |
| Map | M | Map button |
| Close panel | Esc or Close | Close |
| Next / previous hall | Doorway, or Halls menu | Halls menu |
| Keyboard-only | Tab through a portrait list beside the 3D view; Enter opens the exhibit | — |

### States

- Portrait in view: frame brightens slightly; hint card names it.
- Hover (pointer): frame gains a gold edge; cursor becomes a pointer.
- Selected: hall blurs behind the exhibit panel; the portrait stays lit.
- Completed philosopher: small gold check on the name plate and in lists.
- Focus (keyboard): 2 px `color-accent-deep` outline, 3 px offset; `color-paper` on navy.

### Transitions

| Moment | Motion | Duration |
| --- | --- | --- |
| Enter the museum | Camera glides through the doorway into Hall 1 | about 1.5 s |
| Between halls | Walk through the doorway, short fade | about 0.6 s |
| Open exhibit | Background blur, panel rises 8 px and fades in | about 0.3 s |
| Explore this philosopher | Camera moves toward the portrait, paper fades over | about 0.7 s |
| Back to museum | Paper fades out to the saved position | about 0.5 s |
| Tour stop to stop | Eased camera path | 2–4 s |

**Reduced motion** (header control, or the device setting) replaces every camera move with a cut, removes floating and dust, and turns off auto-advance in tours.

## Responsive, accessibility and Sinhala

Every screen has a defined layout at three widths, meets WCAG 2.2 AA contrast, and works fully in Sinhala.

### Breakpoints

| Width | Museum | Reading pages |
| --- | --- | --- |
| 1100 px and up | Full 3D, HUD as designed, exhibit panel two columns | Content 1240 px max, sticky side card |
| 760–1099 px | Simplified 3D, tap hotspots, exhibit panel one column | Side card moves under the hero |
| Under 760 px | 2D hall galleries and 2D timeline by default; optional lightweight 3D | Single column; sections 64 px apart |

### Accessibility

- Text contrast 4.5:1 or better; gold only at 24 px and up as text (`color-accent-deep` for small gold text).
- Every 3D exhibit mirrored in an HTML list (portraits, books, tour stops) for keyboard and screen-reader users.
- 44 px minimum touch targets; no information carried by colour alone (link types also differ in dash pattern and are named in words).
- Captions for narration and videos; alt text for every portrait and cover.

### Sinhala

- Noto Sans Sinhala with the CSP Sinhala scale (headings 40/60, body 16/30); Sinhala lines need about 25% more line height than English.
- Layouts allow labels to grow by up to 40% without truncation; buttons wrap rather than clip.
- Philosophers' names: Sinhala transliteration with the original name in brackets on first use. **Open question:** CSP to supply or approve the transliteration list.
- The language switch keeps the visitor's place, in the museum and on reading pages.
