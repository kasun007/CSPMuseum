# Design document

> **2026-12-01.** The museum is now `design/museum`: the Blender-built building, with the tour, visitors, time of day, rain and sound brought across. The procedural walkthrough (`design/walkthrough`) was removed; sections below that name it describe that earlier version, which is in git history.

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
| Architecture | Greek-revival portico outside; a domed rotunda inside the doors; then long galleries (about 15 × 44 m) with coffered ceilings and skylight strips; doorways between halls with carved lintels naming the next hall |
| Walls | Each hall in its era's material and colour (see **Era styles** below), within the CSP palette plus muted era tones; doorway walls stay navy |
| Floor | Each era's floor from a CC0 texture set (travertine, stone, oak parquet, marble, polished concrete), with a soft reflection in the visitor's hall in full quality |
| Frames | By era: a niche with a stand-in bust (Hall 1), carved gilt (Halls 2–3), heavier carved gilt (Hall 4), thin black on a paper mat (Halls 5–7); a paper wall label beside each |
| Sculpture | Marble busts on plinths at hall centres; where a real sculpture exists, a licensed scan or photograph replaces the stand-in |
| Lighting | Low cool ambient; one warm spot per portrait; a warm pool on each bust; cool moonlight and warm uplights outside; light fog for depth |
| Display cases | Marble plinth, gold trim, near-invisible glass edges, one spot per case |
| Camera | Eye height 1.7 m, field of view about 58°; smooth acceleration; tours use eased paths between stops |
| Atmosphere | Faint ambient sound (footsteps, room tone), off by default; no music under narration |

### Era styles

Each of the seven halls has its own era, set by one row of the `STYLE` table in `design/walkthrough/index.html`. Colours stay within the CSP palette plus muted era tones. Floors and wall coverings use CC0 texture sets; their sources and licences are in `design/walkthrough/assets/textures/CREDITS.md`.

| Hall | Era | Walls and trim | Floor | Frames | Benches | Light |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Ancient | Warm stone; Greek key band on the dado rail | Travertine | Wall niche, stand-in bust on a plinth | Stone | Cool daylight |
| 2 | Medieval | Darker stone; arched doorways; tall narrow arched windows | Dark stone flags | Carved gilt | Oak | Candle-warm |
| 3 | Early modern | Oak panelling to 2.4 m; built-in bookshelves (untitled spines) between bays | Oak parquet | Carved gilt | Oak | Warm daylight |
| 4 | 19th century | Deep red damask | Marble | Heavy carved gilt, bead and corner rosettes | Red velvet, gilt legs | Warm lamplight |
| 5 | Phenomenology and existentialism | Plain off-white | Pale marble | Thin black on a paper mat | Black leather, steel | Neutral |
| 6 | Structuralism and post-structuralism | White | White marble with a grid of thin lines (1.5 m) | Thin black on a paper mat | Black leather, steel | Crisp |
| 7 | Contemporary | Polished concrete; a glass partition; cool LED strips | Polished concrete | Thin black on a paper mat | Steel | Cool LED |

- **Light per era.** The hemisphere light's colour and intensity, the picture spots and the skylight follow the visitor from hall to hall. In full quality, one shadow-casting light follows the visitor, so people, busts, cases and benches cast onto the floor. Each picture lamp has a soft glow.
- **Doorways.** Each doorway has a carved stone lintel with "Hall N · title · dates" in gold, and a marble sill where the floor material changes. Floors step 0.15 m up and down from hall to hall.
- **In every hall.** Two museum benches sit on the centre line, beside portraits, so the guided route passes 2.3 m to the side. One alcove holds the hall's key thinker as a stand-in bust with a paper label: Plato, Aquinas, Kant, Hegel, Heidegger, Derrida, Meillassoux (name only; dates and text to be added). Windows on the left wall look onto a night garden.
- **Book cases.** Each case holds an open book whose title page is drawn from the book record, with a page of text lines, a loose page and one generic object (inkpot, candle, quill or pocket watch).

### Rotunda

A round, domed hall between the entrance vestibule and Hall 1. Guided tours start here.

- **Floor.** A timeline mosaic in tesserae: seven coloured bands, one per syllabus period, with the period's name and dates as written in `data/seed/content.json`. It reads from the entrance toward Hall 1.
- **Dome.** Coffered, with an oculus of light at the top. In full quality, a soft shaft of light falls from it.
- **Doorways.**
  - North: to Hall 1, with a carved lintel.
  - South: the open bronze doors onto the night forecourt.
  - West: the wing for Halls 8–11, greyed and closed with a rope, signed "To be curated".

