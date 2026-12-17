'use client';

import { BellRing, Check, Clock, Droplets, KeyRound, Lock, ShieldCheck } from 'lucide-react';
import type { Proof, TableLifecycleState } from '@/types';

interface TableStatusBannerProps {
  state: TableLifecycleState;
  proofs: Proof[];
  joinPin?: string;
  orderCount: number;
  waiterCalled: boolean;
  isCallingWaiter: boolean;
  waterRequested: boolean;
  isRequestingWater: boolean;
  onTrackOrder: () => void;
  onCallWaiter: () => void;
  onRequestWater: () => void;
}

export function TableStatusBanner({
  state,
  proofs,
  joinPin,
  orderCount,
  waiterCalled,
  isCallingWaiter,
  waterRequested,
  isRequestingWater,
  onTrackOrder,
  onCallWaiter,
  onRequestWater,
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

      <div className="flex flex-wrap items-center gap-2">
        {state === 'OPEN' && hasPresenceProof && (
          <span
            role="img"
            aria-label="Verified at table"
            title="Verified at table"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border bg-[var(--bg-card)] text-[var(--positive)]"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
          </span>
        )}

        {state === 'OPEN' && joinPin && (
          <span
            title="Share this 4-digit join code with others at your table"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border bg-[var(--bg-card)] px-2.5 text-[12px] font-medium text-[var(--text-primary)]"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <KeyRound
              className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
              strokeWidth={1.75}
            />
            <span className="text-[var(--text-secondary)]">Join code:</span>
            <strong className="font-mono text-[13px] font-bold tracking-wider">
              {joinPin}
            </strong>
          </span>
        )}

        <button
          type="button"
          onClick={onTrackOrder}
          className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border bg-[var(--bg-card)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors duration-150 hover:bg-[var(--bg-raised)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-3"
          style={{ borderColor: 'var(--hairline)' }}
        >
            <Clock
              className="h-3.5 w-3.5 shrink-0"
              style={{ color: '#3B82F6' }}
              strokeWidth={1.75}
            />
            <span>Track order</span>
            {orderCount > 0 && (
              <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-[#3B82F6] px-1 text-[11px] font-semibold tabular-nums text-white">
                {orderCount}
              </span>
            )}
          </button>

          <button
            type="button"
            disabled={isRequestingWater}
            onClick={onRequestWater}
            aria-live="polite"
            className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-3 ${
              waterRequested
                ? 'border-[var(--positive)] bg-[var(--bg-card)] text-[var(--positive)]'
                : 'bg-[var(--bg-card)] text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
            }`}
            style={waterRequested ? undefined : { borderColor: 'var(--hairline)' }}
          >
            {waterRequested ? (
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            ) : (
              <Droplets
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: '#06B6D4' }}
                strokeWidth={1.75}
              />
            )}
            <span>
              {isRequestingWater
                ? 'Requesting...'
                : waterRequested
                ? 'Water sent'
                : 'Request water'}
            </span>
          </button>

          <button
            type="button"
            disabled={isCallingWaiter}
            onClick={onCallWaiter}
            aria-live="polite"
            className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:px-3 ${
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
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: '#F59E0B' }}
                strokeWidth={1.75}
              />
            )}
            <span>
              {isCallingWaiter
                ? 'Calling...'
                : waiterCalled
                ? 'Notified'
                : 'Call waiter'}
            </span>
          </button>
      </div>
    </div>
  );
}
