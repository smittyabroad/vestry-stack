"use client";

import { useState } from "react";
import { withBase } from "@/lib/basePath";

export default function CreateRoomPage() {
  const [name, setName] = useState("");
  const [creator, setCreator] = useState("");
  const [days, setDays] = useState(7);
  const [passcode, setPasscode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch(withBase("/api/rooms"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, creator, days, passcode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create room");
      window.location.href = withBase(`/r/${data.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: "560px", margin: "1.5rem auto 0" }}>
      <h2>Create a room</h2>
      <p className="muted" style={{ marginTop: 0, marginBottom: "0.5rem" }}>
        Share one link — no accounts. Everything clears itself away when the room
        expires.
      </p>

      <form className="card" onSubmit={create} style={{ marginTop: "1rem" }}>
        <div style={{ marginBottom: "0.5rem" }}>
          <label htmlFor="name">Room name</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tuesday Vestry Meeting"
            required
          />
        </div>

        <div style={{ marginBottom: "0.5rem" }}>
          <label htmlFor="creator">Your name (optional)</label>
          <input
            id="creator"
            type="text"
            value={creator}
            onChange={(e) => setCreator(e.target.value)}
            placeholder="Shown next to things you upload"
          />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "0.5rem" }}>
          <div>
            <label htmlFor="days">Lifespan</label>
            <select
              id="days"
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
            >
              <option value={1}>1 day</option>
              <option value={3}>3 days</option>
              <option value={7}>7 days</option>
              <option value={14}>14 days</option>
              <option value={30}>30 days (max)</option>
            </select>
          </div>

          <div>
            <label htmlFor="passcode">Passcode (optional)</label>
            <input
              id="passcode"
              type="text"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Blank for open access"
            />
          </div>
        </div>

        {error && <div className="error">{error}</div>}

        <div className="row" style={{ marginTop: "2rem" }}>
          <button type="submit" disabled={busy} style={{ width: "100%" }}>
            {busy ? "Creating Room…" : "Create Room"}
          </button>
        </div>
      </form>
    </div>
  );
}
