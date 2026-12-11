// Session auth for the CMS. Uses Web Crypto only, so the same code runs in
// proxy.ts and in route handlers / server components.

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
  // Compare digests so timing doesn't leak the password length or prefix.
  const [a, b] = await Promise.all([hmac(`pw:${input}`), hmac(`pw:${expected}`)]);
  return timingSafeEqual(a, b);
}

export async function createSessionToken(): Promise<string> {
  const expires = Math.floor(Date.now() / 1000) + SESSION_MAX_AGE;
  const payload = `v1.${expires}`;
  return `${payload}.${await hmac(payload)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || parts[0] !== "v1") return false;
  const expires = Number(parts[1]);
  if (!Number.isFinite(expires) || expires < Date.now() / 1000) return false;
  return timingSafeEqual(parts[2], await hmac(`${parts[0]}.${parts[1]}`));
}

export function isPasswordConfigured(): boolean {
  return configuredPassword() !== null;
}
