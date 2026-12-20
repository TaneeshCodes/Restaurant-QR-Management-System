'use client';

import {
  AlertTriangle,
  Ban,
  BarChart3,
  BellRing,
  Check,
  ChefHat,
  Clock,
  Droplets,
  Flame,
  KeyRound,
  Lock,
  MapPin,
  Moon,
  Plus,
  QrCode,
  Receipt,
  Search,
  Sun,
  UtensilsCrossed,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { VegMark } from '@/components/VegMark';
import type { KitchenDashboardPayload } from '@/lib/api';
import { kitchenApiClient } from '@/lib/api';
import { formatPaise } from '@/lib/format';
import type {
  KitchenOrderView,
  KitchenTableOverview,
  TableServiceRequest,
} from '@/lib/server/store';
import type { MenuData, OrderStatus, Restaurant } from '@/types';
import { MenuManagerView, RevenueView } from './AdminPanel';
import { TableQrCodesView } from './TableQrCodesView';

interface KitchenBoardProps {
  restaurantSlug: string;
  initialData?: KitchenDashboardPayload;
}

type KitchenFilter = 'active' | 'new' | 'preparing' | 'served';

function subscribeToColorScheme(callback: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  mq.addEventListener('change', callback);
  return () => mq.removeEventListener('change', callback);
}

const STATUS_BADGE: Record<
  OrderStatus,
  { label: string; color: string; bg: string }
> = {
  PLACED: {
    label: 'New',
    color: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.14)',
  },
  VERIFIED: {
    label: 'Verified',
    color: '#3B82F6',
    bg: 'rgba(59, 130, 246, 0.14)',
  },
  ACCEPTED: {
    label: 'Accepted',
    color: 'var(--gold)',
    bg: 'var(--badge-gold-bg)',
  },
  PREPARING: {
    label: 'Preparing',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.16)',
  },
  SERVED: {
    label: 'Served',
    color: 'var(--positive)',
    bg: 'rgba(34, 197, 94, 0.14)',
  },
  FLAGGED: {
    label: 'Flagged',
    color: 'var(--warning)',
    bg: 'rgba(234, 179, 8, 0.16)',
  },
  BLOCKED: {
    label: 'Blocked',
    color: 'var(--negative)',
    bg: 'var(--badge-red-bg)',
  },
};

