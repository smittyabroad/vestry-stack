import { auth } from "@/auth";
import { listRoomsByOwner } from "@/lib/rooms";
import { withBase, HOME_PATH } from "@/lib/basePath";

export const dynamic = "force-dynamic";

function fmtWhen(ts: number) {
  return new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default async function MyRoomsPage() {
  const session = await auth().catch(() => null);

  if (!session?.user?.id) {
    return (
      <div style={{ maxWidth: "560px", margin: "2.5rem auto 0" }}>
        <h2>My rooms</h2>
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            Sign in (top right) to see every room you’ve created in one place.
            You can always use Vestry without signing in — rooms you make while
            signed out just won’t be listed here.
          </p>
        </div>
      </div>
    );
  }

  const rooms = listRoomsByOwner(session.user.id);

  return (
    <div style={{ maxWidth: "680px", margin: "1.5rem auto 0" }}>
      <h2>My rooms</h2>
      {rooms.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0, textAlign: "center" }}>
            You haven’t created any rooms while signed in yet.{" "}
            <a href={HOME_PATH} style={{ textDecoration: "underline" }}>Create one.</a>
          </p>
        </div>
      ) : (
        <div className="card" style={{ padding: "1.25rem" }}>
          {rooms.map((r) => (
            <div className="item item-file" key={r.id}>
              <div className="icon">🗂️</div>
              <div className="meta">
                <div className="name">
                  <a href={withBase(`/r/${r.slug}`)}>{r.name}</a>
                </div>
                <div className="sub">
                  expires {fmtWhen(r.expiresAt)}
                  {r.passcodeHash ? " · passcode-protected" : ""}
                </div>
              </div>
              <a className="btn secondary" href={withBase(`/r/${r.slug}`)}>
                Open
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
