"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState } from "react";
import { api_request } from "@/lib/api";
import { PrintIcon, ShareIcon } from "@/components/icons";
import { Spinner } from "@/components/loading";

type Item = { product_name: string; quantity: number; price_cents: number };
type Receipt = {
  _id: string;
  code: string;
  customer_note?: string;
  total_cents: number;
  paid_cents: number;
  created_at: string;
  deletable_after: string;
  kept: boolean;
  items: Item[];
};
const money = (cents: number) => `GH₵ ${(cents / 100).toFixed(2)}`;

export default function ReceiptsClient() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [selected, setSelected] = useState<Receipt | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<"share" | "print" | "keep" | null>(null);
  async function load() {
    setReceipts(await api_request<Receipt[]>("/api/admin/receipts"));
  }
  useEffect(() => {
    load()
      .catch((error: Error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, []);
  async function keep(code: string) {
    setAction("keep");
    try {
      await api_request(`/api/admin/receipts/${code}/keep`, {
        method: "PATCH",
      });
      await load();
      if (selected?.code === code)
        setSelected((current) => (current ? { ...current, kept: true } : null));
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not keep receipt",
      );
    } finally {
      setAction(null);
    }
  }
  async function share(receipt: Receipt) {
    setAction("share");
    const url = `${window.location.origin}/track/${encodeURIComponent(receipt.code)}`;
    try {
      if (navigator.share)
        await navigator.share({
          title: `Lant Imports receipt ${receipt.code}`,
          text: `Track your Lant Imports order: ${url}`,
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        setMessage("Tracking link copied to clipboard.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setMessage("Could not share receipt");
    } finally {
      setAction(null);
    }
  }
  function print() {
    setAction("print");
    window.setTimeout(() => {
      window.print();
      setAction(null);
    }, 80);
  }
  return (
    <section className="container max-w-6xl py-8 lg:py-12">
      <p className="eyebrow">Sales history</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Receipts</h1>
      <p className="muted mt-3">
        Open any receipt to view its full details, print it, or share its
        tracking link.
      </p>
      <div className="card mt-9 overflow-hidden print-receipts">
        <div className="border-b border-[var(--line)] p-6">
          <h2 className="text-xl font-bold">All receipts</h2>
          <p className="muted mt-1 text-sm">
            {receipts.length} saved receipt{receipts.length === 1 ? "" : "s"}
          </p>
        </div>
        <div className="divide-y divide-[var(--line)]">
          {loading ? (
            <div className="p-8">
              <Spinner label="Loading receipts" />
            </div>
          ) : (
            receipts.map((receipt) => (
              <button
                key={receipt._id}
                className="flex w-full flex-col gap-3 px-6 py-5 text-left transition hover:bg-[#fbfdf9] sm:flex-row sm:items-center sm:justify-between"
                onClick={() => setSelected(receipt)}
              >
                <div>
                  <p className="font-bold">{receipt.code}</p>
                  <p className="muted text-sm">
                    {new Date(receipt.created_at).toLocaleString()} ·{" "}
                    {receipt.items.length} line item
                    {receipt.items.length === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <strong>{money(receipt.total_cents)}</strong>
                  <span className="rounded-full bg-[#edf3e9] px-3 py-1 text-xs font-bold text-[var(--green)]">
                    {receipt.kept ? "Kept" : "Protected"}
                  </span>
                </div>
              </button>
            ))
          )}
          {!loading && !receipts.length && (
            <p className="muted p-6">No receipts yet.</p>
          )}
        </div>
      </div>
      {message && (
        <p role="status" className="muted mt-4 text-sm">
          {message}
        </p>
      )}
      {selected && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#17231d]/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-detail-title"
        >
          <div className="card receipt-modal max-h-[90dvh] w-full max-w-2xl overflow-y-auto p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Receipt detail</p>
                <h2
                  id="receipt-detail-title"
                  className="mt-2 break-all text-2xl font-bold"
                >
                  {selected.code}
                </h2>
              </div>
              <button
                className="button button-soft !min-h-10 !px-4"
                onClick={() => setSelected(null)}
              >
                Close
              </button>
            </div>
            <div className="mt-6 grid gap-4 rounded-2xl bg-[#f5f7f2] p-5 sm:grid-cols-2">
              <div>
                <p className="muted text-xs font-bold uppercase tracking-wider">
                  Created
                </p>
                <p className="mt-1 font-semibold">
                  {new Date(selected.created_at).toLocaleString()}
                </p>
              </div>
              <div>
                <p className="muted text-xs font-bold uppercase tracking-wider">
                  Customer note
                </p>
                <p className="mt-1 font-semibold">
                  {selected.customer_note || "—"}
                </p>
              </div>
              <div>
                <p className="muted text-xs font-bold uppercase tracking-wider">
                  Amount paid
                </p>
                <p className="mt-1 font-semibold">
                  {money(selected.paid_cents)}
                </p>
              </div>
              <div>
                <p className="muted text-xs font-bold uppercase tracking-wider">
                  Deletable after
                </p>
                <p className="mt-1 font-semibold">
                  {new Date(selected.deletable_after).toLocaleDateString()}
                </p>
              </div>
            </div>
            <h3 className="mt-7 text-lg font-bold">Items</h3>
            <div className="mt-3 divide-y divide-[var(--line)]">
              {selected.items.map((item, index) => (
                <div
                  className="flex items-center justify-between gap-4 py-3"
                  key={`${item.product_name}-${index}`}
                >
                  <div>
                    <p className="font-semibold">{item.product_name}</p>
                    <p className="muted text-sm">
                      {item.quantity} × {money(item.price_cents)}
                    </p>
                  </div>
                  <strong>{money(item.quantity * item.price_cents)}</strong>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-[var(--line)] pt-5">
              <span className="font-bold">Total</span>
              <strong className="text-2xl">
                {money(selected.total_cents)}
              </strong>
            </div>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                className="button button-primary flex-1"
                onClick={() => share(selected)}
                disabled={action !== null}
              >
                {action === "share" ? (
                  <Spinner label="Sharing" />
                ) : (
                  <>
                    <ShareIcon /> Share receipt
                  </>
                )}
              </button>
              <button
                className="button button-soft flex-1"
                onClick={print}
                disabled={action !== null}
              >
                {action === "print" ? (
                  <Spinner label="Preparing" />
                ) : (
                  <>
                    <PrintIcon /> Print receipt
                  </>
                )}
              </button>
              {!selected.kept && (
                <button
                  className="button button-soft flex-1"
                  onClick={() => keep(selected.code)}
                  disabled={action !== null}
                >
                  {action === "keep" ? (
                    <Spinner label="Saving" />
                  ) : (
                    "Keep forever"
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
