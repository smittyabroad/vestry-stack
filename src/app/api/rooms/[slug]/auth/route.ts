import { NextResponse } from "next/server";
import { getRoomBySlug, isExpired } from "@/lib/rooms";
import { verifyPasscode, grantRoomAccess, setDisplayName } from "@/lib/auth";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const room = getRoomBySlug(slug);
  if (!room || isExpired(room)) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim() : "";

  if (room.passcodeHash) {
    const passcode = typeof body.passcode === "string" ? body.passcode : "";
    if (!verifyPasscode(passcode, room.passcodeHash)) {
      return NextResponse.json({ error: "Incorrect passcode" }, { status: 401 });
    }
  }

  await grantRoomAccess(slug);
  if (name) await setDisplayName(name);
  return NextResponse.json({ ok: true });
}
