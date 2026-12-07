import { NextResponse } from "next/server";
import { getRoomBySlug } from "@/lib/rooms";
import { isRoomOwnerByCookie } from "@/lib/auth";
import { deleteRoom } from "@/lib/cleanup";
import { auth } from "@/auth";

// Delete an entire room (items + files + row). Allowed only for the creator:
// either they hold the owner cookie from creation, or they're the signed-in
// user the room is tied to.
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const room = getRoomBySlug(slug);
  if (!room) {
    return NextResponse.json({ error: "Room not found" }, { status: 404 });
  }

  const byCookie = await isRoomOwnerByCookie(slug);
  const session = await auth().catch(() => null);
  const byAccount =
    !!room.ownerUserId && room.ownerUserId === session?.user?.id;

  if (!byCookie && !byAccount) {
    return NextResponse.json(
      { error: "Only the person who created this room can delete it." },
      { status: 403 }
    );
  }

  deleteRoom(room.id);
  return NextResponse.json({ ok: true });
}
