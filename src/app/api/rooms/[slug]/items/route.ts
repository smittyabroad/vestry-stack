import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { db, schema, FILES_DIR } from "@/lib/db";
import {
  getRoomBySlug,
  isExpired,
  listItems,
  MAX_FILE_BYTES,
} from "@/lib/rooms";
import { hasRoomAccess, getDisplayName, newId } from "@/lib/auth";

async function guard(slug: string) {
  const room = getRoomBySlug(slug);
  if (!room || isExpired(room)) return { error: "Room not found", status: 404 };
  if (!(await hasRoomAccess(slug))) return { error: "Locked", status: 401 };
  return { room };
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const g = await guard(slug);
  if (g.error) return NextResponse.json({ error: g.error }, { status: g.status });
  // Strip note content from list payload; it's fetched on open.
  const items = listItems(g.room!.id).map(({ content, ...rest }) => ({
    ...rest,
    hasContent: rest.kind === "note",
  }));
  return NextResponse.json({ items });
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const g = await guard(slug);
  if (g.error) return NextResponse.json({ error: g.error }, { status: g.status });
  const room = g.room!;
  const who = await getDisplayName();
  const now = Date.now();
  const ctype = req.headers.get("content-type") || "";

  // Create a note (JSON body)
  if (ctype.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    const name = (body.name || "Untitled note").toString().trim().slice(0, 120);
    const id = newId();
    db.insert(schema.items)
      .values({
        id,
        roomId: room.id,
        kind: "note",
        name,
        content: typeof body.content === "string" ? body.content : "",
        createdBy: who,
        updatedBy: who,
        createdAt: now,
        updatedAt: now,
      })
      .run();
    return NextResponse.json({ ok: true, id });
  }

  // Upload a file (multipart)
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File exceeds 25 MB limit" },
      { status: 413 }
    );
  }

  const itemId = newId();
  const dir = path.join(FILES_DIR, room.id);
  fs.mkdirSync(dir, { recursive: true });
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(dir, itemId), buf);

  db.insert(schema.items)
    .values({
      id: itemId,
      roomId: room.id,
      kind: "file",
      name: (file.name || "file").slice(0, 200),
      mime: file.type || "application/octet-stream",
      size: file.size,
      storagePath: path.join(room.id, itemId),
      createdBy: who,
      updatedBy: who,
      createdAt: now,
      updatedAt: now,
    })
    .run();

  return NextResponse.json({ ok: true });
}
