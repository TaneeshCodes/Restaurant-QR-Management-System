import fs from 'node:fs';
import path from 'node:path';
import { MOCK_MENU_DATA } from '@/mocks/menu';
import { getMockRestaurantBySlug } from '@/mocks/restaurant';
import type {
  MenuItem,
  Order,
  OrderLineItem,
  OrderStatus,
  PlaceOrderItemPayload,
  Proof,
  TableSession,
  TableStateResponse,
} from '@/types';

export interface TableServiceRequest {
  id: string;
  sessionId: string;
  restaurantSlug: string;
  tableCode: string;
  type: 'waiter' | 'water' | 'bill';
  note?: string;
  createdAtIso: string;
  resolved: boolean;
}

type SseListener = (event: {
  type: 'orders' | 'requests' | 'menu' | 'table';
  restaurantSlug: string;
  sessionId?: string;
}) => void;

export interface MenuItemOverride {
  isSoldOut?: boolean;
  isChefsSpecial?: boolean;
  isBestseller?: boolean;
  pricePaise?: number;
}

interface ServerState {
  sessions: Map<string, TableSession>;
  ordersBySession: Map<string, Order[]>;
  requestsByRestaurant: Map<string, TableServiceRequest[]>;
  menuOverridesByRestaurant: Map<string, Record<string, MenuItemOverride>>;
  addedMenuItemsByRestaurant: Map<string, MenuItem[]>;
  tableStateOverrides: Map<string, 'OPEN' | 'CLOSED'>;
  listeners: Set<SseListener>;
  orderSequence: number;
  lastLoadedMtimeMs: number;
}

interface PersistedSnapshot {
  sessions: [string, TableSession][];
  ordersBySession: [string, Order[]][];
  requestsByRestaurant: [string, TableServiceRequest[]][];
  menuOverridesByRestaurant?: [string, Record<string, MenuItemOverride>][];
  addedMenuItemsByRestaurant?: [string, MenuItem[]][];
  tableStateOverrides?: [string, 'OPEN' | 'CLOSED'][];
  orderSequence: number;
}

const STATE_FILE_PATH = path.join(process.cwd(), '.qr-menu-state.json');

const globalForStore = globalThis as unknown as {
  __qrMenuServerStore?: ServerState;
  __qrMenuWatcherStarted?: boolean;
};

