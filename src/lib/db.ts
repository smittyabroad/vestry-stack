import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import * as schema from "./schema";

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const FILES_DIR = path.join(DATA_DIR, "files");
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, "rooms.db");

fs.mkdirSync(FILES_DIR, { recursive: true });

const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");

// Create tables on first run (no migration tooling needed for this small app).
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS rooms (
    id TEXT PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    passcode_hash TEXT,
    owner_user_id TEXT,
    created_at INTEGER NOT NULL,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS items (
    id TEXT PRIMARY KEY,
    room_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    name TEXT NOT NULL,
    mime TEXT,
    size INTEGER,
    storage_path TEXT,
    content TEXT,
    created_by TEXT NOT NULL,
    updated_by TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_items_room ON items(room_id);
  CREATE INDEX IF NOT EXISTS idx_rooms_expires ON rooms(expires_at);
`);

// Safe migration for DBs created before owner_user_id existed.
try {
  sqlite.exec("ALTER TABLE rooms ADD COLUMN owner_user_id TEXT");
} catch {
  // column already exists — ignore
}
sqlite.exec(
  "CREATE INDEX IF NOT EXISTS idx_rooms_owner ON rooms(owner_user_id)"
);

export const db = drizzle(sqlite, { schema });
export { schema };
