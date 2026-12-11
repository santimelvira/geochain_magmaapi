import crypto from "node:crypto";
import type { Request, Response } from "express";
import { getServerEnv } from "../../config/env";
import type { SessionUser, UserRole } from "../../types";

const SESSION_COOKIE_NAME = "geochain_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 jam

interface SessionPayload {
  user: SessionUser;
  exp: number;
}

function sign(data: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(data).digest("base64url");
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function authenticateStakeholder(email: string, password: string): SessionUser | null {
  const env = getServerEnv();
  const normalizedEmail = email.trim().toLowerCase();

  if (
    env.verifierPassword &&
    normalizedEmail === env.verifierEmail.toLowerCase() &&
    safeEqual(password, env.verifierPassword)
  ) {
    return {
      id: "usr-verifier-01",
      email: env.verifierEmail,
      name: "Koordinator Verifikasi Pusdalops",
      role: "verifier",
      agency: "Pusdalops BPBD",
    };
  }

  if (
    env.officerPassword &&
    normalizedEmail === env.officerEmail.toLowerCase() &&
    safeEqual(password, env.officerPassword)
  ) {
    return {
      id: "usr-officer-01",
      email: env.officerEmail,
      name: "Petugas Lapangan Tanggap Darurat",
      role: "officer",
      agency: "Tim Reaksi Cepat BPBD / SAR",
    };
  }

  return null;
}

export function createSessionToken(user: SessionUser): string {
  const env = getServerEnv();
  const payload: SessionPayload = {
    user,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = sign(encoded, env.authSessionSecret);
  return `${encoded}.${signature}`;
}

export function verifySessionToken(token: string | undefined): SessionUser | null {
  if (!token || !token.includes(".")) return null;
  const env = getServerEnv();
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;

  const expectedSig = sign(encoded, env.authSessionSecret);
  if (!safeEqual(signature, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as SessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed.user;
  } catch {
    return null;
  }
}

export function getRequestUser(req: Request): SessionUser | null {
  const cookies = parseCookies(req.headers.cookie);
  return verifySessionToken(cookies[SESSION_COOKIE_NAME]);
}

export function writeSessionCookie(res: Response, user: SessionUser): void {
  const token = createSessionToken(user);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_MS,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}

export function hasRole(user: SessionUser | null, allowed: UserRole[]): boolean {
  if (!user) return false;
  return allowed.includes(user.role);
}
