'use client';

import { BellRing, Check, Clock, Lock, ShieldCheck } from 'lucide-react';
import type { Proof, TableLifecycleState } from '@/types';

interface TableStatusBannerProps {
  state: TableLifecycleState;
  proofs: Proof[];
  orderCount: number;
  waiterCalled: boolean;
  isCallingWaiter: boolean;
  onTrackOrder: () => void;
  onCallWaiter: () => void;
}

export function TableStatusBanner({
  state,
  proofs,
  orderCount,
  waiterCalled,
  isCallingWaiter,
  onTrackOrder,
  onCallWaiter,
}: TableStatusBannerProps) {
  const hasPresenceProof = proofs.length > 0;

  return (
    <div className="mx-4 mt-3 space-y-2.5 sm:mx-6">
      {state === 'CLOSED' && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-[12px] border bg-[var(--bg-raised)] px-4 py-3"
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
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {state === 'OPEN' && hasPresenceProof && (
            <div
              className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border bg-[var(--bg-card)] px-2.5 text-[12px] leading-4 text-[var(--text-secondary)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <ShieldCheck
                className="h-3.5 w-3.5 shrink-0 text-[var(--positive)]"
                strokeWidth={1.75}
              />
              <span>Verified at table</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onTrackOrder}
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border bg-[var(--bg-card)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.75} />
            <span>Track order</span>
            {orderCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent)] px-1 text-[11px] font-semibold tabular-nums text-[var(--accent-fg)]">
                {orderCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={isCallingWaiter}
            onClick={onCallWaiter}
            aria-live="polite"
            className={`inline-flex h-9 items-center gap-1.5 rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              waiterCalled
                ? 'border-[var(--positive)] bg-[var(--bg-card)] text-[var(--positive)]'
                : 'bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
            }`}
            style={waiterCalled ? undefined : { borderColor: 'var(--hairline)' }}
          >
            {waiterCalled ? (
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            ) : (
              <BellRing
                className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
                strokeWidth={1.75}
              />
            )}
            <span>
              {isCallingWaiter
                ? 'Calling...'
                : waiterCalled
                ? 'Waiter notified'
                : 'Call waiter'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