### Wall labels

- **Size and position.** A paper label 0.3 × 0.2 m, beside each portrait or niche on the right, at 1.55 m. White card back, paper face.
- **Content.**
  - Name in navy.
  - Dates in muted grey, or "Dates to be added".
  - A short gold rule.
  - One sentence from the philosopher's record in `content.json`, or "To be added".
  - In small type, the image credit and licence, or "Stand-in — licensed portrait to come" ("Stand-in bust" for niches).
- **Reading.** When the visitor stops at a portrait, on a tour stop or by clicking it, the camera moves to read the label with the edge of the exhibit in view. With reduced motion this is a cut.
- **Opening the exhibit.** The floating card is replaced by a short pill, "Open exhibit · name". The pill, or E, opens the exhibit panel; Esc or Close returns. Opening the panel pauses a running tour.

### Interface rules

- **Single panel style.** Every panel is CSP card-in-card: white outer card, 8 px padding, paper inner panel, 24 px radius, a border instead of a shadow, navy text and a gold accent. That covers the exhibit, book and mosaic panel, the museum map and the end card. Navy glass is used only for the bottom control bar and the guided-tour narration bar.
- **Quiet interface.** While the visitor walks, the control bar, map and hall title fade to 15% opacity after 2 s. A mouse move, touch, any key other than walking, or stopping brings them back.
- **Hall title.** On entering a hall, a large centred title ("Hall 3 · Early modern", with dates underneath) fades in over 2 s, then shrinks into the top-left corner. With reduced motion it appears in the corner straight away.
- **Pointer.** A small gold ring sits at the centre of the screen. Over a portrait, case, bench or doorway it grows and shows the object's name.
- **Transitions.** Changes of scene fade to navy (`#14263a`, not black) with the destination's name shown. Crossing a doorway gives a short navy fade with the hall's name. With reduced motion the doorway fade is skipped and scene changes are cuts.

### People

- **Mannequins.** Every other figure (guards, sitters, talkers) is a smooth, faceless mannequin: rounded torso, tapered limbs with ball joints, an egg-shaped head. Material is soft and matte in CSP neutrals (paper, sand, line, muted, ink-soft, text).
- **The visitor (2026-12-01).** The visitor you follow is a rigged cartoon man supplied as `design/museum/assets/models/visitor.glb` (made in Blender).
  - The file has a skeleton and three animations: Walk plays while moving (one clip is one stride, timed to the footsteps), Idle while standing, and Look while reading a label.
  - The model is used in every tier. With reduced motion the standing animations are still.
  - If the file is missing, the drawn cartoon visitor below is used instead.
- **The drawn visitor (2026-11-28, now the fallback).** The visitor you follow is a cartoon person, so it stands apart from the crowd.
  - Look: a big round head with a simple face (eyes, brows, nose, smile) and dark hair, a navy shirt with the gold scarf, dark trousers and shoes.
  - Shading: three-step toon shading, with a dark outline in full quality.
  - Joints: the same as the mannequins, so walking and sitting are unchanged.
  - It is a generic character, not a portrait of anyone (`makeCartoon` in `design/walkthrough/index.html`).
  - Faces stay featureless, and no figure depicts a real person.
  - The visitor wears navy with a gold scarf; guards wear navy with a small gold badge.
- **Who is there** (2026-11-30). More people in Halls 1 and 3, fewer in Halls 6–7.
  - A guard posted by each doorway, and a guard walking a slow loop in every hall (Halls 1–4 only in the light tier).
  - A member of staff behind the information desk in the rotunda.
  - A school group (a teacher and five students in white and navy, four in the light tier) moving slowly through Halls 1–2 and stopping at portraits.
  - A couple walking side by side round Hall 3.
  - In Hall 1, a student photographing a portrait with a phone, and someone sketching in a notebook on a bench.
  - A visitor on a bench in Halls 1, 3 and 5; two visitors talking in Halls 1, 3 and 4; visitors looking at portraits in every hall.
- **Behaviour.** See *Realism → Visitor behaviour*.

### Hall layout

