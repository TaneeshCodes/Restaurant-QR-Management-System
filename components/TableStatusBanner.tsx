import { Lock, ShieldCheck } from 'lucide-react';
import type { Proof, TableLifecycleState } from '@/types';

interface TableStatusBannerProps {
  state: TableLifecycleState;
  proofs: Proof[];
}

export function TableStatusBanner({ state, proofs }: TableStatusBannerProps) {
  const hasPresenceProof = proofs.length > 0;

  if (state === 'CLOSED') {
    return (
      <div
        role="status"
        className="mx-4 mt-3 flex items-start gap-3 rounded-[12px] border bg-[var(--bg-raised)] px-4 py-3 sm:mx-6"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <Lock
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]"
          strokeWidth={1.5}
        />
        <p className="text-[13px] leading-5 text-[var(--text-secondary)]">
          Browse the menu. Ask staff to start your table to order.
        </p>
      </div>
    );
  }

  if (!hasPresenceProof) return null;

  return (
    <div className="mx-4 mt-3 flex items-center justify-between gap-2 sm:mx-6">
      <div
        className="inline-flex items-center gap-1.5 rounded-[6px] border bg-[var(--bg-card)] px-2.5 py-1 text-[12px] leading-4 text-[var(--text-secondary)]"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <ShieldCheck
          className="h-3.5 w-3.5 shrink-0 text-[var(--positive)]"
          strokeWidth={1.5}
        />
        <span>Verified at table</span>
      </div>
    </div>
  );
}
