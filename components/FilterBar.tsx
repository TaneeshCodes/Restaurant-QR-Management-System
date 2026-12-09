'use client';

import { Flame } from 'lucide-react';
import Image from 'next/image';
import { VegMark } from './VegMark';

export type DietaryFilter = 'all' | 'veg' | 'non_veg';

interface FilterBarProps {
  dietaryFilter: DietaryFilter;
  onDietaryChange: (value: DietaryFilter) => void;
  bestsellerOnly: boolean;
  onToggleBestseller: () => void;
  chefsSpecialOnly: boolean;
  onToggleChefsSpecial: () => void;
}

export function FilterBar({
  dietaryFilter,
  onDietaryChange,
  bestsellerOnly,
  onToggleBestseller,
  chefsSpecialOnly,
  onToggleChefsSpecial,
}: FilterBarProps) {
  return (
    <section aria-label="Menu filters" className="px-4 pt-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-2 pb-1">
        <button
          type="button"
          onClick={() =>
            onDietaryChange(dietaryFilter === 'veg' ? 'all' : 'veg')
          }
          aria-pressed={dietaryFilter === 'veg'}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:h-10 sm:gap-2 sm:px-3 sm:text-[13px] ${
            dietaryFilter === 'veg'
              ? 'border-[var(--veg)] bg-[var(--bg-card)] text-[var(--text-primary)]'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
          }`}
          style={
            dietaryFilter === 'veg'
              ? undefined
              : { borderColor: 'var(--hairline)' }
          }
        >
          <VegMark type="veg" />
          <span>Veg</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onDietaryChange(dietaryFilter === 'non_veg' ? 'all' : 'non_veg')
          }
          aria-pressed={dietaryFilter === 'non_veg'}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:h-10 sm:gap-2 sm:px-3 sm:text-[13px] ${
            dietaryFilter === 'non_veg'
              ? 'border-[var(--nonveg)] bg-[var(--bg-card)] text-[var(--text-primary)]'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
          }`}
          style={
            dietaryFilter === 'non_veg'
              ? undefined
              : { borderColor: 'var(--hairline)' }
          }
        >
          <VegMark type="non_veg" />
          <span>Non-veg</span>
        </button>

        <button
          type="button"
          onClick={onToggleBestseller}
          aria-pressed={bestsellerOnly}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:h-10 sm:px-3 sm:text-[13px] ${
            bestsellerOnly
              ? 'border-[var(--gold)] bg-[var(--bg-card)] text-[var(--text-primary)]'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
          }`}
          style={
            bestsellerOnly ? undefined : { borderColor: 'var(--hairline)' }
          }
        >
          <Flame
            className="h-3.5 w-3.5 text-[var(--gold)] sm:h-4 sm:w-4"
            strokeWidth={1.75}
          />
          <span>Bestseller</span>
        </button>

        <button
          type="button"
          onClick={onToggleChefsSpecial}
          aria-pressed={chefsSpecialOnly}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] sm:h-10 sm:px-3 sm:text-[13px] ${
            chefsSpecialOnly
              ? 'border-[var(--accent)] bg-[var(--bg-card)] text-[var(--text-primary)]'
              : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
          }`}
          style={
            chefsSpecialOnly ? undefined : { borderColor: 'var(--hairline)' }
          }
        >
          <Image
            src="/images/icons/chef-special.png"
            alt=""
            width={18}
            height={18}
            className="h-4 w-4 shrink-0 object-contain sm:h-[18px] sm:w-[18px]"
          />
          <span>Chef&apos;s special</span>
        </button>
      </div>
    </section>
  );
}
