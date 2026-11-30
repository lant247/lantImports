"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useMemo, useState } from "react";
import { Spinner } from "@/components/loading";
import { api_request } from "@/lib/api";

type Item = { product_name: string; quantity: number; price_cents: number };
type DeliveryStatus = "pending" | "departing_china" | "in_ghana" | "ready_for_delivery" | "delivered";
type Receipt = {
  _id: string;
  code: string;
  created_at: string;
  total_cents: number;
  shipment_id: string | null;
  delivery_status?: DeliveryStatus;
  items: Item[];
};
type Shipment = { _id: string; batch_key: string; delivery_status?: DeliveryStatus; started_at: string; estimated_arrival: string };
type SelectedBatch = { shipment: Shipment; receipts: Receipt[] };

const money = (cents: number) => `GH₵ ${(cents / 100).toFixed(2)}`;
const status_labels: Record<DeliveryStatus, string> = { pending: "Pending", departing_china: "Departing China", in_ghana: "In Ghana", ready_for_delivery: "Ready for delivery", delivered: "Delivered" };
const batch_status_labels: Record<DeliveryStatus, string> = { ...status_labels, in_ghana: "Arrived in Ghana" };
const batch_statuses: DeliveryStatus[] = ["departing_china", "in_ghana", "ready_for_delivery"];

