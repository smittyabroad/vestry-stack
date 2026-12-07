// Build-time base path for this deployment. Baked in at build via the
// NEXT_PUBLIC_BASE_PATH env (set from the BASE_PATH Docker build arg).
//
//   unset (local dev / default image)  -> "/vestry"  (preserves existing behaviour)
//   ""     (hosted tenant build)        -> ""         (app mounted at the domain root)
//   "/foo"                              -> "/foo"
//
// Next.js does NOT auto-prefix fetch() calls or raw href strings with basePath,
// so all internal URLs are built from this constant. Keep next.config.ts's
// basePath resolution in sync with this default.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "/vestry";

/** Prefix an app-absolute path (e.g. "/api/rooms") with the base path. */
export function withBase(path: string): string {
  return `${BASE_PATH}${path}`;
}

/** The app's home URL ("/vestry" or "/" at root). */
export const HOME_PATH = BASE_PATH || "/";
