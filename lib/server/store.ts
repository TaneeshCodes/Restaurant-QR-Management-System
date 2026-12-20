import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { MOCK_MENU_DATA } from '@/mocks/menu';
import { getMockRestaurantBySlug } from '@/mocks/restaurant';
import type {
  BillPaymentMethod,
  MenuItem,
  Order,
  OrderLineItem,
  OrderStatus,
  PlaceOrderItemPayload,
  Proof,
  TableSession,
  TableStateResponse,
} from '@/types';
import { getRestaurantLocationConfig } from './kitchenAuth';
import { getSupabaseAdmin } from './supabase';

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
  store.menuOverridesByRestaurant ??= new Map();
  store.addedMenuItemsByRestaurant ??= new Map();
  store.tableStateOverrides ??= new Map();
  loadFromDisk(store);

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
  if (!getSupabaseAdmin()) {
    saveToDisk(store);
  }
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

function assertNoSupabaseError(error: { message: string } | null, context: string) {
  if (error) {
    throw new Error(`Supabase error (${context}): ${error.message}`);
  }
}

export function getServerRestaurant(slug: string) {
  return getMockRestaurantBySlug(slug);
}

export async function getServerMenu(slug: string) {
  const sb = getSupabaseAdmin();
  let overrides: Record<string, MenuItemOverride> = {};
  let added: MenuItem[] = [];

  if (sb) {
    const [ovRes, addRes] = await Promise.all([
      sb
        .from('qr_menu_overrides')
        .select('item_id, data')
        .eq('restaurant_slug', slug),
      sb
        .from('qr_added_menu_items')
        .select('data')
        .eq('restaurant_slug', slug)
        .order('created_at', { ascending: false }),
    ]);
    assertNoSupabaseError(ovRes.error, 'getServerMenu overrides');
    assertNoSupabaseError(addRes.error, 'getServerMenu added');

    for (const row of ovRes.data ?? []) {
      overrides[row.item_id as string] = row.data as MenuItemOverride;
    }
    added = (addRes.data ?? []).map((row) => row.data as MenuItem);
  } else {
    const store = getStore();
    overrides = store.menuOverridesByRestaurant.get(slug) ?? {};
    added = store.addedMenuItemsByRestaurant.get(slug) ?? [];
  }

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

export async function updateServerMenuItem(
  slug: string,
  itemId: string,
  patch: MenuItemOverride
) {
  const menu = await getServerMenu(slug);
  const exists = menu.items.some((m) => m.id === itemId);
  if (!exists) throw new Error('Menu item not found.');

  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: existingRow, error: readErr } = await sb
      .from('qr_menu_overrides')
      .select('data')
      .eq('restaurant_slug', slug)
      .eq('item_id', itemId)
      .maybeSingle();
    assertNoSupabaseError(readErr, 'updateServerMenuItem read');

    const nextItemOverride: MenuItemOverride = {
      ...((existingRow?.data as MenuItemOverride | undefined) ?? {}),
      ...patch,
    };

    const { error: writeErr } = await sb.from('qr_menu_overrides').upsert(
      {
        restaurant_slug: slug,
        item_id: itemId,
        data: nextItemOverride,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'restaurant_slug,item_id' }
    );
    assertNoSupabaseError(writeErr, 'updateServerMenuItem upsert');
  } else {
    const store = getStore();
    const current = store.menuOverridesByRestaurant.get(slug) ?? {};
    store.menuOverridesByRestaurant.set(slug, {
      ...current,
      [itemId]: { ...(current[itemId] ?? {}), ...patch },
    });
  }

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

export async function createServerMenuItem(
  slug: string,
  input: CreateMenuItemInput
) {
  const name = input.name.trim();
  if (!name) throw new Error('Dish name is required.');
  if (!Number.isSafeInteger(input.pricePaise) || input.pricePaise <= 0) {
    throw new Error('Price must be a positive amount.');
  }
  const validCategory = MOCK_MENU_DATA.categories.some(
    (c) => c.id === input.categoryId
  );
  if (!validCategory) throw new Error('Invalid category.');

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

  const sb = getSupabaseAdmin();
  if (sb) {
    const { error } = await sb.from('qr_added_menu_items').insert({
      id: newItem.id,
      restaurant_slug: slug,
      data: newItem,
    });
    assertNoSupabaseError(error, 'createServerMenuItem');
  } else {
    const store = getStore();
    const existing = store.addedMenuItemsByRestaurant.get(slug) ?? [];
    store.addedMenuItemsByRestaurant.set(slug, [newItem, ...existing]);
  }

  broadcast({ type: 'menu', restaurantSlug: slug });
  return getServerMenu(slug);
}

