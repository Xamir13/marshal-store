import "server-only";
import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

/** Generate an opaque cuid-shaped ID before an attachment is written to disk. */
export function newId(): string {
  return `c${Date.now().toString(36)}${randomBytes(9).toString("hex")}`;
}

// ---------------------------------------------------------------------------
// Customer side
// ---------------------------------------------------------------------------

export async function findConversationByUserId(userId: string) {
  return db.supportConversation.findUnique({ where: { userId } });
}

export async function createConversation(userId: string) {
  return db.supportConversation.create({ data: { userId } });
}

/** Upsert makes the one-conversation-per-user rule safe under simultaneous sends. */
export async function upsertConversationForUser(userId: string) {
  return db.supportConversation.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

export async function findConversationById(id: string) {
  return db.supportConversation.findUnique({ where: { id } });
}

export async function findConversationWithUser(id: string) {
  const conversation = await db.supportConversation.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          createdAt: true,
        },
      },
    },
  });

  if (!conversation) return null;
  const { user, ...conversationData } = conversation;
  return { conversation: conversationData, user };
}

export async function listMessages(conversationId: string) {
  return db.supportMessage.findMany({
    where: { conversationId },
    orderBy: { createdAt: "asc" },
  });
}

export async function createMessage(input: {
  conversationId: string;
  senderRole: "CUSTOMER" | "ADMIN";
  body: string;
  attachment: { name: string; size: number } | null;
  /** Reuse the id the attachment file was saved with (message-id based). */
  pregeneratedId?: string;
}) {
  const id = input.pregeneratedId ?? newId();
  const attachmentUrl = input.attachment ? `/api/support/attachments/${id}` : null;

  return db.supportMessage.create({
    data: {
      id,
      conversationId: input.conversationId,
      senderRole: input.senderRole,
      body: input.body,
      attachmentUrl,
      attachmentName: input.attachment?.name ?? null,
      attachmentSize: input.attachment?.size ?? null,
    },
  });
}

/** Customer sent a message: bump admin unread, refresh activity, reopen. */
export async function applyCustomerSend(conversationId: string) {
  return db.supportConversation.update({
    where: { id: conversationId },
    data: {
      unreadForAdmin: { increment: 1 },
      lastMessageAt: new Date(),
      status: "OPEN",
    },
  });
}

export async function markUnreadForUser(conversationId: string) {
  return db.supportConversation.updateMany({
    where: { id: conversationId },
    data: { unreadForUser: 0 },
  });
}

// ---------------------------------------------------------------------------
// Admin side
// ---------------------------------------------------------------------------

const ALLOWED_STATUS_FILTERS = new Set([
  "NEW",
  "OPEN",
  "WAITING_FOR_CUSTOMER",
  "RESOLVED",
  "CLOSED",
]);

export interface ConversationListArgs {
  q?: string;
  status?: string;
  page: number;
  pageSize: number;
}

export async function listConversations({ q, status, page, pageSize }: ConversationListArgs) {
  const where: Prisma.SupportConversationWhereInput = {};

  if (status && ALLOWED_STATUS_FILTERS.has(status)) {
    where.status = status;
  }

  const query = q?.trim();
  if (query) {
    where.user = {
      is: {
        OR: [
          { firstName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { phone: { contains: query, mode: "insensitive" } },
        ],
      },
    };
  }

  const skip = Math.max(0, (page - 1) * pageSize);
  const take = Math.min(Math.max(pageSize, 1), 50);

  const [total, conversations] = await Promise.all([
    db.supportConversation.count({ where }),
    db.supportConversation.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            body: true,
            attachmentUrl: true,
            senderRole: true,
          },
        },
      },
      orderBy: [{ lastMessageAt: "desc" }, { id: "desc" }],
      skip,
      take,
    }),
  ]);

  return {
    total,
    items: conversations.map(({ user, messages, ...conversation }) => {
      const latestMessage = messages[0];
      return {
        ...conversation,
        user,
        lastMessagePreview: (latestMessage?.body ?? "").slice(0, 120),
        lastMessageHasAttachment: Boolean(latestMessage?.attachmentUrl),
      };
    }),
  };
}

export async function applyAdminReply(conversationId: string) {
  return db.supportConversation.update({
    where: { id: conversationId },
    data: {
      unreadForUser: { increment: 1 },
      lastMessageAt: new Date(),
      status: "WAITING_FOR_CUSTOMER",
    },
  });
}

export async function markUnreadForAdmin(conversationId: string) {
  return db.supportConversation.updateMany({
    where: { id: conversationId },
    data: { unreadForAdmin: 0 },
  });
}

export async function updateConversationStatus(conversationId: string, status: string) {
  return db.supportConversation.update({
    where: { id: conversationId },
    data: { status },
  });
}

export async function findMessageWithConversation(messageId: string) {
  const message = await db.supportMessage.findUnique({
    where: { id: messageId },
    include: {
      conversation: {
        select: { userId: true },
      },
    },
  });

  if (!message) return null;
  const { conversation, ...messageData } = message;
  return {
    message: messageData,
    conversationUserId: conversation.userId,
    conversationId: message.conversationId,
  };
}