- Portraits alternate on both long walls, about 9.5 m apart, at eye level.
- Velvet-rope stanchions keep a clear walking line down the centre.
- Each hall's entrance wall shows the hall name and dates; the far doorway leads to the next hall in study order.
- Halls 8–11 (Indian, Buddhist, Chinese, Islamic) form a wing of their own, reached directly from the entrance like the main loop, not appended after Hall 7, so they don't read as an afterthought. **Open question:** CSP to confirm the wing placement.

## Realism

The walkthrough prototype (`design/walkthrough/`) adds the small imperfections, fittings, place, light and sound that make a real museum. Each item works in the three quality tiers and with reduced motion. All text added in this pass is generic museum wording.

### Quality tiers

| Tier | Who gets it | What it adds or drops |
| --- | --- | --- |
| Full | Desktop by default | Everything: post-processing, shadows, reflections, wear shaders, all props, rain particles, head bob |
| Simplified | `?quality=simplified` | No post-processing; fewer props (no sockets, thermostats or security cameras); otherwise as full |
| Light | Under 760 px, the site's Lightweight mode, or `?quality=light` | None of the heavy effects: no post-processing, shadows, reflections, wear shaders, normal maps, rain particles, picture glass or craquelure, no sprinklers or vents; the tuk-tuk is parked; fewer walkers |

### Wear rules

- **Floors.** Each tile has its own cut of the stone and a tint within ±3%, with darker grout between tiles.
  - A more polished band runs down each hall's walking line, and grime gathers along the skirting and in the corners.
  - Halls 1–2 have a few hairline cracks.
- **Dust.** A faint dust layer sits on top-facing surfaces above 0.9 m (frame tops, plinths, lintels), inside the museum only.
- **Glass.** The cases carry fingerprints and smudges, mostly at hand height.
- **Variation.**
  - Every marble block and wall panel varies slightly in texture position and tint.
  - Frames hang with tilts of at most 0.3° and height offsets of at most 1 cm.
  - Each rope sags a little differently.
  - All variation is seeded, so it is the same on every visit.

### Museum fittings

- **In every hall:**
  - a green exit sign beside each doorway lintel;
  - a brass floor plaque with the hall number inside each doorway;
  - an extinguisher cabinet in a recess;
  - sprinklers and air vents in a regular grid between the beams;
  - sockets, a thermostat and one dome security camera;
  - black ceiling tracks with a head aimed at every portrait (the real spotlights sit at those heads).
- **In the rotunda** (between the vestibule and Hall 1):
  - an information desk in wood and marble, with a member of staff;
  - a cloakroom counter;
  - a door with a toilets sign;
  - a donor wall headed "With thanks", with blank engraved plates and no names.
- **On cases and plinths:** "Please do not touch" cards on every case, plinth and library bookcase.
- **Closed doorways:** the doorways to Halls 8–11 are closed with a rope and a stand sign: "Gallery being prepared" and "Indian, Buddhist, Chinese and Islamic philosophy".

### The Sri Lankan setting

- **Forecourt:**
  - wet granite paving that mirrors the lamps, more strongly near the lamp posts;
  - a low laterite wall with a gate;
  - stylised coconut palms and frangipani;
  - a road beyond the east wall where a tuk-tuk passes every 40–60 s (parked in the light tier and with reduced motion);
  - a distant night skyline with lit windows;
  - a warm, humid haze.
- **Courtyard.** An open court of 24 m lies between Hall 3 and Hall 4, so Halls 4–7 start 24 m further on.
  - Deep verandas on slim columns sit under terracotta tile roofs, with red-oxide cement floors.
  - The open court has granite paving, a long reflecting pool, a frangipani in a planter, lanterns and benches, and the sky above.
  - The guided tour walks along the west veranda.
- **Sky.** Over the forecourt and courtyard: a gradient dome, stars, a moon and a few slow clouds (still with reduced motion).

### Camera and lens (post-processing per tier)

- **Full tier only.** The post-processing scripts load only in the full tier. The chain runs:
  1. Soft contact shading (SAO) at half resolution, from a depth-only pass.
  2. Depth of field: off while walking, easing in over 0.6 s when the visitor stops at a portrait or case, focused on it; never with reduced motion.
  3. Low bloom for lamps, skylights and doorways.
  4. A colour grade: slightly warm highlights, slightly cool shadows.
