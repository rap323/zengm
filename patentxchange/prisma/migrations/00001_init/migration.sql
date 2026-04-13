-- Initial migration for PatentXchange
-- Creates all core tables with indexes and full-text search support

-- Enums
CREATE TYPE "UserRole" AS ENUM ('INVENTOR', 'BUYER', 'BROKER', 'ADMIN');
CREATE TYPE "VerificationStatus" AS ENUM ('UNVERIFIED', 'PENDING', 'VERIFIED');
CREATE TYPE "PatentStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'ACTIVE', 'UNDER_OFFER', 'SOLD', 'EXPIRED', 'WITHDRAWN');
CREATE TYPE "PatentType" AS ENUM ('UTILITY', 'DESIGN', 'PLANT', 'PROVISIONAL');
CREATE TYPE "TransactionType" AS ENUM ('SALE', 'LICENSE', 'EQUITY_SWAP');
CREATE TYPE "TransactionStatus" AS ENUM ('OFFER_PENDING', 'COUNTER_OFFERED', 'ACCEPTED', 'ESCROWED', 'PAYMENT_RECEIVED', 'TRANSFER_PENDING', 'COMPLETED', 'REJECTED', 'CANCELLED', 'DISPUTED');

-- User table
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'INVENTOR',
    "name" TEXT NOT NULL,
    "organization" TEXT,
    "bio" TEXT,
    "avatarUrl" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'UNVERIFIED',
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "emailVerifyToken" TEXT,
    "refreshToken" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");
CREATE INDEX "User_email_idx" ON "User"("email");
CREATE INDEX "User_role_idx" ON "User"("role");

-- Patent table
CREATE TABLE "Patent" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "abstract" TEXT NOT NULL,
    "description" TEXT,
    "patentNumber" TEXT,
    "filingDate" TIMESTAMP(3),
    "grantDate" TIMESTAMP(3),
    "expiryDate" TIMESTAMP(3),
    "jurisdiction" TEXT NOT NULL DEFAULT 'US',
    "status" "PatentStatus" NOT NULL DEFAULT 'DRAFT',
    "patentType" "PatentType" NOT NULL DEFAULT 'UTILITY',
    "askingPrice" DECIMAL(15,2),
    "licenseTerms" JSONB,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "ownerId" TEXT NOT NULL,
    CONSTRAINT "Patent_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Patent_patentNumber_key" ON "Patent"("patentNumber");
CREATE INDEX "Patent_ownerId_idx" ON "Patent"("ownerId");
CREATE INDEX "Patent_status_idx" ON "Patent"("status");
CREATE INDEX "Patent_jurisdiction_idx" ON "Patent"("jurisdiction");
CREATE INDEX "Patent_patentType_idx" ON "Patent"("patentType");
CREATE INDEX "Patent_askingPrice_idx" ON "Patent"("askingPrice");
CREATE INDEX "Patent_createdAt_idx" ON "Patent"("createdAt");
CREATE INDEX "Patent_searchVector_idx" ON "Patent" USING GIN ("searchVector");

-- Full-text search trigger: auto-update searchVector on insert/update
CREATE OR REPLACE FUNCTION patent_search_vector_update() RETURNS trigger AS $$
BEGIN
    NEW."searchVector" :=
        setweight(to_tsvector('english', COALESCE(NEW."title", '')), 'A') ||
        setweight(to_tsvector('english', COALESCE(NEW."abstract", '')), 'B') ||
        setweight(to_tsvector('english', COALESCE(NEW."description", '')), 'C') ||
        setweight(to_tsvector('english', COALESCE(NEW."patentNumber", '')), 'A');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER patent_search_vector_trigger
    BEFORE INSERT OR UPDATE OF "title", "abstract", "description", "patentNumber"
    ON "Patent"
    FOR EACH ROW
    EXECUTE FUNCTION patent_search_vector_update();

