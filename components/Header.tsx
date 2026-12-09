'use client';

import { Moon, Receipt, Search, Sun, UtensilsCrossed, X } from 'lucide-react';
import Image from 'next/image';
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
      className="sticky top-0 z-30 border-b bg-[var(--bg-card)]"
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div className="mx-auto max-w-[480px] px-4 pb-2.5 pt-2.5">
        {/* Top identity row */}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onChangeScreen('menu')}
            className="flex min-w-0 items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <div
              className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[9px] border bg-[var(--bg-raised)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Image
                src={restaurant.logoUrl}
                alt={restaurant.name}
                fill
                sizes="36px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-semibold leading-5 text-[var(--text-primary)]">
                {restaurant.name}
              </h1>
              <p className="truncate text-[12px] leading-4 text-[var(--text-muted)]">
                {restaurant.cuisine}
              </p>
            </div>
          </button>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className="inline-flex h-8 items-center rounded-[8px] border bg-[var(--bg-raised)] px-2.5 font-mono text-[12px] font-medium text-[var(--text-primary)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              {formattedTable}
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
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
          <div className="mt-2.5">
            <label htmlFor="menu-search" className="sr-only">
              Search dishes
            </label>
            <div
              className="flex h-10 items-center gap-2 rounded-full border bg-[var(--bg-page)] px-3.5 focus-within:border-[var(--accent)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Search
                className="h-4 w-4 shrink-0 text-[var(--accent)]"
                strokeWidth={1.75}
              />
              <input
                id="menu-search"
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder='Search "Paneer" or "Naan"'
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
          className="mx-auto flex max-w-[480px] gap-2 border-t px-4 py-2"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <button
            type="button"
            onClick={() => onChangeScreen('menu')}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[8px] text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              activeScreen === 'menu'
                ? 'bg-[var(--text-primary)] text-[var(--bg-card)]'
                : 'bg-[var(--bg-raised)] text-[var(--text-secondary)]'
            }`}
          >
            <UtensilsCrossed className="h-4 w-4" strokeWidth={1.5} />
            Menu
          </button>
          <button
            type="button"
            onClick={() => onChangeScreen('orders')}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[8px] text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              activeScreen === 'orders'
                ? 'bg-[var(--text-primary)] text-[var(--bg-card)]'
                : 'bg-[var(--bg-raised)] text-[var(--text-secondary)]'
            }`}
          >
            Orders
            {orderCount > 0 && (
              <span className="font-mono text-[12px] tabular-nums opacity-80">
                {orderCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeScreen('bill')}
            className={`inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-[8px] text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              activeScreen === 'bill'
                ? 'bg-[var(--text-primary)] text-[var(--bg-card)]'
                : 'bg-[var(--bg-raised)] text-[var(--text-secondary)]'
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
