import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

// ─── GET /api/search/saved — List saved searches ────────────────────────────

async function handleList(_req: NextRequest, user: JwtPayload) {
  const saved = await prisma.savedSearch.findMany({
    where: { userId: user.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(saved);
}

export const GET = requireAuth(handleList);

// ─── POST /api/search/saved — Create saved search ──────────────────────────

const savedSearchSchema = z.object({
  name: z.string().min(1).max(100),
  query: z.string().optional(),
  filters: z.object({
    cpc: z.array(z.string()).optional(),
    jurisdiction: z.array(z.string()).optional(),
    priceMin: z.number().optional(),
    priceMax: z.number().optional(),
    status: z.array(z.string()).optional(),
    patentType: z.array(z.string()).optional(),
  }),
  alertEnabled: z.boolean().default(false),
});

async function handleCreate(req: NextRequest, user: JwtPayload) {
  try {
    const body = await req.json();
    const input = savedSearchSchema.parse(body);

    const saved = await prisma.savedSearch.create({
      data: {
        userId: user.userId,
        name: input.name,
        query: input.query,
        filters: input.filters,
        alertEnabled: input.alertEnabled,
      },
    });

    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: err.errors },
        { status: 400 },
      );
    }
    console.error("Save search error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const POST = requireAuth(handleCreate);
