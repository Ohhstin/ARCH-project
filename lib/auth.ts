// Session auth for the CMS. Uses Web Crypto only, so the same code runs in
// proxy.ts and in route handlers / server components.

import type { Studio } from "./studio";

export const SESSION_COOKIE = "cms_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const DEV_PASSWORD = "admin123";

function configuredPassword(): string | null {
  const pw = process.env.CMS_PASSWORD;
  if (pw) return pw;
  // Never fall back to a known password in production.
  return process.env.NODE_ENV === "production" ? null : DEV_PASSWORD;
}

function secret(): string {
  return process.env.CMS_SECRET || `cms:${configuredPassword() ?? "unset"}`;
}

const enc = new TextEncoder();

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmac(data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function checkPassword(input: unknown): Promise<boolean> {
  const expected = configuredPassword();
  if (!expected || typeof input !== "string") return false;
  const digest = await hmac("pw:" + input);
  return timingSafeEqual(digest, await hmac("pw:" + expected));
}

export async function createSessionToken(studio: Studio): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `v2.${studio}.${expires}`;
  return `${payload}.${await hmac(payload)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<Studio | null> {
  if (!token) return null;
  const parts = token.split(".");
  const signature = parts.pop();
  const expiry = Number(parts.at(-1));
  if (!signature || !Number.isFinite(expiry) || expiry <= Date.now() / 1000) return null;
  const studio = parts.length === 2 && parts[0] === "v1" ? "end"
    : parts.length === 3 && parts[0] === "v2" ? parts[1] : null;
  if (studio !== "end" && studio !== "muttom") return null;
  if (!configuredPassword()) return null;
  return timingSafeEqual(signature, await hmac(parts.join("."))) ? studio : null;
}

export function isPasswordConfigured(): boolean {
  return Boolean(configuredPassword());
}
