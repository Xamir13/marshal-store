import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { assertSameOrigin, fail, ok } from "@/lib/api";

export const runtime = "nodejs";

type SubscriptionBody = {
  endpoint?: unknown;
  keys?: { p256dh?: unknown; auth?: unknown };
};

/** Public application-server key for the browser's PushManager subscription. */
export async function GET() {
  return ok({ publicKey: process.env.VAPID_PUBLIC_KEY ?? null });
}

/** Store a push subscription for this signed-in account and this device. */
export async function POST(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("برای فعال‌سازی اعلان‌ها وارد حساب کاربری شوید", 401);

  let body: SubscriptionBody;
  try {
    body = (await req.json()) as SubscriptionBody;
  } catch {
    return fail("اطلاعات اشتراک اعلان معتبر نیست", 400);
  }

  if (
    typeof body.endpoint !== "string" ||
    body.endpoint.length > 2048 ||
    !body.endpoint.startsWith("https://") ||
    typeof body.keys?.p256dh !== "string" ||
    typeof body.keys?.auth !== "string"
  ) {
    return fail("اطلاعات اشتراک اعلان ناقص یا نامعتبر است", 422);
  }

  try {
    new URL(body.endpoint);
  } catch {
    return fail("نشانی سرویس اعلان معتبر نیست", 422);
  }

  await db.pushSubscription.upsert({
    where: { endpoint: body.endpoint },
    create: {
      userId: user.id,
      endpoint: body.endpoint,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
    },
    update: {
      userId: user.id,
      p256dh: body.keys.p256dh,
      auth: body.keys.auth,
    },
  });

  return ok({ subscribed: true }, 201);
}

/** Remove this device's subscription without affecting the user's other devices. */
export async function DELETE(req: NextRequest) {
  if (!assertSameOrigin(req)) return fail("درخواست نامعتبر است", 403);
  const user = await getCurrentUser();
  if (!user) return fail("ابتدا وارد حساب کاربری شوید", 401);

  let body: { endpoint?: unknown } = {};
  try {
    body = (await req.json()) as { endpoint?: unknown };
  } catch {
    return fail("اطلاعات ارسالی معتبر نیست", 400);
  }

  if (typeof body.endpoint !== "string") return fail("اشتراک اعلان معتبر نیست", 422);
  await db.pushSubscription.deleteMany({
    where: { userId: user.id, endpoint: body.endpoint },
  });
  return ok({ subscribed: false });
}
