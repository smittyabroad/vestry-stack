import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

// A room is a shared space reachable by its slug. No accounts.
export const rooms = sqliteTable("rooms", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  // scrypt hash "salt:hash" of the optional passcode; null = open room
  passcodeHash: text("passcode_hash"),
  // Google account id of the creator if signed in; null = anonymous. Powers "My rooms".
  ownerUserId: text("owner_user_id"),
  createdAt: integer("created_at").notNull(), // epoch ms
  expiresAt: integer("expires_at").notNull(), // epoch ms; hard-capped at +30d
});

// An item is either an uploaded file or an editable text note.
export const items = sqliteTable("items", {
  id: text("id").primaryKey(),
  roomId: text("room_id").notNull(),
  kind: text("kind", { enum: ["file", "note"] }).notNull(),
  name: text("name").notNull(),
  // files only
  mime: text("mime"),
  size: integer("size"),
  storagePath: text("storage_path"), // path on disk relative to FILES_DIR
  // notes only
  content: text("content"),
  // audit
  createdBy: text("created_by").notNull(),
  updatedBy: text("updated_by").notNull(),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export type Room = typeof rooms.$inferSelect;
export type Item = typeof items.$inferSelect;
