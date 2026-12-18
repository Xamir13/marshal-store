import { assertSameOrigin, fail, ok } from "@/lib/api";
import { destroyCurrentSession, getCurrentUser } from "@/lib/session";
import { logAudit } from "@/lib/auth";

export async function POST(req: Request) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (user) {
    await logAudit(user.id, "AUTH_LOGOUT", "Authentication", undefined, {
      result: "SUCCESS",
      actorRole: user.role,
      actorName: user.firstName + " " + user.lastName,
    });
  }
  await destroyCurrentSession();
  return ok({ success: true });
}
