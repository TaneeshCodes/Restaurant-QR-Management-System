import { AlertCircle, RotateCcw, SearchX } from 'lucide-react';

interface EmptyFilterStateProps {
  onResetFilters: () => void;
}

export function EmptyFilterState({ onResetFilters }: EmptyFilterStateProps) {
  return (
    <div className="mx-4 my-10 flex flex-col items-center rounded-[16px] border bg-[var(--bg-card)] px-6 py-10 text-center"
      style={{ borderColor: 'var(--hairline)' }}
    >
      <SearchX className="h-6 w-6 text-[var(--text-muted)]" strokeWidth={1.5} />
      <p className="mt-3 text-[15px] font-medium text-[var(--text-primary)]">
        No matching dishes
      </p>
      <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
        Try clearing your search or dietary filters.
      </p>
      <button
        type="button"
        onClick={onResetFilters}
        className="mt-4 inline-flex h-11 items-center gap-2 rounded-[10px] border bg-[var(--bg-raised)] px-4 text-[13px] font-medium text-[var(--text-primary)]"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
        Reset filters
      </button>
    </div>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="mx-auto my-12 max-w-[440px] px-4">
      <div
        role="alert"
        className="flex flex-col items-center rounded-[16px] border bg-[var(--bg-card)] px-6 py-10 text-center"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <AlertCircle className="h-6 w-6 text-[var(--negative)]" strokeWidth={1.5} />
        <p className="mt-3 text-[15px] font-medium text-[var(--text-primary)]">
          Could not load the menu
        </p>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">{message}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 text-[14px] font-medium text-[var(--accent-fg)]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
          Try again
        </button>
      </div>
    </div>
  );
}
