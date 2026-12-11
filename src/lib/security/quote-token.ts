import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { env } from "@/lib/env";

/**
 * Token di preventivo firmato dal server (JWS HS256, 15 minuti).
 * Il browser lo riceve con il preventivo e DEVE rimandarlo nell'header
 * `X-Quote-Signature` per creare la prenotazione: ogni manomissione di
 * appartamento, date, ospiti o importo viene rilevata e rifiutata.
 */
export interface QuoteClaims {
  apt: string;
  ci: string;
  co: string;
  g: number;
  total: number;
}

const key = () => new TextEncoder().encode(`quote:${env.appSecret}`);
const AUD = "costanorama:booking-quote";

export async function signQuote(c: QuoteClaims): Promise<string> {
  return new SignJWT({ ...c })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuedAt()
    .setAudience(AUD)
    .setExpirationTime("15m")
    .sign(key());
}

export async function verifyQuote(token: string | null): Promise<QuoteClaims | null> {
  if (!token || token.length > 2048) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { audience: AUD, algorithms: ["HS256"] });
    const { apt, ci, co, g, total } = payload as unknown as QuoteClaims;
    if (typeof apt !== "string" || typeof ci !== "string" || typeof co !== "string" || typeof g !== "number" || typeof total !== "number") {
      return null;
    }
    return { apt, ci, co, g, total };
  } catch {
    return null;
  }
}
