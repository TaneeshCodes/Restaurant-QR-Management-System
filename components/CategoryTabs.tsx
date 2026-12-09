'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Category } from '@/types';

interface CategoryTabsProps {
  categories: Category[];
  activeCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
  hasNavStrip: boolean;
}

export function CategoryTabs({
  categories,
  activeCategoryId,
  onSelectCategory,
  hasNavStrip,
}: CategoryTabsProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const updateIndicator = useCallback(() => {
    const activeEl = tabRefs.current[activeCategoryId];
    const listEl = listRef.current;
    if (!activeEl || !listEl) return;

    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });

    // Scroll only the horizontal tab strip so we never interfere with vertical page scroll
    const targetScrollLeft =
      activeEl.offsetLeft - listEl.clientWidth / 2 + activeEl.offsetWidth / 2;
    listEl.scrollTo({
      left: Math.max(0, targetScrollLeft),
      behavior: 'smooth',
    });
  }, [activeCategoryId]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator, categories]);

  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [updateIndicator]);

  if (categories.length === 0) return null;

  return (
    <div
      className={`sticky z-20 mt-2 border-b bg-[var(--bg-page)] ${
        hasNavStrip ? 'top-[146px]' : 'top-[102px]'
      }`}
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label="Menu categories"
        className="no-scrollbar relative flex items-center gap-1 overflow-x-auto px-4 py-2"
      >
        {/* Sliding active pill */}
        {indicator.ready && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-2 h-10 rounded-[10px] bg-[var(--text-primary)]"
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
              transition:
                'transform 260ms var(--ease-craft), width 260ms var(--ease-craft)',
            }}
          />
        )}

        {categories.map((cat) => {
          const isActive = cat.id === activeCategoryId;
          return (
            <button
              key={cat.id}
              ref={(node) => {
                tabRefs.current[cat.id] = node;
              }}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => onSelectCategory(cat.id)}
              className={`relative z-10 inline-flex h-10 shrink-0 items-center rounded-[10px] px-3.5 text-[14px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isActive
                  ? 'font-semibold text-[var(--bg-card)]'
                  : 'font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]/60'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