export interface KitchenTableOverview {
  tableCode: string;
  state: 'OPEN' | 'CLOSED';
  activeOrdersCount: number;
}

function sanitizeSessionForDevice(
  session: TableSession,
  deviceId?: string
): TableSession {
  const isHost = Boolean(
    deviceId && session.hostDeviceId && session.hostDeviceId === deviceId
  );
  const isMember =
    isHost ||
    Boolean(deviceId && session.memberDeviceIds?.includes(deviceId)) ||
    (!session.hostDeviceId && session.isMember);

  return {
    sessionId: session.sessionId,
    restaurantSlug: session.restaurantSlug,
    tableCode: session.tableCode,
    state: session.state,
    trustLevel: session.trustLevel,
    proofs: session.proofs,
    isMember,
    requiresPin: !isMember,
    phoneVerified: session.phoneVerified,
    maskedPhone: session.maskedPhone,
    billRequested: session.billRequested,
    billPaid: session.billPaid,
    isHost,
    ...(isHost && session.joinPin ? { joinPin: session.joinPin } : {}),
  };
}

export async function getServerTablesOverview(
  slug: string
): Promise<KitchenTableOverview[]> {
  const defaultTables = [
    'T-01',
    'T-02',
    'T-03',
    'T-04',
    'T-05',
    'T-06',
    'T-07',
    'T-08',
  ];
  const allCodes = new Set<string>(defaultTables);

  const sb = getSupabaseAdmin();
  if (sb) {
    const [sessRes, stateRes, ordersRes] = await Promise.all([
      sb.from('qr_sessions').select('id, table_code, data').eq('restaurant_slug', slug),
      sb
        .from('qr_table_states')
        .select('table_code, state')
        .eq('restaurant_slug', slug),
      sb
        .from('qr_orders')
        .select('session_id, data')
        .eq('restaurant_slug', slug),
    ]);
    assertNoSupabaseError(sessRes.error, 'getServerTablesOverview sessions');
    assertNoSupabaseError(stateRes.error, 'getServerTablesOverview states');
    assertNoSupabaseError(ordersRes.error, 'getServerTablesOverview orders');

    const sessionMap = new Map<string, TableSession>();
    for (const row of sessRes.data ?? []) {
      const s = row.data as TableSession;
      if (!s.billPaid) {
        sessionMap.set(s.tableCode, s);
      }
      allCodes.add(s.tableCode);
    }

    const stateMap = new Map<string, 'OPEN' | 'CLOSED'>();
    for (const row of stateRes.data ?? []) {
      stateMap.set(
        (row.table_code as string).toUpperCase(),
        row.state as 'OPEN' | 'CLOSED'
      );
      allCodes.add((row.table_code as string).toUpperCase());
    }

    const ordersBySession = new Map<string, Order[]>();
    for (const row of ordersRes.data ?? []) {
      const sid = row.session_id as string;
      const list = ordersBySession.get(sid) ?? [];
      list.push(row.data as Order);
      ordersBySession.set(sid, list);
    }

    return Array.from(allCodes)
      .sort()
      .map((code) => {
        const session = sessionMap.get(code);
        const state: 'OPEN' | 'CLOSED' =
          session && !session.billPaid ? session.state : 'CLOSED';
        const orders = session ? (ordersBySession.get(session.sessionId) ?? []) : [];
        const activeOrdersCount = orders.filter(
          (o) => o.status !== 'SERVED' && o.status !== 'BLOCKED'
        ).length;
        return { tableCode: code, state, activeOrdersCount };
      });
  }

  const store = getStore();
  const activeSessionByTable = new Map<string, TableSession>();
  for (const session of store.sessions.values()) {
    if (session.restaurantSlug === slug) {
      allCodes.add(session.tableCode);
      if (!session.billPaid) {
        activeSessionByTable.set(session.tableCode, session);
      }
    }
  }

  return Array.from(allCodes)
    .sort()
    .map((code) => {
      const session = activeSessionByTable.get(code);
      const state: 'OPEN' | 'CLOSED' =
        session && !session.billPaid ? session.state : 'CLOSED';
      const orders = session ? (store.ordersBySession.get(session.sessionId) ?? []) : [];
      const activeOrdersCount = orders.filter(
        (o) => o.status !== 'SERVED' && o.status !== 'BLOCKED'
      ).length;
      return { tableCode: code, state, activeOrdersCount };
    });
}

