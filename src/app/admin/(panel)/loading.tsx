/** Shown instantly while an admin screen loads its live data. */
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="animate-pulse space-y-6">
      <div className="h-10 w-64 rounded-lg bg-sand" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-paper ring-1 ring-ink/10" />
        ))}
      </div>
      <div className="h-64 rounded-2xl bg-paper ring-1 ring-ink/10" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
