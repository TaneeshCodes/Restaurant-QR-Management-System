'use client';

import { Check, Minus, Plus, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useMemo, useState } from 'react';
import { formatPaise } from '@/lib/format';
import type { CartItem, MenuItem } from '@/types';
import { VegMark } from './VegMark';

interface ItemCustomisationSheetProps {
  item: MenuItem | null;
  menuItems: MenuItem[];
  editingCartItem?: CartItem | null;
  onClose: () => void;
  onConfirm: (
    cartItem: CartItem,
    extraCartItems: CartItem[],
    replaceCartKey?: string
  ) => void;
}

export function ItemCustomisationSheet({
  item,
  menuItems,
  editingCartItem,
  onClose,
  onConfirm,
}: ItemCustomisationSheetProps) {
  if (!item) return null;

  return (
    <ItemCustomisationContent
      key={`${item.id}::${editingCartItem?.cartKey ?? 'new'}`}
      item={item}
      menuItems={menuItems}
      editingCartItem={editingCartItem}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}

function ItemCustomisationContent({
  item,
  menuItems,
  editingCartItem,
  onClose,
  onConfirm,
}: Omit<ItemCustomisationSheetProps, 'item'> & { item: MenuItem }) {
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(
    () =>
      editingCartItem
        ? editingCartItem.variantId
        : (item.variants?.find((v) => v.isDefault) ?? item.variants?.[0])?.id
  );
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, string[]>>(
    () => {
      const initial: Record<string, string[]> = {};
      item.addOnGroups?.forEach((group) => {
        if (editingCartItem) {
          initial[group.id] = group.addOns
            .filter((a) => editingCartItem.addOnIds.includes(a.id))
            .map((a) => a.id);
        } else if (group.required && group.minSelect === 1 && group.addOns[0]) {
          initial[group.id] = [group.addOns[0].id];
        } else {
          initial[group.id] = [];
        }
      });
      return initial;
    }
  );
  const [instructions, setInstructions] = useState(
    () => editingCartItem?.specialInstructions ?? ''
  );
  const [quantity, setQuantity] = useState(() => editingCartItem?.quantity ?? 1);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const selectedVariant = useMemo(
    () => item.variants?.find((v) => v.id === selectedVariantId),
    [item, selectedVariantId]
  );

  const flatSelectedAddOns = useMemo(() => {
    if (!item.addOnGroups) return [];
    const ids = Object.values(selectedAddOns).flat();
    return item.addOnGroups.flatMap((g) => g.addOns).filter((a) => ids.includes(a.id));
  }, [item, selectedAddOns]);

  const basePricePaise = selectedVariant ? selectedVariant.pricePaise : item.pricePaise;
  const addOnsTotalPaise = flatSelectedAddOns.reduce((sum, a) => sum + a.pricePaise, 0);
  const unitPricePaise = basePricePaise + addOnsTotalPaise;
  const lineTotalPaise = unitPricePaise * quantity;

  const toggleAddOn = (groupId: string, addOnId: string, maxSelect: number) => {
    setValidationError(null);
    setSelectedAddOns((prev) => {
      const current = prev[groupId] ?? [];
      if (maxSelect === 1) {
        if (current.includes(addOnId)) {
          const group = item.addOnGroups?.find((g) => g.id === groupId);
          if (group?.required && group.minSelect >= 1) return prev;
          return { ...prev, [groupId]: [] };
        }
        return { ...prev, [groupId]: [addOnId] };
      }

      if (current.includes(addOnId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== addOnId) };
      }
      if (current.length >= maxSelect) {
        return prev;
      }
      return { ...prev, [groupId]: [...current, addOnId] };
    });
  };

  const handleSubmit = () => {
    if (item.addOnGroups) {
      for (const group of item.addOnGroups) {
        const count = (selectedAddOns[group.id] ?? []).length;
        if (group.required && count < group.minSelect) {
          setValidationError(`Please select ${group.minSelect} option for ${group.name}.`);
          return;
        }
      }
    }

    const modifierAddOns = flatSelectedAddOns.filter((a) => !a.linkedMenuItemId);
    const linkedAddOns = flatSelectedAddOns.filter((a) => Boolean(a.linkedMenuItemId));

    const sortedModifierIds = modifierAddOns.map((a) => a.id).sort();
    const modifierTotalPaise = modifierAddOns.reduce((sum, a) => sum + a.pricePaise, 0);
    const primaryUnitPricePaise = basePricePaise + modifierTotalPaise;
    const cleanInstructions = instructions.trim();
    const cartKey = [
      item.id,
      selectedVariant?.id ?? 'base',
      sortedModifierIds.join(','),
      cleanInstructions,
    ].join('::');

    const extraCartItems: CartItem[] = linkedAddOns.map((ao) => {
      const linkedDish = menuItems.find((m) => m.id === ao.linkedMenuItemId);
      const dishId = linkedDish?.id ?? ao.linkedMenuItemId!;
      const defaultVar =
        linkedDish?.variants?.find((v) => v.isDefault) ?? linkedDish?.variants?.[0];
      return {
        cartKey: `${dishId}::${defaultVar?.id ?? 'base'}::::`,
        menuItemId: dishId,
        name: linkedDish?.name ?? ao.name,
        dietaryType: linkedDish?.dietaryType ?? ao.dietaryType ?? 'veg',
        imageUrl: linkedDish?.imageUrl ?? ao.imageUrl ?? item.imageUrl,
        variantId: defaultVar?.id,
        variantName: defaultVar?.name,
        addOnIds: [],
        addOnNames: [],
        unitPricePaise: defaultVar?.pricePaise ?? linkedDish?.pricePaise ?? ao.pricePaise,
        quantity: 1,
      };
    });

    onConfirm(
      {
        cartKey,
        menuItemId: item.id,
        name: item.name,
        dietaryType: item.dietaryType,
        imageUrl: item.imageUrl,
        variantId: selectedVariant?.id,
        variantName: selectedVariant?.name,
        addOnIds: sortedModifierIds,
        addOnNames: modifierAddOns.map((a) => a.name),
        unitPricePaise: primaryUnitPricePaise,
        quantity,
        specialInstructions: cleanInstructions || undefined,
      },
      extraCartItems,
      editingCartItem?.cartKey
    );
  };

  return (
    <div
      className="animate-backdrop-fade fixed inset-0 z-[60] flex items-end justify-center bg-black/55 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customise-title"
      onClick={onClose}
    >
      <div
        className="animate-sheet-rise flex max-h-[90vh] w-full max-w-[520px] flex-col rounded-t-[20px] border-t bg-[var(--bg-card)] sm:max-h-[85vh] sm:rounded-[20px] sm:border"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-float)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sheet Header with dish thumbnail */}
        <div
          className="flex items-center justify-between gap-3 border-b px-4 py-3.5"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-[10px] border bg-[var(--bg-raised)]"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Image
                src={item.imageUrl}
                alt={item.name}
                fill
                sizes="44px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <VegMark type={item.dietaryType} />
                <h2
                  id="customise-title"
                  className="font-display truncate text-[17px] font-semibold leading-[1.3] text-[var(--text-primary)]"
                >
                  {item.name}
                </h2>
              </div>
              <p className="mt-0.5 truncate text-[12px] text-[var(--text-muted)]">
                {item.description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customisation"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        {/* Scrollable Grouped Option Cards */}
        <div className="flex-1 space-y-3 overflow-y-auto overflow-x-hidden px-4 py-4">
          {item.variants && item.variants.length > 0 && (
            <fieldset
              className="w-full min-w-0 rounded-[14px] border bg-[var(--bg-page)] p-3.5"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <legend className="text-[15px] font-semibold text-[var(--text-primary)]">
                Portion size
              </legend>
              <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                Required · Select any 1 option
              </p>
              <div className="mt-3 space-y-1">
                {item.variants.map((variant) => {
                  const active = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      aria-pressed={active}
                      className="flex min-h-11 w-full items-center justify-between rounded-[10px] px-1.5 py-2 text-left transition-colors duration-150 hover:bg-[var(--bg-raised)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span className="text-[14px] font-medium text-[var(--text-primary)]">
                        {variant.name}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="font-display text-[16px] font-semibold text-[var(--text-primary)] tabular-nums">
                          {formatPaise(variant.pricePaise)}
                        </span>
                        <span
                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                            active
                              ? 'border-[var(--accent)]'
                              : 'border-[var(--text-muted)]'
                          }`}
                        >
                          {active && (
                            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                          )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          )}

          {item.addOnGroups?.map((group) => {
            const chosen = selectedAddOns[group.id] ?? [];
            const isSingle = group.maxSelect === 1;
            return (
              <fieldset
                key={group.id}
                className="w-full min-w-0 rounded-[14px] border bg-[var(--bg-page)] p-3.5"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <div>
                  <legend className="text-[15px] font-semibold text-[var(--text-primary)]">
                    {group.name}
                  </legend>
                  <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                    {group.required
                      ? `Required · Select any ${group.minSelect} option`
                      : `Select up to ${group.maxSelect} ${
                          group.maxSelect === 1 ? 'option' : 'options'
                        }`}
                  </p>
                </div>
                <div className="mt-3 space-y-1">
                  {group.addOns.map((addOn) => {
                    const isSelected = chosen.includes(addOn.id);
                    return (
                      <button
                        key={addOn.id}
                        type="button"
                        onClick={() =>
                          toggleAddOn(group.id, addOn.id, group.maxSelect)
                        }
                        aria-pressed={isSelected}
                        className="flex min-h-11 w-full items-center justify-between gap-3 rounded-[10px] px-1.5 py-2 text-left transition-colors duration-150 hover:bg-[var(--bg-raised)] focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {addOn.imageUrl && (
                            <div
                              className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[8px] border bg-[var(--bg-raised)]"
                              style={{ borderColor: 'var(--hairline)' }}
                            >
                              <Image
                                src={addOn.imageUrl}
                                alt={addOn.name}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            </div>
                          )}
                          {addOn.dietaryType && (
                            <VegMark type={addOn.dietaryType} />
                          )}
                          <span className="truncate text-[14px] text-[var(--text-primary)]">
                            {addOn.name}
                          </span>
                        </div>

                        <div className="flex shrink-0 items-center gap-3">
                          <span className="font-display text-[15px] font-semibold text-[var(--text-secondary)] tabular-nums">
                            {addOn.pricePaise > 0
                              ? formatPaise(addOn.pricePaise)
                              : 'Included'}
                          </span>
                          {isSingle ? (
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                                isSelected
                                  ? 'border-[var(--accent)]'
                                  : 'border-[var(--text-muted)]'
                              }`}
                            >
                              {isSelected && (
                                <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                              )}
                            </span>
                          ) : (
                            <span
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-[5px] border-2 ${
                                isSelected
                                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                  : 'border-[var(--text-muted)]'
                              }`}
                            >
                              {isSelected && (
                                <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                              )}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            );
          })}

          <div
            className="w-full min-w-0 rounded-[14px] border bg-[var(--bg-page)] p-3.5"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <label
              htmlFor="special-instructions"
              className="block text-[14px] font-semibold text-[var(--text-primary)]"
            >
              Kitchen note
            </label>
            <textarea
              id="special-instructions"
              rows={2}
              maxLength={140}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Less oil, no onions, or allergy note"
              className="mt-2 w-full rounded-[10px] border bg-[var(--bg-card)] px-3 py-2 text-[14px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              style={{ borderColor: 'var(--hairline)' }}
            />
          </div>

          {validationError && (
            <p role="alert" className="text-[13px] font-medium text-[var(--negative)]">
              {validationError}
            </p>
          )}
        </div>

        {/* Footer */}
        <div
          className="flex items-center gap-3 border-t bg-[var(--bg-card)] px-4 py-3.5"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div
            className="flex h-12 items-center rounded-[10px] border bg-[var(--bg-raised)] px-1"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="inline-flex h-10 w-9 items-center justify-center rounded-[8px] text-[var(--accent)]"
            >
              <Minus className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className="w-7 text-center font-mono text-[15px] font-semibold tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label="Increase quantity"
              className="inline-flex h-10 w-9 items-center justify-center rounded-[8px] text-[var(--accent)]"
            >
              <Plus className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex h-12 flex-1 items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 text-[15px] font-semibold text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <span>{editingCartItem ? 'Update item' : 'Add item'}</span>
            <span className="font-display text-[16px] font-semibold tabular-nums">{formatPaise(lineTotalPaise)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
