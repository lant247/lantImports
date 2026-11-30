export function Spinner({ label = "Loading" }: { label?: string }) {
  return <span className="inline-flex items-center gap-2" role="status" aria-live="polite"><span className="spinner" aria-hidden="true" />{label}</span>;
}

export function LoadingCard({ label = "Loading" }: { label?: string }) {
  return <div className="card flex min-h-32 items-center justify-center p-8"><Spinner label={label} /></div>;
}
