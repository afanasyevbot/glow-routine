export function SkeletonCard() {
  return (
    <div className="rounded-card border border-glow-border/70 bg-white shadow-soft p-3.5">
      <div className="skeleton-shimmer mb-2 h-3 w-1/3 rounded" />
      <div className="skeleton-shimmer mb-1 h-5 w-2/3 rounded" />
      <div className="skeleton-shimmer h-3 w-1/4 rounded" />
    </div>
  );
}
