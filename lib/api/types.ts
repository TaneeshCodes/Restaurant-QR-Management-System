import type {
  BillPaymentMethod,
  MenuData,
  Order,
  PlaceOrderItemPayload,
  Proof,
  Restaurant,
  TableSession,
  TableStateResponse,
} from '@/types';

export interface VerifyOtpResponse {
  verified: boolean;
  maskedPhone: string;
}

export interface RequestBillResponse {
  billRequested: boolean;
  requestedAtIso: string;
}

export interface OrderLocationPayload {
  lat: number;
  lng: number;
}

export interface MenuApiClient {
  getRestaurant(slug: string): Promise<Restaurant>;
  getMenu(slug: string): Promise<MenuData>;
  getTableState(
    slug: string,
    tableCode: string,
    qrToken?: string
  ): Promise<TableStateResponse>;
  createOrJoinSession(
    slug: string,
    tableCode: string,
    proofs: Proof[],
    qrToken?: string,
    location?: OrderLocationPayload
  ): Promise<TableSession>;
  joinWithPin(sessionId: string, pin: string): Promise<TableSession>;
  verifyOtp(phone: string, code: string): Promise<VerifyOtpResponse>;
  placeOrder(
    sessionId: string,
    items: PlaceOrderItemPayload[],
    location?: OrderLocationPayload
  ): Promise<Order>;
  getOrders(sessionId: string): Promise<Order[]>;
  getOrdersWithState(sessionId: string): Promise<{
    orders: Order[];
    sessionState: {
      billRequested: boolean;
      billPaid: boolean;
      billPaymentMethod?: BillPaymentMethod;
    } | null;
  }>;
  subscribeToOrderUpdates(
    sessionId: string,
    callback: (orders: Order[]) => void
  ): () => void;
  requestBill(
    sessionId: string,
    options?: { paid?: boolean; paymentMethod?: BillPaymentMethod }
  ): Promise<RequestBillResponse>;
  callWaiter(sessionId: string): Promise<{ calledAtIso: string }>;
  requestWater(sessionId: string): Promise<{ requestedAtIso: string }>;
}
