import { lt, eq } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { db, schema, FILES_DIR } from "./db";

// Throttle: run the sweep at most once an hour, lazily, from the request path.
// (No background timer — keeps the native sqlite module out of Next's
// instrumentation bundle, and works correctly even with multiple instances.)
let lastPurge = 0;
export function maybePurge(now = Date.now()) {
  if (now - lastPurge < 60 * 60 * 1000) return;
  lastPurge = now;
  try {
    const n = purgeExpiredRooms(now);
    if (n > 0) console.log(`[rooms] purged ${n} expired room(s)`);
  } catch (err) {
    console.error("[rooms] cleanup failed", err);
  }
}

// Delete a single room: its files on disk, its items, and the room row.
export function deleteRoom(roomId: string) {
  fs.rmSync(path.join(FILES_DIR, roomId), { recursive: true, force: true });
  db.delete(schema.items).where(eq(schema.items.roomId, roomId)).run();
  db.delete(schema.rooms).where(eq(schema.rooms.id, roomId)).run();
}

// Delete every room whose lifespan has elapsed, along with its files on disk.
export function purgeExpiredRooms(now = Date.now()): number {
  const expired = db
    .select()
    .from(schema.rooms)
    .where(lt(schema.rooms.expiresAt, now))
    .all();

  for (const room of expired) deleteRoom(room.id);
  return expired.length;
}
