import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

type RouteParams = { params: Promise<{ threadId: string }> };

async function handleGetThread(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const segments = url.pathname.split("/");
  const threadId = segments[segments.length - 1];

  const thread = await prisma.messageThread.findUnique({
    where: { id: threadId },
    include: {
      messages: {
        orderBy: { createdAt: "asc" },
        include: {
          sender: { select: { id: true, name: true } },
          recipient: { select: { id: true, name: true } },
        },
      },
    },
  });

  if (!thread) {
    return NextResponse.json({ error: "Thread not found" }, { status: 404 });
  }

  // Verify user is a participant
  const participants = new Set(
    thread.messages.flatMap((m) => [m.senderId, m.recipientId]),
  );
  if (!participants.has(user.userId) && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  // Mark unread messages as read
  await prisma.message.updateMany({
    where: {
      threadId,
      recipientId: user.userId,
      readAt: null,
    },
    data: { readAt: new Date() },
  });

  return NextResponse.json({
    id: thread.id,
    subject: thread.subject,
    patentId: thread.patentId,
    messages: thread.messages.map((m) => ({
      id: m.id,
      senderId: m.senderId,
      senderName: m.sender.name,
      recipientId: m.recipientId,
      recipientName: m.recipient.name,
      body: m.body,
      readAt: m.readAt,
      attachments: m.attachments,
      createdAt: m.createdAt,
    })),
  });
}

export const GET = requireAuth(handleGetThread);