async function findActiveSessionForTable(
  slug: string,
  upperTableCode: string
): Promise<TableSession | undefined> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_sessions')
      .select('data')
      .eq('restaurant_slug', slug)
      .eq('table_code', upperTableCode)
      .order('updated_at', { ascending: false });
    assertNoSupabaseError(error, 'findActiveSessionForTable');
    for (const row of data ?? []) {
      const s = row.data as TableSession;
      if (!s.billPaid) return s;
    }
    return undefined;
  }

  const store = getStore();
  let match: TableSession | undefined;
  for (const s of store.sessions.values()) {
    if (
      s.restaurantSlug === slug &&
      s.tableCode === upperTableCode &&
      !s.billPaid
    ) {
      match = s;
    }
  }
  return match;
}

export async function setServerTableLifecycle(
  slug: string,
  tableCode: string,
  state: 'OPEN' | 'CLOSED'
): Promise<KitchenTableOverview[]> {
  const upper = tableCode.toUpperCase();
  const activeSession = await findActiveSessionForTable(slug, upper);
  const sessionId = activeSession?.sessionId ?? `sess-${slug}-${upper}`;
  const sb = getSupabaseAdmin();

  if (sb) {
    const { error: stateErr } = await sb.from('qr_table_states').upsert(
      {
        restaurant_slug: slug,
        table_code: upper,
        state,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'restaurant_slug,table_code' }
    );
    assertNoSupabaseError(stateErr, 'setServerTableLifecycle state');

    if (activeSession) {
      activeSession.state = state;
      if (state === 'CLOSED') {
        activeSession.billPaid = true;
      } else if (!activeSession.proofs.includes('staff_open')) {
        activeSession.proofs = [...activeSession.proofs, 'staff_open'];
      }
      const { error: upErr } = await sb
        .from('qr_sessions')
        .update({ data: activeSession, updated_at: new Date().toISOString() })
        .eq('id', activeSession.sessionId);
      assertNoSupabaseError(upErr, 'setServerTableLifecycle update session');
    }
  } else {
    const store = getStore();
    store.tableStateOverrides.set(`sess-${slug}-${upper}`, state);
    if (activeSession) {
      activeSession.state = state;
      if (state === 'CLOSED') {
        activeSession.billPaid = true;
      } else if (!activeSession.proofs.includes('staff_open')) {
        activeSession.proofs = [...activeSession.proofs, 'staff_open'];
      }
    }
  }

  broadcast({ type: 'table', restaurantSlug: slug, sessionId });
  return getServerTablesOverview(slug);
}

export async function getServerTableState(
  slug: string,
  tableCode: string,
  deviceId?: string
): Promise<TableStateResponse> {
  const upper = tableCode.toUpperCase();
  const existing = await findActiveSessionForTable(slug, upper);
  if (!existing) {
    return { state: 'CLOSED', trustLevel: 'LOW', proofs: [] };
  }

  const sanitized = sanitizeSessionForDevice(existing, deviceId);
  return {
    state: sanitized.state,
    sessionId: sanitized.sessionId,
    trustLevel: sanitized.trustLevel,
    requiresPin: sanitized.requiresPin,
    isMember: sanitized.isMember,
    proofs: sanitized.proofs,
  };
}

