'use client';

import { Flame, Minus, Plus } from 'lucide-react';
import Image from 'next/image';
import { memo } from 'react';
import { formatPaise } from '@/lib/format';
import type { MenuItem } from '@/types';
import { VegMark } from './VegMark';

interface MenuItemCardProps {
  item: MenuItem;
  quantityInCart: number;
  onAdd: (item: MenuItem) => void;
  onIncrement: (item: MenuItem) => void;
  onDecrement: (item: MenuItem) => void;
  isLast?: boolean;
}

const SPICE_LABEL: Record<NonNullable<MenuItem['spiceLevel']>, string> = {
  mild: 'Mild',
  medium: 'Medium',
  hot: 'Spicy',
};

export const MenuItemCard = memo(function MenuItemCard({
  item,
  quantityInCart,
  onAdd,
  onIncrement,
  onDecrement,
  isLast = false,
}: MenuItemCardProps) {
  const hasCustomisation =
    (item.variants && item.variants.length > 0) ||
    (item.addOnGroups && item.addOnGroups.length > 0);
  const soldOut = Boolean(item.isSoldOut);

  return (
    <article
      className={`flex gap-3 py-4 sm:gap-4 ${!isLast ? 'border-b' : 'md:border-b'} ${
        soldOut ? 'opacity-55' : ''
      }`}
      style={!isLast ? { borderColor: 'var(--hairline)' } : { borderColor: 'var(--hairline)' }}
    >
      {/* Left: dish details */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-2">
          <VegMark type={item.dietaryType} />
          {item.spiceLevel === 'hot' && (
            <Image
              src="/images/icons/spicy-chilli.png"
              alt="Spicy"
              title="Spicy"
              width={16}
              height={16}
              className="h-4 w-4 shrink-0 object-contain"
            />
          )}
          {item.isBestseller && (
            <span
              className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold uppercase leading-4 tracking-[0.04em] text-[var(--gold)]"
              style={{ backgroundColor: 'var(--badge-gold-bg)' }}
            >
              <Flame className="h-3 w-3 shrink-0" strokeWidth={2} />
              <span>Bestseller</span>
            </span>
          )}
          {item.isChefsSpecial && (
            <span className="inline-flex items-center gap-1 rounded-[4px] bg-[var(--bg-raised)] px-1.5 py-0.5 text-[11px] font-semibold uppercase leading-4 tracking-[0.04em] text-[var(--text-secondary)]">
              <Image
                src="/images/icons/chef-special.png"
                alt=""
                width={14}
                height={14}
                className="h-3.5 w-3.5 shrink-0 object-contain"
              />
              <span>Chef&apos;s special</span>
            </span>
          )}
        </div>

        <h3 className="font-display mt-2 text-[17px] font-medium leading-[1.3] text-[var(--text-primary)]">
          {item.name}
        </h3>

        <div className="mt-1.5 flex items-center gap-2">
          <span className="font-display text-[16px] font-semibold leading-5 text-[var(--text-primary)] tabular-nums">
            {formatPaise(item.pricePaise)}
          </span>
          {item.spiceLevel && (
            <>
              <span className="text-[12px] text-[var(--text-muted)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[12px] font-normal leading-4 text-[var(--text-muted)]">
                {SPICE_LABEL[item.spiceLevel]}
              </span>
            </>
          )}
        </div>

        <p className="mt-2 text-[14px] font-normal leading-[1.5] text-[var(--text-description)]">
          {item.description}
        </p>

        {soldOut && (
          <p className="mt-2 text-[12px] font-medium text-[var(--text-muted)]">
            Currently sold out
          </p>
        )}
      </div>

      {/* Right: large food photo + overlapping ADD button */}
      <div className="flex w-[112px] shrink-0 flex-col items-center sm:w-[128px]">
        <div
          className="relative h-[104px] w-[112px] overflow-hidden rounded-[14px] border bg-[var(--bg-raised)] sm:h-[120px] sm:w-[128px]"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <Image
            src={item.imageUrl}
            alt={item.name}
            fill
            loading="eager"
            sizes="(max-width: 640px) 112px, 128px"
            placeholder="blur"
            blurDataURL={item.blurDataUrl}
            unoptimized={item.imageUrl.startsWith('data:')}
            className={`object-cover ${soldOut ? 'grayscale' : ''}`}
          />
        </div>

        <div className="relative z-10 -mt-5 w-[96px] sm:w-[108px]">
          {soldOut ? (
            <button
              type="button"
              disabled
              className="flex h-10 w-full cursor-not-allowed items-center justify-center rounded-[10px] border bg-[var(--bg-raised)] text-[14px] font-semibold text-[var(--text-muted)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              Sold out
            </button>
          ) : quantityInCart > 0 ? (
            <div
              className="flex h-10 w-full items-center justify-between rounded-[10px] bg-[var(--accent)] px-1 text-[var(--accent-fg)]"
              style={{ boxShadow: 'var(--shadow-sm)' }}
            >
              <button
                type="button"
                onClick={() => onDecrement(item)}
                aria-label={`Decrease ${item.name} quantity`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] transition-transform duration-150 active:scale-95"
              >
                <Minus className="h-4 w-4" strokeWidth={2} />
              </button>
              <span
                aria-live="polite"
                className="text-[14px] font-semibold tabular-nums"
              >
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() => onIncrement(item)}
                aria-label={`Increase ${item.name} quantity`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[7px] transition-transform duration-150 active:scale-95"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="relative flex h-10 w-full items-center justify-center rounded-[10px] border bg-[var(--bg-card)] text-[14px] font-semibold text-[var(--accent)] transition-colors duration-150 hover:bg-[var(--bg-raised)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{
                borderColor: 'var(--accent)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <span>Add</span>
              <Plus
                className="absolute right-2 top-1.5 h-3 w-3"
                strokeWidth={2.25}
              />
            </button>
          )}
        </div>

        {hasCustomisation && !soldOut && (
          <span className="mt-1 text-[11px] font-normal leading-4 text-[var(--text-muted)]">
            customisable
          </span>
        )}
      </div>
    </article>
  );
});