function loadFromDisk(store: ServerState): boolean {
  try {
    if (!fs.existsSync(STATE_FILE_PATH)) return false;
    const stat = fs.statSync(STATE_FILE_PATH);
    if (stat.mtimeMs <= store.lastLoadedMtimeMs) return false;
    const raw = fs.readFileSync(STATE_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as PersistedSnapshot;
    store.sessions = new Map(parsed.sessions ?? []);
    store.ordersBySession = new Map(parsed.ordersBySession ?? []);
    store.requestsByRestaurant = new Map(parsed.requestsByRestaurant ?? []);
    store.menuOverridesByRestaurant = new Map(
      parsed.menuOverridesByRestaurant ?? []
    );
    store.addedMenuItemsByRestaurant = new Map(
      parsed.addedMenuItemsByRestaurant ?? []
    );
    store.tableStateOverrides = new Map(parsed.tableStateOverrides ?? []);
    store.orderSequence = parsed.orderSequence ?? 104;
    store.lastLoadedMtimeMs = stat.mtimeMs;
    return true;
  } catch {
    return false;
  }
}

function saveToDisk(store: ServerState) {
  try {
    const snapshot: PersistedSnapshot = {
      sessions: Array.from(store.sessions.entries()),
      ordersBySession: Array.from(store.ordersBySession.entries()),
      requestsByRestaurant: Array.from(store.requestsByRestaurant.entries()),
      menuOverridesByRestaurant: Array.from(
        store.menuOverridesByRestaurant.entries()
      ),
      addedMenuItemsByRestaurant: Array.from(
        store.addedMenuItemsByRestaurant.entries()
      ),
      tableStateOverrides: Array.from(store.tableStateOverrides.entries()),
      orderSequence: store.orderSequence,
    };
    fs.writeFileSync(STATE_FILE_PATH, JSON.stringify(snapshot), 'utf8');
    const stat = fs.statSync(STATE_FILE_PATH);
    store.lastLoadedMtimeMs = stat.mtimeMs;
  } catch {
    // Ignore write failures in read-only environments
  }
}

function getStore(): ServerState {
  if (!globalForStore.__qrMenuServerStore) {
    globalForStore.__qrMenuServerStore = {
      sessions: new Map(),
      ordersBySession: new Map(),
      requestsByRestaurant: new Map(),
      menuOverridesByRestaurant: new Map(),
      addedMenuItemsByRestaurant: new Map(),
      tableStateOverrides: new Map(),
      listeners: new Set(),
      orderSequence: 104,
      lastLoadedMtimeMs: 0,
    };
  }
  const store = globalForStore.__qrMenuServerStore;
  // Ensure new Map fields exist even if globalThis survived HMR from an older schema
  store.menuOverridesByRestaurant ??= new Map();
  store.addedMenuItemsByRestaurant ??= new Map();
  store.tableStateOverrides ??= new Map();
  loadFromDisk(store);

  // Watch for changes written by a separate Next.js process (e.g. dev vs dev:kitchen)
  if (!globalForStore.__qrMenuWatcherStarted) {
    globalForStore.__qrMenuWatcherStarted = true;
    setInterval(() => {
      if (store.listeners.size === 0) return;
      if (loadFromDisk(store)) {
        const slugs = new Set<string>(['tamarind-and-copper']);
        for (const s of store.sessions.values()) slugs.add(s.restaurantSlug);
        for (const r of store.requestsByRestaurant.keys()) slugs.add(r);
        store.listeners.forEach((cb) => {
          for (const slug of slugs) {
            try {
              cb({ type: 'orders', restaurantSlug: slug });
              cb({ type: 'requests', restaurantSlug: slug });
              cb({ type: 'menu', restaurantSlug: slug });
            } catch {
              // Ignore closed listeners
            }
          }
        });
      }
    }, 500);
  }

  return store;
}

function broadcast(event: {
  type: 'orders' | 'requests' | 'menu' | 'table';
  restaurantSlug: string;
  sessionId?: string;
}) {
  const store = getStore();
  saveToDisk(store);
  store.listeners.forEach((cb) => {
    try {
      cb(event);
    } catch {
      // Ignore closed listeners
    }
  });
}

export function subscribeServerEvents(listener: SseListener): () => void {
  const store = getStore();
  store.listeners.add(listener);
  return () => {
    store.listeners.delete(listener);
  };
}

function getDemoScenario(tableCode: string): 'open' | 'closed' | 'pin' | 'flagged' {
  const upper = tableCode.toUpperCase();
  if (upper === 'T-02' || upper === '02' || upper === 'CLOSED') return 'closed';
  if (upper === 'T-05' || upper === '05' || upper === 'PIN') return 'pin';
  if (upper === 'T-09' || upper === '09' || upper === 'FLAGGED') return 'flagged';
  return 'open';
}

export function getServerRestaurant(slug: string) {
  return getMockRestaurantBySlug(slug);
}

export function getServerMenu(slug: string) {
  const store = getStore();
  const overrides = store.menuOverridesByRestaurant.get(slug) ?? {};
  const added = store.addedMenuItemsByRestaurant.get(slug) ?? [];
  return {
    categories: MOCK_MENU_DATA.categories,
    items: [...MOCK_MENU_DATA.items, ...added].map((item) => {
      const ov = overrides[item.id];
      if (!ov) return item;
      return {
        ...item,
        ...(ov.isSoldOut !== undefined ? { isSoldOut: ov.isSoldOut } : {}),
        ...(ov.isChefsSpecial !== undefined
          ? { isChefsSpecial: ov.isChefsSpecial }
          : {}),
        ...(ov.isBestseller !== undefined
          ? { isBestseller: ov.isBestseller }
          : {}),
        ...(ov.pricePaise !== undefined ? { pricePaise: ov.pricePaise } : {}),
      };
    }),
  };
}

export function updateServerMenuItem(
  slug: string,
  itemId: string,
  patch: MenuItemOverride
) {
  const store = getStore();
  const exists = getServerMenu(slug).items.some((m) => m.id === itemId);
  if (!exists) throw new Error('Menu item not found.');
  const current = store.menuOverridesByRestaurant.get(slug) ?? {};
  const nextItemOverride = {
    ...(current[itemId] ?? {}),
    ...patch,
  };
  store.menuOverridesByRestaurant.set(slug, {
    ...current,
    [itemId]: nextItemOverride,
  });
  broadcast({ type: 'menu', restaurantSlug: slug });
  return getServerMenu(slug);
}

const DEFAULT_CATEGORY_IMAGE: Record<string, string> = {
  'cat-starters': '/images/dishes/paneer-tikka.png',
  'cat-mains': '/images/dishes/butter-chicken.png',
  'cat-breads': '/images/dishes/garlic-naan.png',
  'cat-desserts': '/images/dishes/gulab-jamun.png',
  'cat-beverages': '/images/dishes/masala-chai.png',
};

export interface CreateMenuItemInput {
  categoryId: string;
  name: string;
  description?: string;
  pricePaise: number;
  dietaryType: MenuItem['dietaryType'];
  spiceLevel?: MenuItem['spiceLevel'];
  imageUrl?: string;
  isChefsSpecial?: boolean;
  isBestseller?: boolean;
}

export function createServerMenuItem(
  slug: string,
  input: CreateMenuItemInput
) {
  const store = getStore();
  const name = input.name.trim();
  if (!name) throw new Error('Dish name is required.');
  if (!Number.isSafeInteger(input.pricePaise) || input.pricePaise <= 0) {
    throw new Error('Price must be a positive amount.');
  }
  const validCategory = MOCK_MENU_DATA.categories.some(
    (c) => c.id === input.categoryId
  );
  if (!validCategory) throw new Error('Invalid category.');

  const existing = store.addedMenuItemsByRestaurant.get(slug) ?? [];
  const fallbackImage =
    DEFAULT_CATEGORY_IMAGE[input.categoryId] ?? '/images/dishes/paneer-tikka.png';
  const newItem: MenuItem = {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    categoryId: input.categoryId,
    name,
    description:
      input.description?.trim() ||
      'Freshly prepared in-house for today’s menu.',
    pricePaise: input.pricePaise,
    imageUrl: input.imageUrl?.trim() || fallbackImage,
    blurDataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    dietaryType: input.dietaryType,
    spiceLevel: input.spiceLevel ?? 'medium',
    isBestseller: Boolean(input.isBestseller),
    isChefsSpecial: Boolean(input.isChefsSpecial),
    isSoldOut: false,
  };

  store.addedMenuItemsByRestaurant.set(slug, [newItem, ...existing]);
  broadcast({ type: 'menu', restaurantSlug: slug });
  return getServerMenu(slug);
}

export interface KitchenTableOverview {
  tableCode: string;
  state: 'OPEN' | 'CLOSED';
  activeOrdersCount: number;
}

export function getServerTablesOverview(slug: string): KitchenTableOverview[] {
  const store = getStore();
  const defaultTables = ['T-02', 'T-04', 'T-05', 'T-09'];
  const allCodes = new Set<string>(defaultTables);
  for (const session of store.sessions.values()) {
    if (session.restaurantSlug === slug) {
      allCodes.add(session.tableCode);
    }
  }

  return Array.from(allCodes)
    .sort()
    .map((code) => {
      const sessionId = `sess-${slug}-${code}`;
      const override = store.tableStateOverrides.get(sessionId);
      const session = store.sessions.get(sessionId);
      const scenario = getDemoScenario(code);
      const state: 'OPEN' | 'CLOSED' =
        override ?? session?.state ?? (scenario === 'closed' ? 'CLOSED' : 'OPEN');
      const orders = store.ordersBySession.get(sessionId) ?? [];
      const activeOrdersCount = orders.filter(
        (o) => o.status !== 'SERVED' && o.status !== 'BLOCKED'
      ).length;
      return { tableCode: code, state, activeOrdersCount };
    });
}

export function setServerTableLifecycle(
  slug: string,
  tableCode: string,
  state: 'OPEN' | 'CLOSED'
): KitchenTableOverview[] {
  const store = getStore();
  const upper = tableCode.toUpperCase();
  const sessionId = `sess-${slug}-${upper}`;
  store.tableStateOverrides.set(sessionId, state);
  const existing = store.sessions.get(sessionId);
  if (existing) {
    existing.state = state;
    if (state === 'OPEN' && !existing.proofs.includes('staff_open')) {
      existing.proofs = [...existing.proofs, 'staff_open'];
    }
  }
  broadcast({ type: 'table', restaurantSlug: slug, sessionId });
  return getServerTablesOverview(slug);
}

export function getServerTableState(
  slug: string,
  tableCode: string
): TableStateResponse {
  const store = getStore();
  const scenario = getDemoScenario(tableCode);
  const sessionId = `sess-${slug}-${tableCode.toUpperCase()}`;
  const overrideState = store.tableStateOverrides.get(sessionId);

  if (overrideState === 'CLOSED' || (!overrideState && scenario === 'closed')) {
    return { state: 'CLOSED', trustLevel: 'LOW', proofs: [] };
  }

  const existing = store.sessions.get(sessionId);
  if (existing) {
    return {
      state: existing.state,
      sessionId: existing.sessionId,
      trustLevel: existing.trustLevel,
      requiresPin: existing.requiresPin && !existing.isMember,
      isMember: existing.isMember,
      proofs: existing.proofs,
    };
  }

  if (scenario === 'pin') {
    return {
      state: 'OPEN',
      sessionId,
      trustLevel: 'MEDIUM',
      requiresPin: true,
      isMember: false,
      proofs: ['staff_open'],
    };
  }

  return {
    state: 'OPEN',
    sessionId,
    trustLevel: 'HIGH',
    requiresPin: false,
    isMember: true,
    proofs: ['staff_open', 'dynamic_qr'],
  };
}

export function createOrJoinServerSession(
  slug: string,
  tableCode: string,
  proofs: Proof[]
): TableSession {
  const store = getStore();
  const scenario = getDemoScenario(tableCode);
  const sessionId = `sess-${slug}-${tableCode.toUpperCase()}`;
  const overrideState = store.tableStateOverrides.get(sessionId);
  const existing = store.sessions.get(sessionId);
  if (existing) {
    if (overrideState) existing.state = overrideState;
    existing.proofs = Array.from(new Set([...existing.proofs, ...proofs]));
    return { ...existing };
  }

  const effectiveState: 'OPEN' | 'CLOSED' =
    overrideState ?? (scenario === 'closed' ? 'CLOSED' : 'OPEN');

  const baseProofs: Proof[] =
    effectiveState === 'CLOSED'
      ? proofs
      : Array.from(new Set<Proof>(['staff_open', 'dynamic_qr', ...proofs]));

  const session: TableSession = {
    sessionId,
    restaurantSlug: slug,
    tableCode: tableCode.toUpperCase(),
    state: effectiveState,
    trustLevel:
      effectiveState === 'CLOSED'
        ? 'LOW'
        : baseProofs.includes('nfc')
        ? 'HIGH'
        : 'MEDIUM',
    proofs: baseProofs,
    isMember: scenario !== 'pin',
    requiresPin: scenario === 'pin',
    phoneVerified: false,
  };

  store.sessions.set(sessionId, session);
  saveToDisk(store);
  return { ...session };
}

export function joinServerSessionWithPin(
  sessionId: string,
  pin: string
): TableSession {
  const store = getStore();
  if (pin !== '1234') {
    throw new Error(
      'Incorrect table PIN. Ask someone at your table or check with staff (demo PIN: 1234).'
    );
  }
  const existing = store.sessions.get(sessionId);
  if (!existing) {
    throw new Error('Table session not found.');
  }
  existing.isMember = true;
  existing.requiresPin = false;
  existing.trustLevel = 'HIGH';
  saveToDisk(store);
  return { ...existing };
}

export function placeServerOrder(
  sessionId: string,
  items: PlaceOrderItemPayload[]
): Order {
  const store = getStore();
  const session = store.sessions.get(sessionId);
  if (!session || session.state === 'CLOSED') {
    throw new Error('This table is currently closed. Ask staff to start your table.');
  }
  if (items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const menuOverrides =
    store.menuOverridesByRestaurant.get(session.restaurantSlug) ?? {};

  const serverMenuItems = getServerMenu(session.restaurantSlug).items;

  const lineItems: OrderLineItem[] = items.map((payload, idx) => {
    const menuItem = serverMenuItems.find((m) => m.id === payload.menuItemId);
    if (!menuItem) {
      throw new Error(`Item ${payload.menuItemId} is no longer available.`);
    }
    const isSoldOut = menuOverrides[menuItem.id]?.isSoldOut ?? menuItem.isSoldOut;
    if (isSoldOut) {
      throw new Error(`${menuItem.name} is sold out.`);
    }

    const variant = payload.variantId
      ? menuItem.variants?.find((v) => v.id === payload.variantId)
      : undefined;
    const basePrice = variant ? variant.pricePaise : menuItem.pricePaise;

    let addOnTotal = 0;
    const addOnNames: string[] = [];
    for (const aoId of payload.addOnIds) {
      const found = menuItem.addOnGroups
        ?.flatMap((g) => g.addOns)
        .find((a) => a.id === aoId);
      if (found) {
        addOnTotal += found.pricePaise;
        addOnNames.push(found.name);
      }
    }

    const unitTotal = basePrice + addOnTotal;
    return {
      id: `line-${Date.now()}-${idx}`,
      menuItemId: menuItem.id,
      name: menuItem.name,
      dietaryType: menuItem.dietaryType,
      variantName: variant?.name,
      addOnNames,
      quantity: payload.quantity,
      lineTotalPaise: unitTotal * payload.quantity,
      specialInstructions: payload.specialInstructions?.trim() || undefined,
    };
  });

  const subtotalPaise = lineItems.reduce((sum, l) => sum + l.lineTotalPaise, 0);
  store.orderSequence += 1;
  const isFlaggedTable =
    session.tableCode === 'T-09' || session.tableCode === 'FLAGGED';
  const initialStatus: OrderStatus = isFlaggedTable ? 'FLAGGED' : 'PLACED';

  const order: Order = {
    id: `ord-${Date.now()}-${store.orderSequence}`,
    orderNumber: `TC-${store.orderSequence}`,
    sessionId,
    status: initialStatus,
    items: lineItems,
    subtotalPaise,
    gstPaise: 0,
    totalPaise: subtotalPaise,
    placedAtIso: new Date().toISOString(),
    statusNote: isFlaggedTable
      ? 'Waiting for staff confirmation before sending to the kitchen.'
      : undefined,
  };

  const existingOrders = store.ordersBySession.get(sessionId) ?? [];
  store.ordersBySession.set(sessionId, [order, ...existingOrders]);
  broadcast({
    type: 'orders',
    restaurantSlug: session.restaurantSlug,
    sessionId,
  });

  // Automatically verify presence (PLACED -> VERIFIED) after 1.2s;
  // Kitchen staff controls ACCEPTED -> PREPARING -> SERVED from KDS.
  if (initialStatus === 'PLACED') {
    setTimeout(() => {
      const list = store.ordersBySession.get(sessionId);
      const target = list?.find((o) => o.id === order.id);
      if (target && target.status === 'PLACED') {
        target.status = 'VERIFIED';
        broadcast({
          type: 'orders',
          restaurantSlug: session.restaurantSlug,
          sessionId,
        });
      }
    }, 1200);
  }

  return order;
}

export function getServerOrdersBySession(sessionId: string): Order[] {
  const store = getStore();
  return [...(store.ordersBySession.get(sessionId) ?? [])];
}

export interface KitchenOrderView extends Order {
  tableCode: string;
  restaurantSlug: string;
}

export function getServerKitchenOrders(slug: string): KitchenOrderView[] {
  const store = getStore();
  const result: KitchenOrderView[] = [];
  for (const [sessionId, orders] of store.ordersBySession.entries()) {
    const session = store.sessions.get(sessionId);
    if (!session || session.restaurantSlug !== slug) continue;
    for (const order of orders) {
      result.push({
        ...order,
        tableCode: session.tableCode,
        restaurantSlug: session.restaurantSlug,
      });
    }
  }
  return result.sort(
    (a, b) =>
      new Date(b.placedAtIso).getTime() - new Date(a.placedAtIso).getTime()
  );
}

export function updateServerOrderStatus(
  orderId: string,
  nextStatus: OrderStatus,
  statusNote?: string
): KitchenOrderView {
  const store = getStore();
  for (const [sessionId, orders] of store.ordersBySession.entries()) {
    const target = orders.find((o) => o.id === orderId);
    if (!target) continue;
    const session = store.sessions.get(sessionId);
    target.status = nextStatus;
    target.statusNote = statusNote;
    if (session) {
      broadcast({
        type: 'orders',
        restaurantSlug: session.restaurantSlug,
        sessionId,
      });
    }
    return {
      ...target,
      tableCode: session?.tableCode ?? 'T-04',
      restaurantSlug: session?.restaurantSlug ?? 'tamarind-and-copper',
    };
  }
  throw new Error('Order not found.');
}

export function createServerTableRequest(
  sessionId: string,
  type: TableServiceRequest['type'],
  note?: string
): TableServiceRequest {
  const store = getStore();
  const session = store.sessions.get(sessionId);
  const slug = session?.restaurantSlug ?? 'tamarind-and-copper';
  const tableCode = session?.tableCode ?? 'T-04';

  if (type === 'bill' && session) {
    session.billRequested = true;
  }

  const req: TableServiceRequest = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    restaurantSlug: slug,
    tableCode,
    type,
    note,
    createdAtIso: new Date().toISOString(),
    resolved: false,
  };

  const existing = store.requestsByRestaurant.get(slug) ?? [];
  store.requestsByRestaurant.set(slug, [req, ...existing]);
  broadcast({ type: 'requests', restaurantSlug: slug, sessionId });
  return req;
}

export function getServerTableRequests(slug: string): TableServiceRequest[] {
  const store = getStore();
  return [...(store.requestsByRestaurant.get(slug) ?? [])];
}

export function resolveServerTableRequest(
  slug: string,
  requestId: string
): TableServiceRequest {
  const store = getStore();
  const list = store.requestsByRestaurant.get(slug) ?? [];
  const target = list.find((r) => r.id === requestId);
  if (!target) throw new Error('Service request not found.');
  target.resolved = true;
  broadcast({ type: 'requests', restaurantSlug: slug, sessionId: target.sessionId });
  return { ...target };
}
