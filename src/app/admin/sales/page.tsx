"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PrintIcon, ShareIcon } from "@/components/icons";
import { Spinner } from "@/components/loading";
import { api_request } from "@/lib/api";

type Product = { _id: string; name: string; cost_cents: number };
type Line = Product & { quantity: number };
type SavedReceipt = { code: string; total_cents: number };

const money = (cents: number) => `GH₵ ${(cents / 100).toFixed(2)}`;

export default function SalesPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [saved_receipt, setSavedReceipt] = useState<SavedReceipt | null>(null);
  const [action, setAction] = useState<"share" | "print" | null>(null);

  useEffect(() => {
    api_request<Product[]>("/api/admin/products")
      .then(setProducts)
      .catch((error: Error) => setMessage(error.message));
  }, []);

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + line.cost_cents * line.quantity, 0),
    [lines],
  );

  function add(product: Product) {
    setLines((current) =>
      current.some((line) => line._id === product._id)
        ? current.map((line) =>
            line._id === product._id ? { ...line, quantity: line.quantity + 1 } : line,
          )
        : [...current, { ...product, quantity: 1 }],
    );
  }

  async function save() {
    try {
      const receipt = await api_request<SavedReceipt>("/api/admin/receipts", {
        method: "POST",
        body: JSON.stringify({
          customer_note: note,
          paid_cents: total,
          items: lines.map((line) => ({ product_id: line._id, quantity: line.quantity })),
        }),
      });
      setLines([]);
      setNote("");
      setMessage("");
      setSavedReceipt(receipt);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save receipt");
    }
  }

  async function share_receipt() {
    if (!saved_receipt) return;
    setAction("share");
    const url = `${window.location.origin}/track/${encodeURIComponent(saved_receipt.code)}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: `Lant Imports receipt ${saved_receipt.code}`,
          text: `Track your Lant Imports order: ${url}`,
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setMessage("Tracking link copied to clipboard.");
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setMessage("Could not share receipt");
      }
    } finally {
      setAction(null);
    }
  }

  function print_receipt() {
    setAction("print");
    window.setTimeout(() => {
      window.print();
      setAction(null);
    }, 80);
  }

  return (
    <section className="container max-w-6xl py-8 lg:py-12">
      <p className="eyebrow">Point of sale</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">New sale</h1>
      <div className="mt-9 grid gap-5 lg:grid-cols-[1fr_390px]">
        <div className="card p-6">
          <h2 className="text-xl font-bold">Choose products</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {products.map((product) => (
              <button
                key={product._id}
                onClick={() => add(product)}
                className="rounded-2xl border border-[var(--line)] p-4 text-left transition hover:border-[#a9c28f] hover:bg-[#fbfdf9]"
              >
                <p className="font-bold">{product.name}</p>
                <p className="muted mt-1 text-sm">{money(product.cost_cents)}</p>
              </button>
            ))}
          </div>
          {!products.length && <p className="muted mt-5">Add products first to start a sale.</p>}
        </div>

        <div className="card h-fit p-6">
          <div className="flex justify-between">
            <h2 className="text-xl font-bold">Current receipt</h2>
            <span className="muted text-sm">{lines.length} items</span>
          </div>
          <div className="mt-5 divide-y divide-[var(--line)]">
            {lines.map((line) => (
              <div key={line._id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">{line.name}</p>
                  <p className="muted text-sm">
                    {line.quantity} × {money(line.cost_cents)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="button button-soft !min-h-8 !px-3"
                    onClick={() =>
                      setLines((current) =>
                        current.map((item) =>
                          item._id === line._id
                            ? { ...item, quantity: Math.max(1, item.quantity - 1) }
                            : item,
                        ),
                      )
                    }
                  >
                    −
                  </button>
                  <span>{line.quantity}</span>
                  <button
                    className="button button-soft !min-h-8 !px-3"
                    onClick={() => add(line)}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="field mt-5">
            <label htmlFor="note">Customer note</label>
            <input
              id="note"
              className="input"
              maxLength={100}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Optional name or note"
            />
          </div>
          <div className="mt-6 flex items-center justify-between border-t border-[var(--line)] pt-5">
            <span className="font-bold">Total</span>
            <strong className="text-2xl">{money(total)}</strong>
          </div>
          <button className="button button-primary mt-5 w-full" disabled={!lines.length} onClick={save}>
            Save receipt
          </button>
          {message && <p role="alert" className="muted mt-4 text-sm">{message}</p>}
        </div>
      </div>

      {saved_receipt && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-[#17231d]/55 p-4" role="dialog" aria-modal="true" aria-labelledby="receipt-created-title">
          <div className="card receipt-modal w-full max-w-md p-7">
            <div className="grid h-12 w-12 place-items-center rounded-full bg-[var(--lime)] text-xl font-bold text-[var(--green)]">✓</div>
            <p className="eyebrow mt-6">Sale complete</p>
            <h2 id="receipt-created-title" className="mt-2 text-3xl font-bold">Receipt created</h2>
            <p className="muted mt-2">Share this code with the customer so they can follow the shipment.</p>
            <div className="mt-6 rounded-2xl bg-[#f5f7f2] p-5">
              <p className="muted text-xs font-bold uppercase tracking-[.14em]">Receipt code</p>
              <p className="mt-2 break-all text-xl font-bold tracking-tight">{saved_receipt.code}</p>
              <p className="muted mt-2">Total {money(saved_receipt.total_cents)}</p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link className="button button-primary" href={`/track/${saved_receipt.code}`}>View tracking</Link>
              <button className="button button-soft" onClick={share_receipt} disabled={action !== null}>
                {action === "share" ? <Spinner label="Sharing" /> : <><ShareIcon /> Share receipt</>}
              </button>
              <button className="button button-soft" onClick={print_receipt} disabled={action !== null}>
                {action === "print" ? <Spinner label="Preparing" /> : <><PrintIcon /> Print receipt</>}
              </button>
              <button className="button button-soft" onClick={() => setSavedReceipt(null)} disabled={action !== null}>Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
