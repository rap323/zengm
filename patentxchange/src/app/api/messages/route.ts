import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

// ─── GET /api/messages/threads — List message threads ───────────────────────

async function handleListThreads(req: NextRequest, user: JwtPayload) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize")) || 20));

  // Find threads where user is a participant
  const threads = await prisma.messageThread.findMany({
    where: {
      messages: {
        some: {
          OR: [{ senderId: user.userId }, { recipientId: user.userId }],
        },
      },
    },
    orderBy: { updatedAt: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    include: {
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          sender: { select: { id: true, name: true } },
          recipient: { select: { id: true, name: true } },
        },
      },
      _count: {
        select: {
          messages: {
            where: { recipientId: user.userId, readAt: null },
          },
        },
      },
    },
  });

  const results = threads.map((thread) => {
    const lastMsg = thread.messages[0];
    const otherParty =
      lastMsg.senderId === user.userId ? lastMsg.recipient : lastMsg.sender;

    return {
      id: thread.id,
      subject: thread.subject,
      patentId: thread.patentId,
      otherPartyName: otherParty.name,
      lastMessage: lastMsg.body.slice(0, 100),
      lastMessageAt: lastMsg.createdAt,
      unreadCount: thread._count.messages,
    };
  });

  return NextResponse.json({ items: results, page, pageSize });
}

export const GET = requireAuth(handleListThreads);

// ─── POST /api/messages — Send a message ────────────────────────────────────

const sendMessageSchema = z.object({
  recipientId: z.string().min(1),
  patentId: z.string().optional(),
  threadId: z.string().optional(),
  subject: z.string().min(1).max(200).optional(),
  body: z.string().min(1).max(10000),
  attachments: z
    .array(
      z.object({
        fileName: z.string(),
        fileUrl: z.string(),
        fileSize: z.number(),
        mimeType: z.string(),
      }),
    )
    .max(5)
    .optional(),
});

async function handleSendMessage(req: NextRequest, user: JwtPayload) {
  try {
    const body = await req.json();
    const input = sendMessageSchema.parse(body);

    // Cannot send to yourself
    if (input.recipientId === user.userId) {
      return NextResponse.json(
        { error: "Cannot send a message to yourself" },
        { status: 400 },
      );
    }

    // Verify recipient exists
    const recipient = await prisma.user.findUnique({
      where: { id: input.recipientId },
    });
    if (!recipient) {
      return NextResponse.json({ error: "Recipient not found" }, { status: 404 });
    }

    let threadId = input.threadId;

    if (!threadId) {
      // Create a new thread
      if (!input.subject) {
        return NextResponse.json(
          { error: "subject is required when creating a new thread" },
          { status: 400 },
        );
      }
      const thread = await prisma.messageThread.create({
        data: {
          subject: input.subject,
          patentId: input.patentId,
        },
      });
      threadId = thread.id;
    } else {
      // Verify thread exists and user is a participant
      const thread = await prisma.messageThread.findUnique({
        where: { id: threadId },
        include: {
          messages: {
            take: 1,
            select: { senderId: true, recipientId: true },
          },
        },
      });

      if (!thread) {
        return NextResponse.json({ error: "Thread not found" }, { status: 404 });
      }

      const participants = new Set(
        thread.messages.flatMap((m) => [m.senderId, m.recipientId]),
      );
      if (!participants.has(user.userId)) {
        return NextResponse.json(
          { error: "Not a participant in this thread" },
          { status: 403 },
        );
      }
    }

    const message = await prisma.message.create({
      data: {
        threadId,
        senderId: user.userId,
        recipientId: input.recipientId,
        patentId: input.patentId,
        body: input.body,
        attachments: input.attachments ?? undefined,
      },
      include: {
        sender: { select: { name: true } },
        recipient: { select: { name: true } },
      },
    });

    // Update thread's updatedAt
    await prisma.messageThread.update({
      where: { id: threadId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json(
      {
        id: message.id,
        threadId: message.threadId,
        senderId: message.senderId,
        senderName: message.sender.name,
        recipientId: message.recipientId,
        recipientName: message.recipient.name,
        body: message.body,
        attachments: message.attachments,
        createdAt: message.createdAt,
      },
      { status: 201 },
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: err.errors },
        { status: 400 },
      );
    }
    console.error("Send message error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const POST = requireAuth(handleSendMessage);
