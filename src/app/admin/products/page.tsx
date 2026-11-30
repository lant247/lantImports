"use client";
/* eslint-disable react-hooks/set-state-in-effect */

import { FormEvent, useEffect, useState } from "react";
import { Spinner } from "@/components/loading";
import { api_request } from "@/lib/api";

type Product = { _id: string; name: string; cost_cents: number };
const money = (cents: number) => `GH₵ ${(cents / 100).toFixed(2)}`;

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting_id, setDeletingId] = useState<string | null>(null);

  async function load() {
    setProducts(await api_request<Product[]>("/api/admin/products"));
  }

  useEffect(() => {
    load()
      .catch((error: Error) => setMessage(error.message))
      .finally(() => setLoading(false));
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await api_request("/api/admin/products", {
        method: "POST",
        body: JSON.stringify({ name, cost_cents: Math.round(Number(cost) * 100) }),
      });
      setName("");
      setCost("");
      setMessage("Product added.");
      await load();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not add product");
    } finally {
      setSaving(false);
    }
  }

  async function remove(product: Product) {
    if (!window.confirm(`Remove ${product.name} from the catalogue?`)) return;
    setDeletingId(product._id);
    setMessage("");
    try {
      await api_request(`/api/admin/products/${product._id}`, { method: "DELETE" });
      setProducts((current) => current.filter((item) => item._id !== product._id));
      setMessage(`${product.name} removed from the catalogue.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not remove product");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="container max-w-6xl py-8 lg:py-12">
      <p className="eyebrow">Catalog</p>
      <h1 className="mt-2 text-4xl font-bold tracking-tight">Products</h1>
      <div className="mt-9 grid gap-5 lg:grid-cols-[360px_1fr]">
        <form onSubmit={submit} className="card h-fit p-6">
          <h2 className="text-xl font-bold">Add product</h2>
          <div className="mt-5 grid gap-4">
            <div className="field">
              <label htmlFor="product-name">Product name</label>
              <input id="product-name" className="input" value={name} onChange={(event) => setName(event.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="product-cost">Cost in GH₵</label>
              <input id="product-cost" className="input" type="number" min="0" step="0.01" value={cost} onChange={(event) => setCost(event.target.value)} required />
            </div>
            <button className="button button-primary mt-2" disabled={saving}>
              {saving ? <Spinner label="Adding product" /> : "Add product"}
            </button>
          </div>
        </form>

        <div className="card overflow-hidden">
          <div className="border-b border-[var(--line)] p-6">
            <h2 className="text-xl font-bold">Your catalog</h2>
            <p className="muted mt-1 text-sm">{products.length} saved products</p>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {loading ? (
              <div className="p-8"><Spinner label="Loading products" /></div>
            ) : products.map((product) => (
              <div key={product._id} className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
                <span className="min-w-0 flex-1 break-words font-semibold">{product.name}</span>
                <div className="flex items-center gap-4">
                  <span className="font-bold">{money(product.cost_cents)}</span>
                  <button
                    type="button"
                    className="button button-soft !min-h-10 !px-4 text-sm text-[#9c4a21]"
                    onClick={() => remove(product)}
                    disabled={deleting_id !== null}
                  >
                    {deleting_id === product._id ? <Spinner label="Removing" /> : "Remove"}
                  </button>
                </div>
              </div>
            ))}
            {!loading && !products.length && <p className="muted p-6">No products in the catalogue yet.</p>}
          </div>
        </div>
      </div>
      {message && <p role="status" className="muted mt-4 text-sm">{message}</p>}
    </section>
  );
}
