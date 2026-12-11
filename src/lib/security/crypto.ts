import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;

export const sha256Hex = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
export const hmacSha256Hex = (secret: string, msg: string) => createHmac("sha256", secret).update(msg, "utf8").digest("hex");

/** Confronto a tempo costante (anti timing-attack). */
export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ba.length !== bb.length) {
    // confronta comunque per non rivelare la lunghezza tramite il tempo di risposta
    timingSafeEqual(ba, ba);
    return false;
  }
  return timingSafeEqual(ba, bb);
}

/** Token casuale URL-safe (default 256 bit di entropia). */
export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

/** Riferimento prenotazione leggibile, senza caratteri ambigui (0/O, 1/I). */
export function bookingReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const buf = randomBytes(6);
  let out = "";
  for (const b of buf) out += alphabet[b % alphabet.length];
  return `CN-${out}`;
}

// ---------------------------------------------------------------------------
// Firma degli eventi negli header HTTP — schema Stripe: `t=<unix>,v1=<hex>`
// La firma copre `${timestamp}.${payload}` → il timestamp firmato impedisce
// il replay oltre la finestra di tolleranza.
// ---------------------------------------------------------------------------
export function signEventHeader(secret: string, payload: string, timestamp = Math.floor(Date.now() / 1000)): string {
  return `t=${timestamp},v1=${hmacSha256Hex(secret, `${timestamp}.${payload}`)}`;
}

export type SignatureCheck =
  | { ok: true; timestamp: number }
  | { ok: false; reason: "missing_header" | "malformed_header" | "timestamp_outside_tolerance" | "signature_mismatch" };

export function verifyEventHeader(
  secret: string,
  payload: string,
  header: string | null,
  toleranceSeconds = 300,
  now = Math.floor(Date.now() / 1000)
): SignatureCheck {
  if (!header) return { ok: false, reason: "missing_header" };
  let timestamp: number | undefined;
  const signatures: string[] = [];
  for (const part of header.split(",")) {
    const [k, v] = part.split("=", 2).map((x) => x?.trim());
    if (k === "t" && v && /^\d{1,12}$/.test(v)) timestamp = Number(v);
    if (k === "v1" && v && /^[a-f0-9]{64}$/.test(v)) signatures.push(v);
  }
  if (timestamp === undefined || signatures.length === 0) return { ok: false, reason: "malformed_header" };
  if (Math.abs(now - timestamp) > toleranceSeconds) return { ok: false, reason: "timestamp_outside_tolerance" };
  const expected = hmacSha256Hex(secret, `${timestamp}.${payload}`);
  // Stripe può inviare più v1 durante la rotazione dei segreti: basta che una combaci.
  const match = signatures.some((sig) => safeEqual(sig, expected));
  return match ? { ok: true, timestamp } : { ok: false, reason: "signature_mismatch" };
}

// ---------------------------------------------------------------------------
// Password: scrypt (memory-hard), salt casuale per utente, confronto costante.
// ---------------------------------------------------------------------------
const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: 64 * 1024 * 1024 });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, N, r, p, saltB64, keyB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !keyB64) return false;
  const expected = Buffer.from(keyB64, "base64");
  const key = await scrypt(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

// ---------------------------------------------------------------------------
// Cifratura simmetrica (AES-256-GCM, autenticata) per piccoli segreti a riposo.
// ---------------------------------------------------------------------------
const encKey = () => createHash("sha256").update(`enc:${env.appSecret}`).digest();

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${ct.toString("base64url")}`;
}

export function decryptSecret(box: string | null): string | null {
  if (!box) return null;
  try {
    const [v, iv, tag, ct] = box.split(".");
    if (v !== "v1" || !iv || !tag || !ct) return null;
    const d = createDecipheriv("aes-256-gcm", encKey(), Buffer.from(iv, "base64url"));
    d.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([d.update(Buffer.from(ct, "base64url")), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
