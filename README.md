# Vestry Stack

Vestry Stack gives church vestries, boards, and small committees a shared place for meeting packets and notes without forcing anyone to create an account. You create a room, share the link, and everything clears itself out after a set number of days.

See the overview at [joy-project.org/open-vestry](https://joy-project.org/open-vestry/).

## What it does

- **No accounts needed:** Share a room link with an optional passcode. Access stays in a signed cookie so members aren't fighting forgotten passwords right before a meeting.
- **Files and shared notes together:** Upload, download, or replace documents (up to 25 MB each) alongside simple autosaving meeting notes.
- **Auto-expiring rooms:** Choose a lifespan up to 30 days. Once a room expires, its database rows and uploaded files are deleted automatically.
- **Lightweight and portable:** Built on Next.js 15, Drizzle ORM, and a local SQLite file, with optional Google sign-in if you want a "My Rooms" list.

## Getting started

```bash
git clone https://github.com/smittyabroad/vestry-stack.git
cd vestry-stack
cp .env.example .env
```

Set `ROOMS_SECRET` in `.env` (for example with `openssl rand -base64 32`), then start with Docker:

```bash
docker compose up -d --build
```

Or run locally for development:

```bash
npm ci
ROOMS_SECRET=dev-secret npm run dev
```

## License

Released under the [MIT License](LICENSE).