export async function createOrJoinServerSession(
  slug: string,
  tableCode: string,
  proofs: Proof[],
  deviceId?: string,
  location?: { lat: number; lng: number }
): Promise<TableSession> {
  const upper = tableCode.toUpperCase();
  const sb = getSupabaseAdmin();
  const existing = await findActiveSessionForTable(slug, upper);

  if (existing) {
    existing.proofs = Array.from(new Set([...existing.proofs, ...proofs]));
    if (sb) {
      const { error: upErr } = await sb
        .from('qr_sessions')
        .update({ data: existing, updated_at: new Date().toISOString() })
        .eq('id', existing.sessionId);
      assertNoSupabaseError(upErr, 'createOrJoinServerSession update');
    } else {
      saveToDisk(getStore());
    }
    return sanitizeSessionForDevice(existing, deviceId);
  }

  // Enforce restaurant proximity before opening a closed table on scan
  const locConfig = await getRestaurantLocationConfig();
  if (locConfig) {
    if (!location) {
      throw new Error(
        'Please allow location access to verify you are at the restaurant and open this table.'
      );
    }
    const distance = haversineMeters(
      locConfig.lat,
      locConfig.lng,
      location.lat,
      location.lng
    );
    if (distance > locConfig.radiusMeters) {
      throw new Error(
        'You appear to be outside the restaurant. Please scan this QR code at your table.'
      );
    }
  }

  // First customer scanning the QR automatically opens the table and gets a unique 4-digit join code
  const sessionId = `sess-${slug}-${upper}-${Date.now()}`;
  const joinPin = String(crypto.randomInt(1000, 10000));
  const baseProofs: Proof[] = Array.from(
    new Set<Proof>(['dynamic_qr', ...proofs])
  );

  const session: TableSession = {
    sessionId,
    restaurantSlug: slug,
    tableCode: upper,
    state: 'OPEN',
    trustLevel: baseProofs.includes('nfc') ? 'HIGH' : 'MEDIUM',
    proofs: baseProofs,
    isMember: true,
    requiresPin: false,
    phoneVerified: false,
    joinPin,
    hostDeviceId: deviceId,
    memberDeviceIds: deviceId ? [deviceId] : [],
  };

  if (sb) {
    const [insRes, stateRes] = await Promise.all([
      sb.from('qr_sessions').upsert(
        {
          id: sessionId,
          restaurant_slug: slug,
          table_code: upper,
          data: session,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      ),
      sb.from('qr_table_states').upsert(
        {
          restaurant_slug: slug,
          table_code: upper,
          state: 'OPEN',
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'restaurant_slug,table_code' }
      ),
    ]);
    assertNoSupabaseError(insRes.error, 'createOrJoinServerSession insert');
    assertNoSupabaseError(stateRes.error, 'createOrJoinServerSession open table');
  } else {
    const store = getStore();
    store.tableStateOverrides.set(`sess-${slug}-${upper}`, 'OPEN');
    store.sessions.set(sessionId, session);
    saveToDisk(store);
  }

  broadcast({ type: 'table', restaurantSlug: slug, sessionId });
  return sanitizeSessionForDevice(session, deviceId);
}

export async function joinServerSessionWithPin(
  sessionId: string,
  pin: string,
  deviceId?: string
): Promise<TableSession> {
  const cleanPin = pin.trim();
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: row, error } = await sb
      .from('qr_sessions')
      .select('data')
      .eq('id', sessionId)
      .maybeSingle();
    assertNoSupabaseError(error, 'joinServerSessionWithPin read');
    const existing = row?.data as TableSession | undefined;
    if (!existing) {
      throw new Error('Table session not found.');
    }
    if (!existing.joinPin || cleanPin !== existing.joinPin) {
      throw new Error(
        'Incorrect 4-digit join code. Ask the person who scanned first at your table.'
      );
    }
    if (deviceId) {
      existing.memberDeviceIds = Array.from(
        new Set([...(existing.memberDeviceIds ?? []), deviceId])
      );
    }
    existing.isMember = true;
    existing.requiresPin = false;
    existing.trustLevel = 'HIGH';
    const { error: upErr } = await sb
      .from('qr_sessions')
      .update({ data: existing, updated_at: new Date().toISOString() })
      .eq('id', sessionId);
    assertNoSupabaseError(upErr, 'joinServerSessionWithPin update');
    return sanitizeSessionForDevice(existing, deviceId);
  }

  const store = getStore();
  const existing = store.sessions.get(sessionId);
  if (!existing) {
    throw new Error('Table session not found.');
  }
  if (!existing.joinPin || cleanPin !== existing.joinPin) {
    throw new Error(
      'Incorrect 4-digit join code. Ask the person who scanned first at your table.'
    );
  }
  if (deviceId) {
    existing.memberDeviceIds = Array.from(
      new Set([...(existing.memberDeviceIds ?? []), deviceId])
    );
  }
  existing.isMember = true;
  existing.requiresPin = false;
  existing.trustLevel = 'HIGH';
  saveToDisk(store);
  return sanitizeSessionForDevice(existing, deviceId);
}

