import "server-only";
import { redirect } from "next/navigation";
import { getCurrentUser, type SafeUser } from "@/lib/session";
import { db } from "@/lib/db";

export type { SafeUser };

/** Page guard: redirects to /login when not authenticated. */
export async function requirePageUser(nextPath?: string): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}

/** Page guard: redirects non-admins to /admin/login. */
export async function requirePageAdmin(): Promise<SafeUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") {
    redirect("/admin/login");
  }
  return user;
}

/** API guard: returns the user or null (caller responds 401). */
export async function requireApiUser(): Promise<SafeUser | null> {
  return getCurrentUser();
}

/** API guard: returns the admin or null (caller responds 401/403). */
export async function requireApiAdmin(): Promise<SafeUser | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return null;
  return user;
}

/** Persist an audit trail entry for sensitive/admin actions. */
export async function logAudit(
  userId: string | null,
  action: string,
  entity: string,
  entityId?: string,
  details?: unknown
): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        userId: userId ?? undefined,
        action,
        entity,
        entityId: entityId ?? null,
        details: details === undefined ? null : JSON.stringify(details),
      },
    });
  } catch {
    // auditing must never break the main flow
  }
}
