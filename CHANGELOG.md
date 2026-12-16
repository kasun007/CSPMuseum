# Changelog

All notable changes to the CSP Virtual Museum of Philosophy. Versions follow
[semantic versioning](https://semver.org): a new feature raises the middle
number, a fix only the last.

## 1.3.0 — 2026-12-16

### Changed
- **Faster loading:** the rotunda now loads on its own right after the
  entrance, and the library, the halls, the props and the extras wait for it.
  Phones load the sky after the rotunda (a plain sky shows until then). Hall 1
  starts loading once the visitor is inside, after the library. On a phone on
  slow 4G the rotunda is ready at 16.8 s instead of 32.1 s.
- The opening waits for the rotunda before the visitor runs in (at most 20 s),
  so he never runs into an empty room.
- Models, skies, images, sound and the three.js files are cached for a week
  (then re-checked in the background for 30 days) instead of an hour.
- **Shared textures:** textures that several rooms use (plaster, marble,
  wood, leather…) are now separate files in `shared/textures`, downloaded
  once per visit instead of once per room, and fetched alongside each room's
  model. The room files shrink by about 10 MB per version (rotunda 1 MB →
  0.2 MB, each hall 1.3–2 MB → 0.5–0.7 MB). A full desktop visit downloads
  12.2 MB.
- **Faster first view:** the entrance is split in two. The first view now
  waits only for the building and the ground (computers 3.2 → 1.5 MB
  futuristic, 3.6 → 2.0 MB contemporary; phones 1.8 → 0.7–0.9 MB); the trees,
  bushes, palms and grass (`entrance-plants.glb`) follow alongside the
  rotunda.
- The run to the doors asks only for the rotunda; the library starts at the
  doors, so its setup no longer interrupts the run on slow devices.
- **Lighter phone sky:** phones use a 512 × 256 copy of the sky (0.35 MB
  instead of 1.36 MB).
- The classic page uses the 380 KB Draco copy of the CSP logo plaque
  instead of the 3.5 MB one.

### Removed
- The hologram owl over the futuristic forecourt (with its beam, halo, rings
  and portal), on both pages; the glowing steps stay. It is removed from
  `future-effects.glb` itself (327 KB → 6 KB).

### Fixed
- Hall 1 no longer loads and unloads over and over while the visitor is in
  a far hall.

## 1.2.0 — 2026-12-15

### Added
- **An opening:** the camera starts on the CSP logo over the doors and closes
  in, comes back to the visitor, and he runs to the doors and inside. Any key,
  click, tap or drag skips it; not with reduced motion.
- **"Open book" signs** above every CSP book in the library (the site's pill
  style, a gold arrow or guide line down to the book). Hovering a book lights
  its sign. Keyboard and screen-reader friendly.
- **Map directions:** "Click a room to go there", "Go here: <room>" on hover,
  and "Going to: <room>" with a dotted line to a gold pin during a trip.
- **Click the building to go in:** from outside, a click on the doors,
  columns, front or lettering walks the visitor up to the doors and inside;
  a click on any other wall or object walks up to it.
- **Turning after a card:** closing a description turns the visitor to the
  next exhibit (or the next book), so there is no need to turn by hand.

### Changed
- The visitor starts 27.5 m from the doors (was 61.5 m).
- Faster walking: 2.6 m/s (Shift 5); trips over 8 m at up to 4 m/s.
- Book close-ups: the book fills about 45% of the view, seen just beside the
  visitor's head.
- The Guided tour button is removed (the tour itself is kept for later).

### Fixed
- No walking backwards: S, the down arrow or the joystick pulled down turn
  the visitor round first; for any direction he turns before he moves.

## 1.1.0 — 2026-12-14

### Added
- **Help:** a "Help" button opens "How to visit the museum", a plain-language
  guide for visitors new to 3D (walking, exhibits, the guided tour, Go to and
  the map, every button, what "Loading…" means). It opens once on a first visit.
- **Books up close:** clicking a CSP book in the library walks the visitor to
  it (around chairs and tables), then shows the book close up with its card.
  In Visitor view the person turns to the book and bows their head to read it,
  seen over their shoulder. Closing the card, walking or dragging ends it.
- On arriving at any exhibit, the visitor turns to face it.

### Fixed
- Futuristic library: the joined furniture parts were stacked on one spot.
- The CSP book models' spine part was offset, which shifted each book's centre.

## 1.0.0 — 2026-12-13

The optimized museum: Futuristic (default) and Contemporary versions, the
guided tour, hotspots, the CSP books, English and Sinhala, a visitor you walk
with, and on-demand loading (first view 10.5 s on slow 4G, was 17.8 s).
Details in performance-review.md.
