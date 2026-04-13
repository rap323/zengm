"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface PatentItem {
  id: string;
  title: string;
  abstract: string;
  patentNumber?: string | null;
  jurisdiction: string;
  status: string;
  patentType: string;
  askingPrice?: string | null;
  ownerName: string;
  tags: string[];
  cpcCodes: string[];
  valuationScore?: number | null;
  createdAt: string;
}

export default function PatentsPage() {
  const [patents, setPatents] = useState<PatentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [query, setQuery] = useState("");
  const [jurisdiction, setJurisdiction] = useState("");
  const [priceMax, setPriceMax] = useState("");

  useEffect(() => {
    fetchPatents();
  }, [page]);

  async function fetchPatents() {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (query) params.set("q", query);
    if (jurisdiction) params.set("jurisdiction", jurisdiction);
    if (priceMax) params.set("priceMax", priceMax);

    try {
      const res = await fetch(`/api/patents?${params}`);
      const data = await res.json();
      setPatents(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch {
      console.error("Failed to fetch patents");
    } finally {
      setLoading(false);
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    fetchPatents();
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patent Marketplace</h1>
          <p className="text-sm text-gray-500">{total} patents listed</p>
        </div>
        <Link
          href="/patents/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white hover:bg-brand-700"
        >
          List a Patent
        </Link>
      </div>

      {/* Search / Filter bar */}
      <form onSubmit={handleSearch} className="flex flex-wrap gap-3 mb-6">
        <input
          type="text"
          placeholder="Search patents..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 min-w-[200px] rounded-lg border px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        <select
          value={jurisdiction}
          onChange={(e) => setJurisdiction(e.target.value)}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          <option value="">All Jurisdictions</option>
          <option value="US">United States</option>
          <option value="EP">Europe (EPO)</option>
          <option value="CN">China</option>
          <option value="JP">Japan</option>
          <option value="KR">South Korea</option>
          <option value="WO">WIPO (PCT)</option>
        </select>
        <input
          type="number"
          placeholder="Max price"
          value={priceMax}
          onChange={(e) => setPriceMax(e.target.value)}
          className="w-32 rounded-lg border px-3 py-2 text-sm"
        />
        <button
          type="submit"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white hover:bg-brand-700"
        >
          Search
        </button>
      </form>

      {/* Results */}
      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading patents...</div>
      ) : patents.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No patents found. Try adjusting your search.
        </div>
      ) : (
        <div className="space-y-4">
          {patents.map((patent) => (
            <PatentCard key={patent.id} patent={patent} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          <button
            onClick={() => setPage(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
          >
            Previous
          </button>
          <span className="px-3 py-2 text-sm text-gray-600">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

function PatentCard({ patent }: { patent: PatentItem }) {
  return (
    <Link href={`/patents/${patent.id}`} className="block">
      <div className="rounded-xl border p-6 hover:border-brand-300 hover:shadow-sm transition-all">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-lg font-semibold text-gray-900">
                {patent.title}
              </h3>
              {patent.valuationScore !== null && (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">
                  Score: {patent.valuationScore}
                </span>
              )}
            </div>
            {patent.patentNumber && (
              <p className="text-xs text-gray-400 mb-2">
                {patent.patentNumber} | {patent.jurisdiction} | {patent.patentType}
              </p>
            )}
            <p className="text-sm text-gray-600 line-clamp-2">
              {patent.abstract}
            </p>
            {patent.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-3">
                {patent.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
          <div className="text-right ml-4">
            {patent.askingPrice && (
              <p className="text-lg font-semibold text-gray-900">
                ${Number(patent.askingPrice).toLocaleString()}
              </p>
            )}
            <p className="text-xs text-gray-400 mt-1">{patent.ownerName}</p>
          </div>
        </div>
      </div>
    </Link>
  );
}
