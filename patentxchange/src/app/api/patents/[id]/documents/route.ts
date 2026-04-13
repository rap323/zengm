import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/middleware/auth";
import { makeDocumentKey, getPresignedUploadUrl } from "@/lib/storage";
import type { JwtPayload } from "@/lib/auth";

type RouteParams = { params: Promise<{ id: string }> };

// ─── GET /api/patents/:id/documents — List documents ────────────────────────

export async function GET(_req: NextRequest, { params }: RouteParams) {
  const { id } = await params;

  const documents = await prisma.patentDocument.findMany({
    where: { patentId: id },
    orderBy: { uploadedAt: "desc" },
  });

  return NextResponse.json(documents);
}

// ─── POST /api/patents/:id/documents — Request upload URL ───────────────────

async function handleUpload(req: NextRequest, user: JwtPayload) {
  const url = new URL(req.url);
  const segments = url.pathname.split("/");
  const patentId = segments[segments.indexOf("patents") + 1];

  const patent = await prisma.patent.findUnique({ where: { id: patentId } });
  if (!patent) {
    return NextResponse.json({ error: "Patent not found" }, { status: 404 });
  }
  if (patent.ownerId !== user.userId && user.role !== "ADMIN") {
    return NextResponse.json({ error: "Not authorized" }, { status: 403 });
  }

  const body = await req.json();
  const { fileName, fileSize, mimeType, docType } = body;

  if (!fileName || !fileSize || !mimeType) {
    return NextResponse.json(
      { error: "fileName, fileSize, and mimeType are required" },
      { status: 400 },
    );
  }

  // Validate file type
  const allowedTypes = [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ];
  if (!allowedTypes.includes(mimeType)) {
    return NextResponse.json(
      { error: "File type not allowed. Supported: PDF, PNG, JPEG, DOC, DOCX" },
      { status: 400 },
    );
  }

  // Max 50MB
  if (fileSize > 50 * 1024 * 1024) {
    return NextResponse.json({ error: "File too large (max 50MB)" }, { status: 400 });
  }

  const key = makeDocumentKey(patentId, fileName);
  const uploadUrl = await getPresignedUploadUrl(key, mimeType);

  // Create document record (URL will be the S3 key)
  const document = await prisma.patentDocument.create({
    data: {
      patentId,
      fileName,
      fileUrl: key,
      fileSize,
      mimeType,
      docType: docType || "other",
    },
  });

  return NextResponse.json(
    {
      document,
      uploadUrl,
    },
    { status: 201 },
  );
}

export const POST = requireAuth(handleUpload);
