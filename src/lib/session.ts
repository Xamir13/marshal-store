import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { generateToken, sha256 } from "@/lib/password";

export const SESSION_COOKIE = "marshall_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface SafeUser {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  isDisabled: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
}

function toSafeUser(user: {
  id: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: string;
  isDisabled: boolean;
  mustChangePassword: boolean;
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
    isDisabled: user.isDisabled,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
  };
}

/** Create a DB-backed session and set the httpOnly session cookie. */
export async function createSessionForUser(userId: string): Promise<void> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({
    data: { tokenHash: sha256(token), userId, expiresAt },
  });
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    expires: expiresAt,
    path: "/",
  });
}

/** Read + validate the current session. Returns null when invalid/expired. */
export async function getCurrentUser(): Promise<SafeUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() < Date.now()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => {});
    return null;
  }
  if (session.user.isDisabled) return null;
  return toSafeUser(session.user);
}

/** Destroy the current session (logout). */
export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (token) {
    await db.session
      .delete({ where: { tokenHash: sha256(token) } })
      .catch(() => {});
  }
  cookieStore.delete(SESSION_COOKIE);
}

/** Revoke every session of a user (used after password change). */
export async function destroyAllUserSessions(userId: string): Promise<void> {
  await db.session.deleteMany({ where: { userId } });
}
