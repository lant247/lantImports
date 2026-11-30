"use client";

import { useEffect, useState } from "react";

export function GlobalLoading() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const start = () => setActive(true);
    const finish = () => setActive(false);
    window.addEventListener("lant:request:start", start);
    window.addEventListener("lant:request:end", finish);
    return () => { window.removeEventListener("lant:request:start", start); window.removeEventListener("lant:request:end", finish); };
  }, []);
  if (!active) return null;
  return <div className="fixed left-0 right-0 top-0 z-[100] h-1 overflow-hidden bg-[#dfead3]" role="status" aria-label="Loading"><div className="loading-bar h-full w-1/3 bg-[var(--green)]" /></div>;
}
