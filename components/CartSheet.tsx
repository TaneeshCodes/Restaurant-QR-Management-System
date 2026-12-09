'use client';

import { Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import Image from 'next/image';
import { estimateGstPaise, formatPaise } from '@/lib/format';
import type { CartItem, MenuItem, TableLifecycleState } from '@/types';
import { VegMark } from './VegMark';

interface CartSheetProps {
  open: boolean;
  items: CartItem[];
  menuItems: MenuItem[];
  gstRatePercent: number;
  tableState: TableLifecycleState;
  isSubmitting: boolean;
  submitError: string | null;
  onClose: () => void;
  onUpdateQuantity: (cartKey: string, delta: number) => void;
  onRemoveItem: (cartKey: string) => void;
  onEditItem: (item: CartItem) => void;
  onAddSuggestion: (item: MenuItem) => void;
  onPlaceOrder: () => void;
}

export function CartSheet({
  open,
  items,
  menuItems,
  gstRatePercent,
  tableState,
  isSubmitting,
  submitError,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onEditItem,
  onAddSuggestion,
  onPlaceOrder,
}: CartSheetProps) {
  if (!open) return null;

  const subtotalPaise = items.reduce(
    (sum, item) => sum + item.unitPricePaise * item.quantity,
    0
  );
  const gstPaise = estimateGstPaise(subtotalPaise, gstRatePercent);
  const totalPaise = subtotalPaise + gstPaise;
  const isClosed = tableState === 'CLOSED';

  const cartItemIds = new Set(items.map((i) => i.menuItemId));
  const pairingContextItem = items
    .map((ci) => menuItems.find((m) => m.id === ci.menuItemId))
    .find((m) => m?.suggestedPairIds && m.suggestedPairIds.length > 0);

  const suggestedPairings: MenuItem[] = [];
  const seenPairIds = new Set<string>();
  for (const ci of items) {
    const source = menuItems.find((m) => m.id === ci.menuItemId);
    for (const pairId of source?.suggestedPairIds ?? []) {
      if (cartItemIds.has(pairId) || seenPairIds.has(pairId)) continue;
      const candidate = menuItems.find((m) => m.id === pairId && !m.isSoldOut);
      if (candidate) {
        seenPairIds.add(pairId);
        suggestedPairings.push(candidate);
      }
      if (suggestedPairings.length >= 2) break;
    }
    if (suggestedPairings.length >= 2) break;
  }

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-sheet-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-rise flex max-h-[88vh] w-full max-w-[520px] flex-col rounded-t-[20px] border-t bg-[var(--bg-card)] sm:max-h-[85vh] sm:rounded-[20px] sm:border"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-float)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div>
            <h2
              id="cart-sheet-title"
              className="font-display text-[20px] font-semibold leading-[1.2] text-[var(--text-primary)]"
            >
              Your order
            </h2>
            <p className="text-[12px] text-[var(--text-muted)]">
              {(() => {
                const count = items.reduce((sum, i) => sum + i.quantity, 0);
                return `${count} ${count === 1 ? 'item' : 'items'} selected`;
              })()}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-[var(--text-secondary)]">
              Your cart is empty. Add dishes from the menu to begin.
            </p>
          ) : (
            items.map((item) => (
              <div
                key={item.cartKey}
                className="rounded-[12px] border bg-[var(--bg-page)] p-3.5"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <div
                      className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] border bg-[var(--bg-raised)]"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <VegMark type={item.dietaryType} />
                        <span className="font-display truncate text-[16px] font-medium leading-[1.3] text-[var(--text-primary)]">
                          {item.name}
                        </span>
                      </div>
                      {(item.variantName || item.addOnNames.length > 0) && (
                        <p className="mt-1 text-[12px] leading-4 text-[var(--text-secondary)]">
                          {[item.variantName, ...item.addOnNames]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                      {item.specialInstructions && (
                        <p className="mt-1 text-[12px] text-[var(--text-muted)]">
                          Note: {item.specialInstructions}
                        </p>
                      )}
                    </div>
                  </div>

                  <span className="font-display shrink-0 text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                    {formatPaise(item.unitPricePaise * item.quantity)}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onEditItem(item)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border bg-[var(--bg-card)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.cartKey)}
                      aria-label={`Remove ${item.name}`}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--negative)]"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>

                  <div
                    className="flex h-9 items-center rounded-[8px] border bg-[var(--bg-card)] px-1"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.cartKey, -1)}
                      aria-label={`Decrease ${item.name} quantity`}
                      className="inline-flex h-8 w-8 items-center justify-center text-[var(--accent)]"
                    >
                      <Minus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                    <span className="w-6 text-center font-mono text-[13px] font-medium tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQuantity(item.cartKey, 1)}
                      aria-label={`Increase ${item.name} quantity`}
                      className="inline-flex h-8 w-8 items-center justify-center text-[var(--accent)]"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          {suggestedPairings.length > 0 && (
            <div className="pt-1">
              <p className="mb-2 text-[13px] font-medium text-[var(--text-secondary)]">
                {pairingContextItem
                  ? `Pair ${pairingContextItem.name} with`
                  : 'Pairs well with your order'}
              </p>
              <div className="space-y-2">
                {suggestedPairings.map((pair) => (
                  <div
                    key={pair.id}
                    className="flex items-center justify-between gap-3 rounded-[12px] border bg-[var(--bg-page)] p-2.5"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] border bg-[var(--bg-raised)]"
                        style={{ borderColor: 'var(--hairline)' }}
                      >
                        <Image
                          src={pair.imageUrl}
                          alt={pair.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <VegMark type={pair.dietaryType} />
                          <span className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                            {pair.name}
                          </span>
                        </div>
                        <span className="font-display mt-0.5 block text-[15px] font-semibold text-[var(--text-secondary)] tabular-nums">
                          {formatPaise(pair.pricePaise)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddSuggestion(pair)}
                      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[8px] border bg-[var(--bg-card)] px-3 text-[13px] font-medium text-[var(--accent)] transition-colors duration-150 hover:bg-[var(--bg-raised)] active:scale-[0.98]"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                      Add
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {items.length > 0 && (
            <div
              className="space-y-2 rounded-[12px] border bg-[var(--bg-page)] p-3.5 text-[14px]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Subtotal</span>
                <span className="font-display text-[15px] font-semibold tabular-nums">{formatPaise(subtotalPaise)}</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Estimated GST ({gstRatePercent}%)</span>
                <span className="font-display text-[15px] font-semibold tabular-nums">{formatPaise(gstPaise)}</span>
              </div>
              <div
                className="flex justify-between border-t pt-2 text-[15px] font-semibold text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <span>Estimated total</span>
                <span className="font-display text-[16px] font-semibold tabular-nums">{formatPaise(totalPaise)}</span>
              </div>
            </div>
          )}

          {submitError && (
            <p role="alert" className="text-[13px] font-medium text-[var(--negative)]">
              {submitError}
            </p>
          )}
        </div>

        {items.length > 0 && (
          <div
            className="border-t bg-[var(--bg-card)] px-5 py-4"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <button
              type="button"
              disabled={isClosed || isSubmitting}
              onClick={onPlaceOrder}
              className={`flex h-12 w-full items-center justify-center gap-1.5 rounded-[10px] px-4 text-[15px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isClosed
                  ? 'cursor-not-allowed border bg-[var(--bg-raised)] text-[var(--text-muted)]'
                  : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] active:scale-[0.99]'
              }`}
              style={isClosed ? { borderColor: 'var(--hairline)' } : undefined}
            >
              {isClosed ? (
                'Ask staff to start your table'
              ) : isSubmitting ? (
                'Sending order to kitchen...'
              ) : (
                <>
                  <span>Place order ·</span>
                  <span className="font-display text-[16px] font-semibold tabular-nums">
                    {formatPaise(totalPaise)}
                  </span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
