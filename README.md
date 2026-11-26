# CSP Virtual Museum of Philosophy — starter folder

Everything needed to build the Colombo School of Philosophy's Virtual Museum of Philosophy from scratch with Claude Code.

## What's inside

| Path | What it is |
| --- | --- |
| `CLAUDE.md` | Project rules Claude Code reads at the start of every session |
| `docs/requirements.md` | What to build: scope, museum, timeline, syllabus, content rules, acceptance criteria |
| `docs/design.md` | How it looks and behaves: brand tokens, 7 key screens, 3D art direction, motion, accessibility |
| `docs/build-guide.md` | Ten phases (0–9), each with a prompt to paste into Claude Code and an acceptance list |
| `docs/images/` | Visitor route, site map, build order diagrams, and the 7 concept images in `concepts/` |
| `design/museum-concept/` | The museum design as working three.js scenes (entrance, hall, exhibit, display cases, tour plan) plus the two page designs — open `index.html` via a local server |
| `design/atlas-prototype/` | The Philosophy Atlas prototype (3D timeline, network, syllabus) |
| `data/seed/content.json` | Seed content: 46 philosophers, 7 modules, 82 typed links, 10 verified videos |
| `public/brand/` | CSP owl logo, `tokens.css`, stand-in bust, Work Sans and Noto Sans Sinhala fonts (OFL licences included), CSP book covers |

## How to start

1. Unzip this folder and open a terminal in it.
2. `git init && git add . && git commit -m "Starter docs and brand"`
3. Run `claude`.
4. Open `docs/build-guide.md`, go to **Phase 0**, and paste its prompt. Then do one phase per session (`/clear` between phases).

## Notes

- Portraits are not included: the site uses `public/brand/stand-in-bust.svg`, labelled as a stand-in, until CSP supplies licensed images.
- `books.json` and `tours.json` are supplied by CSP before Phase 6 (see "What people must supply" in the build guide).
- The concept images are design references, not production assets.
