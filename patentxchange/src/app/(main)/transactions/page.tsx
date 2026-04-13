"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface TransactionItem {
  id: string;
  type: string;
  status: string;
  patentTitle: string;
  buyerName: string;
  sellerName: string;
  offerPrice: string;
  counterPrice?: string | null;
  finalPrice?: string | null;
  offeredAt: string;
  completedAt?: string | null;
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "buyer" | "seller">("all");

  useEffect(() => {
    fetchTransactions();
  }, [filter]);

  async function fetchTransactions() {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      window.location.href = "/login";
      return;
    }

    setLoading(true);
    const params = new URLSearchParams({ page: "1", pageSize: "50" });
    if (filter !== "all") params.set("role", filter);

    try {
      const res = await fetch(`/api/transactions?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const data = await res.json();
      setTransactions(data.items);
    } catch {
      console.error("Failed to load transactions");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Transactions</h1>

      <div className="flex gap-2 mb-6">
        {(["all", "buyer", "seller"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-lg px-3 py-1.5 text-sm capitalize ${
              filter === f
                ? "bg-brand-600 text-white"
                : "border text-gray-600 hover:bg-gray-50"
            }`}
          >
            {f === "all" ? "All" : `As ${f}`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading...</div>
      ) : transactions.length === 0 ? (
        <div className="text-center py-12 text-gray-500">No transactions found.</div>
      ) : (
        <div className="bg-white rounded-xl border divide-y">
          {transactions.map((txn) => (
            <Link
              key={txn.id}
              href={`/transactions/${txn.id}`}
              className="flex items-center justify-between p-4 hover:bg-gray-50"
            >
              <div>
                <p className="text-sm font-medium text-gray-900">{txn.patentTitle}</p>
                <p className="text-xs text-gray-500">
                  {txn.buyerName} &rarr; {txn.sellerName} | {txn.type}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  ${Number(txn.finalPrice ?? txn.counterPrice ?? txn.offerPrice).toLocaleString()}
                </p>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                    txn.status === "COMPLETED"
                      ? "bg-green-100 text-green-700"
                      : txn.status === "REJECTED" || txn.status === "CANCELLED"
                        ? "bg-red-100 text-red-700"
                        : txn.status === "DISPUTED"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
                  }`}
                >
                  {txn.status.replace(/_/g, " ")}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
