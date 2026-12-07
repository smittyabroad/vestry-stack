import { NextResponse } from "next/server";
import { eq, and } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { db, schema, FILES_DIR } from "@/lib/db";
import { getRoomBySlug, isExpired, MAX_FILE_BYTES } from "@/lib/rooms";
import { hasRoomAccess, getDisplayName } from "@/lib/auth";

async function load(slug: string, itemId: string) {
  const room = getRoomBySlug(slug);
  if (!room || isExpired(room)) return { error: "Room not found", status: 404 };
  if (!(await hasRoomAccess(slug))) return { error: "Locked", status: 401 };
  const item = db
    .select()
    .from(schema.items)
    .where(and(eq(schema.items.id, itemId), eq(schema.items.roomId, room.id)))
    .get();
  if (!item) return { error: "Item not found", status: 404 };
  return { room, item };
}

// Download a file, or fetch a note's content.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string; itemId: string }> }
) {
  const { slug, itemId } = await params;
  const r = await load(slug, itemId);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.status });
  const item = r.item!;

  if (item.kind === "note") {
    return NextResponse.json({ item });
  }

  const abs = path.join(FILES_DIR, item.storagePath!);
  if (!fs.existsSync(abs)) {
    return NextResponse.json({ error: "File missing" }, { status: 404 });
  }
  const data = fs.readFileSync(abs);
  return new NextResponse(data, {
    headers: {
      "Content-Type": item.mime || "application/octet-stream",
      // filename= must be plain ASCII (Safari/Firefox save a percent-encoded
      // value literally, e.g. "My%20File.pdf"); filename* carries the real
      // UTF-8 name for every current browser.
      "Content-Disposition": `attachment; filename="${item.name.replace(
        /[^\x20-\x7e]|["\\]/g,
        "_"
      )}"; filename*=UTF-8''${encodeURIComponent(item.name)}`,
      "Content-Length": String(item.size ?? data.length),
    },
  });
}

// Update a note's content/name, or replace a file with a new version.
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string; itemId: string }> }
) {
  const { slug, itemId } = await params;
  const r = await load(slug, itemId);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.status });
  const item = r.item!;
  const who = await getDisplayName();
  const now = Date.now();
  const ctype = req.headers.get("content-type") || "";

  if (item.kind === "note") {
    const body = await req.json().catch(() => ({}));
    const patch: Record<string, unknown> = { updatedBy: who, updatedAt: now };
    if (typeof body.content === "string") patch.content = body.content;
    if (typeof body.name === "string" && body.name.trim())
      patch.name = body.name.trim().slice(0, 120);
    db.update(schema.items).set(patch).where(eq(schema.items.id, item.id)).run();
    return NextResponse.json({ ok: true });
  }

  // Replace file
  if (!ctype.includes("multipart/form-data")) {
    return NextResponse.json({ error: "Expected a file" }, { status: 400 });
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File exceeds 25 MB limit" }, { status: 413 });
  }
  const buf = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(FILES_DIR, item.storagePath!), buf);
  db.update(schema.items)
    .set({
      name: (file.name || item.name).slice(0, 200),
      mime: file.type || item.mime,
      size: file.size,
      updatedBy: who,
      updatedAt: now,
    })
    .where(eq(schema.items.id, item.id))
    .run();
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string; itemId: string }> }
) {
  const { slug, itemId } = await params;
  const r = await load(slug, itemId);
  if (r.error) return NextResponse.json({ error: r.error }, { status: r.status });
  const item = r.item!;
  if (item.kind === "file" && item.storagePath) {
    fs.rmSync(path.join(FILES_DIR, item.storagePath), { force: true });
  }
  db.delete(schema.items).where(eq(schema.items.id, item.id)).run();
  return NextResponse.json({ ok: true });
}