async function allocateOrderSequence(): Promise<number> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb.rpc('qr_next_order_number');
    if (!error && typeof data === 'number') {
      return data;
    }
    // Fallback if RPC isn't created yet
    return Math.floor(Date.now() / 1000) % 100000;
  }
  const store = getStore();
  store.orderSequence += 1;
  return store.orderSequence;
}

function haversineMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export async function placeServerOrder(
  sessionId: string,
  items: PlaceOrderItemPayload[],
  location?: { lat: number; lng: number },
  deviceId?: string
): Promise<Order> {
  const sb = getSupabaseAdmin();
  let session: TableSession | undefined;

  if (sb) {
    const { data: row, error } = await sb
      .from('qr_sessions')
      .select('data')
      .eq('id', sessionId)
      .maybeSingle();
    assertNoSupabaseError(error, 'placeServerOrder read session');
    session = row?.data as TableSession | undefined;
  } else {
    session = getStore().sessions.get(sessionId);
  }

  if (!session || session.state === 'CLOSED') {
    throw new Error('This table is currently closed. Ask staff to start your table.');
  }
  const hasDeviceAccess =
    !session.memberDeviceIds?.length ||
    Boolean(deviceId && session.memberDeviceIds.includes(deviceId));
  if (!hasDeviceAccess || (session.requiresPin && !session.isMember)) {
    throw new Error('Please enter the 4-digit table join code before placing an order.');
  }
  if (items.length === 0) {
    throw new Error('Your cart is empty.');
  }
  if (items.length > 50) {
    throw new Error('Too many items in a single order.');
  }

  const serverMenu = await getServerMenu(session.restaurantSlug);
  const serverMenuItems = serverMenu.items;

  const lineItems: OrderLineItem[] = items.map((payload, idx) => {
    if (
      !Number.isSafeInteger(payload.quantity) ||
      payload.quantity < 1 ||
      payload.quantity > 50
    ) {
      throw new Error('Item quantity must be between 1 and 50.');
    }
    const menuItem = serverMenuItems.find((m) => m.id === payload.menuItemId);
    if (!menuItem) {
      throw new Error(`Item ${payload.menuItemId} is no longer available.`);
    }
    if (menuItem.isSoldOut) {
      throw new Error(`${menuItem.name} is sold out.`);
    }

    const variant = payload.variantId
      ? menuItem.variants?.find((v) => v.id === payload.variantId)
      : undefined;
    const basePrice = variant ? variant.pricePaise : menuItem.pricePaise;

    let addOnTotal = 0;
    const addOnNames: string[] = [];
    const safeAddOnIds = Array.isArray(payload.addOnIds)
      ? Array.from(new Set(payload.addOnIds))
      : [];
    for (const aoId of safeAddOnIds) {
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
      specialInstructions:
        typeof payload.specialInstructions === 'string'
          ? payload.specialInstructions.trim().slice(0, 200) || undefined
          : undefined,
    };
  });

  const subtotalPaise = lineItems.reduce((sum, l) => sum + l.lineTotalPaise, 0);
  const totalQuantity = lineItems.reduce((sum, l) => sum + l.quantity, 0);
  const seq = await allocateOrderSequence();

  const isLargeOrder = subtotalPaise > 350000 || totalQuantity > 10;

  let geoFlagReason: string | undefined;
  const locConfig = await getRestaurantLocationConfig();
  if (locConfig) {
    if (!location) {
      geoFlagReason =
        'Location permission unavailable — waiting for staff confirmation.';
    } else if (
      haversineMeters(locConfig.lat, locConfig.lng, location.lat, location.lng) >
      locConfig.radiusMeters
    ) {
      geoFlagReason =
        'Order placed outside restaurant range — waiting for staff confirmation.';
    }
  }

  const shouldFlag = isLargeOrder || Boolean(geoFlagReason);
  const initialStatus: OrderStatus = shouldFlag ? 'FLAGGED' : 'PLACED';
  const statusNote = geoFlagReason
    ? geoFlagReason
    : isLargeOrder
    ? 'Large order (> ₹3,500 or > 10 items) — waiting for staff confirmation.'
    : undefined;

  const order: Order = {
    id: `ord-${Date.now()}-${seq}`,
    orderNumber: `TC-${seq}`,
    sessionId,
    status: initialStatus,
    items: lineItems,
    subtotalPaise,
    gstPaise: 0,
    totalPaise: subtotalPaise,
    placedAtIso: new Date().toISOString(),
    statusNote,
  };

  if (sb) {
    const { error } = await sb.from('qr_orders').insert({
      id: order.id,
      order_number: order.orderNumber,
      session_id: sessionId,
      restaurant_slug: session.restaurantSlug,
      table_code: session.tableCode,
      placed_at: order.placedAtIso,
      data: order,
      updated_at: new Date().toISOString(),
    });
    assertNoSupabaseError(error, 'placeServerOrder insert');
  } else {
    const store = getStore();
    const existingOrders = store.ordersBySession.get(sessionId) ?? [];
    store.ordersBySession.set(sessionId, [order, ...existingOrders]);
    if (initialStatus === 'PLACED') {
      const restaurantSlug = session.restaurantSlug;
      setTimeout(() => {
        const list = store.ordersBySession.get(sessionId);
        const target = list?.find((o) => o.id === order.id);
        if (target && target.status === 'PLACED') {
          target.status = 'VERIFIED';
          broadcast({
            type: 'orders',
            restaurantSlug,
            sessionId,
          });
        }
      }, 1200);
    }
  }

  broadcast({
    type: 'orders',
    restaurantSlug: session.restaurantSlug,
    sessionId,
  });

  return order;
}

