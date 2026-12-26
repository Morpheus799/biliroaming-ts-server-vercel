import crypto from "crypto";
import type { NextApiRequest } from "next";
import * as env from "../_config";

export const ADMIN_SESSION_COOKIE = "br_admin_session";
const SESSION_TTL_SEC = 7 * 24 * 60 * 60;

export const timingSafeEqualStr = (a: string, b: string): boolean => {
  const ha = new Uint8Array(crypto.createHash("sha256").update(a, "utf8").digest());
  const hb = new Uint8Array(crypto.createHash("sha256").update(b, "utf8").digest());
  return crypto.timingSafeEqual(ha, hb);
};

const signSessionPayload = (payload: string, secret: string): string =>
  crypto
    .createHmac("sha256", `${secret}:br_admin_session_v1`)
    .update(payload, "utf8")
    .digest("hex");

export const createAdminSessionToken = (secret: string): string => {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SEC;
  const nonce = crypto.randomBytes(8).toString("hex");
  const payload = `${exp}.${nonce}`;
  const sig = signSessionPayload(payload, secret);
  return `${payload}.${sig}`;
};

export const verifyAdminSessionToken = (
  token: string | undefined,
  secret: string
): boolean => {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp <= Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = signSessionPayload(`${expStr}.${nonce}`, secret);
  return timingSafeEqualStr(sig, expected);
};

export const isAdminRequestAuthenticated = (req: NextApiRequest): boolean => {
  const secret = env.local_cache_secret;
  if (!secret) return false;

  const cookieToken = req.cookies?.[ADMIN_SESSION_COOKIE];
  if (verifyAdminSessionToken(cookieToken, secret)) {
    return true;
  }

  const headerSecret = req.headers["x-admin-secret"];
  if (
    typeof headerSecret === "string" &&
    headerSecret.length > 0 &&
    timingSafeEqualStr(headerSecret, secret)
  ) {
    return true;
  }

  const querySecret = req.query?.s;
  if (
    typeof querySecret === "string" &&
    querySecret.length > 0 &&
    timingSafeEqualStr(querySecret, secret)
  ) {
    return true;
  }

  return false;
};

const isHttpsRequest = (req: NextApiRequest): boolean => {
  const proto = String(req.headers["x-forwarded-proto"] || "").toLowerCase();
  if (proto === "https") return true;
  const host = String(req.headers.host || "").toLowerCase();
  if (host.startsWith("localhost") || host.startsWith("127.0.0.1")) {
    return false;
  }
  return process.env.NODE_ENV === "production";
};

export const buildAdminSessionCookie = (
  req: NextApiRequest,
  token: string
): string => {
  const attrs = [
    `${ADMIN_SESSION_COOKIE}=${token}`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${SESSION_TTL_SEC}`,
  ];
  if (isHttpsRequest(req)) attrs.push("Secure");
  return attrs.join("; ");
};

export const buildClearAdminSessionCookie = (req: NextApiRequest): string => {
  const attrs = [
    `${ADMIN_SESSION_COOKIE}=`,
    "HttpOnly",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0",
  ];
  if (isHttpsRequest(req)) attrs.push("Secure");
  return attrs.join("; ");
};
