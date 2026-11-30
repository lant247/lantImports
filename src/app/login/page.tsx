"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { EyeIcon, EyeOffIcon } from "@/components/icons";
import { api_request } from "@/lib/api";
import { Spinner } from "@/components/loading";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show_password, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api_request("/api/admin/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.push("/admin");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to sign in");
    } finally {
      setLoading(false);
    }
  }
  return (
    <main className="shell grid min-h-dvh place-items-center px-4 py-8">
      <div className="w-full max-w-[440px]">
        <Brand />
        <div className="card mt-8 p-7 sm:p-9">
          <p className="eyebrow">Operations access</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            Welcome back.
          </h1>
          <p className="muted mt-2">
            Sign in to manage sales, products, and shipments.
          </p>
          <form onSubmit={submit} className="mt-8 grid gap-5">
            <div className="field">
              <label htmlFor="email">Email address</label>
              <input
                className="input"
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <div className="relative">
                <input
                  className="input pr-12"
                  id="password"
                  type={show_password ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="absolute right-1 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-xl text-[var(--muted)] hover:bg-[#edf3e9] hover:text-[var(--green)]"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={show_password ? "Hide password" : "Show password"}
                  aria-pressed={show_password}
                >
                  {show_password ? <EyeOffIcon /> : <EyeIcon />}
                </button>
              </div>
            </div>
            {error && (
              <p
                role="alert"
                className="rounded-xl bg-[#fff0e8] px-4 py-3 text-sm text-[#9c4a21]"
              >
                {error}
              </p>
            )}
            <button
              className="button button-primary mt-2 w-full"
              disabled={loading}
            >
              {loading ? <Spinner label="Signing in" /> : "Sign in"}
            </button>
          </form>
        </div>
        <Link
          className="muted mt-6 block text-center text-sm hover:text-[var(--ink)]"
          href="/"
        >
          Return to order tracking
        </Link>
      </div>
    </main>
  );
}
