import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getAuthUser, requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

// ─── GET /api/patents — List/search patents ─────────────────────────────────

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize")) || 20));
  const query = searchParams.get("q") || undefined;
  const jurisdiction = searchParams.get("jurisdiction") || undefined;
  const cpc = searchParams.get("cpc") || undefined;
  const priceMin = searchParams.get("priceMin") ? Number(searchParams.get("priceMin")) : undefined;
  const priceMax = searchParams.get("priceMax") ? Number(searchParams.get("priceMax")) : undefined;
  const status = searchParams.get("status") || undefined;
  const patentType = searchParams.get("patentType") || undefined;
  const sortBy = searchParams.get("sortBy") || "date_newest";

  // Build where clause
  const where: Record<string, unknown> = {
    status: status ? { in: status.split(",") } : { in: ["ACTIVE", "UNDER_OFFER"] },
  };

  if (query) {
    where.OR = [
      { title: { contains: query, mode: "insensitive" } },
      { abstract: { contains: query, mode: "insensitive" } },
      { patentNumber: { contains: query, mode: "insensitive" } },
    ];
  }
  if (jurisdiction) where.jurisdiction = { in: jurisdiction.split(",") };
  if (cpc) where.cpcCodes = { some: { code: { in: cpc.split(",") } } };
  if (priceMin !== undefined || priceMax !== undefined) {
    where.askingPrice = {};
    if (priceMin !== undefined) (where.askingPrice as Record<string, unknown>).gte = priceMin;
    if (priceMax !== undefined) (where.askingPrice as Record<string, unknown>).lte = priceMax;
  }
  if (patentType) where.patentType = { in: patentType.split(",") };

  // Build orderBy
  let orderBy: Record<string, string>;
  switch (sortBy) {
    case "price_asc":
      orderBy = { askingPrice: "asc" };
      break;
    case "price_desc":
      orderBy = { askingPrice: "desc" };
      break;
    case "date_oldest":
      orderBy = { createdAt: "asc" };
      break;
    default:
      orderBy = { createdAt: "desc" };
  }

  const [items, total] = await Promise.all([
    prisma.patent.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        owner: { select: { id: true, name: true, organization: true } },
        tags: { select: { tag: true } },
        cpcCodes: { select: { code: true, isPrimary: true } },
        valuations: {
          orderBy: { generatedAt: "desc" },
          take: 1,
          select: { overallScore: true },
        },
      },
    }),
    prisma.patent.count({ where }),
  ]);

  const results = items.map((p) => ({
    id: p.id,
    title: p.title,
    abstract: p.abstract,
    patentNumber: p.patentNumber,
    jurisdiction: p.jurisdiction,
    status: p.status,
    patentType: p.patentType,
    askingPrice: p.askingPrice?.toString() ?? null,
    filingDate: p.filingDate,
    expiryDate: p.expiryDate,
    ownerName: p.owner.name,
    tags: p.tags.map((t) => t.tag),
    cpcCodes: p.cpcCodes.map((c) => c.code),
    viewCount: p.viewCount,
    valuationScore: p.valuations[0]?.overallScore ?? null,
    createdAt: p.createdAt,
  }));

  return NextResponse.json({
    items: results,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

// ─── POST /api/patents — Create a patent listing ────────────────────────────

const createPatentSchema = z.object({
  title: z.string().min(1).max(500),
  abstract: z.string().min(1).max(5000),
  description: z.string().max(50000).optional(),
  patentNumber: z.string().max(50).optional(),
  filingDate: z.string().datetime().optional(),
  grantDate: z.string().datetime().optional(),
  expiryDate: z.string().datetime().optional(),
  jurisdiction: z.string().max(10).default("US"),
  patentType: z.enum(["UTILITY", "DESIGN", "PLANT", "PROVISIONAL"]).default("UTILITY"),
  askingPrice: z.number().positive().optional(),
  licenseTerms: z.record(z.unknown()).optional(),
  tags: z.array(z.string().max(50)).max(20).optional(),
  cpcCodes: z
    .array(z.object({ code: z.string(), isPrimary: z.boolean().default(false) }))
    .max(10)
    .optional(),
  claims: z
    .array(
      z.object({
        claimNumber: z.number().int().positive(),
        claimText: z.string().min(1),
        isIndependent: z.boolean().default(false),
      }),
    )
    .optional(),
});

async function handleCreate(req: NextRequest, user: JwtPayload) {
  try {
    const body = await req.json();
    const input = createPatentSchema.parse(body);

    const patent = await prisma.patent.create({
      data: {
        title: input.title,
        abstract: input.abstract,
        description: input.description,
        patentNumber: input.patentNumber,
        filingDate: input.filingDate ? new Date(input.filingDate) : undefined,
        grantDate: input.grantDate ? new Date(input.grantDate) : undefined,
        expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
        jurisdiction: input.jurisdiction,
        patentType: input.patentType,
        askingPrice: input.askingPrice,
        licenseTerms: (input.licenseTerms as object) ?? undefined,
        ownerId: user.userId,
        tags: input.tags
          ? { create: input.tags.map((tag) => ({ tag })) }
          : undefined,
        cpcCodes: input.cpcCodes
          ? {
              create: input.cpcCodes.map((c) => ({
                code: c.code,
                isPrimary: c.isPrimary,
              })),
            }
          : undefined,
        claims: input.claims
          ? {
              create: input.claims.map((c) => ({
                claimNumber: c.claimNumber,
                claimText: c.claimText,
                isIndependent: c.isIndependent,
              })),
            }
          : undefined,
      },
      include: {
        tags: true,
        cpcCodes: true,
        claims: true,
      },
    });

    return NextResponse.json(patent, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: err.errors.map((e) => ({
            path: e.path.join("."),
            message: e.message,
          })),
        },
        { status: 400 },
      );
    }
    console.error("Create patent error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export const POST = requireAuth(handleCreate);
