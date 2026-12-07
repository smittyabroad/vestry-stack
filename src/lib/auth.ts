import crypto from "node:crypto";
import { cookies } from "next/headers";
import { HOME_PATH } from "./basePath";

const SECRET =
  process.env.ROOMS_SECRET ||
  "dev-insecure-secret-change-me-in-production-please";

export function newId(bytes = 12): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

// Human-friendly slug: short and URL-safe.
export function newSlug(): string {
  return crypto.randomBytes(9).toString("base64url"); // ~12 chars
}

// --- Passcode hashing (scrypt) ---
export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(passcode, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(passcode, salt, 64).toString("hex");
  const a = Buffer.from(hash, "hex");
  const b = Buffer.from(test, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// --- Room access token (signed cookie proving passcode was entered) ---
function sign(slug: string): string {
  return crypto.createHmac("sha256", SECRET).update(slug).digest("base64url");
}

export async function grantRoomAccess(slug: string) {
  const jar = await cookies();
  jar.set(`room_${slug}`, sign(slug), {
    httpOnly: true,
    sameSite: "lax",
    path: HOME_PATH,
    maxAge: 60 * 60 * 24 * 31,
  });
}

export async function hasRoomAccess(slug: string): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(`room_${slug}`)?.value;
  if (!token) return false;
  const expected = sign(slug);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// --- Room ownership (cookie proving you created the room → can delete it) ---
function signOwner(slug: string): string {
  return crypto
    .createHmac("sha256", SECRET)
    .update(`owner:${slug}`)
    .digest("base64url");
}

export async function grantRoomOwnership(slug: string) {
  const jar = await cookies();
  jar.set(`owner_${slug}`, signOwner(slug), {
    httpOnly: true,
    sameSite: "lax",
    path: HOME_PATH,
    maxAge: 60 * 60 * 24 * 31,
  });
}

export async function isRoomOwnerByCookie(slug: string): Promise<boolean> {
  const jar = await cookies();
  const token = jar.get(`owner_${slug}`)?.value;
  if (!token) return false;
  const expected = signOwner(slug);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// --- Display name (cookie so "uploaded by" works without accounts) ---
export async function getDisplayName(): Promise<string> {
  const jar = await cookies();
  return jar.get("display_name")?.value || "Someone";
}

export async function setDisplayName(name: string) {
  const jar = await cookies();
  jar.set("display_name", name.slice(0, 40), {
    sameSite: "lax",
    path: HOME_PATH,
    maxAge: 60 * 60 * 24 * 365,
  });
}
