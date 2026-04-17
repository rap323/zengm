import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

// ─── GET /api/transactions — List user's transactions ───────────────────────

async function handleList(req: NextRequest, user: JwtPayload) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize")) || 20));
  const role = searchParams.get("role"); // "buyer" | "seller" | null (both)

  const where: Record<string, unknown> = {};
  if (role === "buyer") {
    where.buyerId = user.userId;
  } else if (role === "seller") {
    where.sellerId = user.userId;
  } else {
    where.OR = [{ buyerId: user.userId }, { sellerId: user.userId }];
  }

  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        patent: { select: { id: true, title: true, patentNumber: true } },
        buyer: { select: { id: true, name: true } },
        seller: { select: { id: true, name: true } },
      },
    }),
    prisma.transaction.count({ where }),
  ]);

  return NextResponse.json({
    items: items.map((t) => ({
      id: t.id,
      type: t.type,
      status: t.status,
      patentId: t.patentId,
      patentTitle: t.patent.title,
      buyerName: t.buyer.name,
      sellerName: t.seller.name,
      offerPrice: t.offerPrice.toString(),
      counterPrice: t.counterPrice?.toString() ?? null,
      finalPrice: t.finalPrice?.toString() ?? null,
      offeredAt: t.offeredAt,
      completedAt: t.completedAt,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

export const GET = requireAuth(handleList);

// ─── POST /api/transactions/offer — Create an offer ─────────────────────────

const createOfferSchema = z.object({
  patentId: z.string().min(1),
  type: z.enum(["SALE", "LICENSE"]),
  offerPrice: z.number().positive(),
  licenseTerms: z.record(z.unknown()).optional(),
  message: z.string().max(2000).optional(),
});

async function handleCreateOffer(req: NextRequest, user: JwtPayload) {
  try {
    const body = await req.json();
    const input = createOfferSchema.parse(body);

    const patent = await prisma.patent.findUnique({
      where: { id: input.patentId },
      select: { id: true, ownerId: true, status: true, title: true },
    });

    if (!patent) {
      return NextResponse.json({ error: "Patent not found" }, { status: 404 });
    }
    if (patent.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Patent is not available for offers" },
        { status: 400 },
      );
    }
    if (patent.ownerId === user.userId) {
      return NextResponse.json(
        { error: "Cannot make an offer on your own patent" },
        { status: 400 },
      );
    }

    const transaction = await prisma.$transaction(async (tx) => {
      const txn = await tx.transaction.create({
        data: {
          type: input.type,
          status: "OFFER_PENDING",
          patentId: input.patentId,
          buyerId: user.userId,
          sellerId: patent.ownerId,
          offerPrice: input.offerPrice,
          licenseTerms: (input.licenseTerms as object) ?? undefined,
        },
      });

      // Record initial status
      await tx.transactionStatusHistory.create({
        data: {
          transactionId: txn.id,
          fromStatus: "OFFER_PENDING",
          toStatus: "OFFER_PENDING",
          note: "Offer created",
        },
      });

      // Update patent status
      await tx.patent.update({
        where: { id: input.patentId },
        data: { status: "UNDER_OFFER" },
      });

      // If a message was included, create a message thread
      if (input.message) {
        const thread = await tx.messageThread.create({
          data: {
            subject: `Offer for "${patent.title}"`,
            patentId: input.patentId,
          },
        });
        await tx.message.create({
          data: {
            threadId: thread.id,
            senderId: user.userId,
            recipientId: patent.ownerId,
            patentId: input.patentId,
            body: input.message,
          },
        });
      }

      return txn;
    });

    return NextResponse.json(transaction, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: err.errors },
        { status: 400 },
      );
    }
    console.error("Create offer error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const POST = requireAuth(handleCreateOffer);
