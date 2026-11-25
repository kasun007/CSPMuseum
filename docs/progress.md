# Progress

- [x] Phase 0 — Project setup
- [x] Phase 1 — Brand tokens, app shell, English and Sinhala
- [ ] Phase 2 — Content model and seed data
- [ ] Phase 3 — Syllabus
- [ ] Phase 4 — Timeline and knowledge network
- [ ] Phase 5 — Museum core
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
