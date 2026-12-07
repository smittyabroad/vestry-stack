"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import NoteEditor, { type NoteFull } from "./NoteEditor";
import { withBase, HOME_PATH } from "@/lib/basePath";

type Item = {
  id: string;
  kind: "file" | "note";
  name: string;
  mime: string | null;
  size: number | null;
  updatedBy: string;
  updatedAt: number;
};

function fmtSize(n: number | null): string {
  if (!n) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function fmtWhen(ts: number): string {
  return new Date(ts).toLocaleString();
}
function fmtCountdown(expiresAt: number): string {
  const ms = expiresAt - Date.now();
  if (ms <= 0) return "expired";
  const days = Math.floor(ms / 86400000);
  const hours = Math.floor((ms % 86400000) / 3600000);
  if (days > 0) return `${days} day${days > 1 ? "s" : ""}, ${hours} hr`;
  return `${hours} hr`;
}

export default function RoomClient({
  slug,
  name,
  expiresAt,
  isOwner,
}: {
  slug: string;
  name: string;
  expiresAt: number;
  isOwner: boolean;
}) {
  const base = withBase(`/api/rooms/${slug}`);
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<NoteFull | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // Time- and location-derived values differ between server and client, which
  // breaks hydration. Render them only after mount.
  const [mounted, setMounted] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  useEffect(() => {
    setMounted(true);
    setShareUrl(window.location.href);
  }, []);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const replaceTarget = useRef<string | null>(null);

  // Copy success indicator state
  const [copied, setCopied] = useState(false);

  // Drag and drop states
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const load = useCallback(async () => {
    const res = await fetch(`${base}/items`);
    if (!res.ok) {
      setError("Could not load room contents");
      return;
    }
    const data = await res.json();
    setItems(data.items);
  }, [base]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadFile(file: File) {
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${base}/items`, { method: "POST", body: fd });
    if (!res.ok) setError((await res.json()).error || "Upload failed");
    await load();
  }

  async function onReplace(file: File) {
    const id = replaceTarget.current;
    if (!id) return;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${base}/items/${id}`, { method: "PUT", body: fd });
    if (!res.ok) setError((await res.json()).error || "Replace failed");
    replaceTarget.current = null;
    await load();
  }

  async function newNote() {
    setError("");
    const res = await fetch(`${base}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Untitled note", content: "" }),
    });
    const data = await res.json();
    if (!res.ok || !data.id) {
      setError(data.error || "Could not create note");
      return;
    }
    // Open the new note straight into the editor — rename inline there.
    await openNote(data.id);
  }

  async function openNote(id: string) {
    const res = await fetch(`${base}/items/${id}`);
    if (!res.ok) {
      setError("Could not open note");
      return;
    }
    const data = await res.json();
    setEditing(data.item);
  }

  async function remove(item: Item) {
    if (!confirm(`Delete “${item.name}”? This cannot be undone.`)) return;
    await fetch(`${base}/items/${item.id}`, { method: "DELETE" });
    await load();
  }

  async function deleteRoom() {
    setDeleting(true);
    setError("");
    const res = await fetch(base, { method: "DELETE" });
    if (!res.ok) {
      setError((await res.json()).error || "Could not delete room");
      setDeleting(false);
      return;
    }
    window.location.href = HOME_PATH;
  }

  // Copy link handler
  const handleCopy = () => {
    navigator.clipboard?.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Drag and drop handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) {
      setIsDragging(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    dragCounter.current = 0;
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      uploadFile(files[0]);
    }
  };

  if (editing) {
    return (
      <NoteEditor
        base={base}
        note={editing}
        onClose={async () => {
          setEditing(null);
          await load();
        }}
      />
    );
  }

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      style={{ minHeight: "70vh", position: "relative" }}
    >
      {/* Full screen drag and drop overlay */}
      {isDragging && (
        <div className="drag-overlay">
          <div className="drag-overlay-card">
            <div className="drag-overlay-icon">⬆</div>
            <div className="drag-overlay-title">Drop files here</div>
            <p className="muted" style={{ color: "var(--gold-hover)", opacity: 0.8 }}>
              Upload directly to {name} (Max: 25 MB)
            </p>
          </div>
        </div>
      )}

      <h1>{name}</h1>
      <div className="banner">
        🕒 Everything here deletes in{" "}
        <strong>{mounted ? fmtCountdown(expiresAt) : "…"}</strong>
        {mounted ? ` (${fmtWhen(expiresAt)})` : ""}. Share this link so others
        can join:
        <div className="linkbox">
          <input
            type="text"
            readOnly
            value={shareUrl}
            onFocus={(e) => e.currentTarget.select()}
          />
          <button
            className={copied ? "secondary success-btn" : "secondary"}
            onClick={handleCopy}
            style={copied ? { color: "var(--success)", borderColor: "var(--success)" } : undefined}
          >
            {copied ? "✓ Copied!" : "Copy"}
          </button>
        </div>
      </div>

      <div className="row" style={{ marginBottom: "1.5rem" }}>
        <button onClick={() => fileRef.current?.click()}>⬆ Upload File</button>
        <button className="secondary" onClick={newNote}>
          ✎ New Note
        </button>
        <input
          ref={fileRef}
          type="file"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) uploadFile(f);
            e.target.value = "";
          }}
        />
        <input
          ref={replaceRef}
          type="file"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onReplace(f);
            e.target.value = "";
          }}
        />
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card" style={{ padding: "1.25rem" }}>
        {items.length === 0 && (
          <p className="muted" style={{ margin: "1.5rem 0.5rem", textAlign: "center" }}>
            Nothing here yet. Drag & drop a file, upload one, or create a note to get started.
          </p>
        )}
        {items.map((item) => (
          <div className={`item ${item.kind === "note" ? "item-note" : "item-file"}`} key={item.id}>
            <div className="icon">{item.kind === "note" ? "📝" : "📄"}</div>
            <div className="meta">
              <div className="name">{item.name}</div>
              <div className="sub">
                {item.kind === "file" && item.size
                  ? `${fmtSize(item.size)} · `
                  : ""}
                by {item.updatedBy} · {fmtWhen(item.updatedAt)}
              </div>
            </div>
            <div className="row" style={{ gap: "0.5rem" }}>
              {item.kind === "note" ? (
                <button className="secondary" onClick={() => openNote(item.id)}>
                  Open
                </button>
              ) : (
                <>
                  <a className="btn secondary" href={`${base}/items/${item.id}`}>
                    Download
                  </a>
                  <button
                    className="secondary"
                    onClick={() => {
                      replaceTarget.current = item.id;
                      replaceRef.current?.click();
                    }}
                  >
                    Replace
                  </button>
                </>
              )}
              <button className="danger" onClick={() => remove(item)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {isOwner && (
        <div className="danger-zone">
          {!confirmDelete ? (
            <button className="danger" onClick={() => setConfirmDelete(true)}>
              Delete this room
            </button>
          ) : (
            <div className="confirm-row">
              <span className="muted">
                Delete the whole room and everything in it? This can’t be undone.
              </span>
              <span className="spacer" />
              <button
                className="secondary"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button className="danger" onClick={deleteRoom} disabled={deleting}>
                {deleting ? "Deleting…" : "Delete room"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
