# Running in Docker

```sh
cp .env.example .env          # then set PAYLOAD_SECRET (openssl rand -hex 32)
docker compose up --build     # http://localhost:3000
```

- **Database:** with `DATABASE_URL` unset, Payload uses SQLite at `/app/db/csp.db` in the `csp-db` volume.
  On the first start the container loads `data/seed` into it (`pnpm seed`).
  To use Supabase/Postgres, set `DATABASE_URL=postgres://…` in `.env`; start once with `SEED=1` to seed it.
- **Uploads:** Payload media (portraits, covers) live in the `csp-media` volume (`/app/media`).
- **Re-seed** after changing `data/seed`: `docker compose run --rm -e SEED=1 web true`.
- **Start again from empty:** `docker compose down -v` (deletes both volumes).
- `NEXT_PUBLIC_SITE_URL` is built into the pages; set it in `.env` before `docker compose build` for a real domain.
- The image builds with a throwaway SQLite database and secret (pages read the CMS while building); neither is kept.
