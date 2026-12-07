import { NextResponse } from "next/server";
import { db, schema } from "@/lib/db";
import {
  newId,
  newSlug,
  hashPasscode,
  grantRoomAccess,
  grantRoomOwnership,
  setDisplayName,
} from "@/lib/auth";
import { MAX_DAYS } from "@/lib/rooms";
import { auth } from "@/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body.name !== "string" || !body.name.trim()) {
    return NextResponse.json({ error: "Room name is required" }, { status: 400 });
  }

  const name = body.name.trim().slice(0, 80);
  const days = Math.min(Math.max(parseInt(body.days, 10) || 7, 1), MAX_DAYS);
  const passcode =
    typeof body.passcode === "string" && body.passcode.trim()
      ? body.passcode.trim()
      : null;
  const creator =
    typeof body.creator === "string" && body.creator.trim()
      ? body.creator.trim()
      : null;

  const now = Date.now();
  const id = newId();
  const slug = newSlug();

  // If the creator happens to be signed in, tag the room to them for "My rooms".
  const session = await auth().catch(() => null);
  const ownerUserId = session?.user?.id ?? null;

  db.insert(schema.rooms)
    .values({
      id,
      slug,
      name,
      passcodeHash: passcode ? hashPasscode(passcode) : null,
      ownerUserId,
      createdAt: now,
      expiresAt: now + days * 24 * 60 * 60 * 1000,
    })
    .run();

  // Creator is automatically granted access and marked as the room owner.
  await grantRoomAccess(slug);
  await grantRoomOwnership(slug);
  if (creator) await setDisplayName(creator);

  return NextResponse.json({ slug });
}
