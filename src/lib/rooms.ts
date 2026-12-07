import { eq, desc } from "drizzle-orm";
import { db, schema } from "./db";
import { maybePurge } from "./cleanup";
import type { Room } from "./schema";

export const MAX_DAYS = 30;
export const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export function getRoomBySlug(slug: string): Room | undefined {
  maybePurge(); // throttled to once/hour; expired rooms never resolve
  return db.select().from(schema.rooms).where(eq(schema.rooms.slug, slug)).get();
}

export function isExpired(room: Room, now = Date.now()): boolean {
  return room.expiresAt <= now;
}

// Rooms created by a signed-in user (most recent first), excluding expired ones.
export function listRoomsByOwner(userId: string, now = Date.now()): Room[] {
  return db
    .select()
    .from(schema.rooms)
    .where(eq(schema.rooms.ownerUserId, userId))
    .orderBy(desc(schema.rooms.createdAt))
    .all()
    .filter((r) => r.expiresAt > now);
}

export function listItems(roomId: string) {
  return db
    .select()
    .from(schema.items)
    .where(eq(schema.items.roomId, roomId))
    .all()
    .sort((a, b) => b.updatedAt - a.updatedAt);
}
