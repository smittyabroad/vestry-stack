"use client";

import { useState } from "react";
import { withBase } from "@/lib/basePath";

export default function Gate({
  slug,
  name,
  requiresPasscode,
}: {
  slug: string;
  name: string;
  requiresPasscode: boolean;
}) {
  const [displayName, setDisplayName] = useState("");
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function enter(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(withBase(`/api/rooms/${slug}/auth`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: displayName, passcode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not enter");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: "480px", margin: "2.5rem auto 0" }}>
      <h1>{name}</h1>
      <p className="muted" style={{ marginTop: 0, marginBottom: "0.5rem" }}>
        {requiresPasscode
          ? "This room is protected by a passcode."
          : "Enter your name to join this room."}
      </p>
      <form className="card" onSubmit={enter} style={{ marginTop: "1rem" }}>
        <div style={{ marginBottom: "0.5rem" }}>
          <label htmlFor="dn">Your name</label>
          <input
            id="dn"
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Shown next to your uploads and edits"
            required
          />
        </div>
        {requiresPasscode && (
          <div style={{ marginBottom: "0.5rem" }}>
            <label htmlFor="pc">Passcode</label>
            <input
              id="pc"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              required
            />
          </div>
        )}
        {error && <div className="error">{error}</div>}
        <div className="row" style={{ marginTop: "2rem" }}>
          <button type="submit" disabled={busy} style={{ width: "100%" }}>
            {busy ? "Entering Room…" : "Enter Room"}
          </button>
        </div>
      </form>
    </div>
  );
}
