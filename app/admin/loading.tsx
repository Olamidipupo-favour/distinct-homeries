export default function AdminLoading() {
 return (
  <div className="mx-auto max-w-6xl space-y-6 p-6" aria-busy="true" aria-live="polite">
   <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
   <div className="h-6 w-64 animate-pulse rounded-lg bg-muted" />
   <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
    {[0, 1, 2, 3].map((i) => (
     <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-card" />
    ))}
   </div>
   <div className="h-64 animate-pulse rounded-2xl border border-border bg-card" />
  </div>
 );
}
