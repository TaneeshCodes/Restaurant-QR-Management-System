import type {
  KitchenOrderView,
  KitchenTableOverview,
  TableServiceRequest,
} from '@/lib/server/store';
import type {
  BillPaymentMethod,
  MenuData,
  Order,
  OrderStatus,
  PlaceOrderItemPayload,
  Proof,
  Restaurant,
  TableSession,
  TableStateResponse,
} from '@/types';
import type {
  MenuApiClient,
  OrderLocationPayload,
  RequestBillResponse,
  VerifyOtpResponse,
} from './types';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : `Request failed (${res.status})`
    );
  }
  return data as T;
}

export const httpApiClient: MenuApiClient = {
  async getRestaurant(slug: string): Promise<Restaurant> {
    const data = await requestJson<{ restaurant: Restaurant }>(
      `/api/restaurants/${encodeURIComponent(slug)}`
    );
    return data.restaurant;
  },

  async getMenu(slug: string): Promise<MenuData> {
    const data = await requestJson<{ menu: MenuData }>(
      `/api/restaurants/${encodeURIComponent(slug)}`
    );
    return data.menu;
  },

  async getTableState(
    slug: string,
    tableCode: string,
    qrToken?: string
  ): Promise<TableStateResponse> {
    const query = qrToken ? `?k=${encodeURIComponent(qrToken)}` : '';
    return requestJson<TableStateResponse>(
      `/api/tables/${encodeURIComponent(slug)}/${encodeURIComponent(tableCode)}${query}`
    );
  },

  async createOrJoinSession(
    slug: string,
    tableCode: string,
    proofs: Proof[],
    qrToken?: string,
    location?: OrderLocationPayload
  ): Promise<TableSession> {
    return requestJson<TableSession>(
      `/api/tables/${encodeURIComponent(slug)}/${encodeURIComponent(tableCode)}`,
      {
        method: 'POST',
        body: JSON.stringify({ proofs, qrToken, location }),
      }
    );
  },

  async joinWithPin(sessionId: string, pin: string): Promise<TableSession> {
    return requestJson<TableSession>(
      `/api/sessions/${encodeURIComponent(sessionId)}/pin`,
      {
        method: 'POST',
        body: JSON.stringify({ pin }),
      }
    );
  },

  async verifyOtp(phone: string, code: string): Promise<VerifyOtpResponse> {
    return requestJson<VerifyOtpResponse>('/api/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ phone, code }),
    });
  },

  async placeOrder(
    sessionId: string,
    items: PlaceOrderItemPayload[],
    location?: OrderLocationPayload
  ): Promise<Order> {
    return requestJson<Order>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ sessionId, items, location }),
    });
  },

  async getOrders(sessionId: string): Promise<Order[]> {
    const data = await requestJson<{ orders: Order[] }>(
      `/api/orders?sessionId=${encodeURIComponent(sessionId)}`
    );
    return data.orders;
  },

  async getOrdersWithState(sessionId: string): Promise<{
    orders: Order[];
    sessionState: {
      billRequested: boolean;
      billPaid: boolean;
      billPaymentMethod?: BillPaymentMethod;
    } | null;
  }> {
    const data = await requestJson<{
      orders: Order[];
      sessionState?: {
        billRequested: boolean;
        billPaid: boolean;
        billPaymentMethod?: BillPaymentMethod;
      } | null;
    }>(`/api/orders?sessionId=${encodeURIComponent(sessionId)}`);
    return {
      orders: data.orders,
      sessionState: data.sessionState ?? null,
    };
  },

  subscribeToOrderUpdates(
    sessionId: string,
    callback: (orders: Order[]) => void
  ): () => void {
    const es = new EventSource(
      `/api/orders/stream?sessionId=${encodeURIComponent(sessionId)}`
    );
    es.onmessage = (event) => {
      try {
        const payload = JSON.parse(event.data) as {
          type?: string;
          orders?: Order[];
        };
        if (payload.type === 'orders' && Array.isArray(payload.orders)) {
          callback(payload.orders);
        }
      } catch {
        // Ignore malformed ping/payload
      }
    };
    const poll = () => {
      void this.getOrders(sessionId)
        .then((orders) => {
          callback(orders);
        })
        .catch(() => {});
    };

    const pollTimer = setInterval(poll, 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') poll();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      es.close();
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  },

  async requestBill(
    sessionId: string,
    options?: { paid?: boolean; paymentMethod?: BillPaymentMethod }
  ): Promise<RequestBillResponse> {
    await requestJson('/api/table-requests', {
      method: 'POST',
      body: JSON.stringify({
        sessionId,
        type: 'bill',
        paid: options?.paid,
        paymentMethod: options?.paymentMethod,
      }),
    });
    return {
      billRequested: true,
      requestedAtIso: new Date().toISOString(),
    };
  },

  async callWaiter(sessionId: string): Promise<{ calledAtIso: string }> {
    const res = await requestJson<{ createdAtIso: string }>(
      '/api/table-requests',
      {
        method: 'POST',
        body: JSON.stringify({ sessionId, type: 'waiter' }),
      }
    );
    return { calledAtIso: res.createdAtIso };
  },

  async requestWater(sessionId: string): Promise<{ requestedAtIso: string }> {
    const res = await requestJson<{ createdAtIso: string }>(
      '/api/table-requests',
      {
        method: 'POST',
        body: JSON.stringify({ sessionId, type: 'water' }),
      }
    );
    return { requestedAtIso: res.createdAtIso };
  },
};

