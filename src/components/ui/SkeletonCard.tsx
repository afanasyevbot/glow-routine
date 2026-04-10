export function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-card border border-glow-border bg-white p-3.5">
      <div className="mb-2 h-3 w-1/3 rounded bg-gray-200" />
      <div className="mb-1 h-5 w-2/3 rounded bg-gray-200" />
      <div className="h-3 w-1/4 rounded bg-gray-200" />
    </div>
  );
}
