'use client';

import {
  Check,
  Flame,
  ImagePlus,
  Lock,
  Pencil,
  Plus,
  Unlock,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useMemo, useRef, useState } from 'react';
import { VegMark } from '@/components/VegMark';
import { formatPaise } from '@/lib/format';
import type {
  KitchenOrderView,
  KitchenTableOverview,
} from '@/lib/server/store';
import type { MenuData } from '@/types';
import {
  filterOrdersBySalesDate,
  SalesCalendar,
  type SalesDateFilter,
} from './SalesCalendar';

interface RevenueViewProps {
  orders: KitchenOrderView[];
  menu: MenuData;
  tables: KitchenTableOverview[];
  updatingTableCode: string | null;
  onToggleTableState: (tableCode: string, nextState: 'OPEN' | 'CLOSED') => void;
}

export function RevenueView({
  orders,
  menu,
  tables,
  updatingTableCode,
  onToggleTableState,
}: RevenueViewProps) {
  const [dateFilter, setDateFilter] = useState<SalesDateFilter>({ mode: 'all' });

  const filteredOrders = useMemo(
    () => filterOrdersBySalesDate(orders, dateFilter),
    [orders, dateFilter]
  );

  const analytics = useMemo(() => {
    const validOrders = filteredOrders.filter((o) => o.status !== 'BLOCKED');
    const totalRevenuePaise = validOrders.reduce(
      (sum, o) => sum + o.totalPaise,
      0
    );
    const dishesSold = validOrders.reduce(
      (sum, o) =>
        sum + o.items.reduce((itemSum, item) => itemSum + item.quantity, 0),
      0
    );
    const servedOrders = validOrders.filter((o) => o.status === 'SERVED').length;
    const activeOrders = validOrders.length - servedOrders;
    const avgOrderPaise =
      validOrders.length > 0
        ? Math.round(totalRevenuePaise / validOrders.length)
        : 0;

    const dishMap = new Map<
      string,
      { name: string; qty: number; revenuePaise: number }
    >();
    const categoryMap = new Map<string, number>();

    for (const order of validOrders) {
      for (const item of order.items) {
        const prev = dishMap.get(item.menuItemId) ?? {
          name: item.name,
          qty: 0,
          revenuePaise: 0,
        };
        prev.qty += item.quantity;
        prev.revenuePaise += item.lineTotalPaise;
        dishMap.set(item.menuItemId, prev);

        const menuMatch = menu.items.find((m) => m.id === item.menuItemId);
        const catId = menuMatch?.categoryId ?? 'other';
        categoryMap.set(
          catId,
          (categoryMap.get(catId) ?? 0) + item.lineTotalPaise
        );
      }
    }

    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.qty - a.qty || b.revenuePaise - a.revenuePaise)
      .slice(0, 6);

    const maxDishQty = topDishes[0]?.qty ?? 1;

    const categoryBreakdown = menu.categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
      revenuePaise: categoryMap.get(cat.id) ?? 0,
    }));

    return {
      totalRevenuePaise,
      totalOrders: validOrders.length,
      dishesSold,
      servedOrders,
      activeOrders,
      avgOrderPaise,
      topDishes,
      maxDishQty,
      categoryBreakdown,
    };
  }, [filteredOrders, menu]);

  const soldOutCount = useMemo(
    () => menu.items.filter((m) => m.isSoldOut).length,
    [menu.items]
  );
  const specialCount = useMemo(
    () => menu.items.filter((m) => m.isChefsSpecial).length,
    [menu.items]
  );

  return (
    <div className="animate-fade-rise space-y-5">
      {/* KPI Stat Cards */}
      <section aria-label="Revenue summary">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
          <div
            className="rounded-[14px] border bg-[var(--bg-card)] p-4 sm:p-5"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Total revenue
            </p>
            <p className="font-display mt-2 text-[22px] font-semibold leading-none tabular-nums text-[var(--text-primary)] sm:mt-2.5 sm:text-[28px] lg:text-[32px]">
              {formatPaise(analytics.totalRevenuePaise)}
            </p>
            <p className="mt-2 text-[12px] text-[var(--text-secondary)] tabular-nums sm:mt-2.5">
              {analytics.totalOrders}{' '}
              {analytics.totalOrders === 1 ? 'order' : 'orders'} placed
            </p>
          </div>

          <div
            className="rounded-[14px] border bg-[var(--bg-card)] p-4 sm:p-5"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Dishes sold
            </p>
            <p className="font-display mt-2 text-[22px] font-semibold leading-none tabular-nums text-[var(--text-primary)] sm:mt-2.5 sm:text-[28px] lg:text-[32px]">
              {analytics.dishesSold}
            </p>
            <p className="mt-2 text-[12px] text-[var(--text-secondary)] tabular-nums sm:mt-2.5">
              {menu.items.length - soldOutCount} of {menu.items.length} in stock
            </p>
          </div>

          <div
            className="rounded-[14px] border bg-[var(--bg-card)] p-4 sm:p-5"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              In kitchen / Served
            </p>
            <p className="font-display mt-2 text-[22px] font-semibold leading-none tabular-nums text-[var(--text-primary)] sm:mt-2.5 sm:text-[28px] lg:text-[32px]">
              {analytics.activeOrders} / {analytics.servedOrders}
            </p>
            <p className="mt-2 text-[12px] text-[var(--text-secondary)] sm:mt-2.5">
              {analytics.activeOrders} active · {analytics.servedOrders} done
            </p>
          </div>

          <div
            className="rounded-[14px] border bg-[var(--bg-card)] p-4 sm:p-5"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <p className="text-[12px] font-medium text-[var(--text-muted)]">
              Average order
            </p>
            <p className="font-display mt-2 text-[22px] font-semibold leading-none tabular-nums text-[var(--text-primary)] sm:mt-2.5 sm:text-[28px] lg:text-[32px]">
              {formatPaise(analytics.avgOrderPaise)}
            </p>
            <p className="mt-2 text-[12px] text-[var(--text-secondary)] tabular-nums sm:mt-2.5">
              {specialCount} chef&apos;s specials active
            </p>
          </div>
        </div>
      </section>

      {/* Top Selling Dishes + Sales Calendar (left) & Table Controls (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:items-start">
        <div className="space-y-4 lg:col-span-2">
          <section
            aria-label="Top selling dishes"
            className="rounded-[16px] border bg-[var(--bg-card)] p-5"
            style={{ borderColor: 'var(--hairline)' }}
          >
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[20px] font-semibold text-[var(--text-primary)]">
              Top selling dishes
            </h2>
            <span className="text-[12px] text-[var(--text-muted)]">
              Units &amp; revenue
            </span>
          </div>

          {analytics.topDishes.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[var(--text-muted)]">
              No dishes sold yet in this shift.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {analytics.topDishes.map((dish) => {
                const pct = Math.max(
                  8,
                  Math.round((dish.qty / analytics.maxDishQty) * 100)
                );
                return (
                  <div key={dish.name} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[14px]">
                      <span className="truncate font-medium text-[var(--text-primary)]">
                        {dish.name}
                      </span>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="text-[12px] text-[var(--text-muted)]">
                          {dish.qty} sold
                        </span>
                        <span className="font-display font-semibold text-[var(--text-primary)]">
                          {formatPaise(dish.revenuePaise)}
                        </span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-raised)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div
            className="mt-6 border-t pt-4"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <p className="mb-3 text-[12px] font-medium text-[var(--text-muted)]">
              Revenue by category
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
              {analytics.categoryBreakdown.map((cat) => (
                <div
                  key={cat.id}
                  className="rounded-[10px] border bg-[var(--bg-page)] px-3 py-2.5"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <p className="truncate text-[12px] text-[var(--text-muted)]">
                    {cat.name}
                  </p>
                  <p className="font-display mt-1 text-[15px] font-semibold tabular-nums text-[var(--text-primary)]">
                    {formatPaise(cat.revenuePaise)}
                  </p>
                </div>
              ))}
            </div>
          </div>
          </section>

          <SalesCalendar
            orders={orders}
            filter={dateFilter}
            onFilterChange={setDateFilter}
          />
        </div>

        <section
          aria-label="Table controls"
          className="rounded-[16px] border bg-[var(--bg-card)] p-5"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <div className="flex items-baseline justify-between">
            <h2 className="font-display text-[20px] font-semibold text-[var(--text-primary)]">
              Table controls
            </h2>
            <span className="text-[12px] text-[var(--text-muted)]">
              Live sync
            </span>
          </div>

          <div className="mt-4 space-y-2.5">
            {tables.map((t) => {
              const isOpen = t.state === 'OPEN';
              const busy = updatingTableCode === t.tableCode;
              return (
                <div
                  key={t.tableCode}
                  className="flex items-center justify-between gap-2 rounded-[10px] border bg-[var(--bg-page)] px-3.5 py-2.5"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                        {t.tableCode}
                      </span>
                      <span
                        className="rounded-[4px] px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.04em]"
                        style={{
                          color: isOpen
                            ? 'var(--positive)'
                            : 'var(--text-muted)',
                          backgroundColor: isOpen
                            ? 'rgba(34, 197, 94, 0.14)'
                            : 'var(--bg-raised)',
                        }}
                      >
                        {t.state}
                      </span>
                    </div>
                    <p className="text-[12px] text-[var(--text-muted)]">
                      {t.activeOrdersCount} active{' '}
                      {t.activeOrdersCount === 1 ? 'order' : 'orders'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onToggleTableState(
                        t.tableCode,
                        isOpen ? 'CLOSED' : 'OPEN'
                      )
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border bg-[var(--bg-card)] px-3 text-[12px] font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-raised)] disabled:opacity-60"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    {isOpen ? (
                      <>
                        <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
                        <span>Close</span>
                      </>
                    ) : (
                      <>
                        <Unlock
                          className="h-3.5 w-3.5 text-[var(--positive)]"
                          strokeWidth={1.75}
                        />
                        <span>Open</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}

interface MenuManagerViewProps {
  menu: MenuData;
  menuSearch: string;
  onMenuSearchChange: (value: string) => void;
  isAddOpen: boolean;
  onCloseAdd: () => void;
  updatingItemId: string | null;
  onToggleMenuItem: (
    itemId: string,
    patch: {
      isSoldOut?: boolean;
      isChefsSpecial?: boolean;
      isBestseller?: boolean;
      pricePaise?: number;
    }
  ) => Promise<void> | void;
  onCreateMenuItem: (input: {
    categoryId: string;
    name: string;
    description?: string;
    pricePaise: number;
    dietaryType: 'veg' | 'non_veg' | 'egg';
    spiceLevel?: 'mild' | 'medium' | 'spicy';
    imageUrl?: string;
    isChefsSpecial?: boolean;
    isBestseller?: boolean;
  }) => Promise<void>;
}

function ToggleSlider({
  checked,
  trackClass,
}: {
  checked: boolean;
  trackClass: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ease-out ${trackClass}`}
    >
      <span
        className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </span>
  );
}

export function MenuManagerView({
  menu,
  menuSearch,
  onMenuSearchChange,
  isAddOpen,
  onCloseAdd,
  updatingItemId,
  onToggleMenuItem,
  onCreateMenuItem,
}: MenuManagerViewProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [menuStatusFilter, setMenuStatusFilter] = useState<
    'all' | 'sold_out' | 'special' | 'bestseller'
  >('all');
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [editingPriceText, setEditingPriceText] = useState('');

  const [newName, setNewName] = useState('');
  const [newCategoryId, setNewCategoryId] = useState(
    menu.categories[0]?.id ?? 'cat-starters'
  );
  const [newPriceRupees, setNewPriceRupees] = useState('');
  const [newDietaryType, setNewDietaryType] = useState<
    'veg' | 'non_veg' | 'egg'
  >('veg');
  const [newSpiceLevel, setNewSpiceLevel] = useState<
    'mild' | 'medium' | 'spicy'
  >('medium');
  const [newDescription, setNewDescription] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [newIsSpecial, setNewIsSpecial] = useState(false);
  const [newIsBestseller, setNewIsBestseller] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const handleGalleryFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAddError(null);
    setIsProcessingImage(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const objectUrl = URL.createObjectURL(file);
        const img = new window.Image();
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          const maxDim = 480;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Could not process image.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Unsupported or corrupted image file.'));
        };
        img.src = objectUrl;
      });
      setNewImageUrl(dataUrl);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : 'Unable to load image.'
      );
    } finally {
      setIsProcessingImage(false);
      e.target.value = '';
    }
  };

  const startPriceEdit = (itemId: string, pricePaise: number) => {
    setEditingPriceId(itemId);
    setEditingPriceText(String(Math.round(pricePaise / 100)));
  };

  const commitPriceEdit = async (itemId: string) => {
    const parsed = Number(editingPriceText);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    const pricePaise = Math.round(parsed * 100);
    await onToggleMenuItem(itemId, { pricePaise });
    setEditingPriceId(null);
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError(null);
    const parsedRupees = Number(newPriceRupees);
    if (!newName.trim()) {
      setAddError('Please enter a dish name.');
      return;
    }
    if (!Number.isFinite(parsedRupees) || parsedRupees <= 0) {
      setAddError('Please enter a valid price in ₹.');
      return;
    }
    setIsCreating(true);
    try {
      await onCreateMenuItem({
        categoryId: newCategoryId,
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        pricePaise: Math.round(parsedRupees * 100),
        dietaryType: newDietaryType,
        spiceLevel: newSpiceLevel,
        imageUrl: newImageUrl.trim() || undefined,
        isChefsSpecial: newIsSpecial,
        isBestseller: newIsBestseller,
      });
      onCloseAdd();
      setNewName('');
      setNewPriceRupees('');
      setNewDescription('');
      setNewImageUrl('');
      setNewIsSpecial(false);
      setNewIsBestseller(false);
    } catch (err) {
      setAddError(
        err instanceof Error ? err.message : 'Unable to add dish right now.'
      );
    } finally {
      setIsCreating(false);
    }
  };

  const filteredItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menu.items.filter((item) => {
      if (
        selectedCategoryId !== 'all' &&
        item.categoryId !== selectedCategoryId
      ) {
        return false;
      }
      if (menuStatusFilter === 'sold_out' && !item.isSoldOut) return false;
      if (menuStatusFilter === 'special' && !item.isChefsSpecial) return false;
      if (menuStatusFilter === 'bestseller' && !item.isBestseller) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menu.items, menuSearch, selectedCategoryId, menuStatusFilter]);

  const soldOutCount = useMemo(
    () => menu.items.filter((m) => m.isSoldOut).length,
    [menu.items]
  );
  const specialCount = useMemo(
    () => menu.items.filter((m) => m.isChefsSpecial).length,
    [menu.items]
  );
  const bestsellerCount = useMemo(
    () => menu.items.filter((m) => m.isBestseller).length,
    [menu.items]
  );

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of menu.items) {
      counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [menu.items]);

  return (
    <>
    <section
      aria-label="Menu stock and specials"
      className="animate-fade-rise rounded-[16px] border bg-[var(--bg-card)] p-4 sm:p-5"
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-[20px] font-semibold text-[var(--text-primary)]">
          Menu stock &amp; Chef&apos;s special
        </h2>
      </div>

      {/* Category Tabs */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setSelectedCategoryId('all');
            setMenuStatusFilter('all');
            onMenuSearchChange('');
          }}
          className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-[13px] font-medium transition-colors ${
            selectedCategoryId === 'all'
              ? 'border-emerald-400/80 bg-[var(--bg-raised)] text-[var(--text-primary)] shadow-[inset_0_-2px_0_0_rgba(52,211,153,0.85)]'
              : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          style={
            selectedCategoryId === 'all'
              ? undefined
              : { borderColor: 'var(--hairline)' }
          }
        >
          <span>All ({menu.items.length})</span>
        </button>
        {menu.categories.map((cat) => {
          const count = categoryCounts.get(cat.id) ?? 0;
          const active = selectedCategoryId === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategoryId(cat.id);
                if (menuStatusFilter === 'sold_out') {
                  setMenuStatusFilter('all');
                }
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-[13px] font-medium transition-colors ${
                active
                  ? 'border-emerald-400/80 bg-[var(--bg-raised)] text-[var(--text-primary)] shadow-[inset_0_-2px_0_0_rgba(52,211,153,0.85)]'
                  : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
              style={active ? undefined : { borderColor: 'var(--hairline)' }}
            >
              <span>
                {cat.name} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Separate Status & Tag Filters */}
      <div
        className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.07em] text-[var(--text-muted)]">
          Filters:
        </span>

        <button
          type="button"
          onClick={() =>
            setMenuStatusFilter((f) => (f === 'special' ? 'all' : 'special'))
          }
          className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-[13px] font-medium transition-colors ${
            menuStatusFilter === 'special'
              ? 'border-amber-400/80 bg-amber-950/40 text-amber-300'
              : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          style={
            menuStatusFilter === 'special'
              ? undefined
              : { borderColor: 'var(--hairline)' }
          }
        >
          <Image
            src="/images/icons/chef-special.png"
            alt=""
            width={14}
            height={14}
            className="h-3.5 w-3.5 shrink-0 object-contain"
          />
          <span>Chef&apos;s special ({specialCount})</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setMenuStatusFilter((f) =>
              f === 'bestseller' ? 'all' : 'bestseller'
            )
          }
          className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-[13px] font-medium transition-colors ${
            menuStatusFilter === 'bestseller'
              ? 'border-[var(--gold)] bg-[var(--bg-raised)] text-[var(--gold)]'
              : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          style={
            menuStatusFilter === 'bestseller'
              ? undefined
              : { borderColor: 'var(--hairline)' }
          }
        >
          <Flame
            className="h-3.5 w-3.5 shrink-0 text-[var(--gold)]"
            strokeWidth={1.75}
          />
          <span>Bestseller ({bestsellerCount})</span>
        </button>

        <button
          type="button"
          onClick={() =>
            setMenuStatusFilter((f) => (f === 'sold_out' ? 'all' : 'sold_out'))
          }
          className={`inline-flex h-9 items-center gap-1.5 rounded-[9px] border px-3 text-[13px] font-medium transition-colors ${
            menuStatusFilter === 'sold_out'
              ? 'border-[var(--negative)] bg-[var(--bg-raised)] text-[var(--negative)]'
              : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
          style={
            menuStatusFilter === 'sold_out'
              ? undefined
              : { borderColor: 'var(--hairline)' }
          }
        >
          <X
            className="h-3.5 w-3.5 shrink-0 text-[var(--negative)]"
            strokeWidth={2.25}
          />
          <span>Out of stock ({soldOutCount})</span>
        </button>

        {menuStatusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => setMenuStatusFilter('all')}
            className="ml-auto h-8 rounded-[8px] px-2.5 text-[12px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
          >
            Clear filter
          </button>
        )}
      </div>

      {/* Dish Rows */}
      {filteredItems.length === 0 ? (
        <div
          className="mt-4 flex flex-col items-center justify-center rounded-[12px] border px-4 py-12 text-center"
          style={{
            backgroundColor: 'var(--bg-page)',
            borderColor: 'var(--hairline)',
          }}
        >
          <p className="text-[15px] font-semibold text-[var(--text-primary)]">
            No matching dishes
          </p>
          <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
            No dishes match the current category or status filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategoryId('all');
              setMenuStatusFilter('all');
              onMenuSearchChange('');
            }}
            className="mt-4 h-9 rounded-[8px] bg-[var(--text-primary)] px-4 text-[13px] font-semibold text-[var(--bg-card)] transition-opacity hover:opacity-90"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {filteredItems.map((item) => {
            const busy = updatingItemId === item.id;
            const isVeg = item.dietaryType === 'veg';
            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-[14px] border bg-[var(--bg-page)] p-3.5 transition-opacity ${
                  item.isSoldOut ? 'opacity-75' : ''
                }`}
                style={{ borderColor: 'var(--hairline)' }}
              >
                {/* Top: Image + Diet Badge + Name + Price */}
                <div className="flex items-center gap-3">
                  <div
                    className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] border bg-[var(--bg-raised)]"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="56px"
                      unoptimized={item.imageUrl.startsWith('data:')}
                      className={`object-cover ${
                        item.isSoldOut ? 'grayscale' : ''
                      }`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-[7px] border bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)]"
                        style={{ borderColor: 'var(--hairline)' }}
                      >
                        <VegMark type={item.dietaryType} />
                        <span>
                          {isVeg
                            ? 'Veg'
                            : item.dietaryType === 'egg'
                              ? 'Egg'
                              : 'Non-veg'}
                        </span>
                      </span>
                      <p className="truncate text-[14px] font-semibold text-[var(--text-primary)]">
                        {item.name}
                      </p>
                    </div>

                    {editingPriceId === item.id ? (
                      <div className="mt-1.5 flex items-center gap-1.5">
                        <div
                          className="flex h-7 w-24 items-center rounded-[7px] border bg-[var(--bg-card)] px-2"
                          style={{ borderColor: 'var(--hairline)' }}
                        >
                          <span className="text-[12px] font-semibold text-[var(--text-muted)]">
                            ₹
                          </span>
                          <input
                            type="number"
                            min={1}
                            step={1}
                            autoFocus
                            value={editingPriceText}
                            onChange={(e) =>
                              setEditingPriceText(e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                void commitPriceEdit(item.id);
                              } else if (e.key === 'Escape') {
                                setEditingPriceId(null);
                              }
                            }}
                            aria-label={`Edit price for ${item.name}`}
                            className="ml-1 w-full bg-transparent text-[13px] font-semibold tabular-nums text-[var(--text-primary)] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void commitPriceEdit(item.id)}
                          aria-label="Save price"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-emerald-600 text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingPriceId(null)}
                          aria-label="Cancel price edit"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] border bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          style={{ borderColor: 'var(--hairline)' }}
                        >
                          <X className="h-3.5 w-3.5" strokeWidth={2} />
                        </button>
                      </div>
                    ) : (
                      <div className="mt-1 flex items-center gap-2">
                        <p className="font-display text-[15px] font-bold tabular-nums text-[var(--text-primary)]">
                          {formatPaise(item.pricePaise)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            startPriceEdit(item.id, item.pricePaise)
                          }
                          aria-label={`Edit price for ${item.name}`}
                          className="inline-flex h-6 items-center gap-1 rounded-[6px] border bg-[var(--bg-card)] px-2 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                          style={{ borderColor: 'var(--hairline)' }}
                        >
                          <Pencil className="h-3 w-3" strokeWidth={1.75} />
                          <span>Edit</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom: Chef's Special, Bestseller & In Stock Pill Switches */}
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {/* Chef's Special Toggle Slider */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onToggleMenuItem(item.id, {
                        isChefsSpecial: !item.isChefsSpecial,
                      })
                    }
                    aria-pressed={Boolean(item.isChefsSpecial)}
                    className={`flex h-10 items-center justify-between gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-semibold transition-colors duration-200 disabled:opacity-50 ${
                      item.isChefsSpecial
                        ? 'border-emerald-500/50 bg-[var(--bg-raised)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                    }`}
                    style={
                      item.isChefsSpecial
                        ? undefined
                        : { borderColor: 'var(--hairline)' }
                    }
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <Image
                        src="/images/icons/chef-special.png"
                        alt=""
                        width={14}
                        height={14}
                        className={`h-3.5 w-3.5 shrink-0 object-contain transition-opacity duration-200 ${
                          item.isChefsSpecial ? 'opacity-100' : 'opacity-80'
                        }`}
                      />
                      <span className="truncate">Chef&apos;s Special</span>
                    </span>

                    <ToggleSlider
                      checked={Boolean(item.isChefsSpecial)}
                      trackClass={
                        item.isChefsSpecial
                          ? 'bg-emerald-500'
                          : 'bg-[var(--bg-card)]'
                      }
                    />
                  </button>

                  {/* Bestseller Toggle Slider */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onToggleMenuItem(item.id, {
                        isBestseller: !item.isBestseller,
                      })
                    }
                    aria-pressed={Boolean(item.isBestseller)}
                    className={`flex h-10 items-center justify-between gap-1.5 rounded-[10px] border px-2.5 text-[12px] font-semibold transition-colors duration-200 disabled:opacity-50 ${
                      item.isBestseller
                        ? 'border-emerald-500/50 bg-[var(--bg-raised)] text-[var(--text-primary)]'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]'
                    }`}
                    style={
                      item.isBestseller
                        ? undefined
                        : { borderColor: 'var(--hairline)' }
                    }
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      <Flame
                        className="h-3.5 w-3.5 shrink-0 text-[var(--gold)] transition-colors duration-200"
                        strokeWidth={1.75}
                      />
                      <span className="truncate">Bestseller</span>
                    </span>

                    <ToggleSlider
                      checked={Boolean(item.isBestseller)}
                      trackClass={
                        item.isBestseller
                          ? 'bg-emerald-500'
                          : 'bg-[var(--bg-card)]'
                      }
                    />
                  </button>

                  {/* In Stock / Out of Stock Toggle Slider */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onToggleMenuItem(item.id, {
                        isSoldOut: !item.isSoldOut,
                      })
                    }
                    aria-pressed={!item.isSoldOut}
                    className={`col-span-2 flex h-10 items-center justify-between gap-1.5 rounded-[10px] border px-3 text-[12px] font-semibold transition-colors duration-200 disabled:opacity-50 ${
                      item.isSoldOut
                        ? 'border-red-500/50 bg-[#7F1D1D]/70 text-red-200'
                        : 'border-emerald-500/50 bg-[#15803D] text-white'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 truncate">
                      {item.isSoldOut ? (
                        <X className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
                      ) : (
                        <Check
                          className="h-3.5 w-3.5 shrink-0"
                          strokeWidth={2.25}
                        />
                      )}
                      <span className="truncate">
                        {item.isSoldOut ? 'Out of Stock' : 'In Stock'}
                      </span>
                    </span>

                    <ToggleSlider
                      checked={!item.isSoldOut}
                      trackClass={
                        item.isSoldOut
                          ? 'bg-red-950/90'
                          : 'bg-emerald-400/80'
                      }
                    />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>

      {/* New Dish Modal */}
      {isAddOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-dish-title"
        >
          <div
            className="w-full max-w-lg rounded-[16px] border bg-[var(--bg-card)] p-5 shadow-2xl"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3
                  id="new-dish-title"
                  className="font-display text-[19px] font-semibold text-[var(--text-primary)]"
                >
                  Add new dish
                </h3>
                <p className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                  Publishes immediately to the live customer menu
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddError(null);
                  onCloseAdd();
                }}
                aria-label="Close modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-[9px] border bg-[var(--bg-page)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Dish name *
                  </span>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Truffle Butter Naan"
                    className="mt-1 h-10 w-full rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Category *
                  </span>
                  <select
                    value={newCategoryId}
                    onChange={(e) => setNewCategoryId(e.target.value)}
                    className="mt-1 h-10 w-full rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    {menu.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Price (₹) *
                  </span>
                  <input
                    type="number"
                    required
                    min={1}
                    step={1}
                    value={newPriceRupees}
                    onChange={(e) => setNewPriceRupees(e.target.value)}
                    placeholder="e.g. 245"
                    className="mt-1 h-10 w-full rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  />
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Dietary type
                  </span>
                  <select
                    value={newDietaryType}
                    onChange={(e) =>
                      setNewDietaryType(
                        e.target.value as 'veg' | 'non_veg' | 'egg'
                      )
                    }
                    className="mt-1 h-10 w-full rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <option value="veg">Veg</option>
                    <option value="non_veg">Non-veg</option>
                    <option value="egg">Egg</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Spice level
                  </span>
                  <select
                    value={newSpiceLevel}
                    onChange={(e) =>
                      setNewSpiceLevel(
                        e.target.value as 'mild' | 'medium' | 'spicy'
                      )
                    }
                    className="mt-1 h-10 w-full rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <option value="mild">Mild</option>
                    <option value="medium">Medium</option>
                    <option value="spicy">Spicy</option>
                  </select>
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Description
                  </span>
                  <textarea
                    rows={2}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="Short appetizing description..."
                    className="mt-1 w-full rounded-[9px] border bg-[var(--bg-page)] px-3 py-2 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  />
                </label>

                <div className="sm:col-span-2">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    Dish photo (optional — upload from gallery or paste URL)
                  </span>

                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleGalleryFileChange}
                    className="hidden"
                  />

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isProcessingImage}
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-raised)] disabled:opacity-50"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <ImagePlus className="h-4 w-4 text-[#3B82F6]" strokeWidth={1.85} />
                      <span>
                        {isProcessingImage ? 'Loading...' : 'Choose from gallery'}
                      </span>
                    </button>

                    <input
                      type="text"
                      value={newImageUrl.startsWith('data:') ? '' : newImageUrl}
                      onChange={(e) => setNewImageUrl(e.target.value)}
                      placeholder="or paste image URL..."
                      className="h-10 min-w-0 flex-1 rounded-[9px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                      style={{ borderColor: 'var(--hairline)' }}
                    />
                  </div>

                  {newImageUrl && (
                    <div
                      className="mt-2 flex items-center justify-between gap-3 rounded-[10px] border bg-[var(--bg-page)] p-2"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div
                          className="relative h-12 w-12 shrink-0 overflow-hidden rounded-[8px] border bg-[var(--bg-raised)]"
                          style={{ borderColor: 'var(--hairline)' }}
                        >
                          <Image
                            src={newImageUrl}
                            alt="Selected dish preview"
                            fill
                            sizes="48px"
                            unoptimized={
                              newImageUrl.startsWith('data:') ||
                              newImageUrl.startsWith('http')
                            }
                            className="object-cover"
                          />
                        </div>
                        <span className="truncate text-[12px] text-[var(--text-secondary)]">
                          {newImageUrl.startsWith('data:')
                            ? 'Gallery photo ready'
                            : newImageUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setNewImageUrl('')}
                        className="shrink-0 rounded-[7px] px-2.5 py-1 text-[12px] font-medium text-[var(--negative)] hover:bg-[var(--bg-raised)]"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={newIsSpecial}
                    onChange={(e) => setNewIsSpecial(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>Chef&apos;s Special</span>
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[var(--text-primary)]">
                  <input
                    type="checkbox"
                    checked={newIsBestseller}
                    onChange={(e) => setNewIsBestseller(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>Bestseller</span>
                </label>
              </div>

              {addError && (
                <p className="rounded-[8px] border border-red-500/40 bg-red-950/50 px-3 py-2 text-[12px] font-medium text-red-300">
                  {addError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setAddError(null);
                    onCloseAdd();
                  }}
                  className="h-10 rounded-[9px] border bg-[var(--bg-page)] px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[9px] bg-[#2563EB] px-4 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" strokeWidth={2.2} />
                  <span>{isCreating ? 'Adding...' : 'Add dish'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
