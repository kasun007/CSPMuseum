# Changelog

All notable changes to the CSP Virtual Museum of Philosophy. Versions follow
[semantic versioning](https://semver.org): a new feature raises the middle
number, a fix only the last.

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
