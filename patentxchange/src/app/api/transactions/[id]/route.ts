import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";
import type { TransactionStatus } from "@/types/transaction";

type RouteParams = { params: Promise<{ id: string }> };

// ─── Valid state transitions ────────────────────────────────────────────────

const VALID_TRANSITIONS: Record<
  string,
  { to: TransactionStatus; allowedParty: "buyer" | "seller" | "admin" }[]
> = {
  OFFER_PENDING: [
    { to: "ACCEPTED", allowedParty: "seller" },
    { to: "COUNTER_OFFERED", allowedParty: "seller" },
    { to: "REJECTED", allowedParty: "seller" },
    { to: "CANCELLED", allowedParty: "buyer" },
  ],
  COUNTER_OFFERED: [
    { to: "ACCEPTED", allowedParty: "buyer" },
    { to: "COUNTER_OFFERED", allowedParty: "buyer" },
    { to: "REJECTED", allowedParty: "buyer" },
    { to: "CANCELLED", allowedParty: "seller" },
  ],
  ACCEPTED: [
    { to: "ESCROWED", allowedParty: "buyer" },
    { to: "CANCELLED", allowedParty: "buyer" },
    { to: "CANCELLED", allowedParty: "seller" },
  ],
  ESCROWED: [
    { to: "PAYMENT_RECEIVED", allowedParty: "admin" },
    { to: "DISPUTED", allowedParty: "buyer" },
    { to: "DISPUTED", allowedParty: "seller" },
  ],
  PAYMENT_RECEIVED: [
    { to: "TRANSFER_PENDING", allowedParty: "seller" },
  ],
  TRANSFER_PENDING: [
    { to: "COMPLETED", allowedParty: "admin" },
    { to: "DISPUTED", allowedParty: "buyer" },
  ],
};

// ─── GET /api/transactions/:id — Transaction detail ─────────────────────────

async function handleGet(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const id = url.pathname.split("/").pop()!;

  const transaction = await prisma.transaction.findUnique({
    where: { id },
    include: {
      patent: { select: { id: true, title: true, patentNumber: true } },
      buyer: { select: { id: true, name: true, organization: true } },
      seller: { select: { id: true, name: true, organization: true } },
      statusHistory: { orderBy: { changedAt: "asc" } },
    },
  });

  if (!transaction) {
    return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
  }

  // Only participants and admins can view
  if (
    transaction.buyerId !== user.userId &&
    transaction.sellerId !== user.userId &&
    user.role !== "ADMIN"
  ) {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  return NextResponse.json({
    id: transaction.id,
    type: transaction.type,
    status: transaction.status,
    patentId: transaction.patentId,
    patentTitle: transaction.patent.title,
    buyerId: transaction.buyerId,
    buyerName: transaction.buyer.name,
    sellerId: transaction.sellerId,
    sellerName: transaction.seller.name,
    offerPrice: transaction.offerPrice.toString(),
    counterPrice: transaction.counterPrice?.toString() ?? null,
    finalPrice: transaction.finalPrice?.toString() ?? null,
    licenseTerms: transaction.licenseTerms,
    contractUrl: transaction.contractUrl,
    offeredAt: transaction.offeredAt,
    respondedAt: transaction.respondedAt,
    escrowedAt: transaction.escrowedAt,
    completedAt: transaction.completedAt,
    statusHistory: transaction.statusHistory,
  });
}

export const GET = requireAuth(handleGet);

// ─── PUT /api/transactions/:id — Update transaction status ──────────────────

const updateSchema = z.object({
  action: z.enum([
    "accept",
    "reject",
    "counter",
    "cancel",
    "escrow",
    "confirm_payment",
    "begin_transfer",
    "complete",
    "dispute",
  ]),
  counterPrice: z.number().positive().optional(),
  licenseTerms: z.record(z.unknown()).optional(),
  note: z.string().max(1000).optional(),
});

function actionToStatus(action: string): TransactionStatus {
  const map: Record<string, TransactionStatus> = {
    accept: "ACCEPTED",
    reject: "REJECTED",
    counter: "COUNTER_OFFERED",
    cancel: "CANCELLED",
    escrow: "ESCROWED",
    confirm_payment: "PAYMENT_RECEIVED",
    begin_transfer: "TRANSFER_PENDING",
    complete: "COMPLETED",
    dispute: "DISPUTED",
  };
  return map[action];
}

async function handleUpdate(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const id = url.pathname.split("/").pop()!;

  try {
    const body = await req.json();
    const input = updateSchema.parse(body);
    const targetStatus = actionToStatus(input.action);

    const transaction = await prisma.transaction.findUnique({
      where: { id },
      include: { patent: { select: { title: true } } },
    });

    if (!transaction) {
      return NextResponse.json({ error: "Transaction not found" }, { status: 404 });
    }

    // Determine user's role in this transaction
    let party: "buyer" | "seller" | "admin";
    if (user.role === "ADMIN") party = "admin";
    else if (user.userId === transaction.buyerId) party = "buyer";
    else if (user.userId === transaction.sellerId) party = "seller";
    else {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Validate transition
    const validTransitions = VALID_TRANSITIONS[transaction.status];
    if (!validTransitions) {
      return NextResponse.json(
        { error: `No transitions available from status ${transaction.status}` },
        { status: 400 },
      );
    }

    const allowed = validTransitions.find(
      (t) => t.to === targetStatus && (t.allowedParty === party || party === "admin"),
    );
    if (!allowed) {
      return NextResponse.json(
        {
          error: `Transition from ${transaction.status} to ${targetStatus} is not allowed for ${party}`,
        },
        { status: 400 },
      );
    }

    // Counter-offer requires counterPrice
    if (input.action === "counter" && !input.counterPrice) {
      return NextResponse.json(
        { error: "counterPrice is required for counter-offers" },
        { status: 400 },
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const updateData: Record<string, unknown> = {
        status: targetStatus,
        respondedAt: new Date(),
      };

      if (input.action === "counter") {
        updateData.counterPrice = input.counterPrice;
        if (input.licenseTerms) updateData.licenseTerms = input.licenseTerms;
      }

      if (input.action === "accept") {
        updateData.finalPrice = transaction.counterPrice ?? transaction.offerPrice;
      }

      if (input.action === "escrow") {
        updateData.escrowedAt = new Date();
      }

      if (input.action === "complete") {
        updateData.completedAt = new Date();
        // Mark patent as sold
        await tx.patent.update({
          where: { id: transaction.patentId },
          data: { status: "SOLD" },
        });
      }

      if (["rejected", "cancelled"].includes(targetStatus.toLowerCase())) {
        // Return patent to active
        await tx.patent.update({
          where: { id: transaction.patentId },
          data: { status: "ACTIVE" },
        });
      }

      const txn = await tx.transaction.update({
        where: { id },
        data: updateData,
      });

      await tx.transactionStatusHistory.create({
        data: {
          transactionId: id,
          fromStatus: transaction.status,
          toStatus: targetStatus,
          note: input.note,
        },
      });

      return txn;
    });

    return NextResponse.json({
      id: updated.id,
      status: updated.status,
      offerPrice: updated.offerPrice.toString(),
      counterPrice: updated.counterPrice?.toString() ?? null,
      finalPrice: updated.finalPrice?.toString() ?? null,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: err.errors },
        { status: 400 },
      );
    }
    console.error("Transaction update error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const PUT = requireAuth(handleUpdate);
