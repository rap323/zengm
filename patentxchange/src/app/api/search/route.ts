import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";

// ─── GET /api/search — Faceted patent search ────────────────────────────────

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const q = searchParams.get("q") || undefined;
  const cpc = searchParams.get("cpc")?.split(",").filter(Boolean);
  const jurisdiction = searchParams.get("jurisdiction")?.split(",").filter(Boolean);
  const priceMin = searchParams.get("priceMin") ? Number(searchParams.get("priceMin")) : undefined;
  const priceMax = searchParams.get("priceMax") ? Number(searchParams.get("priceMax")) : undefined;
  const status = searchParams.get("status")?.split(",").filter(Boolean);
  const patentType = searchParams.get("patentType")?.split(",").filter(Boolean);
  const tags = searchParams.get("tags")?.split(",").filter(Boolean);
  const sortBy = searchParams.get("sortBy") || "relevance";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(searchParams.get("pageSize")) || 20));

  // Build where conditions
  const conditions: Prisma.PatentWhereInput[] = [
    { status: { in: (status as Prisma.EnumPatentStatusFilter["in"]) ?? ["ACTIVE", "UNDER_OFFER"] } },
  ];

  if (q) {
    conditions.push({
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { abstract: { contains: q, mode: "insensitive" } },
        { patentNumber: { contains: q, mode: "insensitive" } },
        { tags: { some: { tag: { contains: q, mode: "insensitive" } } } },
      ],
    });
  }

  if (cpc?.length) {
    conditions.push({ cpcCodes: { some: { code: { in: cpc } } } });
  }

  if (jurisdiction?.length) {
    conditions.push({ jurisdiction: { in: jurisdiction } });
  }

  if (priceMin !== undefined || priceMax !== undefined) {
    const priceFilter: Prisma.DecimalNullableFilter = {};
    if (priceMin !== undefined) priceFilter.gte = priceMin;
    if (priceMax !== undefined) priceFilter.lte = priceMax;
    conditions.push({ askingPrice: priceFilter });
  }

  if (patentType?.length) {
    conditions.push({ patentType: { in: patentType as Prisma.EnumPatentTypeFilter["in"] } });
  }

  if (tags?.length) {
    conditions.push({ tags: { some: { tag: { in: tags } } } });
  }

  const where: Prisma.PatentWhereInput = { AND: conditions };

  // Build sort
  let orderBy: Prisma.PatentOrderByWithRelationInput;
  switch (sortBy) {
    case "price_asc":
      orderBy = { askingPrice: "asc" };
      break;
    case "price_desc":
      orderBy = { askingPrice: "desc" };
      break;
    case "date_newest":
      orderBy = { createdAt: "desc" };
      break;
    case "date_oldest":
      orderBy = { createdAt: "asc" };
      break;
    default:
      orderBy = { createdAt: "desc" };
  }

  // Execute query + facets in parallel
  const [items, total, facetJurisdictions, facetCpc, facetTypes] = await Promise.all([
    prisma.patent.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        owner: { select: { name: true } },
        tags: { select: { tag: true } },
        cpcCodes: { select: { code: true } },
        valuations: {
          orderBy: { generatedAt: "desc" },
          take: 1,
          select: { overallScore: true },
        },
      },
    }),
    prisma.patent.count({ where }),
    // Facet: jurisdictions
    prisma.patent.groupBy({
      by: ["jurisdiction"],
      where: { status: { in: ["ACTIVE", "UNDER_OFFER"] } },
      _count: true,
    }),
    // Facet: CPC codes
    prisma.patentCpcCode.groupBy({
      by: ["code"],
      _count: true,
      orderBy: { _count: { code: "desc" } },
      take: 20,
    }),
    // Facet: patent types
    prisma.patent.groupBy({
      by: ["patentType"],
      where: { status: { in: ["ACTIVE", "UNDER_OFFER"] } },
      _count: true,
    }),
  ]);

  return NextResponse.json({
    items: items.map((p) => ({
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
      valuationScore: p.valuations[0]?.overallScore ?? null,
      createdAt: p.createdAt,
    })),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    facets: {
      jurisdictions: facetJurisdictions.map((f) => ({
        value: f.jurisdiction,
        count: f._count,
      })),
      cpcCodes: facetCpc.map((f) => ({
        value: f.code,
        count: f._count.code,
      })),
      patentTypes: facetTypes.map((f) => ({
        value: f.patentType,
        count: f._count,
      })),
    },
  });
}