export interface KitchenDashboardPayload {
  restaurant: Restaurant;
  orders: KitchenOrderView[];
  requests: TableServiceRequest[];
  menu: MenuData;
  tables: KitchenTableOverview[];
  qrTokens?: Record<string, string>;
}

export const kitchenApiClient = {
  async getDashboard(slug: string): Promise<KitchenDashboardPayload> {
    return requestJson<KitchenDashboardPayload>(
      `/api/kitchen/${encodeURIComponent(slug)}/orders`
    );
  },

  async updateOrderStatus(
    slug: string,
    orderId: string,
    status: OrderStatus,
    statusNote?: string
  ): Promise<KitchenOrderView> {
    return requestJson<KitchenOrderView>(
      `/api/kitchen/${encodeURIComponent(slug)}/orders/${encodeURIComponent(orderId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, statusNote }),
      }
    );
  },

  async updateMenuItem(
    slug: string,
    itemId: string,
    patch: {
      isSoldOut?: boolean;
      isChefsSpecial?: boolean;
      isBestseller?: boolean;
      pricePaise?: number;
    }
  ): Promise<MenuData> {
    const res = await requestJson<{ menu: MenuData }>(
      `/api/kitchen/${encodeURIComponent(slug)}/menu/${encodeURIComponent(itemId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }
    );
    return res.menu;
  },

  async createMenuItem(
    slug: string,
    input: {
      categoryId: string;
      name: string;
      description?: string;
      pricePaise: number;
      dietaryType: 'veg' | 'non_veg' | 'egg';
      spiceLevel?: 'mild' | 'medium' | 'spicy';
      imageUrl?: string;
      isChefsSpecial?: boolean;
      isBestseller?: boolean;
    }
  ): Promise<MenuData> {
    const res = await requestJson<{ menu: MenuData }>(
      `/api/kitchen/${encodeURIComponent(slug)}/menu`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      }
    );
    return res.menu;
  },

  async setTableState(
    slug: string,
    tableCode: string,
    state: 'OPEN' | 'CLOSED'
  ): Promise<KitchenTableOverview[]> {
    const res = await requestJson<{ tables: KitchenTableOverview[] }>(
      `/api/kitchen/${encodeURIComponent(slug)}/tables/${encodeURIComponent(tableCode)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ state }),
      }
    );
    return res.tables;
  },

  async resolveRequest(
    slug: string,
    requestId: string
  ): Promise<TableServiceRequest> {
    return requestJson<TableServiceRequest>(
      `/api/kitchen/${encodeURIComponent(slug)}/requests/${encodeURIComponent(requestId)}`,
      {
        method: 'PATCH',
      }
    );
  },

  subscribeToKitchen(
    slug: string,
    callback: (payload: {
      orders: KitchenOrderView[];
      requests: TableServiceRequest[];
      menu?: MenuData;
      tables?: KitchenTableOverview[];
    }) => void,
    onConnectionChange?: (connected: boolean) => void
  ): () => void {
    const es = new EventSource(
      `/api/orders/stream?restaurantSlug=${encodeURIComponent(slug)}`
    );
    es.onopen = () => onConnectionChange?.(true);
    es.onerror = () => onConnectionChange?.(false);
    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as {
          type?: string;
          orders?: KitchenOrderView[];
          requests?: TableServiceRequest[];
          menu?: MenuData;
          tables?: KitchenTableOverview[];
        };
        if (
          data.type === 'kitchen' &&
          Array.isArray(data.orders) &&
          Array.isArray(data.requests)
        ) {
          callback({
            orders: data.orders,
            requests: data.requests,
            menu: data.menu,
            tables: data.tables,
          });
        }
      } catch {
        // Ignore malformed frame
      }
    };
    const poll = () => {
      void this.getDashboard(slug)
        .then((data) => {
          onConnectionChange?.(true);
          callback({
            orders: data.orders,
            requests: data.requests,
            menu: data.menu,
            tables: data.tables,
          });
        })
        .catch(() => {});
    };

    const pollTimer = setInterval(poll, 3000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') poll();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      es.close();
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  },
};
