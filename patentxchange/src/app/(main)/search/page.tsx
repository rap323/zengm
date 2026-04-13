"use client";

import { useState } from "react";
import Link from "next/link";

interface PatentResult {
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

interface Facets {
  jurisdictions: { value: string; count: number }[];
  cpcCodes: { value: string; count: number }[];
  patentTypes: { value: string; count: number }[];
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [jurisdiction, setJurisdiction] = useState<string[]>([]);
  const [patentType, setPatentType] = useState<string[]>([]);
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [sortBy, setSortBy] = useState("relevance");
  const [results, setResults] = useState<PatentResult[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  async function doSearch(targetPage = 1) {
    setLoading(true);
    setSearched(true);

    const params = new URLSearchParams({
      page: String(targetPage),
      pageSize: "20",
      sortBy,
    });
    if (query) params.set("q", query);
    if (jurisdiction.length) params.set("jurisdiction", jurisdiction.join(","));
    if (patentType.length) params.set("patentType", patentType.join(","));
    if (priceMin) params.set("priceMin", priceMin);
    if (priceMax) params.set("priceMax", priceMax);

    try {
      const res = await fetch(`/api/search?${params}`);
      const data = await res.json();
      setResults(data.items);
      setTotal(data.total);
      setPage(data.page);
      setTotalPages(data.totalPages);
      setFacets(data.facets ?? null);
    } catch {
      console.error("Search failed");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    doSearch(1);
  }

  function toggleFilter(
    list: string[],
    setter: (v: string[]) => void,
    value: string,
  ) {
    setter(
      list.includes(value)
        ? list.filter((v) => v !== value)
        : [...list, value],
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Search Patents</h1>

      <div className="flex gap-8">
        {/* Sidebar: facets */}
        <aside className="hidden md:block w-64 flex-shrink-0">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Query */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Keywords
              </label>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="AI, semiconductor..."
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            {/* Price range */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price Range
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
                <input
                  type="number"
                  placeholder="Max"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="w-full rounded-lg border px-2 py-1.5 text-sm"
                />
              </div>
            </div>

            {/* Jurisdiction facet */}
            {facets && facets.jurisdictions.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Jurisdiction</p>
                <div className="space-y-1">
                  {facets.jurisdictions.map((f) => (
                    <label key={f.value} className="flex items-center gap-2 text-sm text-gray-600">
                      <input
                        type="checkbox"
                        checked={jurisdiction.includes(f.value)}
                        onChange={() => toggleFilter(jurisdiction, setJurisdiction, f.value)}
                        className="rounded border-gray-300"
                      />
                      {f.value} ({f.count})
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Patent type facet */}
            {facets && facets.patentTypes.length > 0 && (
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Patent Type</p>
                <div className="space-y-1">
                  {facets.patentTypes.map((f) => (
                    <label key={f.value} className="flex items-center gap-2 text-sm text-gray-600">
                      <input
                        type="checkbox"
                        checked={patentType.includes(f.value)}
                        onChange={() => toggleFilter(patentType, setPatentType, f.value)}
                        className="rounded border-gray-300"
                      />
                      {f.value} ({f.count})
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Sort */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-lg border px-3 py-2 text-sm"
              >
                <option value="relevance">Relevance</option>
                <option value="date_newest">Newest First</option>
                <option value="date_oldest">Oldest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-brand-600 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Search
            </button>
          </form>
        </aside>

        {/* Main results */}
        <div className="flex-1">
          {/* Mobile search bar */}
          <form onSubmit={handleSubmit} className="flex gap-2 mb-6 md:hidden">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search patents..."
              className="flex-1 rounded-lg border px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white"
            >
              Search
            </button>
          </form>

          {loading ? (
            <div className="text-center py-12 text-gray-500">Searching...</div>
          ) : !searched ? (
            <div className="text-center py-12 text-gray-500">
              Enter search terms and click Search to find patents.
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              No patents match your criteria. Try broadening your search.
            </div>
          ) : (
            <>
              <p className="text-sm text-gray-500 mb-4">
                {total} result{total !== 1 ? "s" : ""} found
              </p>
              <div className="space-y-4">
                {results.map((patent) => (
                  <Link key={patent.id} href={`/patents/${patent.id}`} className="block">
                    <div className="rounded-xl border p-5 hover:border-brand-300 hover:shadow-sm transition-all">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-base font-semibold text-gray-900 truncate">
                            {patent.title}
                          </h3>
                          <p className="text-xs text-gray-400 mt-0.5">
                            {patent.patentNumber && `${patent.patentNumber} | `}
                            {patent.jurisdiction} | {patent.patentType}
                          </p>
                          <p className="text-sm text-gray-600 line-clamp-2 mt-2">
                            {patent.abstract}
                          </p>
                          {patent.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-2">
                              {patent.tags.slice(0, 5).map((tag) => (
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
                        <div className="text-right ml-4 flex-shrink-0">
                          {patent.askingPrice && (
                            <p className="text-lg font-semibold text-gray-900">
                              ${Number(patent.askingPrice).toLocaleString()}
                            </p>
                          )}
                          {patent.valuationScore !== null && (
                            <p className="text-xs text-brand-600 mt-1">
                              Score: {patent.valuationScore}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex justify-center gap-2 mt-8">
                  <button
                    onClick={() => doSearch(page - 1)}
                    disabled={page <= 1}
                    className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <span className="px-3 py-2 text-sm text-gray-600">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    onClick={() => doSearch(page + 1)}
                    disabled={page >= totalPages}
                    className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
