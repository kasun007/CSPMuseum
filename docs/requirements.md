# The Virtual Museum of Philosophy — Requirements

Colombo School of Philosophy · Nov 25, 2026 · @Kasun

## Summary

The Colombo School of Philosophy (CSP) will publish a bilingual (English and Sinhala) digital learning experience that joins three parts: a structured academic syllabus, a 3D timeline of philosophy, and a virtual 3D museum. It complements csp.lk; it does not replace the school's institutional site.

The central idea, from the brief: *Do not simply learn about philosophy. Enter into the history of thought, confront the ideas of great thinkers, read their works, and develop the capacity to think philosophically.*

**Audience.** Anyone in Sri Lanka curious about philosophy, from first-time readers to CSP course participants. No prior training assumed.

**The three experiences**

| Experience | Purpose | Main surface |
| --- | --- | --- |
| Virtual museum | Inspire exploration: walk the halls, look at portraits, open exhibits | First-person 3D museum with guided tours |
| 3D timeline | Show how ideas developed, overlapped and answered each other | 3D timeline of periods and thinkers, with a 2D alternative |
| Academic syllabus | Structured study: objectives, primary texts, arguments, discussion | Clean reading pages per module and per philosopher |

Every philosopher and period must link across all three: a visitor who selects a portrait can open its exhibit, then select **Explore this philosopher** to reach the syllabus page, and return to the museum where they left off.

![Visitor route: museum to syllabus and back](images/visitor-route.png)

The exhibit panel is the hinge: it opens the study page or the primary texts, and the study page always returns the visitor to where they were in the museum.

Look, layout, screens and interaction are specified in the design document: [design.md](design.md)

## Scope and priorities

The first release delivers the museum entrance, all seven Western halls, the syllabus for every period, and the museum-to-syllabus link; non-Western halls, narration and Sinhala text follow in a second release.

| Requirement | Priority | Release |
| --- | --- | --- |
| CSP branding, logo, English UI | Must | 1 |
| Museum entrance and halls 1–7 with portraits | Must | 1 |
| Exhibit panel with **Explore this philosopher** | Must | 1 |
| Syllabus: 7 modules + one page per philosopher | Must | 1 |
| 3D timeline with 2D alternative | Must | 1 |
| Primary text exhibition (11 books minimum) | Must | 1 |
| Search, glossary, progress tracking | Must | 1 |
| Lightweight mode, keyboard access, reduced motion | Must | 1 |
| Knowledge network (3D with 2D switch) | Should | 1 |
| Guided tours (9) with automatic camera | Should | 1 |
| Philosophy in Sri Lanka gallery | Should | 1 |
| Halls for Indian, Buddhist, Chinese and Islamic philosophy | Must | 2 |
| Full Sinhala translation of content | Must | 2 |
| Spoken narration for tours (English and Sinhala) | Could | 2 |
| User accounts and cross-device progress | Could | 2 |

**Out of scope:** replacing csp.lk, course registration, online payment (CSP orders run through WhatsApp and bank deposit), and AI-generated portraits presented as authentic.

## Brand and identity

The experience uses CSP's existing design system ("Colombo School of Philosophy", v3), so it reads as part of the school, not as a separate product.

