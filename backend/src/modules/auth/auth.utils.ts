import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { AuthenticatedUser } from "./auth.types";

const TOKEN_VERSION = 1;
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7;

function toBase64Url(value: string) {
  return Buffer.from(value).toString("base64url");
}

function fromBase64Url(value: string) {
  return Buffer.from(value, "base64url").toString("utf8");
}

export function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, passwordHash: string) {
  const [salt, storedHash] = passwordHash.split(":");

  if (!salt || !storedHash) {
    return false;
  }

  const derived = scryptSync(password, salt, 64);
  const stored = Buffer.from(storedHash, "hex");

  if (derived.length !== stored.length) {
    return false;
  }

  return timingSafeEqual(derived, stored);
}

export function signAccessToken(user: AuthenticatedUser, secret: string) {
  const payload = {
    v: TOKEN_VERSION,
    sub: user.userId,
    email: user.email,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  };

  const encodedPayload = toBase64Url(JSON.stringify(payload));
  const signature = createHmac("sha256", secret).update(encodedPayload).digest("base64url");

  return `${encodedPayload}.${signature}`;
}

export function verifyAccessToken(token: string, secret: string): AuthenticatedUser {
  const [encodedPayload, signature] = token.split(".");

  if (!encodedPayload || !signature) {
    throw new Error("Malformed token.");
  }

  const expected = createHmac("sha256", secret).update(encodedPayload).digest("base64url");

  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) {
    throw new Error("Invalid token signature.");
  }

  const payload = JSON.parse(fromBase64Url(encodedPayload)) as {
    sub: string;
    email: string;
    exp: number;
    v: number;
  };

  if (payload.v !== TOKEN_VERSION) {
    throw new Error("Unsupported token version.");
  }

  if (payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error("Token expired.");
  }

  return {
    userId: payload.sub,
    email: payload.email,
  };
}