async function promotePlacedOrdersIfReady(orders: Order[]) {
  const sb = getSupabaseAdmin();
  if (!sb) return;
  const now = Date.now();
  const toPromote = orders.filter(
    (o) =>
      o.status === 'PLACED' &&
      now - new Date(o.placedAtIso).getTime() >= 1200
  );
  if (toPromote.length === 0) return;

  await Promise.all(
    toPromote.map(async (order) => {
      order.status = 'VERIFIED';
      await sb
        .from('qr_orders')
        .update({ data: order, updated_at: new Date().toISOString() })
        .eq('id', order.id);
    })
  );
}

export async function getServerOrdersBySession(
  sessionId: string
): Promise<Order[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_orders')
      .select('data')
      .eq('session_id', sessionId)
      .order('placed_at', { ascending: false });
    assertNoSupabaseError(error, 'getServerOrdersBySession');
    const orders = (data ?? []).map((row) => row.data as Order);
    await promotePlacedOrdersIfReady(orders);
    return orders;
  }

  const store = getStore();
  return [...(store.ordersBySession.get(sessionId) ?? [])];
}

export interface KitchenOrderView extends Order {
  tableCode: string;
  restaurantSlug: string;
}

export async function getServerKitchenOrders(
  slug: string
): Promise<KitchenOrderView[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_orders')
      .select('table_code, restaurant_slug, data')
      .eq('restaurant_slug', slug)
      .order('placed_at', { ascending: false });
    assertNoSupabaseError(error, 'getServerKitchenOrders');
    const rawOrders = (data ?? []).map((row) => row.data as Order);
    await promotePlacedOrdersIfReady(rawOrders);
    return (data ?? []).map((row) => ({
      ...(row.data as Order),
      tableCode: row.table_code as string,
      restaurantSlug: row.restaurant_slug as string,
    }));
  }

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

