import { assertSameOrigin, fail, ok } from "@/lib/api";
import { destroyCurrentSession } from "@/lib/session";

export async function POST(req: Request) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  await destroyCurrentSession();
  return ok({ success: true });
}