- **Name and logo:** "Colombo School of Philosophy" over **කොළඹ දර්ශන ගුරුකුලය**, beside the CSP owl logo (44 px in the header, 64 px in the footer). Never recolour or crop the logo.
- **Colour:** paper `#f6f5f1`, navy ink `#14263a`, antique gold `#a8834a` (text-size gold `#7d5f2c`), sand tint `#efe8da`. Gold is the only accent and never body text.
- **Type:** Work Sans for all text, Noto Sans Sinhala for Sinhala; big headings light (400–500), tracked tight. The design system rules out serif headings.
- **Shape:** pill buttons, rounded cards (24 px), card-in-card surfaces, borders rather than shadows.
- **Imagery:** black-and-white photography; book covers in true colour.
- **Voice:** sentence case, "we" to "you", no hype. The only uppercase is the small tag pill and the carved inscription on the museum entrance.
- **Motto:** csp.lk shows no formal motto. Its headline question, "What does it mean to live philosophically?", serves as the institutional line. **Open question:** CSP to confirm or supply an official motto.
- **Entrance text (from the brief):** COLOMBO SCHOOL OF PHILOSOPHY · The virtual museum of philosophy · "An exploration of human thought, existence, knowledge and reality." · **Enter the museum**.
- **Links to CSP:** [courses](https://csp.lk/en/courses/index.html), [books](https://csp.lk/en/books/index.html), [features](https://csp.lk/en/highlights/index.html), [blog](https://csp.lk/en/blog/index.html), [Eidos by CSP on YouTube](https://www.youtube.com/@EidosbyCSP).
- **Languages:** every page in English and Sinhala, with a language switch on every screen and `lang="si"` on Sinhala text.

## Virtual museum

The museum is a first-person 3D building with an entrance, eleven exhibition halls, a primary text exhibition and a Sri Lanka gallery; every portrait opens an exhibit that links to the syllabus.

### Entrance

- Marble portico with columns, steps, cinematic night lighting and gold accents; CSP inscription and owl medallion.
- Entrance text as in Brand and identity, plus **Enter the museum**, **Take a guided tour** and **Lightweight mode**.

### Exhibition halls

| Hall | Philosophers (minimum) |
| --- | --- |
| 1 · Ancient philosophy | Thales, Socrates, Plato, Aristotle, Heraclitus, Parmenides, Epicurus |
| 2 · Medieval philosophy | Augustine, Avicenna, Al-Ghazali, Averroes, Thomas Aquinas |
| 3 · Renaissance and early modern | Machiavelli, Francis Bacon, Descartes, Spinoza, Locke, Hume, Kant |
| 4 · German philosophy and the 19th century | Hegel, Schopenhauer, Kierkegaard, Marx, Nietzsche, John Stuart Mill |
| 5 · Phenomenology and existentialism | Husserl, Heidegger, Sartre, Simone de Beauvoir, Camus |
| 6 · Structuralism and post-structuralism | Saussure, Lévi-Strauss, Foucault, Derrida, Deleuze, Lacan |
| 7 · Contemporary philosophy | Badiou, Meillassoux, Harman, Žižek, Butler, others to be chosen |
| 8 · Indian philosophy | To be curated |
| 9 · Buddhist philosophy | To be curated |
| 10 · Chinese philosophy | To be curated |
| 11 · Islamic philosophy | To be curated (may share figures with Hall 2) |

### Portraits

- Every philosopher gets a large framed portrait with a name plate (name, dates).
- Use historically appropriate sources: photographs where they exist; otherwise paintings, engravings or classical sculpture.
- Every image carries a credit line and a recorded licence (public domain or explicit permission). No AI-generated portrait may be presented as authentic.

### Navigation

- Desktop: W A S D to walk, mouse to look, E or click to open a portrait, M for the map.
- Mobile: touch joystick and drag-to-look, or tap-to-move hotspots.
- A minimap shows all halls and the visitor's position; room transitions fade between halls.

### Exhibit panel

Opens over the hall when a portrait is selected. Fields: full name, lifespan, period, movement, biography, major ideas, important publications, famous arguments and concepts, historical influence, criticisms, primary texts to read, video lectures. Buttons: **Explore this philosopher** (to the syllabus page), **Follow connections**, **Read the texts**, Close (back to the same spot in the hall).

### Primary text exhibition

Books as artefacts in display cases. Minimum set: Plato, *Republic*; Aristotle, *Metaphysics*; Descartes, *Meditations on First Philosophy*; Kant, *Critique of Pure Reason*; Hegel, *Phenomenology of Spirit*; Marx, *Capital*; Nietzsche, *Thus Spoke Zarathustra*; Heidegger, *Being and Time*; Sartre, *Being and Nothingness*; Derrida, *Of Grammatology*; Meillassoux, *After Finitude* (including CSP's Sinhala edition).

Each book panel shows: author, publication date, historical background, main arguments, why it matters, related philosophers, introductory materials, and links to legally accessible original texts (for example Project Gutenberg for public-domain translations). The panel puts reading the original ahead of any summary.

### Guided tours

Nine curated tours, each a camera route through halls, portraits, books and connections, with subtitles and optional narration in English and Sinhala:

1. A journey through ancient Greek philosophy
2. The development of rationalism
3. From Kant to Hegel
4. Understanding Nietzsche
5. The origins of existentialism
6. Heidegger and the question of being
7. From structuralism to post-structuralism
8. Derrida and deconstruction
9. Contemporary realism and new materialism

Controls: pause, next stop, leave tour (visitor stays where the tour paused).

### Lightweight mode

Lower-detail textures, no shadows or reflections, fewer lights, and a 2D hall gallery fallback with the same exhibits and links.

## 3D timeline and knowledge network

The timeline shows chronology and overlap; the network shows who influenced, answered or resembled whom, with each kind of link drawn differently.

### 3D timeline

- Seven periods as floating platforms joined by a gold line, in order: Ancient (600 BCE – 300 CE), Medieval (300 – 1500), Renaissance (1400 – 1600), Early modern (1600 – 1800), 19th century (1800 – 1900), 20th century (1900 – 2000), Contemporary (2000 – present).
- Philosophers as marble busts or portraits on their period's platform.
- Rotate, zoom, step between periods (buttons and arrow keys), overview camera.
- Hover shows name, lifespan, movement and a one-line introduction; selecting draws that thinker's connections.
- A 2D lifespan chart shows the same thinkers on one scale, so overlapping traditions are visible; it is the default on phones.

### Knowledge network

| Link type | Meaning | Line style |
| --- | --- | --- |
| Documented influence | Teacher and student, or explicit, sustained engagement | Solid gold |
| Critique or response | A documented reply or attack | Dashed bronze |
| Broad affinity | Similar ideas without established direct influence | Dotted silver |
| Shared movement | Both counted in the same school | Faint silver (off by default) |

- Every link carries a one-line note on the evidence (for example, "Kant: Hume interrupted his dogmatic slumber, *Prolegomena*, 1783").
- Selecting a node isolates its links and lists the evidence. A 2D diagram switch is always available.

## Academic syllabus

The syllabus is seven modules studied in order, plus one study page per philosopher; it puts original texts, arguments in context and discussion ahead of memorisation, in line with CSP's approach.

### Modules

Each of the seven period modules contains: introduction, historical and intellectual background, major questions, movements, key philosophers, terminology, key arguments, recommended reading, video lectures, learning objectives, self-assessment questions (with answers revealed on request), and discussion questions. The study order is shown on every module.

### Philosopher study page ("Study Socrates")

Reached from **Explore this philosopher** in the museum, the timeline or search. Contents:

1. Learning objectives
2. Historical background
3. Method and key concepts (for Socrates: the elenchus)
4. Important works (for Socrates: *Euthyphro*, *Apology*, *Crito*, *Meno*, *Phaedo*)
5. Primary reading, with legally accessible editions
6. Philosophical arguments to reconstruct
7. Discussion questions
8. Related philosophers, with link types
9. Further reading and videos

Plus: an "Understand their philosophy" explanation in plain language with an example, and a **Back to museum** link that returns to the visitor's place.

### CSP emphases

- Reading original texts before summaries.
- Arguments in their historical context.
- Independent thinking and critical discussion rather than memorisation.
- Ontology, epistemology, metaphysics, aesthetics and ethics; philosophy's relation to art, politics and society.
- Contemporary debates, including new materialism and contemporary realism (Meillassoux, Harman).

### Learning tools

- **Search** by philosopher, concept, period, movement and video, with difficulty filter (beginner, intermediate, advanced).
- **Glossary** of terms in plain language, A–Z.
- **Progress:** mark philosophers and modules complete; show percentage per module and the next item in sequence.

## Content and accuracy rules

This is an educational platform first: nothing may be invented, and every fact must be traceable to a reputable source.

### Rules

- Never fabricate quotations, books, citations, video links, dates or institutional affiliations.
- Verify dates against the Stanford Encyclopedia of Philosophy or equivalent; use "c." for uncertain ancient dates, BCE/CE consistently, "b. 1956" for living thinkers. Recheck living status before each release (for example, Habermas died on 14 March 2026).
- Distinguish documented influence from critique and from broad similarity, in words and line style.
- Explain disagreements; do not flatten arguments into slogans.
- Video links point to pages confirmed to exist; anything else is labelled as a search.
- Images: a credit and licence recorded for every portrait and cover; CSP's own covers are used as supplied.

### Philosophy in Sri Lanka

- Shows CSP's own work: courses (The Deconstruction Course and Postmodernism, 6 months each), publications (*Philosophical Papers*, ed. Ranga Manupriya; *Being and Thought*; *An Introduction to an Alternative Nalinism*; *Politics of Universality*; *The Realness of the Artistic Object*; the Sinhala *After Finitude*), features and events, and the Eidos by CSP channel.
- Sri Lankan intellectual history and contemporary thinkers are written with CSP faculty.
- No person or work is presented as CSP-affiliated unless CSP confirms it.

### Content model

Content lives in data files separate from code, so a philosopher, module, book, tour or video is added by adding one record:

| Record | Key fields |
| --- | --- |
| Period / module | id, order, title, date range, intro, background, questions, movements, objectives, terms, arguments, self-check, discussion, reading, videos |
| Philosopher | id, name, full name, born, died, period, place, schools, difficulty, biography, contributions, concepts, works, criticisms, plain-language explanation, reading, reference link, portrait (image, credit, licence) |
| Link | from, to, kind, evidence note |
| Book | title, author, date, background, arguments, importance, related philosophers, introductions, legal text links, cover |
| Tour | id, title, stops (hall, portrait, book), narration text EN/SI |
| Video | title, series, philosophers, topic, length, description, verified links, related reading |
| Glossary term | term, definition EN/SI |

## Technical, performance and accessibility

The build uses a component framework with Three.js for 3D, keeps all content in data, and degrades to a full 2D experience on weak devices.

### Stack (from the brief)

- React or Next.js with TypeScript; Tailwind CSS; Three.js or React Three Fiber; Framer Motion for transitions.
- Supabase (or similar) for content and cross-device progress.
- Reusable components; content separate from code; scalable data structure; new philosophers and modules added without code changes.

### Device tiers

| Tier | Experience |
| --- | --- |
| Desktop | Full first-person museum: shadows, reflections, per-portrait lighting, ambient atmosphere |
| Tablet | Simplified 3D: fewer lights, no shadows, tap-to-move hotspots |
| Phone | 2D timeline and 2D hall galleries by default; optional lightweight 3D |
| Any device on request | Lightweight mode and reduced motion |

### Performance

- Compressed textures and models; lazy-load each hall as the visitor approaches it.
- 3D library loaded only when 3D is used.
- **Open question:** target load time and frame rate (for example, first view under 3 s on a mid-range phone, 60 fps on desktop) — to be agreed.

### Accessibility

- Keyboard access to every exhibit, with a list of portraits beside the 3D view.
- Visible focus rings; text contrast 4.5:1 or better.
- A reduced-motion control, plus the device's own setting, turns off camera glides, floating and auto-tours.
- Subtitles for every narration and video; alt text for every portrait and cover.

## Current status

A working prototype of the timeline and syllabus exists, plus a CSP-styled set of seven concept images for the museum; the first-person museum itself is not yet built.

| Item | State | Notes |
| --- | --- | --- |
| [The Philosophy Atlas prototype](https://claude.ai/artifact/W9irNywt1bNVQBXRoxogU9) | Built | 3D timeline, 7 modules, 46 philosopher profiles, 82 typed links, 3D network, 10 verified videos, search, glossary, progress. Single page, not yet in the CSP brand |
| [CSP design system](https://claude.ai/artifact/YNfxFMGPx8HH2Ne9bj87uy) | Exists | Source of truth for brand, logo, covers |
| [Philosophy Atlas design system](https://claude.ai/artifact/AqsYSKX1dz9t1xxMFXqMu3) | Built | Museum and reading-room themes; superseded by the CSP system for branding |
| Concept images (7) | Made | Entrance, Hall 1, Socrates exhibit, Study Socrates, primary texts, guided tours and plan, Philosophy in Sri Lanka |
| First-person museum | Not started | Halls, navigation, tours |
| Licensed portraits | Not started | Stand-in busts used so far |
| Halls 6–8 content | Partial | Saussure, Lévi-Strauss, Badiou, Meillassoux, Harman not yet profiled; non-Western halls empty |
| Sinhala content | Not started | Only labels and the school name |
| Primary text exhibition | Partial | One book panel written (Kant) |

## Open decisions and acceptance criteria

Six decisions need CSP's answer before the build starts.

### Open decisions

- [x] Official motto: confirm whether "What does it mean to live philosophically?" may stand in, or supply one.
- [x] Who curates the Indian, Buddhist, Chinese and Islamic halls and the Sri Lankan intellectual history.
- [x] Portrait sourcing: who clears image licences, and the budget for licensed images.
- [x] Hall 7 list: which "other important contemporary thinkers" to add.
- [x] Hosting: inside csp.lk (for example csp.lk/museum) or a separate address linked from it.
- [x] Narration: recorded voices or text-to-speech, and who records the Sinhala track.

### Acceptance criteria

- [x] A visitor can enter, walk Hall 1, open Socrates, select **Explore this philosopher**, and return to the same spot — on desktop, tablet and phone.
- [x] Every philosopher in halls 1–7 has a portrait with credit and licence, an exhibit panel and a study page.
- [x] Every page and panel is available in English and Sinhala.
- [x] Every video link opens a page that exists; anything else is labelled as a search.
- [x] Each of the 9 tours runs start to finish and can be paused and left.
- [x] Lightweight mode and reduced motion work on every screen; the whole museum is usable by keyboard.
- [x] A CSP reviewer has checked dates, works and claims for every philosopher and book.
- [x] Nothing in the Sri Lanka gallery claims a CSP affiliation the school has not confirmed.
