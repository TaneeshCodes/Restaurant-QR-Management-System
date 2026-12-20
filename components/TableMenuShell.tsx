'use client';

import { ChevronDown, ChevronUp, ShoppingBag, UtensilsCrossed, X } from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { apiClient } from '@/lib/api';
import { formatPaise } from '@/lib/format';
import { useMenuStore } from '@/lib/store/useMenuStore';
import type {
  CartItem,
  MenuData,
  MenuItem,
  Order,
  PlaceOrderItemPayload,
  Proof,
  Restaurant,
  TableSession,
  TableStateResponse,
} from '@/types';
import { CartSheet } from './CartSheet';
import { EmptyFilterState, ErrorState } from './EmptyErrorStates';
import { type DietaryFilter, FilterBar } from './FilterBar';
import { Header } from './Header';
import { ItemCustomisationSheet } from './ItemCustomisationSheet';
import { JoinTablePinScreen } from './JoinTablePinScreen';
import { MenuItemCard } from './MenuItemCard';
import { MenuSkeleton } from './MenuSkeleton';
import { OrderConfirmationOverlay } from './OrderConfirmationOverlay';
import { OrderTrackingView } from './OrderTrackingView';
import { TableBillView } from './TableBillView';
import { TableStatusBanner } from './TableStatusBanner';

export interface TableInitialData {
  restaurant: Restaurant;
  menu: MenuData;
  tableState: TableStateResponse;
  session: TableSession;
  orders: Order[];
}

interface TableMenuShellProps {
  restaurantSlug: string;
  tableCode: string;
  nfcToken?: string;
  qrToken?: string;
  initialData?: TableInitialData;
}