export async function updateServerOrderStatus(
  slug: string,
  orderId: string,
  nextStatus: OrderStatus,
  statusNote?: string
): Promise<KitchenOrderView> {
  const safeNote =
    typeof statusNote === 'string'
      ? statusNote.trim().slice(0, 200) || undefined
      : undefined;
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: row, error } = await sb
      .from('qr_orders')
      .select('session_id, restaurant_slug, table_code, data')
      .eq('id', orderId)
      .eq('restaurant_slug', slug)
      .maybeSingle();
    assertNoSupabaseError(error, 'updateServerOrderStatus read');
    if (!row) throw new Error('Order not found.');

    const target = row.data as Order;
    target.status = nextStatus;
    target.statusNote = safeNote;

    const { error: upErr } = await sb
      .from('qr_orders')
      .update({ data: target, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('restaurant_slug', slug);
    assertNoSupabaseError(upErr, 'updateServerOrderStatus update');

    const restaurantSlug = row.restaurant_slug as string;
    const sessionId = row.session_id as string;
    broadcast({ type: 'orders', restaurantSlug, sessionId });

    return {
      ...target,
      tableCode: row.table_code as string,
      restaurantSlug,
    };
  }

  const store = getStore();
  for (const [sessionId, orders] of store.ordersBySession.entries()) {
    const target = orders.find((o) => o.id === orderId);
    if (!target) continue;
    const session = store.sessions.get(sessionId);
    if (!session || session.restaurantSlug !== slug) continue;
    target.status = nextStatus;
    target.statusNote = safeNote;
    broadcast({
      type: 'orders',
      restaurantSlug: session.restaurantSlug,
      sessionId,
    });
    return {
      ...target,
      tableCode: session.tableCode,
      restaurantSlug: session.restaurantSlug,
    };
  }
  throw new Error('Order not found.');
}

function parseSessionIdFallback(sessionId: string): {
  slug: string;
  tableCode: string;
} {
  // Format: sess-<slug>-<tableCode>
  if (sessionId.startsWith('sess-')) {
    const rest = sessionId.slice(5);
    const lastDash = rest.lastIndexOf('-');
    if (lastDash > 0) {
      // Handle table codes like T-04 (which contain a dash)
      const secondLastDash = rest.lastIndexOf('-', lastDash - 1);
      if (
        secondLastDash > 0 &&
        /^[A-Za-z]-\d+$/.test(rest.slice(secondLastDash + 1))
      ) {
        return {
          slug: rest.slice(0, secondLastDash),
          tableCode: rest.slice(secondLastDash + 1).toUpperCase(),
        };
      }
      return {
        slug: rest.slice(0, lastDash),
        tableCode: rest.slice(lastDash + 1).toUpperCase(),
      };
    }
  }
  return { slug: 'tamarind-and-copper', tableCode: 'T-04' };
}

export async function getServerSessionBillState(sessionId: string): Promise<{
  billRequested: boolean;
  billPaid: boolean;
  billPaymentMethod?: BillPaymentMethod;
} | null> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_sessions')
      .select('data')
      .eq('id', sessionId)
      .maybeSingle();
    assertNoSupabaseError(error, 'getServerSessionBillState');
    const s = data?.data as TableSession | undefined;
    if (!s) return null;
    return {
      billRequested: Boolean(s.billRequested),
      billPaid: Boolean(s.billPaid),
      billPaymentMethod: s.billPaymentMethod,
    };
  }
  const s = getStore().sessions.get(sessionId);
  if (!s) return null;
  return {
    billRequested: Boolean(s.billRequested),
    billPaid: Boolean(s.billPaid),
    billPaymentMethod: s.billPaymentMethod,
  };
}

