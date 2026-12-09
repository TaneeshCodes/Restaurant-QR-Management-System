import type { DietaryType } from '@/types';

interface VegMarkProps {
  type: DietaryType;
  className?: string;
}

/**
 * Indian FSSAI-standard vegetarian / non-vegetarian / egg indicator.
 */
export function VegMark({ type, className = '' }: VegMarkProps) {
  const isVeg = type === 'veg';
  const label = isVeg ? 'Vegetarian' : type === 'egg' ? 'Contains egg' : 'Non-vegetarian';
  const colorVar = isVeg ? 'var(--veg)' : 'var(--nonveg)';

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border-[1.5px] ${className}`}
      style={{ borderColor: colorVar }}
    >
      {type === 'non_veg' ? (
        <span
          className="h-0 w-0 border-x-[3.5px] border-b-[6px] border-x-transparent"
          style={{ borderBottomColor: colorVar }}
        />
      ) : (
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: colorVar }}
        />
      )}
    </span>
  );
}
