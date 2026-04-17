"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface StatusHistoryItem {
  fromStatus: string;
  toStatus: string;
  note?: string | null;
  changedAt: string;
}

interface TransactionDetail {
  id: string;
  type: string;
  status: string;
  patentId: string;
  patentTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  offerPrice: string;
  counterPrice?: string | null;
  finalPrice?: string | null;
  licenseTerms?: Record<string, unknown> | null;
  contractUrl?: string | null;
  offeredAt: string;
  respondedAt?: string | null;
  escrowedAt?: string | null;
  completedAt?: string | null;
  statusHistory: StatusHistoryItem[];
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  OFFER_PENDING:    { label: "Offer Pending",     color: "bg-yellow-100 text-yellow-700" },
  COUNTER_OFFERED:  { label: "Counter Offered",   color: "bg-yellow-100 text-yellow-700" },
  ACCEPTED:         { label: "Accepted",           color: "bg-blue-100 text-blue-700" },
  ESCROWED:         { label: "In Escrow",          color: "bg-blue-100 text-blue-700" },
  PAYMENT_RECEIVED: { label: "Payment Received",   color: "bg-blue-100 text-blue-700" },
  TRANSFER_PENDING: { label: "Transfer Pending",   color: "bg-purple-100 text-purple-700" },
  COMPLETED:        { label: "Completed",          color: "bg-green-100 text-green-700" },
  REJECTED:         { label: "Rejected",           color: "bg-red-100 text-red-700" },
  CANCELLED:        { label: "Cancelled",          color: "bg-gray-100 text-gray-600" },
  DISPUTED:         { label: "Disputed",           color: "bg-red-100 text-red-700" },
};

