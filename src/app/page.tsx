"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Brand } from "@/components/brand";
import { ArrowUpRight, PackageIcon, SearchIcon } from "@/components/icons";

export default function Home() {
  const router = useRouter(); const [code, setCode] = useState("");
  function submit(event: FormEvent) { event.preventDefault(); if (code.trim()) router.push(`/track/${encodeURIComponent(code.trim())}`); }
  return <main className="shell">
    <nav className="container flex items-center justify-between py-7"><Brand /><div className="flex items-center gap-5 text-sm font-bold"><Link className="muted hover:text-[var(--ink)]" href="#how-it-works">How it works</Link><Link className="button button-soft" href="/login">Admin sign in <ArrowUpRight /></Link></div></nav>
    <section className="container grid items-end gap-12 pb-20 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:pb-32 lg:pt-24">
      <div><p className="eyebrow">China → Ghana · Order tracking</p><h1 className="display mt-6">Your order is on its way.</h1><p className="muted mt-7 max-w-lg text-lg">A calm, clear view of your Lant Imports order from the moment it leaves China to the day it reaches Ghana.</p><form onSubmit={submit} className="card mt-9 flex max-w-xl items-center gap-3 p-2"><label className="sr-only" htmlFor="tracking-code">Receipt code</label><SearchIcon size={20} /><input id="tracking-code" value={code} onChange={(event) => setCode(event.target.value)} className="min-w-0 flex-1 bg-transparent px-1 py-3 outline-none" placeholder="Enter your receipt code" autoComplete="off" required /><button className="button button-primary" type="submit">Track order</button></form></div>
      <div className="relative min-h-[340px] overflow-hidden rounded-[32px] bg-[var(--green)] p-8 text-white shadow-2xl shadow-green-950/10"><div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-[var(--lime)] opacity-90" /><div className="absolute -bottom-24 -left-14 h-64 w-64 rounded-full border-[38px] border-[var(--orange)] opacity-80" /><div className="relative flex h-full flex-col justify-between"><div className="flex items-center justify-between"><span className="rounded-full bg-white/12 px-3 py-1 text-xs font-bold uppercase tracking-[.15em]">Live estimate</span><PackageIcon size={28} /></div><div><p className="text-6xl font-bold tracking-[-.08em]">02</p><p className="mt-2 max-w-[210px] text-white/70">months of estimated sea journey, made easy to follow.</p></div></div></div>
    </section>
    <section id="how-it-works" className="container border-t border-[var(--line)] py-16"><div className="grid gap-10 md:grid-cols-3"><div><p className="eyebrow">01</p><h2 className="mt-3 text-xl font-bold">Find your receipt</h2><p className="muted mt-2">Use the unique code shared with you after purchase.</p></div><div><p className="eyebrow">02</p><h2 className="mt-3 text-xl font-bold">See every detail</h2><p className="muted mt-2">Review your items, payment, and order timeline in one place.</p></div><div><p className="eyebrow">03</p><h2 className="mt-3 text-xl font-bold">Follow the journey</h2><p className="muted mt-2">When your shipment starts, its estimated progress appears here.</p></div></div></section>
    <footer className="container flex flex-col justify-between gap-3 border-t border-[var(--line)] py-8 text-sm muted sm:flex-row"><span>© 2026 Lant Imports</span><span>Estimated timelines are illustrative, not live vessel tracking.</span></footer>
  </main>;
}
