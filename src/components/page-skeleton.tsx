export function PulseSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card h-36 rounded-3xl sm:h-40" />
      <div className="flex gap-2.5 overflow-hidden">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="surface-card h-11 w-32 shrink-0 rounded-full"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="surface-card h-56 rounded-3xl" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="surface-card h-52 rounded-3xl" />
            <div className="surface-card h-52 rounded-3xl" />
            <div className="surface-card h-52 rounded-3xl" />
            <div className="surface-card h-52 rounded-3xl" />
          </div>
        </div>
        <div className="space-y-4 lg:col-span-4">
          <div className="surface-card h-44 rounded-3xl" />
          <div className="surface-card h-56 rounded-3xl" />
          <div className="surface-card h-44 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card h-32 rounded-3xl" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="surface-card h-9 w-24 shrink-0 rounded-full"
          />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="surface-card h-60 rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card h-60 rounded-3xl sm:h-72" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="surface-card h-32 rounded-3xl" />
          <div className="surface-card h-48 rounded-3xl" />
          <div className="surface-card h-48 rounded-3xl" />
        </div>
        <div className="space-y-4 lg:col-span-4">
          <div className="surface-card h-64 rounded-3xl" />
          <div className="surface-card h-52 rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

export function StreamSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card h-28 rounded-3xl" />
      <div className="surface-card h-44 rounded-3xl" />
      <div className="space-y-4">
        <div className="surface-card h-40 rounded-3xl" />
        <div className="surface-card h-40 rounded-3xl" />
      </div>
    </div>
  );
}

export function GraphSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="surface-card h-28 rounded-3xl" />
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="surface-card h-[280px] rounded-3xl sm:h-[440px] lg:col-span-8" />
        <div className="surface-card h-64 rounded-3xl lg:col-span-4" />
      </div>
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="flex h-[calc(100dvh-11rem)] flex-col gap-4 animate-pulse md:h-[calc(100dvh-4.5rem)]">
      <div className="surface-card h-20 rounded-3xl" />
      <div className="surface-card flex-1 rounded-3xl" />
      <div className="surface-card h-16 rounded-2xl" />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="w-full max-w-2xl space-y-6 animate-pulse">
      <div className="surface-card h-28 rounded-3xl" />
      <div className="surface-card h-64 rounded-3xl" />
      <div className="surface-card h-48 rounded-3xl" />
      <div className="surface-card h-48 rounded-3xl" />
    </div>
  );
}

export function WorkspaceShellSkeleton() {
  return (
    <div className="dot-canvas min-h-[100dvh] bg-[var(--bg-canvas)] pb-28 md:pb-12">
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="h-8 w-40 animate-pulse rounded-full bg-white/10" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-20 animate-pulse rounded-full bg-white/10" />
            <div className="h-8 w-8 animate-pulse rounded-full bg-white/10" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <PulseSkeleton />
      </main>
      <nav className="fixed bottom-3 left-3 right-3 z-40 h-14 animate-pulse rounded-2xl border border-white/10 bg-zinc-900/90 md:hidden" />
    </div>
  );
}

export function PageSkeleton() {
  return <CardGridSkeleton />;
}
