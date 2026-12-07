import { getRoomBySlug, isExpired } from "@/lib/rooms";
import { hasRoomAccess, isRoomOwnerByCookie } from "@/lib/auth";
import { auth } from "@/auth";
import RoomClient from "./RoomClient";
import Gate from "./Gate";
import { HOME_PATH } from "@/lib/basePath";

export const dynamic = "force-dynamic";

export default async function RoomPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const room = getRoomBySlug(slug);

  if (!room || isExpired(room)) {
    return (
      <>
        <h1>Room not found</h1>
        <p className="muted">
          This room doesn’t exist or has expired and been deleted. You can{" "}
          <a href={HOME_PATH}>create a new one</a>.
        </p>
      </>
    );
  }

  const unlocked = await hasRoomAccess(slug);
  const expiresAt = room.expiresAt;

  if (!unlocked) {
    return (
      <Gate slug={slug} name={room.name} requiresPasscode={!!room.passcodeHash} />
    );
  }

  const session = await auth().catch(() => null);
  const isOwner =
    (await isRoomOwnerByCookie(slug)) ||
    (!!room.ownerUserId && room.ownerUserId === session?.user?.id);

  return (
    <RoomClient
      slug={slug}
      name={room.name}
      expiresAt={expiresAt}
      isOwner={isOwner}
    />
  );
}
