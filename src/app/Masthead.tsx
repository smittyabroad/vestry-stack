"use client";

import { useEffect, useState, useRef } from "react";
import { withBase, HOME_PATH } from "@/lib/basePath";

type SessionUser = {
  name?: string | null;
  email?: string | null;
  image?: string | null;
};

// Faint rose-window motif, echoing the Bulletin Generator masthead.
function RoseWindow() {
  return (
    <svg
      className="vx-hero-motif"
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="46" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="34" strokeWidth="0.6" />
      <circle cx="50" cy="50" r="13" strokeWidth="0.8" />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * 30 * Math.PI) / 180;
        return (
          <g key={i}>
            <line
              x1="50"
              y1="50"
              x2={50 + 46 * Math.cos(a)}
              y2={50 + 46 * Math.sin(a)}
              strokeWidth="0.5"
            />
            <circle
              cx={50 + 23 * Math.cos(a)}
              cy={50 + 23 * Math.sin(a)}
              r="6.5"
              strokeWidth="0.6"
            />
          </g>
        );
      })}
    </svg>
  );
}

async function postWithCsrf(action: string, fields: Record<string, string>) {
  let csrfToken = "";
  try {
    const r = await fetch(withBase("/api/auth/csrf"));
    csrfToken = (await r.json()).csrfToken;
  } catch {
    /* ignore */
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  for (const [k, v] of Object.entries({ csrfToken, ...fields })) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = k;
    input.value = v;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}

export default function Masthead({
  churchName,
}: {
  /** Set on hosted tenants (RUNTIME_CHURCH_NAME); null on the platform instance. */
  churchName?: string | null;
}) {
  const [compact, setCompact] = useState(false);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [menu, setMenu] = useState(false);
  // Whether any sign-in provider is configured. Hosted tenants run without
  // Google, so the sign-in button (and "My rooms") should be hidden there.
  const [authEnabled, setAuthEnabled] = useState(false);

  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    fetch(withBase("/api/auth/providers"))
      .then((r) => r.json())
      .then((p) => setAuthEnabled(!!p && Object.keys(p).length > 0))
      .catch(() => setAuthEnabled(false));
    fetch(withBase("/api/auth/session"))
      .then((r) => r.json())
      .then((s) => setUser(s?.user ?? null))
      .catch(() => setUser(null));
  }, []);

  // Click outside to close the account menu
  useEffect(() => {
    if (!menu) return;
    const clickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenu(false);
      }
    };
    document.addEventListener("mousedown", clickOutside);
    return () => document.removeEventListener("mousedown", clickOutside);
  }, [menu]);

  const signIn = () =>
    postWithCsrf(withBase("/api/auth/signin/google"), {
      callbackUrl: HOME_PATH,
    });
  const signOut = () =>
    postWithCsrf(withBase("/api/auth/signout"), { callbackUrl: HOME_PATH });

  return (
    <header className="vx-hero" data-compact={compact}>
      {/* Clip the motif here so the account dropdown isn't cut off by overflow */}
      <div className="vx-hero-bg">
        <RoseWindow />
      </div>
      <div className="vx-hero-inner">
        <div className="vx-hero-brand">
          {churchName ? (
            <span className="vx-hero-eyebrow">{churchName}</span>
          ) : (
            <a href="https://joy-project.org" className="vx-hero-eyebrow">
              The Joy Project
            </a>
          )}
          <a href={HOME_PATH} className="vx-hero-title-link">
            <h1 className="vx-hero-title">Vestry</h1>
          </a>
          <p className="vx-hero-tagline">
            A shared room for your group&apos;s files and notes.
          </p>
        </div>

        <div className="vx-hero-account" ref={menuContainerRef}>
          {user ? (
            <div style={{ position: "relative" }}>
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.image}
                  alt={user.name || "account"}
                  className="vx-hero-avatar"
                  onClick={() => setMenu((m) => !m)}
                />
              ) : (
                <div
                  className="vx-hero-avatar-fallback"
                  onClick={() => setMenu((m) => !m)}
                >
                  {(user.name || user.email || "?")[0]?.toUpperCase()}
                </div>
              )}
              {menu && (
                <div className="vx-hero-menu">
                  {user.email && (
                    <div className="vx-hero-menu-email">{user.email}</div>
                  )}
                  <a href={withBase("/mine")}>My rooms</a>
                  <button onClick={signOut}>Sign out</button>
                </div>
              )}
            </div>
          ) : authEnabled ? (
            <button className="vx-hero-signin" onClick={signIn}>
              Sign in
            </button>
          ) : null}
        </div>
      </div>
      <div className="vx-hero-accent" />
    </header>
  );
}
