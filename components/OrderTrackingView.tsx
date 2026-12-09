'use client';

import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  Clock,
  Receipt,
} from 'lucide-react';
import { formatPaise } from '@/lib/format';
import type { Order, OrderStatus } from '@/types';
import { VegMark } from './VegMark';

interface OrderTrackingViewProps {
  orders: Order[];
  onBackToMenu: () => void;
  onViewBill: () => void;
}

const TIMELINE_STEPS: { status: OrderStatus; label: string; detail: string }[] = [
  { status: 'PLACED', label: 'Placed', detail: 'Order received from your table' },
  { status: 'VERIFIED', label: 'Verified', detail: 'Table presence confirmed' },
  { status: 'ACCEPTED', label: 'Accepted', detail: 'Kitchen ticket printed' },
  { status: 'PREPARING', label: 'Preparing', detail: 'Being cooked fresh' },
  { status: 'SERVED', label: 'Served', detail: 'Delivered to your table' },
];

const STATUS_INDEX: Record<OrderStatus, number> = {
  PLACED: 0,
  VERIFIED: 1,
  ACCEPTED: 2,
  PREPARING: 3,
  SERVED: 4,
  FLAGGED: -1,
  BLOCKED: -2,
};

export function OrderTrackingView({
  orders,
  onBackToMenu,
  onViewBill,
}: OrderTrackingViewProps) {
  if (orders.length === 0) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-10 text-center sm:px-6">
        <p className="text-[15px] font-medium text-[var(--text-primary)]">
          No orders placed yet
        </p>
        <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
          Items you order from the menu will appear here with live kitchen status.
        </p>
        <button
          type="button"
          onClick={onBackToMenu}
          className="mt-5 inline-flex h-11 items-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 text-[14px] font-medium text-[var(--accent-fg)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Browse menu
        </button>
      </section>
    );
  }

  return (
    <section
      aria-label="Order tracking"
      className="animate-fade-rise mx-auto max-w-3xl space-y-4 px-4 pb-24 pt-4 sm:px-6"
    >
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] px-2 text-[14px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back to menu
        </button>

        <button
          type="button"
          onClick={onViewBill}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] border bg-[var(--bg-card)] px-3.5 text-[13px] font-medium text-[var(--text-primary)]"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <Receipt className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.5} />
          Table bill
        </button>
      </div>

      {orders.map((order) => {
        const currentIdx = STATUS_INDEX[order.status];
        const isFlagged = order.status === 'FLAGGED';
        const isBlocked = order.status === 'BLOCKED';
        const placedTime = new Date(order.placedAtIso).toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        });

        return (
          <article
            key={order.id}
            className="rounded-[16px] border bg-[var(--bg-card)] p-4"
            style={{
              borderColor: 'var(--hairline)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div
              className="flex items-center justify-between border-b pb-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <div>
                <span className="font-mono text-[13px] font-medium text-[var(--text-primary)]">
                  Order {order.orderNumber}
                </span>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  Placed at {placedTime}
                </p>
              </div>
              <span className="font-display text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                {formatPaise(order.totalPaise)}
              </span>
            </div>

            {/* Special states: FLAGGED or BLOCKED */}
            {isFlagged && (
              <div
                role="status"
                className="mt-4 flex items-start gap-3 rounded-[12px] border bg-[var(--bg-raised)] p-3.5"
                style={{ borderColor: 'var(--warning)' }}
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="text-[14px] font-medium text-[var(--text-primary)]">
                    Waiting for staff confirmation
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                    {order.statusNote ??
                      'A server will confirm your order at the table shortly.'}
                  </p>
                </div>
              </div>
            )}

            {isBlocked && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 rounded-[12px] border bg-[var(--bg-raised)] p-3.5"
                style={{ borderColor: 'var(--negative)' }}
              >
                <Ban
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--negative)]"
                  strokeWidth={1.5}
                />
                <div>
                  <p className="text-[14px] font-medium text-[var(--text-primary)]">
                    Order could not be processed
                  </p>
                  <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                    {order.statusNote ??
                      'Please check with your server to place this order.'}
                  </p>
                </div>
              </div>
            )}

            {/* Standard 5-stage progress timeline */}
            {!isFlagged && !isBlocked && (
              <ol className="mt-4 space-y-3" aria-label="Order progress">
                {TIMELINE_STEPS.map((step, idx) => {
                  const completed = idx < currentIdx || order.status === 'SERVED';
                  const active = idx === currentIdx && order.status !== 'SERVED';
                  return (
                    <li key={step.status} className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[12px] transition-colors duration-200 ${
                          completed
                            ? 'border-[var(--positive)] bg-[var(--positive)] text-white'
                            : active
                            ? 'animate-live-dot border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--hairline)] bg-[var(--bg-raised)] text-[var(--text-muted)]'
                        }`}
                      >
                        {completed ? (
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        ) : active ? (
                          <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[14px] leading-5 ${
                            completed || active
                              ? 'font-medium text-[var(--text-primary)]'
                              : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {step.label}
                        </p>
                        {active && (
                          <p className="text-[12px] text-[var(--text-secondary)]">
                            {step.detail}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {/* Line items */}
            <div
              className="mt-4 space-y-2 border-t pt-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-2 text-[13px]"
                >
                  <div className="flex min-w-0 items-start gap-2">
                    <VegMark type={item.dietaryType} className="mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-mono text-[12px] text-[var(--text-muted)]">
                        {item.quantity}×
                      </span>{' '}
                      <span className="text-[var(--text-primary)]">{item.name}</span>
                      {item.variantName && (
                        <span className="text-[var(--text-muted)]">
                          {' '}
                          ({item.variantName})
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-[var(--text-secondary)] tabular-nums">
                    {formatPaise(item.lineTotalPaise)}
                  </span>
                </div>
              ))}
            </div>
          </article>
        );
      })}
    </section>
  );
}
