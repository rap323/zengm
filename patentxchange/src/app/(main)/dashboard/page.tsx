"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface DashboardData {
  role: string;
  metrics: Record<string, number>;
  recentOffers?: {
    id: string;
    type: string;
    status: string;
    patentTitle: string;
    buyerName: string;
    sellerName: string;
    offerPrice: string;
    createdAt: string;
  }[];
  recentTransactions?: {
    id: string;
    type: string;
    status: string;
    patentTitle: string;
    buyerName: string;
    sellerName: string;
    offerPrice: string;
    createdAt: string;
  }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const res = await fetch("/api/dashboard", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          window.location.href = "/login";
          return;
        }
        setData(await res.json());
      } catch {
        console.error("Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-gray-500">
        Loading dashboard...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-12 text-center text-red-500">
        Failed to load dashboard
      </div>
    );
  }

  const recent = data.recentOffers ?? data.recentTransactions ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Dashboard</h1>

      {/* Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {Object.entries(data.metrics).map(([key, value]) => (
          <div key={key} className="rounded-xl border bg-white p-4">
            <p className="text-2xl font-bold text-brand-600">{value}</p>
            <p className="text-sm text-gray-500 capitalize">
              {key.replace(/([A-Z])/g, " $1").trim()}
            </p>
          </div>
        ))}
      </div>

      {/* Quick actions */}
      <div className="flex gap-3 mb-8">
        <Link
          href="/patents/new"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white hover:bg-brand-700"
        >
          List New Patent
        </Link>
        <Link
          href="/patents"
          className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          Browse Marketplace
        </Link>
        <Link
          href="/messages"
          className="rounded-lg border px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
        >
          Messages
        </Link>
      </div>

      {/* Recent activity */}
      <div className="bg-white rounded-xl border">
        <div className="p-4 border-b">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
        </div>
        {recent.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No recent activity
          </div>
        ) : (
          <div className="divide-y">
            {recent.map((item) => (
              <Link
                key={item.id}
                href={`/transactions/${item.id}`}
                className="flex items-center justify-between p-4 hover:bg-gray-50"
              >
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {item.patentTitle}
                  </p>
                  <p className="text-xs text-gray-500">
                    {item.buyerName} &rarr; {item.sellerName} | {item.type}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">
                    ${Number(item.offerPrice).toLocaleString()}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      item.status === "COMPLETED"
                        ? "bg-green-100 text-green-700"
                        : item.status.includes("PENDING") || item.status.includes("OFFER")
                          ? "bg-yellow-100 text-yellow-700"
                          : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
