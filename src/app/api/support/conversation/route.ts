import { NextRequest } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { fail, ok } from "@/lib/api";
import {
  findConversationByUserId,
  listMessages,
  markUnreadForUser,
} from "@/app/api/support/_data";

/**
 * GET: the signed-in customer's own support conversation + messages.
 * - 404 (with noConversation flag) when no conversation exists yet.
 * - ?markRead=1 resets unreadForUser (customer is viewing the chat).
 */
export async function GET(req: NextRequest) {
  const user = await requireApiUser();
  if (!user) return fail("برای استفاده از پشتیبانی وارد حساب کاربری شوید", 401);

  const conversation = await findConversationByUserId(user.id);

  if (!conversation) {
    return ok(
      {
        noConversation: true,
        conversation: null,
        messages: [],
        unreadForUser: 0,
      },
      404
    );
  }

  const markRead = req.nextUrl.searchParams.get("markRead") === "1";
  const unreadBefore = conversation.unreadForUser;

  if (markRead && unreadBefore > 0) {
    await markUnreadForUser(conversation.id);
  }

  const messages = await listMessages(conversation.id);

  return ok({
    noConversation: false,
    conversation: {
      ...conversation,
      unreadForUser: markRead ? 0 : unreadBefore,
    },
    messages,
    unreadForUser: markRead ? 0 : unreadBefore,
  });
}
