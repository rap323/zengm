import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { computeValuation } from "@/lib/valuation";
import { requireAuth } from "@/middleware/auth";
import type { JwtPayload } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

// ─── GET /api/patents/:id/valuation — Get latest valuation ──────────────────

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  const valuation = await prisma.valuation.findFirst({
    where: { patentId: id },
    orderBy: { generatedAt: "desc" },
  });

  if (!valuation) {
    return NextResponse.json(
      { error: "No valuation exists for this patent. POST to generate one." },
      { status: 404 },
    );
  }

  return NextResponse.json({
    id: valuation.id,
    patentId: valuation.patentId,
    overallScore: valuation.overallScore,
    methodology: valuation.methodology,
    subScores: {
      citationScore: valuation.citationScore,
      claimsScore: valuation.claimsScore,
      marketScore: valuation.marketScore,
      remainingLife: valuation.remainingLife,
      sectorScore: valuation.sectorScore,
    },
    citationCount: valuation.citationCount,
    marketComps: valuation.marketComps,
    notes: valuation.notes,
    generatedAt: valuation.generatedAt,
  });
}

// ─── POST /api/patents/:id/valuation/refresh — Generate new valuation ───────

async function handleRefresh(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const segments = url.pathname.split("/");
  const patentId = segments[segments.indexOf("patents") + 1];

  const patent = await prisma.patent.findUnique({
    where: { id: patentId },
    include: {
      claims: true,
      cpcCodes: true,
    },
  });

  if (!patent) {
    return NextResponse.json({ error: "Patent not found" }, { status: 404 });
  }

  // Gather input data from the patent and optional request body
  let bodyInput: Record<string, unknown> = {};
  try {
    bodyInput = await req.json();
  } catch {
    // Body is optional — we can compute from patent data alone
  }

  const remainingYears = patent.expiryDate
    ? Math.max(0, (patent.expiryDate.getTime() - Date.now()) / (365.25 * 24 * 60 * 60 * 1000))
    : undefined;

  const independentClaimsCount = patent.claims.filter((c) => c.isIndependent).length;
  const totalClaimsCount = patent.claims.length;

  const result = computeValuation({
    patentId,
    citationCount: (bodyInput.citationCount as number) ?? 0,
    forwardCitations: (bodyInput.forwardCitations as number) ?? 0,
    backwardCitations: (bodyInput.backwardCitations as number) ?? 0,
    independentClaimsCount: independentClaimsCount || 1,
    totalClaimsCount: totalClaimsCount || 1,
    remainingYears,
    techSector: bodyInput.techSector as string | undefined,
    comparableTransactions: bodyInput.comparableTransactions as
      | { price: number; similarity: number }[]
      | undefined,
  });

  const valuation = await prisma.valuation.create({
    data: {
      patentId,
      overallScore: result.overallScore,
      methodology: result.methodology,
      citationScore: result.subScores.citationScore,
      claimsScore: result.subScores.claimsScore,
      marketScore: result.subScores.marketScore,
      remainingLife: result.subScores.remainingLife,
      sectorScore: result.subScores.sectorScore,
      citationCount: result.citationCount,
      marketComps: result.marketComps ?? undefined,
      notes: result.notes,
    },
  });

  return NextResponse.json(
    {
      id: valuation.id,
      patentId: valuation.patentId,
      overallScore: valuation.overallScore,
      methodology: valuation.methodology,
      subScores: {
        citationScore: valuation.citationScore,
        claimsScore: valuation.claimsScore,
        marketScore: valuation.marketScore,
        remainingLife: valuation.remainingLife,
        sectorScore: valuation.sectorScore,
      },
      citationCount: valuation.citationCount,
      notes: valuation.notes,
      generatedAt: valuation.generatedAt,
    },
    { status: 201 },
  );
}

export const POST = requireAuth(handleRefresh);
