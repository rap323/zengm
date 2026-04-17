"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface ClaimRow {
  claimNumber: number;
  claimText: string;
  isIndependent: boolean;
}

interface CpcRow {
  code: string;
  isPrimary: boolean;
}

export default function NewPatentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1); // 3-step wizard

  const [form, setForm] = useState({
    title: "",
    abstract: "",
    description: "",
    patentNumber: "",
    filingDate: "",
    grantDate: "",
    expiryDate: "",
    jurisdiction: "US",
    patentType: "UTILITY" as "UTILITY" | "DESIGN" | "PLANT" | "PROVISIONAL",
    askingPrice: "",
    tags: "",
  });

  const [claims, setClaims] = useState<ClaimRow[]>([
    { claimNumber: 1, claimText: "", isIndependent: true },
  ]);

  const [cpcCodes, setCpcCodes] = useState<CpcRow[]>([
    { code: "", isPrimary: true },
  ]);

  function updateField(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function addClaim() {
    setClaims((prev) => [
      ...prev,
      { claimNumber: prev.length + 1, claimText: "", isIndependent: false },
    ]);
  }

  function updateClaim(index: number, field: keyof ClaimRow, value: string | boolean) {
    setClaims((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
    );
  }

  function removeClaim(index: number) {
    setClaims((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((c, i) => ({ ...c, claimNumber: i + 1 })),
    );
  }

  function addCpc() {
    setCpcCodes((prev) => [...prev, { code: "", isPrimary: false }]);
  }

  function updateCpc(index: number, field: keyof CpcRow, value: string | boolean) {
    setCpcCodes((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const token = localStorage.getItem("accessToken");
    if (!token) {
      router.push("/login");
      return;
    }

    if (!form.title || !form.abstract) {
      setError("Title and abstract are required.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title: form.title,
        abstract: form.abstract,
        description: form.description || undefined,
        patentNumber: form.patentNumber || undefined,
        filingDate: form.filingDate ? new Date(form.filingDate).toISOString() : undefined,
        grantDate: form.grantDate ? new Date(form.grantDate).toISOString() : undefined,
        expiryDate: form.expiryDate ? new Date(form.expiryDate).toISOString() : undefined,
        jurisdiction: form.jurisdiction,
        patentType: form.patentType,
        askingPrice: form.askingPrice ? Number(form.askingPrice) : undefined,
        tags: form.tags
          ? form.tags.split(",").map((t) => t.trim()).filter(Boolean)
          : undefined,
        cpcCodes: cpcCodes.filter((c) => c.code.trim()),
        claims: claims.filter((c) => c.claimText.trim()),
      };

      const res = await fetch("/api/patents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create patent listing.");
        return;
      }

      router.push(`/patents/${data.id}`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">List a Patent</h1>
      <p className="text-sm text-gray-500 mb-8">
        Fill in your patent details to create a marketplace listing.
      </p>

      {/* Step indicators */}
      <div className="flex items-center gap-2 mb-8">
        {[1, 2, 3].map((s) => (
          <div key={s} className="flex items-center gap-2">
            <button
              onClick={() => setStep(s)}
              className={`w-8 h-8 rounded-full text-sm font-medium flex items-center justify-center ${
                step === s
                  ? "bg-brand-600 text-white"
                  : step > s
                    ? "bg-brand-100 text-brand-700"
                    : "bg-gray-100 text-gray-400"
              }`}
            >
              {s}
            </button>
            <span
              className={`text-sm ${step === s ? "text-gray-900 font-medium" : "text-gray-400"}`}
            >
              {s === 1 ? "Basic Info" : s === 2 ? "Claims & Codes" : "Pricing"}
            </span>
            {s < 3 && <div className="w-8 h-px bg-gray-200 mx-1" />}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-6">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        {/* ── Step 1: Basic Info ─────────────────────────────── */}
        {step === 1 && (
          <div className="bg-white rounded-xl border p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Patent Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => updateField("title", e.target.value)}
                placeholder="e.g. Neural Network Architecture for Real-Time Image Classification"
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Abstract <span className="text-red-500">*</span>
              </label>
              <textarea
                required
                rows={4}
                value={form.abstract}
                onChange={(e) => updateField("abstract", e.target.value)}
                placeholder="A brief summary of your invention..."
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Description
              </label>
              <textarea
                rows={6}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Detailed description of the invention, including preferred embodiments..."
                className="w-full rounded-lg border px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Patent Number
                </label>
                <input
                  type="text"
                  value={form.patentNumber}
                  onChange={(e) => updateField("patentNumber", e.target.value)}
                  placeholder="e.g. US11,234,567"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Jurisdiction
                </label>
                <select
                  value={form.jurisdiction}
                  onChange={(e) => updateField("jurisdiction", e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                >
                  <option value="US">United States</option>
                  <option value="EP">Europe (EPO)</option>
                  <option value="CN">China</option>
                  <option value="JP">Japan</option>
                  <option value="KR">South Korea</option>
                  <option value="WO">WIPO (PCT)</option>
                  <option value="GB">United Kingdom</option>
                  <option value="DE">Germany</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Filing Date
                </label>
                <input
                  type="date"
                  value={form.filingDate}
                  onChange={(e) => updateField("filingDate", e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Grant Date
                </label>
                <input
                  type="date"
                  value={form.grantDate}
                  onChange={(e) => updateField("grantDate", e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => updateField("expiryDate", e.target.value)}
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Patent Type
                </label>
                <select
                  value={form.patentType}
                  onChange={(e) =>
                    updateField("patentType", e.target.value)
                  }
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                >
                  <option value="UTILITY">Utility</option>
                  <option value="DESIGN">Design</option>
                  <option value="PLANT">Plant</option>
                  <option value="PROVISIONAL">Provisional</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags
                </label>
                <input
                  type="text"
                  value={form.tags}
                  onChange={(e) => updateField("tags", e.target.value)}
                  placeholder="AI, semiconductor, clean energy"
                  className="w-full rounded-lg border px-3 py-2 text-sm"
                />
                <p className="text-xs text-gray-400 mt-1">Comma-separated</p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={!form.title || !form.abstract}
                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                Next: Claims &amp; Codes →
              </button>
            </div>
          </div>
        )}

        {/* ── Step 2: Claims & CPC Codes ─────────────────────── */}
        {step === 2 && (
          <div className="bg-white rounded-xl border p-6 space-y-6">
            {/* Claims */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-900">Patent Claims</h2>
                <button
                  type="button"
                  onClick={addClaim}
                  className="text-sm text-brand-600 hover:underline"
                >
                  + Add Claim
                </button>
              </div>
              <div className="space-y-3">
                {claims.map((claim, i) => (
                  <div key={i} className="rounded-lg border p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-gray-600">
                        Claim {claim.claimNumber}
                      </span>
                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1 text-xs text-gray-600">
                          <input
                            type="checkbox"
                            checked={claim.isIndependent}
                            onChange={(e) =>
                              updateClaim(i, "isIndependent", e.target.checked)
                            }
                            className="rounded border-gray-300"
                          />
                          Independent
                        </label>
                        {claims.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeClaim(i)}
                            className="text-xs text-red-400 hover:text-red-600"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={claim.claimText}
                      onChange={(e) => updateClaim(i, "claimText", e.target.value)}
                      placeholder="A method comprising..."
                      className="w-full rounded border px-2 py-1.5 text-sm focus:border-brand-500 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* CPC Codes */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-gray-900">CPC Classification Codes</h2>
                <button
                  type="button"
                  onClick={addCpc}
                  className="text-sm text-brand-600 hover:underline"
                >
                  + Add Code
                </button>
              </div>
              <div className="space-y-2">
                {cpcCodes.map((cpc, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={cpc.code}
                      onChange={(e) => updateCpc(i, "code", e.target.value)}
                      placeholder="e.g. G06N 3/08"
                      className="flex-1 rounded-lg border px-3 py-2 text-sm"
                    />
                    <label className="flex items-center gap-1 text-xs text-gray-600 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={cpc.isPrimary}
                        onChange={(e) => updateCpc(i, "isPrimary", e.target.checked)}
                        className="rounded border-gray-300"
                      />
                      Primary
                    </label>
                  </div>
                ))}
              </div>
              <p className="text-xs text-gray-400 mt-2">
                CPC codes help buyers discover your patent. Find yours at{" "}
                <span className="text-brand-600">cpc.cooperativepatentclassification.org</span>
              </p>
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-lg border px-5 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Next: Pricing →
              </button>
            </div>
          </div>
        )}

        {/* ── Step 3: Pricing & Submit ──────────────────────── */}
        {step === 3 && (
          <div className="bg-white rounded-xl border p-6 space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Asking Price (USD)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-sm text-gray-500">$</span>
                <input
                  type="number"
                  min="0"
                  value={form.askingPrice}
                  onChange={(e) => updateField("askingPrice", e.target.value)}
                  placeholder="250000"
                  className="w-full rounded-lg border pl-7 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">
                Leave blank to list without a price and accept offers.
              </p>
            </div>

            {/* Summary */}
            <div className="rounded-lg bg-gray-50 p-4 space-y-2 text-sm">
              <h3 className="font-semibold text-gray-900">Listing Summary</h3>
              <p className="text-gray-600">
                <span className="font-medium">Title:</span> {form.title || "—"}
              </p>
              <p className="text-gray-600">
                <span className="font-medium">Type:</span> {form.patentType} | {form.jurisdiction}
              </p>
              <p className="text-gray-600">
                <span className="font-medium">Claims:</span>{" "}
                {claims.filter((c) => c.claimText).length} (
                {claims.filter((c) => c.isIndependent && c.claimText).length} independent)
              </p>
              <p className="text-gray-600">
                <span className="font-medium">Asking Price:</span>{" "}
                {form.askingPrice
                  ? `$${Number(form.askingPrice).toLocaleString()}`
                  : "Open to offers"}
              </p>
            </div>

            <div className="flex justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="rounded-lg border px-5 py-2 text-sm text-gray-600 hover:bg-gray-50"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {loading ? "Publishing..." : "Publish Listing"}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
