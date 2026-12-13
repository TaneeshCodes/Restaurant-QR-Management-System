'use client';

import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatPaise } from '@/lib/format';
import type { KitchenOrderView } from '@/lib/server/store';

export type SalesDateFilter =
  | { mode: 'all' }
  | { mode: 'today' }
  | { mode: '7d' }
  | { mode: 'month'; year: number; month: number }
  | { mode: 'day'; dateKey: string };

interface SalesCalendarProps {
  orders: KitchenOrderView[];
  filter: SalesDateFilter;
  onFilterChange: (next: SalesDateFilter) => void;
}

export function toLocalDateKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function filterOrdersBySalesDate(
  orders: KitchenOrderView[],
  filter: SalesDateFilter
): KitchenOrderView[] {
  if (filter.mode === 'all') return orders;

  const now = new Date();
  const todayKey = toLocalDateKey(now.toISOString());

  if (filter.mode === 'today') {
    return orders.filter((o) => toLocalDateKey(o.placedAtIso) === todayKey);
  }

  if (filter.mode === 'day') {
    return orders.filter(
      (o) => toLocalDateKey(o.placedAtIso) === filter.dateKey
    );
  }

  if (filter.mode === '7d') {
    const cutoff = new Date(now);
    cutoff.setHours(0, 0, 0, 0);
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffMs = cutoff.getTime();
    return orders.filter((o) => new Date(o.placedAtIso).getTime() >= cutoffMs);
  }

  // mode === 'month'
  return orders.filter((o) => {
    const d = new Date(o.placedAtIso);
    return d.getFullYear() === filter.year && d.getMonth() === filter.month;
  });
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function SalesCalendar({
  orders,
  filter,
  onFilterChange,
}: SalesCalendarProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [isOpen, setIsOpen] = useState(true);

  const todayKey = toLocalDateKey(now.toISOString());

  const dailyStats = useMemo(() => {
    const map = new Map<string, { revenuePaise: number; count: number }>();
    for (const order of orders) {
      if (order.status === 'BLOCKED') continue;
      const key = toLocalDateKey(order.placedAtIso);
      const prev = map.get(key) ?? { revenuePaise: 0, count: 0 };
      prev.revenuePaise += order.totalPaise;
      prev.count += 1;
      map.set(key, prev);
    }
    return map;
  }, [orders]);

  const monthLabel = useMemo(() => {
    return new Date(viewYear, viewMonth, 1).toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });
  }, [viewYear, viewMonth]);

  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number; dateKey: string } | null> = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ day: d, dateKey: `${viewYear}-${mStr}-${dStr}` });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const monthTotals = useMemo(() => {
    const prefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let revenuePaise = 0;
    let count = 0;
    for (const [key, stat] of dailyStats.entries()) {
      if (key.startsWith(prefix)) {
        revenuePaise += stat.revenuePaise;
        count += stat.count;
      }
    }
    return { revenuePaise, count };
  }, [dailyStats, viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const activeLabel = useMemo(() => {
    if (filter.mode === 'all') return 'All time';
    if (filter.mode === 'today') return 'Today';
    if (filter.mode === '7d') return 'Last 7 days';
    if (filter.mode === 'month') {
      return new Date(filter.year, filter.month, 1).toLocaleDateString('en-IN', {
        month: 'long',
        year: 'numeric',
      });
    }
    return new Date(`${filter.dateKey}T00:00:00`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }, [filter]);

  const selectedDayOrders = useMemo(() => {
    if (filter.mode !== 'day' && filter.mode !== 'today') return [];
    const targetKey =
      filter.mode === 'today' ? todayKey : filter.dateKey;
    return orders
      .filter((o) => o.status !== 'BLOCKED' && toLocalDateKey(o.placedAtIso) === targetKey)
      .sort(
        (a, b) =>
          new Date(b.placedAtIso).getTime() - new Date(a.placedAtIso).getTime()
      );
  }, [orders, filter, todayKey]);

  const showDayDetails = filter.mode === 'day' || filter.mode === 'today';

  return (
    <section
      aria-label="Sales calendar"
      className="rounded-[14px] border bg-[var(--bg-card)] p-4 sm:p-5"
      style={{ borderColor: 'var(--hairline)' }}
    >
      {/* Top filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsOpen((v) => !v)}
            className="inline-flex h-9 items-center gap-2 rounded-[9px] border bg-[var(--bg-raised)] px-3 text-[13px] font-medium text-[var(--text-primary)] hover:opacity-90"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <Calendar className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} />
            <span>Sales calendar</span>
          </button>

          <span className="text-[12px] text-[var(--text-secondary)]">
            Showing: <strong className="text-[var(--text-primary)]">{activeLabel}</strong>
          </span>

          {filter.mode !== 'all' && (
            <button
              type="button"
              onClick={() => onFilterChange({ mode: 'all' })}
              className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--bg-raised)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3 w-3" />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Quick presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All time', active: filter.mode === 'all' },
              { id: 'today', label: 'Today', active: filter.mode === 'today' },
              { id: '7d', label: '7 days', active: filter.mode === '7d' },
              {
                id: 'month',
                label: 'This month',
                active:
                  filter.mode === 'month' &&
                  filter.year === viewYear &&
                  filter.month === viewMonth,
              },
            ] as const
          ).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                if (preset.id === 'all') onFilterChange({ mode: 'all' });
                else if (preset.id === 'today') onFilterChange({ mode: 'today' });
                else if (preset.id === '7d') onFilterChange({ mode: '7d' });
                else {
                  onFilterChange({
                    mode: 'month',
                    year: viewYear,
                    month: viewMonth,
                  });
                }
              }}
              className={`h-8 rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors ${
                preset.active
                  ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-card)]'
                  : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={preset.active ? undefined : { borderColor: 'var(--hairline)' }}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expandable Monthly Calendar Grid */}
      {isOpen && (
        <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--hairline)' }}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={goPrevMonth}
                aria-label="Previous month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="min-w-[140px] text-center text-[14px] font-semibold text-[var(--text-primary)]">
                {monthLabel}
              </span>
              <button
                type="button"
                onClick={goNextMonth}
                aria-label="Next month"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] border bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-[12px] text-[var(--text-secondary)]">
              <span>
                Month sales:{' '}
                <strong className="font-mono text-[var(--text-primary)]">
                  {formatPaise(monthTotals.revenuePaise)}
                </strong>{' '}
                ({monthTotals.count} {monthTotals.count === 1 ? 'order' : 'orders'})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((wd) => (
              <div
                key={wd}
                className="py-1 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]"
              >
                {wd}
              </div>
            ))}

            {calendarCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="h-14 sm:h-16" />;
              }

              const stat = dailyStats.get(cell.dateKey);
              const isToday = cell.dateKey === todayKey;
              const isSelected =
                (filter.mode === 'day' && filter.dateKey === cell.dateKey) ||
                (filter.mode === 'today' && isToday);

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => {
                    if (isSelected && filter.mode === 'day') {
                      onFilterChange({ mode: 'all' });
                    } else {
                      onFilterChange({ mode: 'day', dateKey: cell.dateKey });
                    }
                  }}
                  className={`flex h-14 flex-col items-start justify-between rounded-[10px] border p-1.5 text-left transition-colors sm:h-16 sm:p-2 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : stat
                      ? 'bg-[var(--bg-raised)] hover:border-[var(--text-muted)]'
                      : 'bg-[var(--bg-page)] opacity-75 hover:opacity-100'
                  }`}
                  style={
                    isSelected
                      ? undefined
                      : {
                          borderColor: isToday
                            ? 'var(--accent)'
                            : 'var(--hairline)',
                        }
                  }
                >
                  <div className="flex w-full items-center justify-between">
                    <span
                      className={`text-[12px] font-semibold tabular-nums ${
                        isToday
                          ? 'text-[var(--accent)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    {stat && (
                      <span className="hidden rounded-full bg-emerald-500/15 px-1.5 py-0.2 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 sm:inline">
                        {stat.count}
                      </span>
                    )}
                  </div>

                  {stat ? (
                    <span className="w-full truncate font-mono text-[10px] font-semibold text-[var(--text-primary)] sm:text-[11px]">
                      {formatPaise(stat.revenuePaise)}
                    </span>
                  ) : (
                    <span className="text-[10px] text-[var(--text-muted)]">—</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Selected Date Order Details */}
      {showDayDetails && (
        <div
          className="mt-4 border-t pt-4"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <h3 className="text-[13px] font-semibold text-[var(--text-primary)]">
              Orders on {activeLabel} ({selectedDayOrders.length})
            </h3>
            <span className="font-mono text-[12px] font-semibold text-[var(--text-primary)]">
              {formatPaise(
                selectedDayOrders.reduce((sum, o) => sum + o.totalPaise, 0)
              )}
            </span>
          </div>

          {selectedDayOrders.length === 0 ? (
            <p className="rounded-[10px] border bg-[var(--bg-page)] px-3 py-4 text-center text-[13px] text-[var(--text-muted)]" style={{ borderColor: 'var(--hairline)' }}>
              No orders placed on {activeLabel}.
            </p>
          ) : (
            <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
              {selectedDayOrders.map((order) => {
                const timeLabel = new Date(order.placedAtIso).toLocaleTimeString(
                  'en-IN',
                  { hour: '2-digit', minute: '2-digit' }
                );
                return (
                  <div
                    key={order.id}
                    className="rounded-[10px] border bg-[var(--bg-page)] px-3 py-2.5 text-[12px]"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {order.orderNumber}
                        </span>
                        <span className="rounded bg-[var(--bg-raised)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)]">
                          {order.tableCode}
                        </span>
                        <span className="text-[11px] text-[var(--text-muted)]">
                          {timeLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {order.status}
                        </span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                          {formatPaise(order.totalPaise)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-1.5 text-[12px] text-[var(--text-secondary)]">
                      {order.items
                        .map((item) => `${item.quantity}× ${item.name}`)
                        .join(' · ')}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