- **Eye adaptation.** Each space has its own exposure, and the eye eases toward it over about 1.5 s.
- **Head bob.** In Eye view while walking, at most 2 cm up and down and 1.2 cm to the side. It is off with reduced motion and in the light tier.

### Sound

- **Generated in the page.** All sound uses Web Audio, with no audio files (`design/walkthrough/assets/audio/CREDITS.md`).
- **Off by default.** The Sound pill turns it on and opens a small card with a volume slider. Sound mutes while the tab is hidden.
- **Room tone and reverb per space:** long in the rotunda and vestibule, medium in the halls, short in Hall 3, the library and the courtyard, and open outside.
- **Footsteps** match the floor (stone, wood, carpet, wet paving) and follow the walk cycle and its speed.
- **Ambient layers:**
  - murmurs where other visitors are;
  - a distant door now and then;
  - a guard's footsteps;
  - outside, crickets, traffic and the passing tuk-tuk, fading as the doors close behind the visitor;
  - rain when it rains.

### Visitor behaviour

- **Walkers.** Walkers move between stops beside the portraits, 3.6 m from the centre line and off the tour's walking line.
  - Students keep their places behind the teacher, and the teacher turns to them at each stop.
  - The couple walks side by side.
- **Making way.** Everyone standing or walking steps aside when the visitor comes within 1.2 m and stays clear until the visitor passes. Some turn their heads as the visitor passes.
- **People who stay put.** Seated people and posted guards stay where they are; posted guards still block the way in Walk myself.
- **The guided tour** never collides with anyone.
- **Reduced motion.** Walkers stand still.

### Time-of-day rules

- **Following Colombo.** Light follows the time in Colombo (Asia/Colombo):

  | Time | From |
  | --- | --- |
  | Morning | 05:30 |
  | Midday | 09:30 |
  | Golden afternoon | 14:30 |
  | Evening (lamps on) | 17:45 |
  | Night | 19:30 |

- **The Time control** (on the entrance and in the bar) offers "Now in Colombo" and the five times; `?time=` picks one.
- **What each time sets:**
  - the sky, outside light, haze, lamps and skyline windows;
  - the halls' skylights, light shafts and window views;
  - the courtyard's light and lanterns;
  - the exposure.
- **Transitions** ease over about 2.5 s and cut with reduced motion.
- **Monsoon rain** (the Time card or `?rain=1`):
  - a greyer, darker scene;
  - rain outside and in the courtyard (not in the light tier);
  - streaks on the skylights and ripples on the pool;
  - a wet courtyard;
  - rain sound.

### Blender models (2026-12-01)

- **What.** Detailed geometry is modelled in Blender by a script, `design/walkthrough/blender/make_models.py`, and exported to `design/walkthrough/assets/models/*.glb`.
  - Architecture: fluted portico columns with Attic bases and Doric capitals; fluted pilasters in the rotunda and halls; the rotunda dome with recessed coffers; crown cornices with dentils; turned veranda columns; half-round roof tiles; moulded case pedestals; turned stanchions.
  - Exhibits and furniture: carved gilt frames (lip, cove, bead, ogee, roll), oak, velvet (tufted) and stone benches, a generic stand-in bust and its pedestal.
  - People: a fused mannequin torso, an egg head and capsule limbs; the cartoon visitor's round head and hair.
  - Trees: a ringed palm trunk with real leaflets; a forking frangipani with leaf rosettes and five-petalled flowers.
- **Rules.**
  - The files hold geometry only; the walkthrough applies its own materials, wear shaders and lighting.
  - Every model keeps the same size and joints as the drawn shape it replaces, so collisions, the tour and the animation are unchanged.
  - Full and simplified tiers load the models; the light tier keeps the drawn geometry.
  - If a file is missing, the drawn geometry stays.
  - Nothing depicts a real person.
- **Rebuilding.** Run `/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup -P design/walkthrough/blender/make_models.py -- design/walkthrough/assets/models`.

### Performance

- **Distance culling.** Museum objects more than about 60 m away along the halls are not drawn, which cuts a hall view from about 8,000 to about 1,500 draw calls.
- **Instancing.** Repeated fittings and trees are instanced.
- **Debug overlay.** `?debug=1` shows frame time, CPU time, draw calls, triangles and the tier.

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
| Between halls | Walk through the doorway; short navy fade with the hall's name; large hall title docks into the corner | about 0.6 s, title 2 s |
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
