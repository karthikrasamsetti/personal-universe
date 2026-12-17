export function PageSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card h-36 rounded-3xl" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="surface-card h-56 rounded-3xl" />
        <div className="surface-card h-56 rounded-3xl" />
        <div className="surface-card h-56 rounded-3xl" />
      </div>
    </div>
  );
}
