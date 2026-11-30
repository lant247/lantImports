"use client";

import { FormEvent, useState } from "react";
import { PackageIcon, SearchIcon } from "@/components/icons";
import { Spinner } from "@/components/loading";
import { api_request } from "@/lib/api";

type TrackedReceipt = {
  code: string;
  customer_note?: string;
  total_cents: number;
  paid_cents: number;
  items: { product_name: string; quantity: number; price_cents: number }[];
  shipment: {
    progress_percent: number;
    status: string;
    started_at: string;
    estimated_arrival: string;
  } | null;
};

const money = (cents: number) => `GH₵ ${(cents / 100).toFixed(2)}`;

export default function AdminTrackPage() {
  const [code, setCode] = useState("");
  const [receipt, setReceipt] = useState<TrackedReceipt | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized_code = code.trim();
    if (!normalized_code) return;

    setLoading(true);
    setMessage("");
    setReceipt(null);

    try {
      const result = await api_request<TrackedReceipt>(
        `/api/public/track/${encodeURIComponent(normalized_code)}`,
      );
      setReceipt(result);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not find this receipt");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="container max-w-5xl py-8 lg:py-12">
      <p className="eyebrow">Customer support</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Track an order</h1>
      <p className="muted mt-3 max-w-2xl">
        Search a receipt code to view the customer&apos;s order details and current shipment status.
      </p>

      <form onSubmit={submit} className="card mt-9 flex max-w-2xl items-center gap-3 p-2">
        <label className="sr-only" htmlFor="admin-tracking-code">Receipt code</label>
        <SearchIcon size={20} />
        <input
          id="admin-tracking-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-1 py-3 outline-none"
          placeholder="Enter receipt code"
          autoComplete="off"
          required
        />
        <button className="button button-primary" type="submit" disabled={loading}>
          {loading ? <Spinner label="Searching" /> : "Track order"}
        </button>
      </form>

      {message && (
        <p role="alert" className="mt-5 rounded-xl bg-[#fff0e8] px-4 py-3 text-sm text-[#9c4a21]">
          {message}
        </p>
      )}

      {receipt && (
        <div className="mt-8 grid gap-5 lg:grid-cols-[1fr_330px]">
          <div className="card overflow-hidden">
            <div className="border-b border-[var(--line)] p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-[#edf3e9] text-[var(--green)]">
                  <PackageIcon />
                </span>
                <div>
                  <p className="eyebrow">Order found</p>
                  <h2 className="mt-1 break-all text-2xl font-bold">{receipt.code}</h2>
                </div>
              </div>
              <p className="muted mt-4">{receipt.customer_note || "Lant Imports receipt"}</p>
            </div>
            <div className="divide-y divide-[var(--line)] px-6">
              {receipt.items.map((item, index) => (
                <div key={`${item.product_name}-${index}`} className="flex items-center justify-between gap-4 py-4">
                  <div>
                    <p className="font-semibold">{item.product_name}</p>
                    <p className="muted text-sm">{item.quantity} × {money(item.price_cents)}</p>
                  </div>
                  <strong>{money(item.quantity * item.price_cents)}</strong>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between bg-[#f8faf6] px-6 py-5">
              <span className="font-bold">Total paid</span>
              <strong className="text-xl">{money(receipt.total_cents)}</strong>
            </div>
          </div>

          <aside className="card h-fit p-6">
            <p className="eyebrow">Shipment status</p>
            {receipt.shipment ? (
              <>
                <div className="mt-5 flex items-end justify-between gap-4">
                  <h2 className="text-2xl font-bold">{receipt.shipment.status}</h2>
                  <strong className="text-3xl text-[var(--green)]">
                    {receipt.shipment.progress_percent}%
                  </strong>
                </div>
                <div className="mt-5 h-3 overflow-hidden rounded-full bg-[#e5eadf]">
                  <div
                    className="h-full rounded-full bg-[var(--orange)] transition-all"
                    style={{ width: `${receipt.shipment.progress_percent}%` }}
                  />
                </div>
                <div className="mt-3 flex justify-between gap-4 text-sm muted">
                  <span>Departing China</span>
                  <span>Estimated arrival</span>
                </div>
                <dl className="mt-6 grid gap-3 border-t border-[var(--line)] pt-5 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="muted">Started</dt>
                    <dd className="text-right font-semibold">
                      {new Date(receipt.shipment.started_at).toLocaleDateString()}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="muted">Arrival</dt>
                    <dd className="text-right font-semibold">
                      {new Date(receipt.shipment.estimated_arrival).toLocaleDateString()}
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="muted mt-4">Shipment not started yet.</p>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
