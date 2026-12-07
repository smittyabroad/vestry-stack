# Vestry

Shared, link-based file rooms for groups — **no login required**. Anyone with the
link can upload files, download/replace/delete them, and create & edit shared text
notes. Everything in a room auto-deletes when the room expires (max 30 days).

clone `https://github.com/smittyabroad/vestry-stack.git` and check the open-source overview at [joy-project.org/open-vestry/](https://joy-project.org/open-vestry/). Released under the [MIT License](LICENSE).

## Stack

- Next.js 15 (App Router, `output: "standalone"`)
- SQLite via `better-sqlite3` + Drizzle ORM (metadata)
- File blobs stored on disk under `DATA_DIR/files/<roomId>/<itemId>`
- No accounts: optional per-room passcode + a display-name cookie for "uploaded by"

## How it works

- **Create** (`/vestry`): name the room, pick a lifespan (≤30 days), optionally set a
  passcode. Returns a shareable link `/vestry/r/<slug>`.
- **Join** (`/vestry/r/<slug>`): enter a display name (and passcode if set). Access is
  stored in an httpOnly, room-scoped, signed cookie.
- **In the room**: upload files (25 MB cap each), download / replace / delete them, and
  create notes that anyone can edit. Notes autosave (last-write-wins).
- **Expiry**: rooms past `expiresAt` (and their files) are purged. The sweep runs lazily
  from the request path, throttled to once per hour (`maybePurge` in `src/lib/cleanup.ts`).

## Environment

| Var          | Purpose                                                        |
| ------------ | ------------------------------------------------------------- |
| `ROOMS_SECRET` | Signs room-access cookies & salts passcode hashes. **Required in prod.** Generate: `openssl rand -base64 32` |
| `DATA_DIR`     | Where the SQLite DB and file blobs live (default `./data`, `/app/data` in Docker) |

## Local dev

```bash
npm install
ROOMS_SECRET=dev-secret npm run dev   # http://localhost:3100/vestry
```

## Deploy

Standalone container that joins the same external Docker network as the Cloudflare
tunnel and the `the-joy-project` nginx (`generated_default`), so nginx reaches it by
container name (`vestry:3100`).

On the server:

```bash
git clone https://github.com/smittyabroad/vestry-stack.git vestry
cd vestry
cp .env.example .env        # then set ROOMS_SECRET
docker compose up -d --build
```

The Joy Project nginx must have a `^~ /vestry` location proxying to `http://vestry:3100`
(see `joy-project/nginx.conf` in the the-joy-project repo). Data persists in the
`vestry-data` volume.

Update / redeploy:

```bash
cd ~/Docker/vestry && git pull && docker compose up -d --build
```
