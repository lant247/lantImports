"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpRight, PackageIcon } from "@/components/icons";
import { api_request } from "@/lib/api";

type Reports = { kpis: { total_receipts: number; total_units_sold: number; total_sales_cents: number } };

const money = (cents: number) => `GH₵ ${(cents / 100).toFixed(2)}`;

function get_greeting(hour: number): string {
  if (hour < 12) return "Good morning.";
  if (hour < 18) return "Good afternoon.";
  return "Good evening.";
}

export default function AdminHome() {
  const [reports, setReports] = useState<Reports | null>(null);
  const [error, setError] = useState("");
  const [greeting, setGreeting] = useState("Welcome back.");

  useEffect(() => {
    const greeting_timer = window.setTimeout(() => {
      setGreeting(get_greeting(new Date().getHours()));
    }, 0);
    api_request<Reports>("/api/admin/reports")
      .then(setReports)
      .catch((reason: Error) => setError(reason.message));
    return () => window.clearTimeout(greeting_timer);
  }, []);

  const metrics = [
    ["Total receipts", reports?.kpis.total_receipts ?? "—", "All saved sales"],
    ["Units sold", reports?.kpis.total_units_sold ?? "—", "Across every receipt"],
    ["Sales value", reports ? money(reports.kpis.total_sales_cents) : "—", "Recorded in Ghana cedis"],
  ];

  return (
    <section className="container max-w-6xl py-8 lg:py-12">
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div>
          <p className="eyebrow">Operations overview</p>
          <h1 className="mt-2 text-4xl font-bold tracking-tight sm:text-5xl">{greeting}</h1>
          <p className="muted mt-2">Keep today&apos;s orders moving with a clear view of the work.</p>
        </div>
        <Link className="button button-primary w-full sm:w-auto" href="/admin/sales">
          Start a sale <ArrowUpRight />
        </Link>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl bg-[#fff0e8] px-4 py-3 text-sm text-[#9c4a21]">{error}</p>}

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {metrics.map(([label, value, caption]) => (
          <div className="card p-5" key={label}>
            <p className="muted text-sm">{label}</p>
            <p className="mt-3 text-3xl font-bold">{value}</p>
            <p className="muted mt-1 text-sm">{caption}</p>
          </div>
        ))}
      </div>

      <div className="card mt-6 p-6 sm:p-7">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="eyebrow">Your workspace</p>
            <h2 className="mt-2 text-2xl font-bold">What needs attention?</h2>
          </div>
          <PackageIcon size={28} />
        </div>
        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/products" className="rounded-2xl border border-[var(--line)] p-4 transition hover:border-[#a9c28f] hover:bg-[#fbfdf9]">
            <p className="font-bold">Keep products current</p>
            <p className="muted mt-1 text-sm">Update your catalog before the next sale.</p>
          </Link>
          <Link href="/admin/shipments" className="rounded-2xl border border-[var(--line)] p-4 transition hover:border-[#a9c28f] hover:bg-[#fbfdf9]">
            <p className="font-bold">Batch a shipment</p>
            <p className="muted mt-1 text-sm">Assign a month&apos;s unshipped receipts.</p>
          </Link>
          <Link href="/admin/reports" className="rounded-2xl border border-[var(--line)] p-4 transition hover:border-[#a9c28f] hover:bg-[#fbfdf9]">
            <p className="font-bold">Review performance</p>
            <p className="muted mt-1 text-sm">See product sales and revenue trends.</p>
          </Link>
        </div>
      </div>
    </section>
  );
}
