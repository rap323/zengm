import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth/password";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  // Create users
  const adminHash = await hashPassword("Admin123!");
  const inventorHash = await hashPassword("Inventor123!");
  const buyerHash = await hashPassword("Buyer123!");

  const admin = await prisma.user.upsert({
    where: { email: "admin@patentxchange.com" },
    update: {},
    create: {
      email: "admin@patentxchange.com",
      passwordHash: adminHash,
      name: "Platform Admin",
      role: "ADMIN",
      emailVerified: true,
      verificationStatus: "VERIFIED",
    },
  });

  const inventor = await prisma.user.upsert({
    where: { email: "inventor@example.com" },
    update: {},
    create: {
      email: "inventor@example.com",
      passwordHash: inventorHash,
      name: "Jane Inventor",
      role: "INVENTOR",
      organization: "Quantum Labs Inc.",
      bio: "Patent holder specializing in AI and semiconductor technologies.",
      emailVerified: true,
      verificationStatus: "VERIFIED",
    },
  });

  const buyer = await prisma.user.upsert({
    where: { email: "buyer@example.com" },
    update: {},
    create: {
      email: "buyer@example.com",
      passwordHash: buyerHash,
      name: "Bob Acquirer",
      role: "BUYER",
      organization: "TechCorp Acquisitions",
      bio: "Acquiring strategic patents in AI and clean energy sectors.",
      emailVerified: true,
      verificationStatus: "VERIFIED",
    },
  });

  // Create patents
  const patent1 = await prisma.patent.create({
    data: {
      title: "Neural Network Architecture for Real-Time Image Classification",
      abstract:
        "A novel convolutional neural network architecture optimized for real-time image classification on edge devices, achieving 95% accuracy with 10x less compute than existing approaches.",
      description:
        "This invention relates to a lightweight neural network architecture specifically designed for deployment on edge computing devices with limited computational resources. The architecture employs a novel attention mechanism combined with depthwise separable convolutions to achieve state-of-the-art accuracy while maintaining inference times under 10 milliseconds on mobile processors.",
      patentNumber: "US11,234,567",
      filingDate: new Date("2022-03-15"),
      grantDate: new Date("2023-11-20"),
      expiryDate: new Date("2042-03-15"),
      jurisdiction: "US",
      status: "ACTIVE",
      patentType: "UTILITY",
      askingPrice: 250000,
      ownerId: inventor.id,
      verified: true,
      tags: {
        create: [
          { tag: "artificial intelligence" },
          { tag: "neural network" },
          { tag: "edge computing" },
          { tag: "image classification" },
        ],
      },
      cpcCodes: {
        create: [
          { code: "G06N 3/08", isPrimary: true },
          { code: "G06V 10/82", isPrimary: false },
        ],
      },
      claims: {
        create: [
          {
            claimNumber: 1,
            claimText:
              "A computer-implemented method for real-time image classification comprising: receiving an input image; processing the input image through a multi-stage convolutional neural network having depthwise separable convolution layers with channel-wise attention mechanisms; and outputting a classification label with confidence score, wherein the processing completes within 10 milliseconds on a mobile processor.",
            isIndependent: true,
          },
          {
            claimNumber: 2,
            claimText:
              "The method of claim 1, wherein the attention mechanism comprises a squeeze-and-excitation block applied after each depthwise separable convolution layer.",
            isIndependent: false,
          },
          {
            claimNumber: 3,
            claimText:
              "A system for edge-device image classification comprising: a processor; and a memory storing instructions that when executed cause the processor to perform the method of claim 1.",
            isIndependent: true,
          },
        ],
      },
    },
  });

  const patent2 = await prisma.patent.create({
    data: {
      title: "Photovoltaic Cell with Perovskite-Silicon Tandem Structure",
      abstract:
        "A high-efficiency photovoltaic cell combining perovskite and silicon layers in a tandem configuration, achieving over 30% power conversion efficiency under standard test conditions.",
      patentNumber: "US11,345,678",
      filingDate: new Date("2021-07-22"),
      grantDate: new Date("2023-06-15"),
      expiryDate: new Date("2041-07-22"),
      jurisdiction: "US",
      status: "ACTIVE",
      patentType: "UTILITY",
      askingPrice: 500000,
      ownerId: inventor.id,
      verified: true,
      tags: {
        create: [
          { tag: "clean energy" },
          { tag: "solar" },
          { tag: "perovskite" },
          { tag: "photovoltaic" },
        ],
      },
      cpcCodes: {
        create: [
          { code: "H01L 31/06", isPrimary: true },
          { code: "H02S 10/00", isPrimary: false },
        ],
      },
      claims: {
        create: [
          {
            claimNumber: 1,
            claimText:
              "A tandem photovoltaic cell comprising: a silicon bottom subcell; a perovskite top subcell disposed on the silicon bottom subcell; and an interlayer between the subcells comprising a recombination junction, wherein the tandem cell achieves a power conversion efficiency of at least 30%.",
            isIndependent: true,
          },
          {
            claimNumber: 2,
            claimText:
              "The tandem photovoltaic cell of claim 1, wherein the perovskite top subcell has a bandgap between 1.6 eV and 1.8 eV.",
            isIndependent: false,
          },
        ],
      },
    },
  });

  const patent3 = await prisma.patent.create({
    data: {
      title: "Blockchain-Based Supply Chain Verification Protocol",
      abstract:
        "A decentralized protocol for verifying supply chain provenance using blockchain anchoring and zero-knowledge proofs, enabling end-to-end product authenticity without revealing proprietary supplier relationships.",
      patentNumber: "EP3,456,789",
      filingDate: new Date("2022-01-10"),
      grantDate: new Date("2024-02-28"),
      expiryDate: new Date("2042-01-10"),
      jurisdiction: "EP",
      status: "ACTIVE",
      patentType: "UTILITY",
      askingPrice: 175000,
      ownerId: inventor.id,
      verified: true,
      tags: {
        create: [
          { tag: "blockchain" },
          { tag: "supply chain" },
          { tag: "zero-knowledge proofs" },
          { tag: "fintech" },
        ],
      },
      cpcCodes: {
        create: [
          { code: "G06Q 30/018", isPrimary: true },
          { code: "H04L 9/32", isPrimary: false },
        ],
      },
      claims: {
        create: [
          {
            claimNumber: 1,
            claimText:
              "A method for supply chain verification comprising: registering a product identifier on a distributed ledger; generating a zero-knowledge proof at each supply chain checkpoint that verifies the product's provenance without revealing supplier identities; and providing an end-consumer verification interface that validates the complete chain of proofs.",
            isIndependent: true,
          },
        ],
      },
    },
  });

  // Create valuations for the patents
  await prisma.valuation.createMany({
    data: [
      {
        patentId: patent1.id,
        overallScore: 78.5,
        methodology: "rules_v1",
        citationScore: 72,
        claimsScore: 75,
        marketScore: 65,
        remainingLife: 95,
        sectorScore: 90,
        citationCount: 15,
        notes: "Strong citation profile indicates high market relevance. Technology sector shows strong growth potential.",
      },
      {
        patentId: patent2.id,
        overallScore: 82.3,
        methodology: "rules_v1",
        citationScore: 80,
        claimsScore: 60,
        marketScore: 75,
        remainingLife: 90,
        sectorScore: 80,
        citationCount: 22,
        notes: "Strong citation profile indicates high market relevance. Technology sector shows strong growth potential.",
      },
      {
        patentId: patent3.id,
        overallScore: 61.2,
        methodology: "rules_v1",
        citationScore: 45,
        claimsScore: 45,
        marketScore: 55,
        remainingLife: 95,
        sectorScore: 70,
        citationCount: 6,
        notes: "Standard valuation with no exceptional factors.",
      },
    ],
  });

  // Create a sample transaction
  await prisma.transaction.create({
    data: {
      type: "SALE",
      status: "OFFER_PENDING",
      patentId: patent1.id,
      buyerId: buyer.id,
      sellerId: inventor.id,
      offerPrice: 200000,
      statusHistory: {
        create: {
          fromStatus: "OFFER_PENDING",
          toStatus: "OFFER_PENDING",
          note: "Initial offer",
        },
      },
    },
  });

  // Create a message thread
  const thread = await prisma.messageThread.create({
    data: {
      subject: "Interested in your AI patent (US11,234,567)",
      patentId: patent1.id,
    },
  });

  await prisma.message.create({
    data: {
      threadId: thread.id,
      senderId: buyer.id,
      recipientId: inventor.id,
      patentId: patent1.id,
      body: "Hi Jane, I'm very interested in your neural network patent. Would you be open to discussing licensing terms in addition to an outright sale? Our team sees strong applications in our autonomous vehicle project.",
    },
  });

  // Watchlist
  await prisma.watchlistItem.create({
    data: {
      userId: buyer.id,
      patentId: patent2.id,
      note: "Monitoring for price reduction",
    },
  });

  // Saved search
  await prisma.savedSearch.create({
    data: {
      userId: buyer.id,
      name: "AI Patents Under $300K",
      query: "artificial intelligence",
      filters: {
        cpc: ["G06N"],
        priceMax: 300000,
        jurisdiction: ["US"],
      },
      alertEnabled: true,
    },
  });

  console.log("Seed complete!");
  console.log(`  Users: ${admin.email}, ${inventor.email}, ${buyer.email}`);
  console.log(`  Patents: ${patent1.id}, ${patent2.id}, ${patent3.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
