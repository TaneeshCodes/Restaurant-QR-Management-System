import { MOCK_MENU_DATA, MOCK_MENU_ITEMS } from '@/mocks/menu';
import { getMockRestaurantBySlug } from '@/mocks/restaurant';
import type {
  MenuData,
  Order,
  OrderLineItem,
  OrderStatus,
  PlaceOrderItemPayload,
  Proof,
  Restaurant,
  TableSession,
  TableStateResponse,
} from '@/types';
import type { MenuApiClient, RequestBillResponse, VerifyOtpResponse } from './types';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// In-memory mock server state (reset on page reload; never stored in localStorage)
const mockSessions = new Map<string, TableSession>();
const mockOrdersBySession = new Map<string, Order[]>();
const listenersBySession = new Map<string, Set<(orders: Order[]) => void>>();

let orderSequence = 104;

function notifyOrderListeners(sessionId: string) {
  const listeners = listenersBySession.get(sessionId);
  if (!listeners) return;
  const snapshot = [...(mockOrdersBySession.get(sessionId) ?? [])];
  listeners.forEach((cb) => cb(snapshot));
}

function scheduleOrderProgression(sessionId: string, orderId: string, initialStatus: OrderStatus) {
  if (initialStatus === 'FLAGGED' || initialStatus === 'BLOCKED') return;

  const steps: { status: OrderStatus; afterMs: number }[] = [
    { status: 'VERIFIED', afterMs: 2200 },
    { status: 'ACCEPTED', afterMs: 5000 },
    { status: 'PREPARING', afterMs: 9000 },
    { status: 'SERVED', afterMs: 15000 },
  ];

  steps.forEach(({ status, afterMs }) => {
    setTimeout(() => {
      const orders = mockOrdersBySession.get(sessionId);
      if (!orders) return;
      const target = orders.find((o) => o.id === orderId);
      if (!target || target.status === 'FLAGGED' || target.status === 'BLOCKED') return;
      target.status = status;
      notifyOrderListeners(sessionId);
    }, afterMs);
  });
}

function getDemoScenario(tableCode: string): 'open' | 'closed' | 'pin' | 'flagged' {
  const upper = tableCode.toUpperCase();
  if (upper === 'T-02' || upper === '02' || upper === 'CLOSED') return 'closed';
  if (upper === 'T-05' || upper === '05' || upper === 'PIN') return 'pin';
  if (upper === 'T-09' || upper === '09' || upper === 'FLAGGED') return 'flagged';
  return 'open';
}

