'use client';

import { Moon, Receipt, Search, Sun, UtensilsCrossed, X } from 'lucide-react';
import type { ActiveScreen } from '@/lib/store/useMenuStore';
import type { Restaurant } from '@/types';

interface HeaderProps {
  restaurant: Restaurant;
  tableCode: string;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeScreen: ActiveScreen;
  onChangeScreen: (screen: ActiveScreen) => void;
  orderCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Header({
  restaurant,
  tableCode,
  searchQuery,
  onSearchChange,
  activeScreen,
  onChangeScreen,
  orderCount,
  isDark,
  onToggleTheme,
}: HeaderProps) {
  const formattedTable = tableCode.toUpperCase().startsWith('T-')
    ? `Table ${tableCode.slice(2)}`
    : `Table ${tableCode}`;

  return (
    <header
      className="border-b bg-[var(--bg-card)]"
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div className="mx-auto max-w-5xl px-4 pb-2.5 pt-3 sm:px-6">
        {/* Top identity row */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeScreen('menu')}
            className="flex min-w-0 items-center gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 28 24"
              fill="none"
              className="h-5 w-6 shrink-0 text-[var(--text-primary)]"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 19h22" />
              <path d="M5 19a9 9 0 0 1 18 0" />
              <path d="M14 10V7.5" />
              <path d="M12.5 4.5c0-.8.7-1.5.7-2.2" />
              <path d="M15.5 4.5c0-.8.7-1.5.7-2.2" />
            </svg>
            <h1 className="font-display truncate whitespace-nowrap text-[18px] font-semibold leading-[1.2] text-[var(--text-primary)] sm:text-[20px]">
              {restaurant.name}
            </h1>
          </button>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className="inline-flex h-9 items-center rounded-full border bg-[var(--bg-raised)] px-2.5 text-[12px] font-medium tabular-nums text-[var(--text-primary)] sm:px-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              {formattedTable}
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[10px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              {isDark ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {/* Always-visible search bar on menu screen */}
        {activeScreen === 'menu' && (
          <div className="mt-3">
            <label htmlFor="menu-search" className="sr-only">
              Search dishes
            </label>
            <div
              className="flex h-11 items-center gap-2.5 rounded-full border bg-[var(--bg-page)] px-4 focus-within:border-[var(--accent)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Search
                className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                strokeWidth={1.75}
              />
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search"
                className="h-full w-full bg-transparent text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-raised)]"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Screen navigation strip when guest has placed orders or is viewing orders/bill */}
      {(orderCount > 0 || activeScreen !== 'menu') && (
        <nav
          aria-label="Table sections"
          className="mx-auto flex max-w-5xl gap-2 border-t px-4 py-2 sm:px-6"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <button
            type="button"
            onClick={() => onChangeScreen('menu')}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[8px] text-[14px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              activeScreen === 'menu'
                ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-card)]'
                : 'bg-[var(--bg-raised)] font-medium text-[var(--text-secondary)]'
            }`}
          >
            <UtensilsCrossed className="h-4 w-4" strokeWidth={1.5} />
            Menu
          </button>
          <button
            type="button"
            onClick={() => onChangeScreen('orders')}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[8px] text-[14px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              activeScreen === 'orders'
                ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-card)]'
                : 'bg-[var(--bg-raised)] font-medium text-[var(--text-secondary)]'
            }`}
          >
            Orders
            {orderCount > 0 && (
              <span className="text-[13px] font-semibold tabular-nums">
                {orderCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeScreen('bill')}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[8px] text-[14px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              activeScreen === 'bill'
                ? 'bg-[var(--text-primary)] font-semibold text-[var(--bg-card)]'
                : 'bg-[var(--bg-raised)] font-medium text-[var(--text-secondary)]'
            }`}
          >
            <Receipt className="h-4 w-4" strokeWidth={1.5} />
            Bill
          </button>
        </nav>
      )}
    </header>
  );
}
