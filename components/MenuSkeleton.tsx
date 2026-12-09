export function MenuSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading menu"
      className="mx-auto max-w-5xl space-y-4 px-4 py-4 sm:px-6"
    >
      {/* Header skeleton */}
      <div className="flex h-14 items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-[10px] bg-[var(--bg-raised)]" />
          <div className="space-y-1.5">
            <div className="h-4 w-36 rounded-[4px] bg-[var(--bg-raised)]" />
            <div className="h-3 w-24 rounded-[4px] bg-[var(--bg-raised)]" />
          </div>
        </div>
        <div className="h-10 w-10 rounded-[10px] bg-[var(--bg-raised)]" />
      </div>

      {/* Filter pills skeleton */}
      <div className="flex gap-2">
        <div className="h-11 w-20 rounded-[10px] bg-[var(--bg-raised)]" />
        <div className="h-11 w-24 rounded-[10px] bg-[var(--bg-raised)]" />
        <div className="h-11 w-28 rounded-[10px] bg-[var(--bg-raised)]" />
      </div>

      {/* Dish cards skeleton */}
      <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-2">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="flex gap-3 rounded-[16px] border bg-[var(--bg-card)] p-3"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <div className="flex-1 space-y-2 py-1">
              <div className="h-4 w-4 rounded-[3px] bg-[var(--bg-raised)]" />
              <div className="h-4 w-3/4 rounded-[4px] bg-[var(--bg-raised)]" />
              <div className="h-3.5 w-16 rounded-[4px] bg-[var(--bg-raised)]" />
              <div className="h-3 w-full rounded-[4px] bg-[var(--bg-raised)]" />
            </div>
            <div className="h-[104px] w-[112px] shrink-0 rounded-[10px] bg-[var(--bg-raised)]" />
          </div>
        ))}
      </div>
    </div>
  );
}