export const mockApiClient: MenuApiClient = {
  async getRestaurant(slug: string): Promise<Restaurant> {
    await delay(180);
    return getMockRestaurantBySlug(slug);
  },

  async getMenu(): Promise<MenuData> {
    await delay(220);
    return MOCK_MENU_DATA;
  },

  async getTableState(slug: string, tableCode: string): Promise<TableStateResponse> {
    await delay(160);
    const scenario = getDemoScenario(tableCode);
    const sessionId = `sess-${slug}-${tableCode.toUpperCase()}`;

    if (scenario === 'closed') {
      return {
        state: 'CLOSED',
        trustLevel: 'LOW',
        proofs: [],
      };
    }

    const existing = mockSessions.get(sessionId);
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
  },

  async createOrJoinSession(
    slug: string,
    tableCode: string,
    proofs: Proof[]
  ): Promise<TableSession> {
    await delay(180);
    const scenario = getDemoScenario(tableCode);
    const sessionId = `sess-${slug}-${tableCode.toUpperCase()}`;
    const existing = mockSessions.get(sessionId);
    if (existing) {
      const mergedProofs = Array.from(new Set([...existing.proofs, ...proofs]));
      existing.proofs = mergedProofs;
      return { ...existing };
    }

    const baseProofs: Proof[] =
      scenario === 'closed'
        ? proofs
        : Array.from(new Set<Proof>(['staff_open', 'dynamic_qr', ...proofs]));

    const session: TableSession = {
      sessionId,
      restaurantSlug: slug,
      tableCode: tableCode.toUpperCase(),
      state: scenario === 'closed' ? 'CLOSED' : 'OPEN',
      trustLevel: scenario === 'closed' ? 'LOW' : baseProofs.includes('nfc') ? 'HIGH' : 'MEDIUM',
      proofs: baseProofs,
      isMember: scenario !== 'pin',
      requiresPin: scenario === 'pin',
      phoneVerified: false,
    };

    mockSessions.set(sessionId, session);
    return { ...session };
  },

  async joinWithPin(sessionId: string, pin: string): Promise<TableSession> {
    await delay(240);
    if (pin !== '1234') {
      throw new Error('Incorrect table PIN. Ask someone at your table or check with staff (demo PIN: 1234).');
    }

    const existing = mockSessions.get(sessionId);
    if (!existing) {
      throw new Error('Table session not found.');
    }

    existing.isMember = true;
    existing.requiresPin = false;
    existing.trustLevel = 'HIGH';
    return { ...existing };
  },

  async verifyOtp(phone: string, code: string): Promise<VerifyOtpResponse> {
    await delay(260);
    const cleanPhone = phone.replace(/\D/g, '');
    if (cleanPhone.length !== 10) {
      throw new Error('Enter a valid 10-digit Indian mobile number.');
    }
    if (code.trim().length < 4) {
      throw new Error('Enter the 4-digit verification code (demo: any 4 digits).');
    }

    const maskedPhone = `+91 ${cleanPhone.slice(0, 2)}••••${cleanPhone.slice(-4)}`;
    return { verified: true, maskedPhone };
  },

  async placeOrder(sessionId: string, items: PlaceOrderItemPayload[]): Promise<Order> {
    await delay(320);
    const session = mockSessions.get(sessionId);
    if (!session || session.state === 'CLOSED') {
      throw new Error('This table is currently closed. Ask staff to start your table.');
    }
    if (items.length === 0) {
      throw new Error('Your cart is empty.');
    }

    // Authoritative server-side price lookup from item IDs and option IDs only
    const lineItems: OrderLineItem[] = items.map((payload, idx) => {
      const menuItem = MOCK_MENU_ITEMS.find((m) => m.id === payload.menuItemId);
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
    const gstPaise = 0;
    const totalPaise = subtotalPaise;

    orderSequence += 1;
    const isFlaggedTable = session.tableCode === 'T-09' || session.tableCode === 'FLAGGED';
    const initialStatus: OrderStatus = isFlaggedTable ? 'FLAGGED' : 'PLACED';

    const order: Order = {
      id: `ord-${Date.now()}`,
      orderNumber: `TC-${orderSequence}`,
      sessionId,
      status: initialStatus,
      items: lineItems,
      subtotalPaise,
      gstPaise,
      totalPaise,
      placedAtIso: new Date().toISOString(),
      statusNote: isFlaggedTable
        ? 'Waiting for staff confirmation before sending to the kitchen.'
        : undefined,
    };

    const existingOrders = mockOrdersBySession.get(sessionId) ?? [];
    mockOrdersBySession.set(sessionId, [order, ...existingOrders]);
    notifyOrderListeners(sessionId);
    scheduleOrderProgression(sessionId, order.id, initialStatus);

    return order;
  },

  async getOrders(sessionId: string): Promise<Order[]> {
    await delay(160);
    return [...(mockOrdersBySession.get(sessionId) ?? [])];
  },

  async getOrdersWithState(sessionId: string) {
    await delay(160);
    const session = mockSessions.get(sessionId);
    return {
      orders: [...(mockOrdersBySession.get(sessionId) ?? [])],
      sessionState: session
        ? {
            billRequested: Boolean(session.billRequested),
            billPaid: Boolean(session.billPaid),
            billPaymentMethod: session.billPaymentMethod,
          }
        : null,
    };
  },

  subscribeToOrderUpdates(
    sessionId: string,
    callback: (orders: Order[]) => void
  ): () => void {
    const existingSet = listenersBySession.get(sessionId) ?? new Set();
    existingSet.add(callback);
    listenersBySession.set(sessionId, existingSet);

    return () => {
      const set = listenersBySession.get(sessionId);
      if (!set) return;
      set.delete(callback);
      if (set.size === 0) {
        listenersBySession.delete(sessionId);
      }
    };
  },

  async requestBill(sessionId: string): Promise<RequestBillResponse> {
    await delay(250);
    const session = mockSessions.get(sessionId);
    if (session) {
      session.billRequested = true;
    }
    return {
      billRequested: true,
      requestedAtIso: new Date().toISOString(),
    };
  },

  async callWaiter(_sessionId: string): Promise<{ calledAtIso: string }> {
    await delay(220);
    void _sessionId;
    return {
      calledAtIso: new Date().toISOString(),
    };
  },

  async requestWater(_sessionId: string): Promise<{ requestedAtIso: string }> {
    await delay(220);
    void _sessionId;
    return {
      requestedAtIso: new Date().toISOString(),
    };
  },
};
