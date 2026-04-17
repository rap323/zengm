import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser, requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

// ─── GET /api/patents/:id — Patent detail ───────────────────────────────────

export async function GET(req: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  const patent = await prisma.patent.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, organization: true, verificationStatus: true } },
      claims: { orderBy: { claimNumber: "asc" } },
      documents: { orderBy: { uploadedAt: "desc" } },
      tags: { select: { tag: true } },
      cpcCodes: { select: { code: true, isPrimary: true } },
      valuations: {
        orderBy: { generatedAt: "desc" },
        take: 1,
      },
    },
  });

  if (!patent) {
    return NextResponse.json({ error: "Patent not found" }, { status: 404 });
  }

  // Increment view count (fire and forget)
  prisma.patent
    .update({ where: { id }, data: { viewCount: { increment: 1 } } })
    .catch(() => {});

  return NextResponse.json({
    ...patent,
    askingPrice: patent.askingPrice?.toString() ?? null,
    tags: patent.tags.map((t) => t.tag),
    cpcCodes: patent.cpcCodes.map((c) => ({ code: c.code, isPrimary: c.isPrimary })),
    valuationScore: patent.valuations[0]?.overallScore ?? null,
  });
}

// ─── PUT /api/patents/:id — Update patent ───────────────────────────────────

const updatePatentSchema = z.object({
  title: z.string().min(1).max(500).optional(),
  abstract: z.string().min(1).max(5000).optional(),
  description: z.string().max(50000).optional(),
  patentNumber: z.string().max(50).optional(),
  filingDate: z.string().datetime().optional(),
  grantDate: z.string().datetime().optional(),
  expiryDate: z.string().datetime().optional(),
  jurisdiction: z.string().max(10).optional(),
  status: z.enum(["DRAFT", "PENDING_REVIEW", "ACTIVE", "WITHDRAWN"]).optional(),
  patentType: z.enum(["UTILITY", "DESIGN", "PLANT", "PROVISIONAL"]).optional(),
  askingPrice: z.number().positive().optional(),
  licenseTerms: z.record(z.unknown()).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  cpcCodes: z
    .array(z.object({ code: z.string(), isPrimary: z.boolean().default(false) }))
    .max(10)
    .optional(),
});

async function handleUpdate(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const id = url.pathname.split("/").pop()!;

  const patent = await prisma.patent.findUnique({ where: { id } });
  if (!patent) {
    return NextResponse.json({ error: "Patent not found" }, { status: 404 });
  }
  if (patent.ownerId !== user.userId && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized to edit this patent" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const input = updatePatentSchema.parse(body);

    // Handle tag replacement
    if (input.tags) {
      await prisma.patentTag.deleteMany({ where: { patentId: id } });
    }
    // Handle CPC code replacement
    if (input.cpcCodes) {
      await prisma.patentCpcCode.deleteMany({ where: { patentId: id } });
    }

    const updated = await prisma.patent.update({
      where: { id },
      data: {
        ...(input.title !== undefined && { title: input.title }),
        ...(input.abstract !== undefined && { abstract: input.abstract }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.patentNumber !== undefined && { patentNumber: input.patentNumber }),
        ...(input.filingDate !== undefined && { filingDate: new Date(input.filingDate) }),
        ...(input.grantDate !== undefined && { grantDate: new Date(input.grantDate) }),
        ...(input.expiryDate !== undefined && { expiryDate: new Date(input.expiryDate) }),
        ...(input.jurisdiction !== undefined && { jurisdiction: input.jurisdiction }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.patentType !== undefined && { patentType: input.patentType }),
        ...(input.askingPrice !== undefined && { askingPrice: input.askingPrice }),
        ...(input.licenseTerms !== undefined && { licenseTerms: input.licenseTerms as object }),
        ...(input.tags && {
          tags: { create: input.tags.map((tag) => ({ tag })) },
        }),
        ...(input.cpcCodes && {
          cpcCodes: {
            create: input.cpcCodes.map((c) => ({ code: c.code, isPrimary: c.isPrimary })),
          },
        }),
      },
      include: {
        tags: true,
        cpcCodes: true,
        claims: true,
      },
    });

    return NextResponse.json(updated);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: err.errors },
        { status: 400 },
      );
    }
    console.error("Update patent error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const PUT = requireAuth(handleUpdate);

// ─── DELETE /api/patents/:id — Delete patent ────────────────────────────────

async function handleDelete(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const id = url.pathname.split("/").pop()!;

  const patent = await prisma.patent.findUnique({ where: { id } });
  if (!patent) {
    return NextResponse.json({ error: "Patent not found" }, { status: 404 });
  }
  if (patent.ownerId !== user.userId && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  // Only allow deletion of DRAFT or WITHDRAWN patents
  if (!["DRAFT", "WITHDRAWN"].includes(patent.status)) {
    return NextResponse.json(
      { error: "Only draft or withdrawn patents can be deleted" },
      { status: 400 },
    );
  }

  await prisma.patent.delete({ where: { id } });
  return NextResponse.json({ message: "Patent deleted" });
}

export const DELETE = requireAuth(handleDelete);
