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
