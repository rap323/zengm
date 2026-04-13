import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

async function handleDashboard(_req: NextRequest, user: JwtPayload) {
  if (user.role === "ADMIN") {
    // Admin dashboard: platform-wide metrics
    const [totalPatents, totalTransactions, totalUsers, recentTransactions] =
      await Promise.all([
        prisma.patent.count({ where: { status: { in: ["ACTIVE", "UNDER_OFFER"] } } }),
        prisma.transaction.count(),
        prisma.user.count(),
        prisma.transaction.findMany({
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            patent: { select: { title: true } },
            buyer: { select: { name: true } },
            seller: { select: { name: true } },
          },
        }),
      ]);

    const completedTransactions = await prisma.transaction.count({
      where: { status: "COMPLETED" },
    });

    return NextResponse.json({
      role: "admin",
      metrics: {
        totalPatents,
        totalTransactions,
        completedTransactions,
        totalUsers,
      },
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        type: t.type,
        status: t.status,
        patentTitle: t.patent.title,
        buyerName: t.buyer.name,
        sellerName: t.seller.name,
        offerPrice: t.offerPrice.toString(),
        createdAt: t.createdAt,
      })),
    });
  }

  // Seller/Inventor dashboard
  const [
    myPatents,
    totalViews,
    activeOffers,
    completedSales,
    watchlistCount,
    recentOffers,
  ] = await Promise.all([
    prisma.patent.count({ where: { ownerId: user.userId } }),
    prisma.patent.aggregate({
      where: { ownerId: user.userId },
      _sum: { viewCount: true },
    }),
    prisma.transaction.count({
      where: {
        OR: [{ buyerId: user.userId }, { sellerId: user.userId }],
        status: { in: ["OFFER_PENDING", "COUNTER_OFFERED", "ACCEPTED", "ESCROWED"] },
      },
    }),
    prisma.transaction.count({
      where: {
        OR: [{ buyerId: user.userId }, { sellerId: user.userId }],
        status: "COMPLETED",
      },
    }),
    prisma.watchlistItem.count({ where: { userId: user.userId } }),
    prisma.transaction.findMany({
      where: {
        OR: [{ buyerId: user.userId }, { sellerId: user.userId }],
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        patent: { select: { title: true } },
        buyer: { select: { name: true } },
        seller: { select: { name: true } },
      },
    }),
  ]);

  return NextResponse.json({
    role: user.role,
    metrics: {
      myPatents,
      totalViews: totalViews._sum.viewCount ?? 0,
      activeOffers,
      completedSales,
      watchlistCount,
    },
    recentOffers: recentOffers.map((t) => ({
      id: t.id,
      type: t.type,
      status: t.status,
      patentTitle: t.patent.title,
      buyerName: t.buyer.name,
      sellerName: t.seller.name,
      offerPrice: t.offerPrice.toString(),
      createdAt: t.createdAt,
    })),
  });
}

export const GET = requireAuth(handleDashboard);
