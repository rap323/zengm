"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import OfferModal from "@/components/patents/OfferModal";

interface PatentDetail {
  id: string;
  title: string;
  abstract: string;
  description?: string | null;
  patentNumber?: string | null;
  filingDate?: string | null;
  grantDate?: string | null;
  expiryDate?: string | null;
  jurisdiction: string;
  status: string;
  patentType: string;
  askingPrice?: string | null;
  verified: boolean;
  viewCount: number;
  owner: { id: string; name: string; organization?: string | null; verificationStatus: string };
  tags: string[];
  cpcCodes: { code: string; isPrimary: boolean }[];
  claims: { claimNumber: number; claimText: string; isIndependent: boolean }[];
  documents: { id: string; fileName: string; docType: string }[];
  valuationScore?: number | null;
}

export default function PatentDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [patent, setPatent] = useState<PatentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showOfferModal, setShowOfferModal] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/patents/${id}`);
        if (!res.ok) {
          setError("Patent not found");
          return;
        }
        setPatent(await res.json());
      } catch {
        setError("Failed to load patent");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-gray-500">Loading...</div>
    );
  }
  if (error || !patent) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12 text-center text-red-500">{error}</div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <Link href="/patents" className="text-sm text-brand-600 hover:underline">
        ← Back to listings
      </Link>

      <div className="mt-6 bg-white rounded-xl border p-8">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{patent.title}</h1>
            <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
              {patent.patentNumber && <span>{patent.patentNumber}</span>}
              <span>{patent.jurisdiction}</span>
              <span className="capitalize">{patent.patentType.toLowerCase()}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  patent.status === "ACTIVE"
                    ? "bg-green-100 text-green-700"
                    : patent.status === "UNDER_OFFER"
                      ? "bg-yellow-100 text-yellow-700"
                      : "bg-gray-100 text-gray-700"
                }`}
              >
                {patent.status}
              </span>
            </div>
          </div>
          {patent.askingPrice && (
            <div className="text-right">
              <p className="text-2xl font-bold text-brand-600">
                ${Number(patent.askingPrice).toLocaleString()}
              </p>
              <p className="text-xs text-gray-400">Asking price</p>
            </div>
          )}
        </div>

        {/* Valuation score */}
        {patent.valuationScore !== null && (
          <div className="mt-6 rounded-lg bg-brand-50 p-4">
            <p className="text-sm font-medium text-brand-800">
              Valuation Score: {patent.valuationScore}/100
            </p>
            <div className="mt-2 h-2 w-full rounded-full bg-brand-100">
              <div
                className="h-2 rounded-full bg-brand-600"
                style={{ width: `${patent.valuationScore}%` }}
              />
            </div>
          </div>
        )}

        {/* Abstract */}
        <div className="mt-6">
          <h2 className="text-sm font-semibold text-gray-900">Abstract</h2>
          <p className="mt-2 text-sm text-gray-600 whitespace-pre-wrap">{patent.abstract}</p>
        </div>

        {/* Description */}
        {patent.description && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-gray-900">Description</h2>
            <p className="mt-2 text-sm text-gray-600 whitespace-pre-wrap">{patent.description}</p>
          </div>
        )}

        {/* Claims */}
        {patent.claims.length > 0 && (
          <div className="mt-6">
            <h2 className="text-sm font-semibold text-gray-900">
              Claims ({patent.claims.length})
            </h2>
            <div className="mt-2 space-y-3">
              {patent.claims.map((claim) => (
                <div
                  key={claim.claimNumber}
                  className={`rounded-lg border p-3 text-sm ${
                    claim.isIndependent ? "border-brand-200 bg-brand-50" : ""
                  }`}
                >
                  <span className="font-medium">
                    Claim {claim.claimNumber}
                    {claim.isIndependent && " (Independent)"}:
                  </span>{" "}
                  {claim.claimText}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metadata */}
        <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
          {patent.filingDate && (
            <div>
              <span className="text-gray-500">Filing Date:</span>{" "}
              {new Date(patent.filingDate).toLocaleDateString()}
            </div>
          )}
          {patent.grantDate && (
            <div>
              <span className="text-gray-500">Grant Date:</span>{" "}
              {new Date(patent.grantDate).toLocaleDateString()}
            </div>
          )}
          {patent.expiryDate && (
            <div>
              <span className="text-gray-500">Expiry Date:</span>{" "}
              {new Date(patent.expiryDate).toLocaleDateString()}
            </div>
          )}
          <div>
            <span className="text-gray-500">Views:</span> {patent.viewCount}
          </div>
        </div>

        {/* CPC Codes */}
        {patent.cpcCodes.length > 0 && (
          <div className="mt-4">
            <span className="text-sm text-gray-500">CPC Codes: </span>
            {patent.cpcCodes.map((c) => (
              <span
                key={c.code}
                className={`inline-block rounded-full px-2 py-0.5 text-xs mr-1 ${
                  c.isPrimary ? "bg-brand-100 text-brand-700" : "bg-gray-100 text-gray-600"
                }`}
              >
                {c.code}
              </span>
            ))}
          </div>
        )}

        {/* Tags */}
        {patent.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {patent.tags.map((tag) => (
              <span key={tag} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Owner info */}
        <div className="mt-6 border-t pt-4">
          <p className="text-sm text-gray-500">
            Listed by <span className="font-medium text-gray-900">{patent.owner.name}</span>
            {patent.owner.organization && ` at ${patent.owner.organization}`}
          </p>
        </div>

        {/* Actions */}
        {patent.status === "ACTIVE" && (
          <div className="mt-6 flex gap-3">
            <button
              onClick={() => setShowOfferModal(true)}
              className="flex-1 rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Make an Offer
            </button>
            <button className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
              Message Seller
            </button>
            <button className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
              Add to Watchlist
            </button>
          </div>
        )}
      </div>

      {/* Offer modal */}
      {showOfferModal && patent && (
        <OfferModal
          patentId={patent.id}
          patentTitle={patent.title}
          askingPrice={patent.askingPrice}
          onClose={() => setShowOfferModal(false)}
          onSuccess={(txnId) => router.push(`/transactions/${txnId}`)}
        />
      )}
    </div>
  );
}
