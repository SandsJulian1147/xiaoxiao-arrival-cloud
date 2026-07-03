import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

export type SimpleRole = "mother" | "father";

export type SimpleSession = {
  familyId: string;
  role: SimpleRole;
  displayName: string;
  loggedInAt: string;
};

const cookieName = "xiaoxiao_session";

function secret() {
  return process.env.APP_SESSION_SECRET || "dev-only-change-me";
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function encodeSession(session: SimpleSession) {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(value: string): SimpleSession | null {
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as SimpleSession;
  } catch {
    return null;
  }
}

export async function getSimpleSession() {
  const cookieStore = await cookies();
  const value = cookieStore.get(cookieName)?.value;
  return value ? decodeSession(value) : null;
}

export async function setSimpleSession(session: SimpleSession) {
  const cookieStore = await cookies();
  cookieStore.set(cookieName, encodeSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180
  });
}

export async function clearSimpleSession() {
  const cookieStore = await cookies();
  cookieStore.delete(cookieName);
}

export function roleLabel(role: SimpleRole) {
  return role === "mother" ? "妈妈" : "爸爸";
}
