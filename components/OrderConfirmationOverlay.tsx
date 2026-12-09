'use client';

import { useEffect } from 'react';
import { formatPaise } from '@/lib/format';
import type { Order } from '@/types';

interface OrderConfirmationOverlayProps {
  order: Order | null;
  onContinue: () => void;
}

export function OrderConfirmationOverlay({
  order,
  onContinue,
}: OrderConfirmationOverlayProps) {
  useEffect(() => {
    if (!order) return;
    const timer = setTimeout(onContinue, 1800);
    return () => clearTimeout(timer);
  }, [order, onContinue]);

  if (!order) return null;

  const isFlagged = order.status === 'FLAGGED';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-confirm-title"
      className="animate-backdrop-fade fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
    >
      <div
        className="animate-confirm-pop w-full max-w-[360px] rounded-[20px] border bg-[var(--bg-card)] p-6 text-center"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-float)',
        }}
      >
        <div
          className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
          style={{
            backgroundColor: isFlagged
              ? 'rgba(234, 179, 8, 0.14)'
              : 'rgba(34, 197, 94, 0.14)',
          }}
        >
          <svg
            viewBox="0 0 28 28"
            fill="none"
            className="h-8 w-8"
            style={{ color: isFlagged ? 'var(--warning)' : 'var(--positive)' }}
          >
            <path
              d="M6.5 14.5L11.5 19.5L21.5 9.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-check-draw"
            />
          </svg>
        </div>

        <h2
          id="order-confirm-title"
          className="font-display mt-4 text-[22px] font-semibold leading-[1.2] text-[var(--text-primary)]"
        >
          {isFlagged ? 'Order received' : 'Order sent to kitchen'}
        </h2>

        <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
          {isFlagged
            ? 'Waiting for staff confirmation at your table'
            : 'Preparing your dishes fresh'}
        </p>

        <div
          className="mt-4 flex items-center justify-center gap-2 rounded-[10px] border bg-[var(--bg-page)] px-3 py-2 text-[14px]"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <span className="font-medium text-[var(--text-secondary)]">
            Order {order.orderNumber}
          </span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="font-display text-[16px] font-semibold tabular-nums text-[var(--text-primary)]">
            {formatPaise(order.totalPaise)}
          </span>
        </div>

        <button
          type="button"
          onClick={onContinue}
          className="mt-5 flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--accent)] text-[14px] font-semibold text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
        >
          Track order
        </button>
      </div>
    </div>
  );
}
