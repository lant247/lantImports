"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Brand } from "@/components/brand";
import { Spinner } from "@/components/loading";
import { api_request } from "@/lib/api";

const links = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/sales", label: "New sale" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/receipts", label: "Receipts" },
  { href: "/admin/shipments", label: "Shipments" },
  { href: "/admin/track", label: "Track order" },
  { href: "/admin/reports", label: "Reports" },
];

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const router = useRouter();
  const pathname = usePathname();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    api_request("/api/admin/auth/me")
      .catch(() => router.replace("/login"))
      .finally(() => setChecking(false));
  }, [router]);

  async function logout() {
    await api_request("/api/admin/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  return (
    <div className="shell lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="border-b border-[var(--line)] bg-white px-5 py-5 lg:flex lg:min-h-dvh lg:flex-col lg:border-b-0 lg:border-r lg:px-4">
        <div className="flex items-center lg:block">
          <Brand />
        </div>
        <nav className="mt-5 flex gap-2 overflow-x-auto pb-1 lg:flex-1 lg:flex-col lg:gap-1" aria-label="Admin navigation">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${pathname === link.href ? "bg-[#edf3e9] text-[var(--green)]" : "muted hover:bg-[#f5f7f2] hover:text-[var(--ink)]"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <button onClick={logout} className="button button-soft mt-5 w-full text-sm lg:mt-6">
          Sign out
        </button>
      </aside>
      <main className="relative min-w-0">
        {checking && (
          <div className="fixed inset-0 z-40 grid place-items-center bg-[var(--paper)]/80 backdrop-blur-sm" role="status">
            <Spinner label="Checking access" />
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