export default function ShipmentsPage() {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [selected_batch, setSelectedBatch] = useState<SelectedBatch | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [updating_status, setUpdatingStatus] = useState<DeliveryStatus | null>(null);
  const [delivering_code, setDeliveringCode] = useState<string | null>(null);

  const load = async () => {
    const [receipt_data, shipment_data] = await Promise.all([
      api_request<Receipt[]>("/api/admin/receipts"),
      api_request<Shipment[]>("/api/admin/shipments"),
    ]);
    setReceipts(receipt_data);
    setShipments(shipment_data);
    return { receipt_data, shipment_data };
  };

  useEffect(() => {
    load()
      .catch((error: Error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected_batch) return;
    const close_on_escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedBatch(null);
    };
    window.addEventListener("keydown", close_on_escape);
    return () => window.removeEventListener("keydown", close_on_escape);
  }, [selected_batch]);

  const unbatched = useMemo(() => receipts.filter((receipt) => !receipt.shipment_id), [receipts]);
  const all_selected = unbatched.length > 0 && selected.length === unbatched.length;
  const batch_receipts = (shipment_id: string) =>
    receipts.filter((receipt) => receipt.shipment_id === shipment_id);
  const selected_batch_ready = selected_batch?.shipment.delivery_status === "ready_for_delivery";

  const toggle = (id: string) => {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const start_shipment = async () => {
    setStarting(true);
    try {
      const result = await api_request<{ updated_count: number }>(
        "/api/admin/shipments/batch",
        { method: "POST", body: JSON.stringify({ receipt_ids: selected }) },
      );
      setMessage(
        `Shipment started with ${result.updated_count} receipt${result.updated_count === 1 ? "" : "s"}.`,
      );
      setSelected([]);
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start shipment");
    } finally {
      setStarting(false);
    }
  };

  const refresh_selected_batch = (receipt_data: Receipt[], shipment_data: Shipment[], shipment_id: string) => {
    const shipment = shipment_data.find((item) => item._id === shipment_id);
    if (shipment) setSelectedBatch({ shipment, receipts: receipt_data.filter((receipt) => receipt.shipment_id === shipment_id) });
  };

  const update_batch_status = async (delivery_status: DeliveryStatus) => {
    if (!selected_batch) return;
    setUpdatingStatus(delivery_status);
    try {
      const updated = await api_request<Shipment>(`/api/admin/shipments/${selected_batch.shipment._id}/status`, { method: "PATCH", body: JSON.stringify({ delivery_status }) });
      const data = await load();
      setSelectedBatch({ shipment: updated, receipts: data.receipt_data.filter((receipt) => receipt.shipment_id === updated._id) });
      setMessage(`Batch updated to ${status_labels[delivery_status]}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update shipment status");
    } finally {
      setUpdatingStatus(null);
    }
  };

  const mark_delivered = async (code: string) => {
    setDeliveringCode(code);
    try {
      await api_request(`/api/admin/receipts/${encodeURIComponent(code)}/deliver`, { method: "PATCH" });
      const data = await load();
      if (selected_batch) refresh_selected_batch(data.receipt_data, data.shipment_data, selected_batch.shipment._id);
      setMessage(`${code} marked as delivered.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not mark receipt as delivered");
    } finally {
      setDeliveringCode(null);
    }
  };

  return (
    <section className="container max-w-6xl py-8 lg:py-12">
      <p className="eyebrow">Freight operations</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Shipments</h1>
      <p className="muted mt-3 max-w-2xl">
        Select the receipts that are ready to travel together. Starting a shipment assigns only
        the receipts you select; there is no date to pick because the batch starts when you click
        the button.
      </p>

      <div className="mt-9 grid gap-5 lg:grid-cols-[1fr_330px]">
        <div className="card overflow-hidden">
          <div className="flex flex-col gap-4 border-b border-[var(--line)] p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold">Unbatched receipts</h2>
              <p className="muted mt-1 text-sm">
                {loading
                  ? "Checking for receipts..."
                  : `${unbatched.length} receipt${unbatched.length === 1 ? "" : "s"} waiting to ship`}
              </p>
            </div>
            <button
              className="button button-soft !min-h-10 text-sm"
              onClick={() =>
                setSelected(all_selected ? [] : unbatched.map((receipt) => receipt._id))
              }
              disabled={loading || !unbatched.length}
            >
              {all_selected ? "Clear selection" : "Select all"}
            </button>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {loading ? (
              <div className="p-8"><Spinner label="Loading receipts" /></div>
            ) : (
              unbatched.map((receipt) => (
                <label
                  key={receipt._id}
                  className="flex cursor-pointer items-center gap-4 px-6 py-4 transition hover:bg-[#fbfdf9]"
                >
                  <input
                    type="checkbox"
                    className="h-5 w-5 accent-[var(--green)]"
                    checked={selected.includes(receipt._id)}
                    onChange={() => toggle(receipt._id)}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{receipt.code}</span>
                    <span className="muted block text-sm">
                      {new Date(receipt.created_at).toLocaleDateString()} ·{" "}
                      {receipt.items.reduce((sum, item) => sum + item.quantity, 0)} units
                    </span>
                  </span>
                  <strong>{money(receipt.total_cents)}</strong>
                </label>
              ))
            )}
            {!loading && !unbatched.length && (
              <p className="muted p-6">All receipts have been assigned to a shipment.</p>
            )}
          </div>
        </div>

        <aside className="card h-fit p-6">
          <p className="eyebrow">Selected batch</p>
          <p className="mt-3 text-4xl font-bold">{selected.length}</p>
          <p className="muted mt-1">receipt{selected.length === 1 ? "" : "s"} selected</p>
          <button
            className="button button-primary mt-6 w-full"
            disabled={!selected.length || starting}
            onClick={start_shipment}
          >
            {starting ? <Spinner label="Starting shipment" /> : "Start shipment"}
          </button>
          <div className="mt-6 rounded-2xl bg-[#f5f7f2] p-4 text-sm">
            <p className="font-bold text-[var(--green)]">How the estimate works</p>
            <p className="muted mt-2">
              The start time is recorded now. Estimated arrival is calculated as two calendar
              months after that start time.
            </p>
          </div>
          {message && <p role="status" className="muted mt-4 text-sm">{message}</p>}
        </aside>
      </div>

      <div className="card mt-5 overflow-hidden">
        <div className="border-b border-[var(--line)] p-6">
          <h2 className="text-xl font-bold">Previous batches</h2>
          <p className="muted mt-1 text-sm">
            Select a batch to open its receipts, products, quantities, and totals.
          </p>
        </div>
        <div className="divide-y divide-[var(--line)]">
          {loading ? (
            <div className="p-8"><Spinner label="Loading batches" /></div>
          ) : (
            shipments.map((shipment) => {
              const assigned = batch_receipts(shipment._id);
              return (
                <button
                  key={shipment._id}
                  type="button"
                  className="flex min-h-20 w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-[#fbfdf9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--green)]"
                  onClick={() => setSelectedBatch({ shipment, receipts: assigned })}
                  aria-haspopup="dialog"
                >
                  <span>
                    <span className="block font-bold">
                      Batch started {new Date(shipment.started_at).toLocaleString()}
                    </span>
                    <span className="muted block text-sm">
                      {assigned.length} receipt{assigned.length === 1 ? "" : "s"} · estimated
                      arrival {new Date(shipment.estimated_arrival).toLocaleDateString()}
                    </span>
                    <span className="mt-2 inline-flex rounded-full bg-[#edf3e9] px-3 py-1 text-xs font-bold text-[var(--green)]">
                      {status_labels[shipment.delivery_status ?? "departing_china"]}
                    </span>
                  </span>
                  <span className="text-xl text-[var(--green)]" aria-hidden="true">→</span>
                </button>
              );
            })
          )}
          {!loading && !shipments.length && (
            <p className="muted p-6">Previous shipment batches will appear here.</p>
          )}
        </div>
      </div>

      {selected_batch && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#17231d]/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedBatch(null);
          }}
        >
          <div
            className="card max-h-[90dvh] w-full max-w-2xl overflow-y-auto p-6 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="shipment-details-title"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="eyebrow">Previous shipment batch</p>
                <h2 id="shipment-details-title" className="mt-2 text-2xl font-bold">
                  Shipment details
                </h2>
              </div>
              <button
                type="button"
                className="button button-soft !min-h-10 text-sm"
                onClick={() => setSelectedBatch(null)}
              >
                Close
              </button>
            </div>
            <div className="mt-6 grid gap-3 rounded-2xl bg-[#f5f7f2] p-4 text-sm sm:grid-cols-2">
              <p>
                <span className="muted block">Started</span>
                <strong>{new Date(selected_batch.shipment.started_at).toLocaleString()}</strong>
              </p>
              <p>
                <span className="muted block">Estimated arrival</span>
                <strong>
                  {new Date(selected_batch.shipment.estimated_arrival).toLocaleDateString()}
                </strong>
              </p>
            </div>
            <div className="mt-6 rounded-2xl border border-[var(--line)] p-4">
              <label className="field block" htmlFor="batch-delivery-status">
                <span>Delivery status</span>
                <select
                  id="batch-delivery-status"
                  className="input mt-2"
                  value={selected_batch.shipment.delivery_status ?? "departing_china"}
                  onChange={(event) => update_batch_status(event.target.value as DeliveryStatus)}
                  disabled={updating_status !== null}
                >
                  {batch_statuses.map((status) => (
                    <option key={status} value={status}>{batch_status_labels[status]}</option>
                  ))}
                </select>
              </label>
              <p className="muted mt-2 text-sm">
                This updates every receipt in the batch except receipts already marked delivered.
              </p>
              {updating_status && <div className="mt-3"><Spinner label="Updating shipment status" /></div>}
            </div>
            <h3 className="mt-7 text-lg font-bold">
              {selected_batch.receipts.length} receipt
              {selected_batch.receipts.length === 1 ? "" : "s"}
            </h3>
            <div className="mt-3 divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)]">
              {selected_batch.receipts.length ? (
                selected_batch.receipts.map((receipt) => (
                  <article key={receipt._id} className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="font-bold">{receipt.code}</h4>
                        <p className="muted mt-1 text-sm">
                          Created {new Date(receipt.created_at).toLocaleString()}
                        </p>
                        <span className="mt-2 inline-flex rounded-full bg-[#f5f7f2] px-3 py-1 text-xs font-bold text-[var(--green)]">
                          {status_labels[receipt.delivery_status ?? "pending"]}
                        </span>
                      </div>
                      <strong>{money(receipt.total_cents)}</strong>
                    </div>
                    <div className="mt-4 grid gap-2 text-sm">
                      {receipt.items.map((item, index) => (
                        <div
                          key={`${receipt._id}-${index}`}
                          className="flex flex-wrap justify-between gap-x-4 gap-y-1"
                        >
                          <span>{item.product_name}</span>
                          <span className="muted">{item.quantity} × {money(item.price_cents)}</span>
                        </div>
                      ))}
                    </div>
                    {receipt.delivery_status !== "delivered" && (
                      <button
                        type="button"
                        className="button button-soft mt-4 w-full text-sm"
                        onClick={() => mark_delivered(receipt.code)}
                        disabled={delivering_code !== null || updating_status !== null || !selected_batch_ready}
                        title={selected_batch_ready ? "Mark this receipt as delivered" : "Set the batch to Ready for delivery first"}
                      >
                        {delivering_code === receipt.code ? <Spinner label="Marking delivered" /> : selected_batch_ready ? "Mark delivered" : "Available when ready for delivery"}
                      </button>
                    )}
                  </article>
                ))
              ) : (
                <p className="muted p-5">No receipt details found for this batch.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