export async function createServerTableRequest(
  sessionId: string,
  type: TableServiceRequest['type'],
  note?: string,
  paid?: boolean,
  paymentMethod?: BillPaymentMethod
): Promise<TableServiceRequest> {
  const methodLabel =
    paymentMethod === 'upi'
      ? 'Payment mode: UPI'
      : paymentMethod === 'card'
        ? 'Payment mode: Card'
        : paymentMethod === 'cash'
          ? 'Payment mode: Cash'
          : undefined;
  const safeNote =
    (typeof note === 'string' ? note.trim().slice(0, 200) || undefined : undefined) ??
    methodLabel;
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: sessRow, error: sessErr } = await sb
      .from('qr_sessions')
      .select('data')
      .eq('id', sessionId)
      .maybeSingle();
    assertNoSupabaseError(sessErr, 'createServerTableRequest read session');

    const session = sessRow?.data as TableSession | undefined;
    const fallback = parseSessionIdFallback(sessionId);
    const slug = session?.restaurantSlug ?? fallback.slug;
    const tableCode = session?.tableCode ?? fallback.tableCode;

    if (type === 'bill' && session && session.state === 'OPEN') {
      session.billRequested = true;
      if (paymentMethod) {
        session.billPaymentMethod = paymentMethod;
      }
      if (paid) {
        session.billPaid = true;
      }
      await Promise.all([
        sb
          .from('qr_sessions')
          .update({ data: session, updated_at: new Date().toISOString() })
          .eq('id', sessionId),
        ...(paid
          ? [
              sb.from('qr_table_states').upsert(
                {
                  restaurant_slug: slug,
                  table_code: tableCode,
                  state: 'CLOSED',
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'restaurant_slug,table_code' }
              ),
            ]
          : []),
      ]);
    }

    const req: TableServiceRequest = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sessionId,
      restaurantSlug: slug,
      tableCode,
      type,
      note: safeNote,
      createdAtIso: new Date().toISOString(),
      resolved: false,
    };

    const { error: insErr } = await sb.from('qr_table_requests').insert({
      id: req.id,
      session_id: sessionId,
      restaurant_slug: slug,
      table_code: tableCode,
      created_at: req.createdAtIso,
      data: req,
      updated_at: new Date().toISOString(),
    });
    assertNoSupabaseError(insErr, 'createServerTableRequest insert');

    broadcast({ type: 'requests', restaurantSlug: slug, sessionId });
    return req;
  }

  const store = getStore();
  const session = store.sessions.get(sessionId);
  const fallback = parseSessionIdFallback(sessionId);
  const slug = session?.restaurantSlug ?? fallback.slug;
  const tableCode = session?.tableCode ?? fallback.tableCode;

  if (type === 'bill' && session && session.state === 'OPEN') {
    session.billRequested = true;
    if (paymentMethod) {
      session.billPaymentMethod = paymentMethod;
    }
    if (paid) {
      session.billPaid = true;
      store.tableStateOverrides.set(`sess-${slug}-${tableCode}`, 'CLOSED');
    }
  }

  const req: TableServiceRequest = {
    id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    restaurantSlug: slug,
    tableCode,
    type,
    note: safeNote,
    createdAtIso: new Date().toISOString(),
    resolved: false,
  };

  const existing = store.requestsByRestaurant.get(slug) ?? [];
  store.requestsByRestaurant.set(slug, [req, ...existing]);
  broadcast({ type: 'requests', restaurantSlug: slug, sessionId });
  return req;
}

export async function getServerTableRequests(
  slug: string
): Promise<TableServiceRequest[]> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data, error } = await sb
      .from('qr_table_requests')
      .select('data')
      .eq('restaurant_slug', slug)
      .order('created_at', { ascending: false });
    assertNoSupabaseError(error, 'getServerTableRequests');
    return (data ?? []).map((row) => row.data as TableServiceRequest);
  }

  const store = getStore();
  return [...(store.requestsByRestaurant.get(slug) ?? [])];
}

export async function resolveServerTableRequest(
  slug: string,
  requestId: string
): Promise<TableServiceRequest> {
  const sb = getSupabaseAdmin();
  if (sb) {
    const { data: row, error } = await sb
      .from('qr_table_requests')
      .select('data')
      .eq('id', requestId)
      .eq('restaurant_slug', slug)
      .maybeSingle();
    assertNoSupabaseError(error, 'resolveServerTableRequest read');
    if (!row) throw new Error('Service request not found.');

    const target = row.data as TableServiceRequest;
    target.resolved = true;

    const { error: upErr } = await sb
      .from('qr_table_requests')
      .update({ data: target, updated_at: new Date().toISOString() })
      .eq('id', requestId);
    assertNoSupabaseError(upErr, 'resolveServerTableRequest update');

    if (target.type === 'bill') {
      const { data: sessRow } = await sb
        .from('qr_sessions')
        .select('data')
        .eq('id', target.sessionId)
        .maybeSingle();
      if (sessRow?.data) {
        const s = sessRow.data as TableSession;
        s.billPaid = true;
        await sb
          .from('qr_sessions')
          .update({ data: s, updated_at: new Date().toISOString() })
          .eq('id', target.sessionId);
      }
    }

    broadcast({ type: 'requests', restaurantSlug: slug, sessionId: target.sessionId });
    return { ...target };
  }

  const store = getStore();
  const list = store.requestsByRestaurant.get(slug) ?? [];
  const target = list.find((r) => r.id === requestId);
  if (!target) throw new Error('Service request not found.');
  target.resolved = true;
  if (target.type === 'bill') {
    const s = store.sessions.get(target.sessionId);
    if (s) s.billPaid = true;
  }
  broadcast({ type: 'requests', restaurantSlug: slug, sessionId: target.sessionId });
  return { ...target };
}
