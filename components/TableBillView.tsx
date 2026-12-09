'use client';

import { ArrowLeft, CheckCircle2, Receipt } from 'lucide-react';
import { useState } from 'react';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/format';
import type { Order, Restaurant } from '@/types';
import { VegMark } from './VegMark';

interface TableBillViewProps {
  restaurant: Restaurant;
  tableCode: string;
  sessionId: string;
  orders: Order[];
  billRequested?: boolean;
  onBillRequested: () => void;
  onBackToMenu: () => void;
}

export function TableBillView({
  restaurant,
  tableCode,
  sessionId,
  orders,
  billRequested,
  onBillRequested,
  onBackToMenu,
}: TableBillViewProps) {
  const [isRequesting, setIsRequesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const billableOrders = orders.filter((o) => o.status !== 'BLOCKED');
  const subtotalPaise = billableOrders.reduce((s, o) => s + o.subtotalPaise, 0);
  const gstPaise = billableOrders.reduce((s, o) => s + o.gstPaise, 0);
  const grandTotalPaise = billableOrders.reduce((s, o) => s + o.totalPaise, 0);

  const handleRequestBill = async () => {
    setError(null);
    setIsRequesting(true);
    try {
      await apiClient.requestBill(sessionId);
      onBillRequested();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request bill.');
    } finally {
      setIsRequesting(false);
    }
  };

  return (
    <section
      aria-label="My table bill"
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
        <span className="font-mono text-[12px] text-[var(--text-muted)]">
          {tableCode.toUpperCase()}
        </span>
      </div>

      <div
        className="rounded-[16px] border bg-[var(--bg-card)] p-5"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div
          className="flex items-center justify-between border-b pb-4"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div>
            <h2 className="font-display text-[22px] font-semibold leading-[1.2] text-[var(--text-primary)]">
              Table bill
            </h2>
            <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
              {restaurant.name}
            </p>
          </div>
          <Receipt className="h-5 w-5 text-[var(--text-muted)]" strokeWidth={1.5} />
        </div>

        {billableOrders.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-[var(--text-secondary)]">
            No items billed to this table yet.
          </p>
        ) : (
          <>
            <div className="mt-4 space-y-4">
              {billableOrders.map((order) => (
                <div key={order.id} className="space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-[var(--text-muted)]">
                    <span className="font-mono">{order.orderNumber}</span>
                    <span>{order.status}</span>
                  </div>
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 text-[14px]"
                    >
                      <div className="flex min-w-0 items-start gap-2">
                        <VegMark type={item.dietaryType} className="mt-1" />
                        <div className="min-w-0">
                          <span className="font-mono text-[12px] text-[var(--text-muted)]">
                            {item.quantity}×
                          </span>{' '}
                          <span className="text-[var(--text-primary)]">
                            {item.name}
                          </span>
                          {item.variantName && (
                            <p className="text-[12px] text-[var(--text-muted)]">
                              {item.variantName}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="font-display shrink-0 text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                        {formatPaise(item.lineTotalPaise)}
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            <div
              className="mt-5 space-y-2 border-t pt-4 text-[14px]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Subtotal</span>
                <span className="font-display text-[15px] font-semibold tabular-nums">
                  {formatPaise(subtotalPaise)}
                </span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>GST ({restaurant.gstRatePercent}%)</span>
                <span className="font-display text-[15px] font-semibold tabular-nums">{formatPaise(gstPaise)}</span>
              </div>
              <div
                className="flex justify-between border-t pt-3 text-[16px] font-semibold text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <span>Total</span>
                <span className="font-display text-[18px] font-semibold tabular-nums">
                  {formatPaise(grandTotalPaise)}
                </span>
              </div>
            </div>

            {error && (
              <p role="alert" className="mt-3 text-[13px] text-[var(--negative)]">
                {error}
              </p>
            )}

            <div className="mt-5">
              {billRequested ? (
                <div
                  role="status"
                  className="flex h-12 items-center justify-center gap-2 rounded-[10px] border bg-[var(--bg-raised)] text-[14px] font-medium text-[var(--positive)]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  <span>Bill requested — staff is on the way</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isRequesting}
                  onClick={handleRequestBill}
                  className="flex h-12 w-full items-center justify-center rounded-[10px] bg-[var(--accent)] text-[15px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
                >
                  {isRequesting ? 'Requesting bill...' : 'Request bill'}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
