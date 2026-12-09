'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Category } from '@/types';

interface CategoryTabsProps {
  categories: Category[];
  activeCategoryId: string;
  onSelectCategory: (categoryId: string) => void;
}

export function CategoryTabs({
  categories,
  activeCategoryId,
  onSelectCategory,
}: CategoryTabsProps) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const allTabs = useMemo(
    () => [{ id: 'all', name: 'All' }, ...categories],
    [categories]
  );

  const updateIndicator = useCallback(() => {
    const activeEl = tabRefs.current[activeCategoryId];
    const listEl = listRef.current;
    if (!activeEl || !listEl) return;

    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      ready: true,
    });

    // Only scroll the horizontal tab strip if the active tab is clipped outside view
    const leftEdge = activeEl.offsetLeft - 8;
    const rightEdge = activeEl.offsetLeft + activeEl.offsetWidth + 8;
    const viewLeft = listEl.scrollLeft;
    const viewRight = viewLeft + listEl.clientWidth;

    if (leftEdge < viewLeft || rightEdge > viewRight) {
      const targetScrollLeft =
        activeEl.offsetLeft - listEl.clientWidth / 2 + activeEl.offsetWidth / 2;
      listEl.scrollTo({
        left: Math.max(0, targetScrollLeft),
        behavior: 'auto',
      });
    }
  }, [activeCategoryId]);

  useEffect(() => {
    const id = requestAnimationFrame(updateIndicator);
    return () => cancelAnimationFrame(id);
  }, [updateIndicator, allTabs]);

  useEffect(() => {
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [updateIndicator]);

  if (categories.length === 0) return null;

  return (
    <div
      className="border-b bg-[var(--bg-card)] px-4 pb-2.5 pt-2 sm:px-6"
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div
        ref={listRef}
        role="tablist"
        aria-label="Menu categories"
        className="no-scrollbar relative mx-auto flex max-w-5xl items-center gap-1 overflow-x-auto rounded-full border bg-[var(--bg-page)] p-1"
        style={{ borderColor: 'var(--hairline)' }}
      >
        {/* Sliding active pill */}
        {indicator.ready && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-1 h-9 rounded-full bg-[var(--text-primary)] will-change-[transform,width]"
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
              transition:
                'transform 320ms var(--ease-craft), width 320ms var(--ease-craft)',
            }}
          />
        )}

        {allTabs.map((cat) => {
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
              className={`relative z-10 inline-flex h-9 shrink-0 items-center rounded-full px-4 text-[14px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isActive
                  ? 'font-semibold text-[var(--bg-card)]'
                  : 'font-medium text-[var(--text-primary)] hover:opacity-80'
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