-- PatentClaim
CREATE TABLE "PatentClaim" (
    "id" TEXT NOT NULL,
    "patentId" TEXT NOT NULL,
    "claimNumber" INTEGER NOT NULL,
    "claimText" TEXT NOT NULL,
    "isIndependent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PatentClaim_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PatentClaim_patentId_claimNumber_key" ON "PatentClaim"("patentId", "claimNumber");
CREATE INDEX "PatentClaim_patentId_idx" ON "PatentClaim"("patentId");

-- PatentDocument
CREATE TABLE "PatentDocument" (
    "id" TEXT NOT NULL,
    "patentId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "mimeType" TEXT NOT NULL,
    "docType" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PatentDocument_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PatentDocument_patentId_idx" ON "PatentDocument"("patentId");

-- PatentTag
CREATE TABLE "PatentTag" (
    "id" TEXT NOT NULL,
    "patentId" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    CONSTRAINT "PatentTag_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PatentTag_patentId_tag_key" ON "PatentTag"("patentId", "tag");
CREATE INDEX "PatentTag_tag_idx" ON "PatentTag"("tag");

-- PatentCpcCode
CREATE TABLE "PatentCpcCode" (
    "id" TEXT NOT NULL,
    "patentId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "PatentCpcCode_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "PatentCpcCode_patentId_code_key" ON "PatentCpcCode"("patentId", "code");
CREATE INDEX "PatentCpcCode_code_idx" ON "PatentCpcCode"("code");

-- Valuation
CREATE TABLE "Valuation" (
    "id" TEXT NOT NULL,
    "patentId" TEXT NOT NULL,
    "overallScore" DOUBLE PRECISION NOT NULL,
    "methodology" TEXT NOT NULL DEFAULT 'rules_v1',
    "citationScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "claimsScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "marketScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "remainingLife" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sectorScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "citationCount" INTEGER NOT NULL DEFAULT 0,
    "marketComps" JSONB,
    "notes" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Valuation_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Valuation_patentId_idx" ON "Valuation"("patentId");
CREATE INDEX "Valuation_generatedAt_idx" ON "Valuation"("generatedAt");

-- Transaction
CREATE TABLE "Transaction" (
    "id" TEXT NOT NULL,
    "type" "TransactionType" NOT NULL DEFAULT 'SALE',
    "status" "TransactionStatus" NOT NULL DEFAULT 'OFFER_PENDING',
    "patentId" TEXT NOT NULL,
    "buyerId" TEXT NOT NULL,
    "sellerId" TEXT NOT NULL,
    "offerPrice" DECIMAL(15,2) NOT NULL,
    "counterPrice" DECIMAL(15,2),
    "finalPrice" DECIMAL(15,2),
    "licenseTerms" JSONB,
    "stripePaymentId" TEXT,
    "escrowId" TEXT,
    "contractUrl" TEXT,
    "offeredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" TIMESTAMP(3),
    "escrowedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Transaction_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Transaction_patentId_idx" ON "Transaction"("patentId");
CREATE INDEX "Transaction_buyerId_idx" ON "Transaction"("buyerId");
CREATE INDEX "Transaction_sellerId_idx" ON "Transaction"("sellerId");
CREATE INDEX "Transaction_status_idx" ON "Transaction"("status");

-- TransactionStatusHistory
CREATE TABLE "TransactionStatusHistory" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "fromStatus" "TransactionStatus" NOT NULL,
    "toStatus" "TransactionStatus" NOT NULL,
    "note" TEXT,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TransactionStatusHistory_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "TransactionStatusHistory_transactionId_idx" ON "TransactionStatusHistory"("transactionId");

-- MessageThread
CREATE TABLE "MessageThread" (
    "id" TEXT NOT NULL,
    "subject" TEXT,
    "patentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "MessageThread_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "MessageThread_patentId_idx" ON "MessageThread"("patentId");

-- Message
CREATE TABLE "Message" (
    "id" TEXT NOT NULL,
    "threadId" TEXT NOT NULL,
    "senderId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "patentId" TEXT,
    "body" TEXT NOT NULL,
    "readAt" TIMESTAMP(3),
    "attachments" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Message_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Message_threadId_idx" ON "Message"("threadId");
CREATE INDEX "Message_senderId_idx" ON "Message"("senderId");
CREATE INDEX "Message_recipientId_idx" ON "Message"("recipientId");
CREATE INDEX "Message_patentId_idx" ON "Message"("patentId");

-- SavedSearch
CREATE TABLE "SavedSearch" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "query" TEXT,
    "filters" JSONB NOT NULL,
    "alertEnabled" BOOLEAN NOT NULL DEFAULT false,
    "lastAlertAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "SavedSearch_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "SavedSearch_userId_idx" ON "SavedSearch"("userId");

-- WatchlistItem
CREATE TABLE "WatchlistItem" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "patentId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "WatchlistItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WatchlistItem_userId_patentId_key" ON "WatchlistItem"("userId", "patentId");
CREATE INDEX "WatchlistItem_userId_idx" ON "WatchlistItem"("userId");

-- Foreign keys
ALTER TABLE "Patent" ADD CONSTRAINT "Patent_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "PatentClaim" ADD CONSTRAINT "PatentClaim_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PatentDocument" ADD CONSTRAINT "PatentDocument_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PatentTag" ADD CONSTRAINT "PatentTag_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PatentCpcCode" ADD CONSTRAINT "PatentCpcCode_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Valuation" ADD CONSTRAINT "Valuation_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_buyerId_fkey" FOREIGN KEY ("buyerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Transaction" ADD CONSTRAINT "Transaction_sellerId_fkey" FOREIGN KEY ("sellerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "TransactionStatusHistory" ADD CONSTRAINT "TransactionStatusHistory_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MessageThread" ADD CONSTRAINT "MessageThread_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_threadId_fkey" FOREIGN KEY ("threadId") REFERENCES "MessageThread"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Message" ADD CONSTRAINT "Message_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SavedSearch" ADD CONSTRAINT "SavedSearch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WatchlistItem" ADD CONSTRAINT "WatchlistItem_patentId_fkey" FOREIGN KEY ("patentId") REFERENCES "Patent"("id") ON DELETE CASCADE ON UPDATE CASCADE;