function subscribeToColorScheme(callback: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

export function TableMenuShell({
  restaurantSlug,
  tableCode,
  nfcToken,
  qrToken,
  initialData,
}: TableMenuShellProps) {
  const tableKey = `${restaurantSlug}::${tableCode.toUpperCase()}`;

  const {
    cartByTable,
    restaurant: storeRestaurant,
    menu: storeMenu,
    tableState: storeTableState,
    session: storeSession,
    orders: storeOrders,
    activeScreen,
    isLoading: storeIsLoading,
    error,
    addCartItem,
    updateCartQuantity,
    removeCartItem,
    replaceCartItem,
    clearCart,
    setInitialData,
    setSession,
    setMenu,
    setTableLifecycle,
    setOrders,
    addOrder,
    setActiveScreen,
    setBillRequested,
    setLoading,
    setError,
  } = useMenuStore();

  const restaurant = storeRestaurant ?? initialData?.restaurant ?? null;
  const menu = storeMenu ?? initialData?.menu ?? null;
  const tableState = storeTableState ?? initialData?.tableState ?? null;
  const session = storeSession ?? initialData?.session ?? null;
  const orders = storeSession ? storeOrders : (initialData?.orders ?? storeOrders);
  const isLoading = initialData ? false : storeIsLoading;

  const cartItems = useMemo(
    () => cartByTable[tableKey] ?? [],
    [cartByTable, tableKey]
  );

  // Local UI state
  const [searchQuery, setSearchQuery] = useState('');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const [bestsellerOnly, setBestsellerOnly] = useState(false);
  const [chefsSpecialOnly, setChefsSpecialOnly] = useState(false);
  const [activeCategoryId, setActiveCategoryId] = useState('all');
  const [collapsedCategories, setCollapsedCategories] = useState<
    Record<string, boolean>
  >({});
  const [menuJumpOpen, setMenuJumpOpen] = useState(false);
  const [customisingItem, setCustomisingItem] = useState<MenuItem | null>(null);
  const [editingCartItem, setEditingCartItem] = useState<CartItem | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<import('@/types').Order | null>(
    null
  );
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [isCallingWaiter, setIsCallingWaiter] = useState(false);
  const [waterRequested, setWaterRequested] = useState(false);
  const [isRequestingWater, setIsRequestingWater] = useState(false);
  const systemPrefersDark = useSyncExternalStore(
    subscribeToColorScheme,
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(null);
  const isDark = themeOverride ? themeOverride === 'dark' : systemPrefersDark;

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const stickyHeaderRef = useRef<HTMLDivElement | null>(null);
  const isProgrammaticScrollRef = useRef<boolean>(false);
  const scrollAnimFrameRef = useRef<number | null>(null);

  const toggleTheme = () => {
    const nextDark = !isDark;
    const root = document.documentElement;
    root.classList.add('no-theme-transition');
    root.classList.remove('light', 'dark');
    root.classList.add(nextDark ? 'dark' : 'light');
    setThemeOverride(nextDark ? 'dark' : 'light');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('no-theme-transition');
      });
    });
  };

  const getOptionalLocation = useCallback(
    (): Promise<{ lat: number; lng: number } | undefined> =>
      new Promise((resolve) => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) {
          resolve(undefined);
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
            }),
          () => resolve(undefined),
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 120000 }
        );
      }),
    []
  );

  const fetchAndHydrate = useCallback(async () => {
    const proofs: Proof[] = nfcToken ? ['nfc'] : [];
    const locationPromise = getOptionalLocation();
    const restaurantPromise = apiClient.getRestaurant(restaurantSlug);
    const menuPromise = apiClient.getMenu(restaurantSlug);

    const location = await locationPromise;
    const [restData, menuData, sessionData] = await Promise.all([
      restaurantPromise,
      menuPromise,
      apiClient.createOrJoinSession(
        restaurantSlug,
        tableCode,
        proofs,
        qrToken,
        location
      ),
    ]);
    const [stateData, existingOrders] = await Promise.all([
      apiClient.getTableState(restaurantSlug, tableCode, qrToken),
      apiClient.getOrders(sessionData.sessionId),
    ]);

    setInitialData({
      restaurant: restData,
      menu: menuData,
      tableState: stateData,
      session: sessionData,
      orders: existingOrders,
    });

    if (menuData.categories[0]) {
      setActiveCategoryId('all');
    }
  }, [restaurantSlug, tableCode, nfcToken, qrToken, getOptionalLocation, setInitialData]);

  const handleRetry = useCallback(() => {
    setLoading(true);
    fetchAndHydrate().catch((err) => {
      setError(err instanceof Error ? err.message : 'Unable to load menu.');
    });
  }, [fetchAndHydrate, setLoading, setError]);

  const hydratedRef = useRef(false);

  useEffect(() => {
    if (initialData && !hydratedRef.current) {
      hydratedRef.current = true;
      setInitialData(initialData);
      return;
    }
    let active = true;
    const run = async () => {
      try {
        await fetchAndHydrate();
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load menu.');
        }
      }
    };
    const timer = setTimeout(() => {
      void run();
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [initialData, setInitialData, fetchAndHydrate, setError]);

  // Subscribe to live order, menu availability, and table state updates
  useEffect(() => {
    if (!session?.sessionId) return;
    const es = new EventSource(
      `/api/orders/stream?sessionId=${encodeURIComponent(
        session.sessionId
      )}&restaurantSlug=${encodeURIComponent(
        restaurantSlug
      )}&tableCode=${encodeURIComponent(tableCode)}`
    );
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          type?: string;
          orders?: import('@/types').Order[];
          sessionState?: {
            billRequested?: boolean;
            billPaid?: boolean;
            billPaymentMethod?: import('@/types').BillPaymentMethod;
          } | null;
          menu?: import('@/types').MenuData;
          tableState?: import('@/types').TableStateResponse;
        };
        if (payload.type === 'orders' && Array.isArray(payload.orders)) {
          setOrders(payload.orders);
          if (payload.sessionState?.billRequested) {
            setBillRequested(payload.sessionState.billPaymentMethod);
          }
        } else if (payload.type === 'menu' && payload.menu) {
          setMenu(payload.menu);
        } else if (payload.type === 'table' && payload.tableState) {
          setTableLifecycle(payload.tableState.state);
        }
      } catch {
        // Ignore malformed SSE frame
      }
    };
    const refreshOrders = () => {
      void apiClient
        .getOrdersWithState(session.sessionId)
        .then(({ orders: latest, sessionState }) => {
          setOrders(latest);
          if (sessionState?.billRequested) {
            setBillRequested(sessionState.billPaymentMethod);
          }
        })
        .catch(() => {});
    };

    const pollTimer = setInterval(refreshOrders, 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshOrders();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      es.close();
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [
    session?.sessionId,
    restaurantSlug,
    tableCode,
    setOrders,
    setMenu,
    setTableLifecycle,
    setBillRequested,
  ]);

  // Filtered categories & items
  const filteredGroups = useMemo(() => {
    if (!menu) return [];
    const q = searchQuery.trim().toLowerCase();

    return [...menu.categories]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((category) => {
        const items = menu.items.filter((item) => {
          if (item.categoryId !== category.id) return false;
          if (dietaryFilter !== 'all' && item.dietaryType !== dietaryFilter) {
            return false;
          }
          if (bestsellerOnly && !item.isBestseller) return false;
          if (chefsSpecialOnly && !item.isChefsSpecial) return false;
          if (q) {
            const hay = `${item.name} ${item.description}`.toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        });
        return { category, items };
      })
      .filter((g) => g.items.length > 0);
  }, [menu, searchQuery, dietaryFilter, bestsellerOnly, chefsSpecialOnly]);

  // Scroll-spy for active category in the floating Menu jump sheet
  useEffect(() => {
    if (activeScreen !== 'menu' || filteredGroups.length === 0) {
      return;
    }

    let ticking = false;
    const updateActiveFromScroll = () => {
      ticking = false;
      if (isProgrammaticScrollRef.current) return;
      const stickyHeight = stickyHeaderRef.current?.offsetHeight ?? 116;
      const stickyOffset = stickyHeight + 20;
      let currentId = filteredGroups[0].category.id;
      for (const group of filteredGroups) {
        const el = sectionRefs.current[group.category.id];
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= stickyOffset) {
            currentId = group.category.id;
          }
        }
      }
      setActiveCategoryId((prev) => (prev === currentId ? prev : currentId));
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateActiveFromScroll);
      }
    };

    const cancelProgrammaticOnUserInput = () => {
      if (scrollAnimFrameRef.current !== null) {
        cancelAnimationFrame(scrollAnimFrameRef.current);
        scrollAnimFrameRef.current = null;
        isProgrammaticScrollRef.current = false;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', cancelProgrammaticOnUserInput, { passive: true });
    window.addEventListener('touchstart', cancelProgrammaticOnUserInput, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', cancelProgrammaticOnUserInput);
      window.removeEventListener('touchstart', cancelProgrammaticOnUserInput);
    };
  }, [activeScreen, filteredGroups]);

  const animateScrollToY = (targetY: number) => {
    if (scrollAnimFrameRef.current !== null) {
      cancelAnimationFrame(scrollAnimFrameRef.current);
    }

    const startY = window.scrollY;
    const distance = targetY - startY;
    if (Math.abs(distance) < 2) {
      isProgrammaticScrollRef.current = false;
      return;
    }

    isProgrammaticScrollRef.current = true;
    const duration = Math.min(520, Math.max(280, Math.abs(distance) * 0.35));
    let startTime: number | null = null;

    const step = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth quartic ease-out rounded to whole pixels to prevent subpixel text/border shake
      const eased = 1 - Math.pow(1 - t, 4);
      window.scrollTo(0, Math.round(startY + distance * eased));

      if (t < 1) {
        scrollAnimFrameRef.current = requestAnimationFrame(step);
      } else {
        scrollAnimFrameRef.current = null;
        isProgrammaticScrollRef.current = false;
      }
    };

    scrollAnimFrameRef.current = requestAnimationFrame(step);
  };

  const handleSelectCategory = (categoryId: string) => {
    setActiveCategoryId(categoryId);
    setMenuJumpOpen(false);
    setCollapsedCategories((prev) => ({ ...prev, [categoryId]: false }));

    requestAnimationFrame(() => {
      const el = sectionRefs.current[categoryId];
      if (el) {
        const stickyHeight = stickyHeaderRef.current?.offsetHeight ?? 116;
        const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - stickyHeight);
        animateScrollToY(y);
      }
    });
  };

  const toggleCategoryCollapse = (categoryId: string) => {
    setCollapsedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const getItemQuantityInCart = (menuItemId: string) =>
    cartItems
      .filter((c) => c.menuItemId === menuItemId)
      .reduce((sum, c) => sum + c.quantity, 0);

  const handleQuickAdd = useCallback((item: MenuItem) => {
    setEditingCartItem(null);
    setCustomisingItem(item);
  }, []);

  const handleIncrement = useCallback(
    (item: MenuItem) => {
      const matching = cartItems.filter((c) => c.menuItemId === item.id);
      if (matching.length === 1 && !item.variants?.length && !item.addOnGroups?.length) {
        updateCartQuantity(tableKey, matching[0].cartKey, 1);
      } else {
        setEditingCartItem(null);
        setCustomisingItem(item);
      }
    },
    [cartItems, tableKey, updateCartQuantity]
  );

  const handleDecrement = useCallback(
    (item: MenuItem) => {
      const matching = cartItems.filter((c) => c.menuItemId === item.id);
      if (matching.length > 0) {
        const last = matching[matching.length - 1];
        updateCartQuantity(tableKey, last.cartKey, -1);
      }
    },
    [cartItems, tableKey, updateCartQuantity]
  );

  const submitOrderToServer = async () => {
    if (!session) return;
    setOrderError(null);
    setIsPlacingOrder(true);
    try {
      // Send only item IDs, option IDs, and quantities — never client prices
      const payload: PlaceOrderItemPayload[] = cartItems.map((c) => ({
        menuItemId: c.menuItemId,
        variantId: c.variantId,
        addOnIds: c.addOnIds,
        quantity: c.quantity,
        specialInstructions: c.specialInstructions,
      }));
      const location = await getOptionalLocation();
      const placed = await apiClient.placeOrder(
        session.sessionId,
        payload,
        location
      );
      addOrder(placed);
      clearCart(tableKey);
      setCartOpen(false);
      setConfirmedOrder(placed);
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handlePlaceOrderClick = () => {
    if (!session || session.state === 'CLOSED') return;
    void submitOrderToServer();
  };

  const handleCallWaiter = async () => {
    if (!session || isCallingWaiter) return;
    setIsCallingWaiter(true);
    try {
      await apiClient.callWaiter(session.sessionId);
      setWaiterCalled(true);
    } finally {
      setIsCallingWaiter(false);
    }
  };

  const handleRequestWater = async () => {
    if (!session || isRequestingWater) return;
    setIsRequestingWater(true);
    try {
      await apiClient.requestWater(session.sessionId);
      setWaterRequested(true);
    } finally {
      setIsRequestingWater(false);
    }
  };

  if (isLoading) {
    return <MenuSkeleton />;
  }

  if (error || !restaurant || !menu || !tableState || !session) {
    return (
      <ErrorState
        message={error ?? 'Unable to connect to the table session.'}
        onRetry={handleRetry}
      />
    );
  }

  if (session.requiresPin && !session.isMember) {
    return (
      <JoinTablePinScreen
        restaurant={restaurant}
        tableCode={tableCode}
        sessionId={session.sessionId}
        onJoined={(updated) => setSession(updated)}
      />
    );
  }

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartSubtotalPaise = cartItems.reduce(
    (sum, i) => sum + i.unitPricePaise * i.quantity,
    0
  );
  const themeFontStyle = {
    ...(restaurant.theme?.fonts?.display
      ? { '--font-display': restaurant.theme.fonts.display }
      : {}),
    ...(restaurant.theme?.fonts?.body
      ? { '--font-body': restaurant.theme.fonts.body }
      : {}),
  } as React.CSSProperties;

  return (
    <div className="min-h-screen bg-[var(--bg-page)] pb-24" style={themeFontStyle}>
      <div ref={stickyHeaderRef} className="sticky top-0 z-30">
        <Header
          restaurant={restaurant}
          tableCode={tableCode}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          activeScreen={activeScreen}
          onChangeScreen={setActiveScreen}
          orderCount={orders.length}
          isDark={isDark}
          onToggleTheme={toggleTheme}
        />
      </div>

      {activeScreen === 'menu' && (
        <main className="mx-auto max-w-5xl">
          <TableStatusBanner
            state={session.state}
            proofs={session.proofs}
            joinPin={session.joinPin}
            orderCount={orders.length}
            waiterCalled={waiterCalled}
            isCallingWaiter={isCallingWaiter}
            waterRequested={waterRequested}
            isRequestingWater={isRequestingWater}
            onTrackOrder={() => setActiveScreen('orders')}
            onCallWaiter={handleCallWaiter}
            onRequestWater={handleRequestWater}
          />

          <FilterBar
            dietaryFilter={dietaryFilter}
            onDietaryChange={setDietaryFilter}
            bestsellerOnly={bestsellerOnly}
            onToggleBestseller={() => setBestsellerOnly((v) => !v)}
            chefsSpecialOnly={chefsSpecialOnly}
            onToggleChefsSpecial={() => setChefsSpecialOnly((v) => !v)}
          />

          {filteredGroups.length === 0 ? (
            <EmptyFilterState
              onResetFilters={() => {
                setSearchQuery('');
                setDietaryFilter('all');
                setBestsellerOnly(false);
                setChefsSpecialOnly(false);
                setActiveCategoryId('all');
              }}
            />
          ) : (
            <div className="divide-y px-4 sm:px-6" style={{ borderColor: 'var(--hairline)' }}>
              {filteredGroups.map(({ category, items }, groupIndex) => {
                const isCollapsed = Boolean(collapsedCategories[category.id]);
                return (
                  <section
                    key={category.id}
                    ref={(node) => {
                      sectionRefs.current[category.id] = node;
                    }}
                    aria-labelledby={`heading-${category.id}`}
                    className="animate-fade-rise py-4 sm:py-5"
                    style={{
                      animationDelay: `${Math.min(groupIndex, 4) * 45}ms`,
                      borderColor: 'var(--hairline)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCategoryCollapse(category.id)}
                      aria-expanded={!isCollapsed}
                      className="flex w-full items-center justify-between py-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      <div className="flex items-baseline gap-2">
                        <h2
                          id={`heading-${category.id}`}
                          className="font-display text-[22px] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--text-primary)] sm:text-[24px]"
                        >
                          {category.name}
                        </h2>
                        <span className="text-[13px] font-medium text-[var(--text-muted)] tabular-nums">
                          ({items.length})
                        </span>
                      </div>
                      {isCollapsed ? (
                        <ChevronDown
                          className="h-5 w-5 text-[var(--text-secondary)]"
                          strokeWidth={1.75}
                        />
                      ) : (
                        <ChevronUp
                          className="h-5 w-5 text-[var(--text-secondary)]"
                          strokeWidth={1.75}
                        />
                      )}
                    </button>

                    {!isCollapsed && (
                      <div className="mt-1 grid grid-cols-1 md:grid-cols-2 md:gap-x-8">
                        {items.map((item, idx) => (
                          <MenuItemCard
                            key={item.id}
                            item={item}
                            quantityInCart={getItemQuantityInCart(item.id)}
                            onAdd={handleQuickAdd}
                            onIncrement={handleIncrement}
                            onDecrement={handleDecrement}
                            isLast={idx === items.length - 1}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </main>
      )}

      {activeScreen === 'orders' && (
        <OrderTrackingView
          orders={orders}
          onBackToMenu={() => setActiveScreen('menu')}
          onViewBill={() => setActiveScreen('bill')}
        />
      )}

      {activeScreen === 'bill' && (
        <TableBillView
          restaurant={restaurant}
          tableCode={tableCode}
          sessionId={session.sessionId}
          orders={orders}
          billRequested={session.billRequested}
          billPaymentMethod={session.billPaymentMethod}
          onBillRequested={setBillRequested}
          onBackToMenu={() => setActiveScreen('menu')}
        />
      )}

      {/* Floating Menu quick-jump pill (bottom-right, shifts up when cart bar is visible) */}
      {activeScreen === 'menu' && filteredGroups.length > 0 && (
        <div
          className={`pointer-events-none fixed inset-x-0 z-30 mx-auto flex max-w-5xl justify-end px-4 sm:px-6 ${
            cartCount > 0 ? 'bottom-20' : 'bottom-5'
          }`}
        >
          <button
            type="button"
            onClick={() => setMenuJumpOpen(true)}
            className="pointer-events-auto inline-flex h-11 items-center gap-2 rounded-[12px] border bg-[var(--text-primary)] px-4 text-[14px] font-medium text-[var(--bg-card)] transition-transform duration-150 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{
              borderColor: 'var(--hairline)',
              boxShadow: 'var(--shadow-float)',
            }}
          >
            <UtensilsCrossed className="h-4 w-4" strokeWidth={1.75} />
            <span>Menu</span>
          </button>
        </div>
      )}

      {/* Category Quick-Jump Popover */}
      {menuJumpOpen && (
        <div
          className="animate-backdrop-fade fixed inset-0 z-50 flex items-end justify-end bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Jump to category"
          onClick={() => setMenuJumpOpen(false)}
        >
          <div
            className="animate-sheet-rise w-full max-w-[300px] rounded-[16px] border bg-[var(--bg-card)] p-4"
            style={{
              borderColor: 'var(--hairline)',
              boxShadow: 'var(--shadow-float)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b pb-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                Menu categories
              </span>
              <button
                type="button"
                onClick={() => setMenuJumpOpen(false)}
                aria-label="Close category menu"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--text-secondary)] hover:bg-[var(--bg-raised)]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            <ul className="mt-2 space-y-1">
              {filteredGroups.map(({ category, items }) => {
                const isActive = category.id === activeCategoryId;
                return (
                  <li key={category.id}>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(category.id)}
                      className={`flex h-11 w-full items-center justify-between rounded-[10px] px-3 text-[14px] transition-colors duration-150 ${
                        isActive
                          ? 'bg-[var(--bg-raised)] font-semibold text-[var(--accent)]'
                          : 'font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]'
                      }`}
                    >
                      <span>{category.name}</span>
                      <span className="font-mono text-[12px] text-[var(--text-muted)] tabular-nums">
                        {items.length}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      {/* Sticky thumb-friendly bottom cart bar */}
      {cartCount > 0 && activeScreen === 'menu' && (
        <div className="animate-sheet-rise fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[520px] px-4 pb-4 pt-2">
          <button
            type="button"
            onClick={() => {
              setOrderError(null);
              setCartOpen(true);
            }}
            className="flex h-13 w-full items-center justify-between rounded-[12px] bg-[var(--accent)] px-4 text-[var(--accent-fg)] transition-transform duration-150 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{ boxShadow: 'var(--shadow-float)' }}
          >
            <div className="flex items-center gap-2.5">
              <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.75} />
              <span className="text-[15px] font-semibold">
                {cartCount} {cartCount === 1 ? 'item' : 'items'}
              </span>
              <span aria-hidden="true" className="opacity-60">
                ·
              </span>
              <span className="font-display text-[16px] font-semibold tabular-nums">
                {formatPaise(cartSubtotalPaise)}
              </span>
            </div>
            <span className="text-[15px] font-semibold">View cart</span>
          </button>
        </div>
      )}

      {/* Item Customisation Bottom Sheet */}
      <ItemCustomisationSheet
        item={customisingItem}
        menuItems={menu.items}
        editingCartItem={editingCartItem}
        onClose={() => {
          setCustomisingItem(null);
          setEditingCartItem(null);
        }}
        onConfirm={(nextCartItem, extraCartItems, replaceKey) => {
          if (replaceKey) {
            replaceCartItem(tableKey, replaceKey, nextCartItem);
          } else {
            addCartItem(tableKey, nextCartItem);
          }
          extraCartItems.forEach((extra) => addCartItem(tableKey, extra));
          setCustomisingItem(null);
          setEditingCartItem(null);
        }}
      />

      {/* Cart Bottom Sheet */}
      <CartSheet
        open={cartOpen}
        items={cartItems}
        menuItems={menu.items}
        tableState={session.state}
        isSubmitting={isPlacingOrder}
        submitError={orderError}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={(cartKey, delta) =>
          updateCartQuantity(tableKey, cartKey, delta)
        }
        onRemoveItem={(cartKey) => removeCartItem(tableKey, cartKey)}
        onEditItem={(cartItem) => {
          const found = menu.items.find((m) => m.id === cartItem.menuItemId);
          if (found) {
            setCartOpen(false);
            setEditingCartItem(cartItem);
            setCustomisingItem(found);
          }
        }}
        onAddSuggestion={handleQuickAdd}
        onPlaceOrder={handlePlaceOrderClick}
      />

      {/* Order Placed Confirmation Animation */}
      <OrderConfirmationOverlay
        order={confirmedOrder}
        onContinue={() => {
          setConfirmedOrder(null);
          setActiveScreen('orders');
        }}
      />
    </div>
  );
}