export default function TransactionDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [txn, setTxn] = useState<TransactionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [acting, setActing] = useState(false);
  const [counterPrice, setCounterPrice] = useState("");
  const [note, setNote] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) setUserId(JSON.parse(user).id);
    fetchTransaction();
  }, [id]);

  async function fetchTransaction() {
    const token = localStorage.getItem("accessToken");
    if (!token) { router.push("/login"); return; }

    try {
      const res = await fetch(`/api/transactions/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) { router.push("/login"); return; }
      if (!res.ok) { setError("Transaction not found."); return; }
      setTxn(await res.json());
    } catch {
      setError("Failed to load transaction.");
    } finally {
      setLoading(false);
    }
  }

  async function doAction(action: string, extra: Record<string, unknown> = {}) {
    const token = localStorage.getItem("accessToken");
    if (!token) { router.push("/login"); return; }

    setActing(true);
    try {
      const res = await fetch(`/api/transactions/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, note: note || undefined, ...extra }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Action failed.");
        return;
      }

      // Refresh
      await fetchTransaction();
      setNote("");
      setCounterPrice("");
    } catch {
      setError("Network error.");
    } finally {
      setActing(false);
    }
  }

  if (loading) return <div className="max-w-2xl mx-auto px-4 py-12 text-center text-gray-500">Loading...</div>;
  if (error || !txn) return <div className="max-w-2xl mx-auto px-4 py-12 text-center text-red-500">{error || "Not found"}</div>;

  const isBuyer = userId === txn.buyerId;
  const isSeller = userId === txn.sellerId;
  const statusInfo = STATUS_LABELS[txn.status] ?? { label: txn.status, color: "bg-gray-100 text-gray-600" };
  const displayPrice = txn.finalPrice ?? txn.counterPrice ?? txn.offerPrice;

  return (
    <div className="max-w-2xl mx-auto px-4 py-8 sm:px-6">
      <Link href="/transactions" className="text-sm text-brand-600 hover:underline">
        ← Back to Transactions
      </Link>

      <div className="mt-6 bg-white rounded-xl border p-6">
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <Link href={`/patents/${txn.patentId}`} className="text-lg font-semibold text-gray-900 hover:text-brand-600">
              {txn.patentTitle}
            </Link>
            <p className="text-sm text-gray-500 mt-1">
              {txn.type} · {txn.buyerName} → {txn.sellerName}
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>

        {/* Price info */}
        <div className="grid grid-cols-3 gap-4 mb-6 text-center">
          <div className="rounded-lg bg-gray-50 p-3">
            <p className="text-xs text-gray-500">Offer</p>
            <p className="text-base font-semibold">${Number(txn.offerPrice).toLocaleString()}</p>
          </div>
          <div className={`rounded-lg p-3 ${txn.counterPrice ? "bg-yellow-50" : "bg-gray-50"}`}>
            <p className="text-xs text-gray-500">Counter</p>
            <p className="text-base font-semibold">
              {txn.counterPrice ? `$${Number(txn.counterPrice).toLocaleString()}` : "—"}
            </p>
          </div>
          <div className={`rounded-lg p-3 ${txn.finalPrice ? "bg-green-50" : "bg-gray-50"}`}>
            <p className="text-xs text-gray-500">Final</p>
            <p className="text-base font-semibold">
              {txn.finalPrice ? `$${Number(txn.finalPrice).toLocaleString()}` : "—"}
            </p>
          </div>
        </div>

        {/* Action panel */}
        {!["COMPLETED", "REJECTED", "CANCELLED", "DISPUTED"].includes(txn.status) && (
          <div className="border rounded-lg p-4 mb-6 space-y-3">
            <h3 className="text-sm font-semibold text-gray-900">Take Action</h3>

            {error && (
              <p className="text-sm text-red-600">{error}</p>
            )}

            {/* Counter offer input */}
            {txn.status === "OFFER_PENDING" && isSeller && (
              <div>
                <label className="block text-xs text-gray-600 mb-1">Counter Price (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm text-gray-400">$</span>
                  <input
                    type="number"
                    value={counterPrice}
                    onChange={(e) => setCounterPrice(e.target.value)}
                    placeholder="Enter counter offer"
                    className="w-full rounded-lg border pl-7 pr-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}
            {txn.status === "COUNTER_OFFERED" && isBuyer && (
              <div>
                <label className="block text-xs text-gray-600 mb-1">Counter Price (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2 text-sm text-gray-400">$</span>
                  <input
                    type="number"
                    value={counterPrice}
                    onChange={(e) => setCounterPrice(e.target.value)}
                    placeholder="Enter your counter"
                    className="w-full rounded-lg border pl-7 pr-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs text-gray-600 mb-1">Note (optional)</label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note..."
                className="w-full rounded-lg border px-3 py-2 text-sm"
              />
            </div>

            {/* Buttons based on status + role */}
            <div className="flex flex-wrap gap-2">
              {txn.status === "OFFER_PENDING" && isSeller && (
                <>
                  <button onClick={() => doAction("accept")} disabled={acting}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50">
                    Accept Offer
                  </button>
                  <button onClick={() => doAction("counter", { counterPrice: Number(counterPrice) })}
                    disabled={acting || !counterPrice}
                    className="rounded-lg bg-yellow-500 px-4 py-2 text-sm text-white hover:bg-yellow-600 disabled:opacity-50">
                    Counter Offer
                  </button>
                  <button onClick={() => doAction("reject")} disabled={acting}
                    className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
                    Reject
                  </button>
                </>
              )}
              {txn.status === "OFFER_PENDING" && isBuyer && (
                <button onClick={() => doAction("cancel")} disabled={acting}
                  className="rounded-lg border px-4 py-2 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50">
                  Cancel Offer
                </button>
              )}
              {txn.status === "COUNTER_OFFERED" && isBuyer && (
                <>
                  <button onClick={() => doAction("accept")} disabled={acting}
                    className="rounded-lg bg-green-600 px-4 py-2 text-sm text-white hover:bg-green-700 disabled:opacity-50">
                    Accept Counter
                  </button>
                  <button onClick={() => doAction("counter", { counterPrice: Number(counterPrice) })}
                    disabled={acting || !counterPrice}
                    className="rounded-lg bg-yellow-500 px-4 py-2 text-sm text-white hover:bg-yellow-600 disabled:opacity-50">
                    Counter Again
                  </button>
                  <button onClick={() => doAction("reject")} disabled={acting}
                    className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
                    Reject
                  </button>
                </>
              )}
              {txn.status === "ACCEPTED" && isBuyer && (
                <button onClick={() => doAction("escrow")} disabled={acting}
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm text-white hover:bg-brand-700 disabled:opacity-50">
                  Fund Escrow
                </button>
              )}
              {txn.status === "ESCROWED" && (isBuyer || isSeller) && (
                <button onClick={() => doAction("dispute")} disabled={acting}
                  className="rounded-lg border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50">
                  Open Dispute
                </button>
              )}
            </div>
          </div>
        )}

        {/* Status history timeline */}
        <div>
          <h3 className="text-sm font-semibold text-gray-900 mb-3">History</h3>
          <div className="space-y-2">
            {txn.statusHistory.map((h, i) => (
              <div key={i} className="flex items-start gap-3 text-sm">
                <div className="w-2 h-2 rounded-full bg-brand-400 mt-1.5 flex-shrink-0" />
                <div>
                  <span className="text-gray-600">
                    {STATUS_LABELS[h.toStatus]?.label ?? h.toStatus}
                  </span>
                  {h.note && (
                    <span className="text-gray-400"> — {h.note}</span>
                  )}
                  <p className="text-xs text-gray-400">
                    {new Date(h.changedAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {txn.contractUrl && (
          <a href={txn.contractUrl} target="_blank" rel="noopener noreferrer"
            className="mt-4 inline-block text-sm text-brand-600 hover:underline">
            View Contract Document →
          </a>
        )}
      </div>
    </div>
  );
}
