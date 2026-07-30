import crypto from "node:crypto";

export interface AuthPayload {
  userId: string;
  username: string;
  email: string;
}

const secret = process.env.JWT_SECRET ?? "local-secret";

const toBase64Url = (value: string): string =>
  Buffer.from(value).toString("base64url");

const fromBase64Url = (value: string): string =>
  Buffer.from(value, "base64url").toString("utf8");

export const hashPassword = (password: string): string => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(password, salt, 100_000, 64, "sha512")
    .toString("hex");
  return `${salt}:${hash}`;
};

export const verifyPassword = (password: string, storedHash: string): boolean => {
  const [salt, expectedHash] = storedHash.split(":");
  if (!salt || !expectedHash) {
    return false;
  }

  const derived = crypto
    .pbkdf2Sync(password, salt, 100_000, 64, "sha512")
    .toString("hex");
  return derived === expectedHash;
};

export const createToken = (payload: AuthPayload): string => {
  const header = JSON.stringify({ alg: "HS256", typ: "JWT" });
  const body = JSON.stringify(payload);
  const headerSegment = toBase64Url(header);
  const bodySegment = toBase64Url(body);
  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${headerSegment}.${bodySegment}`)
    .digest("base64url");
  return `${headerSegment}.${bodySegment}.${signature}`;
};

export const verifyToken = (token: string): AuthPayload | null => {
  const parts = token.split(".");
  if (parts.length !== 3) {
    return null;
  }

  const [headerSegment, bodySegment, signature] = parts;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${headerSegment}.${bodySegment}`)
    .digest("base64url");

  if (signature !== expected) {
    return null;
  }

  try {
    const payload = JSON.parse(fromBase64Url(bodySegment)) as AuthPayload;
    return payload;
  } catch {
    return null;
  }
};