export function KitchenBoard({ restaurantSlug, initialData }: KitchenBoardProps) {
  const systemPrefersDark = useSyncExternalStore(
    subscribeToColorScheme,
    () => window.matchMedia('(prefers-color-scheme: dark)').matches,
    () => false
  );
  const [themeOverride, setThemeOverride] = useState<'light' | 'dark' | null>(
    null
  );
  const isDark = themeOverride ? themeOverride === 'dark' : systemPrefersDark;

  const [restaurant, setRestaurant] = useState<Restaurant | null>(
    () => initialData?.restaurant ?? null
  );
  const [orders, setOrders] = useState<KitchenOrderView[]>(
    () => initialData?.orders ?? []
  );
  const [requests, setRequests] = useState<TableServiceRequest[]>(
    () => initialData?.requests ?? []
  );
  const [menu, setMenu] = useState<MenuData | null>(
    () => initialData?.menu ?? null
  );
  const [tables, setTables] = useState<KitchenTableOverview[]>(
    () => initialData?.tables ?? []
  );
  const [qrTokens, setQrTokens] = useState<Record<string, string>>(
    () => initialData?.qrTokens ?? {}
  );
  const [activeTab, setActiveTab] = useState<'orders' | 'revenue' | 'menu' | 'qr'>(
    'orders'
  );
  const [menuSearch, setMenuSearch] = useState('');
  const [isAddDishOpen, setIsAddDishOpen] = useState(false);
  const [filter, setFilter] = useState<KitchenFilter>('active');
  const [isLive, setIsLive] = useState(false);
  const [isLoading, setIsLoading] = useState(() => !initialData);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [resolvingReqId, setResolvingReqId] = useState<string | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<string | null>(null);
  const [updatingTableCode, setUpdatingTableCode] = useState<string | null>(
    null
  );
  const [passcodeModalOpen, setPasscodeModalOpen] = useState(false);
  const [currentPasscode, setCurrentPasscode] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [passcodeError, setPasscodeError] = useState<string | null>(null);
  const [passcodeSuccess, setPasscodeSuccess] = useState(false);
  const [savingPasscode, setSavingPasscode] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [locLat, setLocLat] = useState('');
  const [locLng, setLocLng] = useState('');
  const [locRadius, setLocRadius] = useState('150');
  const [locError, setLocError] = useState<string | null>(null);
  const [locSuccess, setLocSuccess] = useState<string | null>(null);
  const [savingLoc, setSavingLoc] = useState(false);
  const [detectingLoc, setDetectingLoc] = useState(false);

  const applyTheme = (mode: 'dark' | 'light') => {
    const root = document.documentElement;
    root.classList.add('no-theme-transition');
    root.classList.remove('light', 'dark');
    root.classList.add(mode);
    setThemeOverride(mode);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('no-theme-transition');
      });
    });
  };

  const toggleTheme = () => {
    applyTheme(isDark ? 'light' : 'dark');
  };

  const handleLockKitchen = async () => {
    await fetch('/api/kitchen/auth', { method: 'DELETE' }).catch(() => {});
    window.location.reload();
  };

  const handleChangePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingPasscode) return;
    setPasscodeError(null);
    setPasscodeSuccess(false);

    if (newPasscode.trim().length < 4) {
      setPasscodeError('New passcode must be at least 4 characters.');
      return;
    }
    if (newPasscode.trim() !== confirmPasscode.trim()) {
      setPasscodeError('New passcodes do not match.');
      return;
    }

    setSavingPasscode(true);
    try {
      const res = await fetch('/api/kitchen/auth', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentPasscode,
          newPasscode: newPasscode.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setPasscodeError(data.error ?? 'Unable to update passcode.');
        return;
      }
      setPasscodeSuccess(true);
      setCurrentPasscode('');
      setNewPasscode('');
      setConfirmPasscode('');
      setTimeout(() => {
        setPasscodeModalOpen(false);
        setPasscodeSuccess(false);
      }, 1000);
    } catch {
      setPasscodeError('Network error while updating passcode.');
    } finally {
      setSavingPasscode(false);
    }
  };

  const openLocationModal = async () => {
    setLocError(null);
    setLocSuccess(null);
    setLocationModalOpen(true);
    try {
      const res = await fetch('/api/kitchen/location');
      if (res.ok) {
        const data = (await res.json()) as {
          config?: { lat: number; lng: number; radiusMeters: number } | null;
        };
        if (data.config) {
          setLocLat(String(data.config.lat));
          setLocLng(String(data.config.lng));
          setLocRadius(String(data.config.radiusMeters));
        }
      }
    } catch {
      // Ignore prefill errors
    }
  };

  const handleUseCurrentLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocError('Geolocation is not supported on this browser.');
      return;
    }
    setDetectingLoc(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocLat(pos.coords.latitude.toFixed(6));
        setLocLng(pos.coords.longitude.toFixed(6));
        setDetectingLoc(false);
      },
      () => {
        setLocError('Location permission denied. You can enter coordinates manually.');
        setDetectingLoc(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingLoc) return;
    setSavingLoc(true);
    setLocError(null);
    setLocSuccess(null);
    try {
      const res = await fetch('/api/kitchen/location', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lat: Number(locLat),
          lng: Number(locLng),
          radiusMeters: Number(locRadius || 150),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLocError(data.error ?? 'Unable to save location.');
        return;
      }
      setLocSuccess('Restaurant location fence saved!');
    } catch {
      setLocError('Network error while saving location.');
    } finally {
      setSavingLoc(false);
    }
  };

  const handleClearLocation = async () => {
    setSavingLoc(true);
    setLocError(null);
    setLocSuccess(null);
    try {
      await fetch('/api/kitchen/location', { method: 'DELETE' });
      setLocLat('');
      setLocLng('');
      setLocSuccess('Location fence disabled.');
    } catch {
      setLocError('Unable to disable location fence.');
    } finally {
      setSavingLoc(false);
    }
  };

  const loadInitial = useCallback(async () => {
    try {
      const data = await kitchenApiClient.getDashboard(restaurantSlug);
      setRestaurant(data.restaurant);
      setOrders(data.orders);
      setRequests(data.requests);
      setMenu(data.menu);
      setTables(data.tables);
      if (data.qrTokens) setQrTokens(data.qrTokens);
    } catch {
      // Avoid unhandled rejection if API is temporarily unavailable during HMR
    } finally {
      setIsLoading(false);
    }
  }, [restaurantSlug]);

  useEffect(() => {
    if (initialData) return;
    const timer = setTimeout(() => {
      void loadInitial();
    }, 0);
    return () => clearTimeout(timer);
  }, [initialData, loadInitial]);

  useEffect(() => {
    const unsubscribe = kitchenApiClient.subscribeToKitchen(
      restaurantSlug,
      (payload) => {
        setOrders(payload.orders);
        setRequests(payload.requests);
        if (payload.menu) setMenu(payload.menu);
        if (payload.tables) setTables(payload.tables);
      },
      (connected) => setIsLive(connected)
    );
    return unsubscribe;
  }, [restaurantSlug]);

  const handleStatusChange = async (
    orderId: string,
    nextStatus: OrderStatus,
    statusNote?: string
  ) => {
    setUpdatingOrderId(orderId);
    try {
      const updated = await kitchenApiClient.updateOrderStatus(
        restaurantSlug,
        orderId,
        nextStatus,
        statusNote
      );
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleResolveRequest = async (requestId: string) => {
    setResolvingReqId(requestId);
    try {
      await kitchenApiClient.resolveRequest(restaurantSlug, requestId);
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, resolved: true } : r))
      );
    } finally {
      setResolvingReqId(null);
    }
  };

  const handleToggleMenuItem = async (
    itemId: string,
    patch: {
      isSoldOut?: boolean;
      isChefsSpecial?: boolean;
      isBestseller?: boolean;
      pricePaise?: number;
    }
  ) => {
    setUpdatingItemId(itemId);
    try {
      const updatedMenu = await kitchenApiClient.updateMenuItem(
        restaurantSlug,
        itemId,
        patch
      );
      setMenu(updatedMenu);
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleCreateMenuItem = async (input: {
    categoryId: string;
    name: string;
    description?: string;
    pricePaise: number;
    dietaryType: 'veg' | 'non_veg' | 'egg';
    spiceLevel?: 'mild' | 'medium' | 'spicy';
    imageUrl?: string;
    isChefsSpecial?: boolean;
    isBestseller?: boolean;
  }) => {
    const updatedMenu = await kitchenApiClient.createMenuItem(
      restaurantSlug,
      input
    );
    setMenu(updatedMenu);
  };

  const handleToggleTableState = async (
    tableCode: string,
    nextState: 'OPEN' | 'CLOSED'
  ) => {
    setUpdatingTableCode(tableCode);
    try {
      const updatedTables = await kitchenApiClient.setTableState(
        restaurantSlug,
        tableCode,
        nextState
      );
      setTables(updatedTables);
    } finally {
      setUpdatingTableCode(null);
    }
  };

  const counts = useMemo(() => {
    const newCount = orders.filter(
      (o) =>
        o.status === 'PLACED' ||
        o.status === 'VERIFIED' ||
        o.status === 'FLAGGED'
    ).length;
    const preparingCount = orders.filter(
      (o) => o.status === 'ACCEPTED' || o.status === 'PREPARING'
    ).length;
    const servedCount = orders.filter((o) => o.status === 'SERVED').length;
    const activeCount = newCount + preparingCount;
    return { activeCount, newCount, preparingCount, servedCount };
  }, [orders]);

  const visibleOrders = useMemo(() => {
    switch (filter) {
      case 'new':
        return orders.filter(
          (o) =>
            o.status === 'PLACED' ||
            o.status === 'VERIFIED' ||
            o.status === 'FLAGGED'
        );
      case 'preparing':
        return orders.filter(
          (o) => o.status === 'ACCEPTED' || o.status === 'PREPARING'
        );
      case 'served':
        return orders.filter(
          (o) => o.status === 'SERVED' || o.status === 'BLOCKED'
        );
      case 'active':
      default:
        return orders.filter(
          (o) => o.status !== 'SERVED' && o.status !== 'BLOCKED'
        );
    }
  }, [orders, filter]);

  const activeOrderCount = useMemo(
    () =>
      orders.filter((o) => o.status !== 'SERVED' && o.status !== 'BLOCKED')
        .length,
    [orders]
  );

  const openRequests = useMemo(
    () => requests.filter((r) => !r.resolved),
    [requests]
  );

  return (
    <div
      className="kitchen-glass min-h-screen pb-16"
      data-theme={isDark ? 'dark' : 'light'}
    >
      {/* Top KDS Header */}
      <header
        className="sticky top-0 z-30 border-b bg-[var(--bg-card)] print:hidden"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-3 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#2563EB] text-white shadow-sm sm:h-10 sm:w-10">
                <ChefHat className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h1 className="font-display truncate text-[16px] font-semibold leading-[1.2] text-[var(--text-primary)] sm:text-[20px]">
                    {restaurant?.name ?? 'Kitchen Display'}
                  </h1>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] sm:px-2.5 ${
                      isLive
                        ? isDark
                          ? 'border-emerald-500/40 bg-emerald-950/70 text-emerald-400'
                          : 'border-emerald-600/30 bg-emerald-50 text-emerald-700'
                        : 'border-amber-500/40 bg-amber-950/40 text-amber-400'
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        isLive
                          ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                          : 'bg-amber-400'
                      }`}
                    />
                    <span className="sm:hidden">{isLive ? 'LIVE' : 'SYNC'}</span>
                    <span className="hidden sm:inline">
                      {isLive ? 'LIVE · SYNCED TO CUSTOMERS' : 'SYNCING'}
                    </span>
                  </span>
                </div>
                <p className="truncate text-[11px] text-[var(--text-muted)] sm:text-[12px]">
                  Kitchen Order &amp; Table Service Board
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => void openLocationModal()}
                aria-label="Set restaurant location fence"
                title="Set restaurant location fence"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPasscodeError(null);
                  setPasscodeSuccess(false);
                  setPasscodeModalOpen(true);
                }}
                aria-label="Change kitchen passcode"
                title="Change kitchen passcode"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <KeyRound className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => void handleLockKitchen()}
                aria-label="Lock kitchen display"
                title="Lock kitchen display"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] sm:h-9 sm:w-9"
                style={{ borderColor: 'var(--hairline)' }}
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
                ) : (
                  <Moon className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 lg:w-auto">
            <div
              className="grid w-full grid-cols-4 gap-1 rounded-[14px] border bg-[var(--bg-page)] p-1 sm:flex sm:w-auto sm:items-center sm:gap-1"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`inline-flex flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[10px] border px-1.5 py-1.5 text-[11px] font-medium transition-colors sm:h-10 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-0 sm:text-[13px] ${
                  activeTab === 'orders'
                    ? isDark
                      ? 'border-emerald-400/80 bg-emerald-950/40 text-white'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  activeTab === 'orders'
                    ? undefined
                    : { borderColor: 'var(--hairline)' }
                }
              >
                <Receipt className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Orders ({activeOrderCount})</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('revenue')}
                className={`inline-flex flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[10px] border px-1.5 py-1.5 text-[11px] font-medium transition-colors sm:h-10 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-0 sm:text-[13px] ${
                  activeTab === 'revenue'
                    ? isDark
                      ? 'border-emerald-400/80 bg-emerald-950/40 text-white'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  activeTab === 'revenue'
                    ? undefined
                    : { borderColor: 'var(--hairline)' }
                }
              >
                <BarChart3 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Revenue</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('menu')}
                className={`inline-flex flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[10px] border px-1.5 py-1.5 text-[11px] font-medium transition-colors sm:h-10 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-0 sm:text-[13px] ${
                  activeTab === 'menu'
                    ? isDark
                      ? 'border-emerald-400/80 bg-emerald-950/40 text-white'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  activeTab === 'menu'
                    ? undefined
                    : { borderColor: 'var(--hairline)' }
                }
              >
                <UtensilsCrossed
                  className="h-3.5 w-3.5 shrink-0"
                  strokeWidth={1.75}
                />
                <span>Menu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('qr')}
                className={`inline-flex flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[10px] border px-1.5 py-1.5 text-[11px] font-medium transition-colors sm:h-10 sm:flex-row sm:gap-1.5 sm:px-3 sm:py-0 sm:text-[13px] ${
                  activeTab === 'qr'
                    ? isDark
                      ? 'border-emerald-400/80 bg-emerald-950/40 text-white'
                      : 'border-emerald-600 bg-emerald-50 text-emerald-900'
                    : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  activeTab === 'qr'
                    ? undefined
                    : { borderColor: 'var(--hairline)' }
                }
              >
                <QrCode className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                <span>Table QRs</span>
              </button>
            </div>

            <div className="hidden items-center gap-1.5 lg:flex">
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                {isDark ? (
                  <Sun className="h-4 w-4" strokeWidth={1.5} />
                ) : (
                  <Moon className="h-4 w-4" strokeWidth={1.5} />
                )}
              </button>
              <button
                type="button"
                onClick={() => void openLocationModal()}
                aria-label="Set restaurant location fence"
                title="Set restaurant location fence"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <MapPin className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setPasscodeError(null);
                  setPasscodeSuccess(false);
                  setPasscodeModalOpen(true);
                }}
                aria-label="Change kitchen passcode"
                title="Change kitchen passcode"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <KeyRound className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => void handleLockKitchen()}
                aria-label="Lock kitchen display"
                title="Lock kitchen display"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <Lock className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Strip (Live Orders tab) */}
        {activeTab === 'orders' && (
          <div
            className="no-scrollbar mx-auto flex max-w-7xl items-center gap-2 overflow-x-auto border-t px-4 py-2.5 sm:flex-wrap sm:px-6"
            style={{ borderColor: 'var(--hairline)' }}
          >
            {(
              [
                { id: 'active', label: 'All active', count: counts.activeCount },
                { id: 'new', label: 'New / Flagged', count: counts.newCount },
                { id: 'preparing', label: 'Preparing', count: counts.preparingCount },
                { id: 'served', label: 'Served', count: counts.servedCount },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-[8px] border px-3 text-[13px] font-medium transition-colors duration-150 ${
                    active
                      ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-card)]'
                      : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  style={active ? undefined : { borderColor: 'var(--hairline)' }}
                >
                  <span>{tab.label}</span>
                  <span className="font-semibold tabular-nums">{tab.count}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Sticky Menu Search & Add Dish Bar */}
        {activeTab === 'menu' && (
          <div
            className="mx-auto flex max-w-7xl items-center gap-2 border-t px-4 py-2.5 sm:px-6"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <div
              className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[10px] border bg-[var(--bg-page)] pl-3 pr-1.5 sm:max-w-md"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <Search
                className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={menuSearch}
                onChange={(e) => setMenuSearch(e.target.value)}
                placeholder="Search dishes (e.g. Chai, Lassi)..."
                className="h-full w-full bg-transparent text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              {menuSearch && (
                <button
                  type="button"
                  onClick={() => setMenuSearch('')}
                  className="shrink-0 rounded-[7px] px-2.5 py-1 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
                >
                  Clear
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsAddDishOpen(true)}
              className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[10px] bg-[#2563EB] px-3.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              <span>New dish</span>
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 pt-5 sm:px-6">
        {activeTab === 'qr' ? (
          <TableQrCodesView
            restaurantSlug={restaurantSlug}
            restaurantName={restaurant?.name ?? 'Tamarind & Copper'}
            tables={tables}
            qrTokens={qrTokens}
          />
        ) : activeTab === 'revenue' && menu ? (
          <RevenueView
            orders={orders}
            menu={menu}
            tables={tables}
            updatingTableCode={updatingTableCode}
            onToggleTableState={handleToggleTableState}
          />
        ) : activeTab === 'menu' && menu ? (
          <MenuManagerView
            menu={menu}
            menuSearch={menuSearch}
            onMenuSearchChange={setMenuSearch}
            isAddOpen={isAddDishOpen}
            onCloseAdd={() => setIsAddDishOpen(false)}
            updatingItemId={updatingItemId}
            onToggleMenuItem={handleToggleMenuItem}
            onCreateMenuItem={handleCreateMenuItem}
          />
        ) : (
          <>
        {/* Live Table Service Requests */}
        {openRequests.length > 0 && (
          <section aria-label="Table service requests">
            <h2 className="mb-2.5 text-[13px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]">
              Table requests ({openRequests.length})
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {openRequests.map((req) => {
                const isWater = req.type === 'water';
                const isWaiter = req.type === 'waiter';
                const time = new Date(req.createdAtIso).toLocaleTimeString(
                  'en-IN',
                  { hour: '2-digit', minute: '2-digit' }
                );
                return (
                  <div
                    key={req.id}
                    className="flex items-center justify-between gap-3 rounded-[12px] border bg-[var(--bg-card)] px-4 py-3"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px]"
                        style={{
                          backgroundColor: isWater
                            ? 'rgba(6, 182, 212, 0.14)'
                            : isWaiter
                            ? 'rgba(245, 158, 11, 0.14)'
                            : 'rgba(59, 130, 246, 0.14)',
                          color: isWater
                            ? '#06B6D4'
                            : isWaiter
                            ? '#F59E0B'
                            : '#3B82F6',
                        }}
                      >
                        {isWater ? (
                          <Droplets className="h-4 w-4" strokeWidth={1.75} />
                        ) : isWaiter ? (
                          <BellRing className="h-4 w-4" strokeWidth={1.75} />
                        ) : (
                          <Receipt className="h-4 w-4" strokeWidth={1.75} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-[var(--text-primary)]">
                          {req.tableCode} ·{' '}
                          {isWater
                            ? 'Requested water'
                            : isWaiter
                            ? 'Calling waiter'
                            : 'Bill requested'}
                        </p>
                        <p className="text-[12px] text-[var(--text-muted)]">
                          {time}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={resolvingReqId === req.id}
                      onClick={() => handleResolveRequest(req.id)}
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[8px] border bg-[var(--bg-raised)] px-3 text-[12px] font-semibold text-[var(--text-primary)] hover:opacity-90"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2} />
                      <span>Done</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Kitchen Orders Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 rounded-[16px] border bg-[var(--bg-card)] p-4"
                style={{ borderColor: 'var(--hairline)' }}
              />
            ))}
          </div>
        ) : visibleOrders.length === 0 ? (
          <div
            className="rounded-[16px] border bg-[var(--bg-card)] px-6 py-14 text-center"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <ChefHat
              className="mx-auto h-8 w-8 text-[var(--text-muted)]"
              strokeWidth={1.5}
            />
            <p className="font-display mt-3 text-[20px] font-semibold text-[var(--text-primary)]">
              No orders in this queue
            </p>
            <p className="mx-auto mt-1 max-w-md text-[14px] text-[var(--text-secondary)]">
              New dine-in orders and table service requests will appear here
              automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleOrders.map((order) => {
              const badge = STATUS_BADGE[order.status];
              const isBusy = updatingOrderId === order.id;
              const placedTime = new Date(order.placedAtIso).toLocaleTimeString(
                'en-IN',
                { hour: '2-digit', minute: '2-digit' }
              );

              return (
                <article
                  key={order.id}
                  className="flex flex-col justify-between rounded-[16px] border bg-[var(--bg-card)] p-4"
                  style={{
                    borderColor: 'var(--hairline)',
                    boxShadow: 'var(--shadow-sm)',
                  }}
                >
                  <div>
                    {/* Ticket Header */}
                    <div
                      className="flex items-start justify-between gap-2 border-b pb-3"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded-[6px] bg-[var(--bg-raised)] px-2 py-0.5 text-[12px] font-semibold text-[var(--text-primary)]">
                            {order.tableCode}
                          </span>
                          <span className="font-display text-[17px] font-semibold text-[var(--text-primary)]">
                            {order.orderNumber}
                          </span>
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-[12px] text-[var(--text-muted)]">
                          <Clock className="h-3 w-3" strokeWidth={1.5} />
                          <span>Placed {placedTime}</span>
                          <span>·</span>
                          <span className="font-display font-semibold tabular-nums text-[var(--text-secondary)]">
                            {formatPaise(order.totalPaise)}
                          </span>
                        </p>
                      </div>

                      <span
                        className="rounded-[6px] px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.04em]"
                        style={{
                          color: badge.color,
                          backgroundColor: badge.bg,
                        }}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {/* Flagged banner */}
                    {order.status === 'FLAGGED' && (
                      <div
                        className="mt-3 flex items-start gap-2 rounded-[10px] border bg-[var(--bg-page)] p-2.5 text-[12px] text-[var(--text-secondary)]"
                        style={{ borderColor: 'var(--warning)' }}
                      >
                        <AlertTriangle
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]"
                          strokeWidth={1.75}
                        />
                        <span>
                          Flagged order — verify at {order.tableCode} before
                          accepting.
                        </span>
                      </div>
                    )}

                    {/* Line Items */}
                    <ul className="mt-3 space-y-2.5">
                      {order.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-start gap-2 text-[14px]"
                        >
                          <VegMark type={item.dietaryType} className="mt-1" />
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[var(--text-primary)]">
                              <span className="font-semibold text-[var(--accent)] tabular-nums">
                                {item.quantity}×
                              </span>{' '}
                              {item.name}
                            </p>
                            {(item.variantName || item.addOnNames.length > 0) && (
                              <p className="text-[12px] text-[var(--text-muted)]">
                                {[item.variantName, ...item.addOnNames]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </p>
                            )}
                            {item.specialInstructions && (
                              <p className="mt-1 rounded-[6px] bg-[var(--bg-raised)] px-2 py-1 text-[12px] font-medium text-[var(--warning)]">
                                Note: {item.specialInstructions}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Staff Action Buttons */}
                  <div
                    className="mt-4 flex flex-wrap gap-2 border-t pt-3"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    {(order.status === 'PLACED' ||
                      order.status === 'VERIFIED' ||
                      order.status === 'FLAGGED') && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusChange(order.id, 'ACCEPTED')
                          }
                          className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--accent)] px-3 text-[14px] font-semibold text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:opacity-60"
                        >
                          <Check className="h-4 w-4" strokeWidth={2} />
                          <span>
                            {order.status === 'FLAGGED'
                              ? 'Approve & Accept'
                              : 'Accept order'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusChange(
                              order.id,
                              'BLOCKED',
                              'Order declined by kitchen staff.'
                            )
                          }
                          aria-label={`Block ${order.orderNumber}`}
                          className="inline-flex h-11 items-center justify-center gap-1 rounded-[10px] border bg-[var(--bg-page)] px-3 text-[13px] font-medium text-[var(--negative)] hover:bg-[var(--bg-raised)] disabled:opacity-60"
                          style={{ borderColor: 'var(--hairline)' }}
                        >
                          <Ban className="h-4 w-4" strokeWidth={1.75} />
                        </button>
                      </>
                    )}

                    {order.status === 'ACCEPTED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusChange(order.id, 'PREPARING')
                        }
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#F59E0B] px-3 text-[14px] font-semibold text-[#080b10] transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
                      >
                        <Flame className="h-4 w-4" strokeWidth={2} />
                        <span>Start preparing</span>
                      </button>
                    )}

                    {order.status === 'PREPARING' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleStatusChange(order.id, 'SERVED')}
                        className="flex h-11 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[var(--positive)] px-3 text-[14px] font-semibold text-white transition-opacity duration-150 hover:opacity-90 disabled:opacity-60"
                      >
                        <Check className="h-4 w-4" strokeWidth={2} />
                        <span>Mark served</span>
                      </button>
                    )}

                    {order.status === 'SERVED' && (
                      <p className="w-full py-1 text-center text-[13px] font-medium text-[var(--positive)]">
                        Served to {order.tableCode}
                      </p>
                    )}

                    {order.status === 'BLOCKED' && (
                      <p className="w-full py-1 text-center text-[13px] font-medium text-[var(--negative)]">
                        Order blocked
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
          </>
        )}
      </main>

      {locationModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Restaurant location fence"
        >
          <div
            className="w-full max-w-sm rounded-[18px] border bg-[var(--bg-card)] p-5"
            style={{
              borderColor: 'var(--hairline)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-[var(--text-primary)]">
                Restaurant Location Fence
              </h2>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="rounded-lg px-2 py-1 text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
              Orders placed outside this radius are auto-flagged for staff
              confirmation. No paid API required.
            </p>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={detectingLoc}
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border bg-[var(--bg-raised)] text-[13px] font-semibold text-[var(--text-primary)] hover:opacity-90 disabled:opacity-50"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <MapPin className="h-4 w-4 text-emerald-400" />
              <span>
                {detectingLoc
                  ? 'Detecting location...'
                  : 'Use my current location'}
              </span>
            </button>

            <form onSubmit={handleSaveLocation} className="mt-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                    Latitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={locLat}
                    onChange={(e) => setLocLat(e.target.value)}
                    placeholder="19.076090"
                    required
                    className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 font-mono text-[13px] text-[var(--text-primary)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                    Longitude
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={locLng}
                    onChange={(e) => setLocLng(e.target.value)}
                    placeholder="72.877426"
                    required
                    className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 font-mono text-[13px] text-[var(--text-primary)] focus:outline-none"
                    style={{ borderColor: 'var(--hairline)' }}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Allowed Radius (meters)
                </label>
                <input
                  type="number"
                  min={20}
                  max={5000}
                  value={locRadius}
                  onChange={(e) => setLocRadius(e.target.value)}
                  required
                  className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 font-mono text-[13px] text-[var(--text-primary)] focus:outline-none"
                  style={{ borderColor: 'var(--hairline)' }}
                />
              </div>

              {locError && (
                <p className="text-[12px] font-medium text-red-400">
                  {locError}
                </p>
              )}
              {locSuccess && (
                <p className="text-[12px] font-medium text-emerald-400">
                  {locSuccess}
                </p>
              )}

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={savingLoc}
                  className="flex h-10 flex-1 items-center justify-center rounded-[10px] bg-[#2563EB] text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {savingLoc ? 'Saving...' : 'Save Location'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearLocation()}
                  disabled={savingLoc}
                  className="flex h-10 items-center justify-center rounded-[10px] border bg-[var(--bg-page)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  Disable
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {passcodeModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm print:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Change kitchen passcode"
        >
          <div
            className="w-full max-w-sm rounded-[18px] border bg-[var(--bg-card)] p-5"
            style={{
              borderColor: 'var(--hairline)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[18px] font-semibold text-[var(--text-primary)]">
                Change Kitchen Passcode
              </h2>
              <button
                type="button"
                onClick={() => setPasscodeModalOpen(false)}
                className="rounded-lg px-2 py-1 text-[12px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>
            <p className="mt-1 text-[12px] text-[var(--text-secondary)]">
              Saved securely in the database—takes effect immediately on all
              devices.
            </p>

            <form onSubmit={handleChangePasscode} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Current Passcode
                </label>
                <input
                  type="password"
                  value={currentPasscode}
                  onChange={(e) => setCurrentPasscode(e.target.value)}
                  required
                  className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] focus:outline-none"
                  style={{ borderColor: 'var(--hairline)' }}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  New Passcode (min 4 characters)
                </label>
                <input
                  type="password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  required
                  minLength={4}
                  className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] focus:outline-none"
                  style={{ borderColor: 'var(--hairline)' }}
                />
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[var(--text-secondary)]">
                  Confirm New Passcode
                </label>
                <input
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  required
                  minLength={4}
                  className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 text-[13px] text-[var(--text-primary)] focus:outline-none"
                  style={{ borderColor: 'var(--hairline)' }}
                />
              </div>

              {passcodeError && (
                <p className="text-[12px] font-medium text-red-400">
                  {passcodeError}
                </p>
              )}
              {passcodeSuccess && (
                <p className="text-[12px] font-medium text-emerald-400">
                  Passcode updated!
                </p>
              )}

              <button
                type="submit"
                disabled={savingPasscode}
                className="flex h-10 w-full items-center justify-center rounded-[10px] bg-[#2563EB] text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {savingPasscode ? 'Saving...' : 'Save New Passcode'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
