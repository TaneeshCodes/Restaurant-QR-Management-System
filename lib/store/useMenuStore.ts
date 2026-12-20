import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  BillPaymentMethod,
  CartItem,
  MenuData,
  Order,
  Restaurant,
  TableSession,
  TableStateResponse,
} from '@/types';

export type ActiveScreen = 'menu' | 'orders' | 'bill';

interface MenuStoreState {
  // Persisted cart (keyed by `${slug}::${tableCode}`)
  cartByTable: Record<string, CartItem[]>;

  // In-memory only (never persisted to localStorage)
  restaurant: Restaurant | null;
  menu: MenuData | null;
  tableState: TableStateResponse | null;
  session: TableSession | null;
  orders: Order[];
  activeOrderId: string | null;
  activeScreen: ActiveScreen;
  isLoading: boolean;
  error: string | null;

  // Cart actions
  addCartItem: (tableKey: string, item: CartItem) => void;
  updateCartQuantity: (tableKey: string, cartKey: string, delta: number) => void;
  removeCartItem: (tableKey: string, cartKey: string) => void;
  replaceCartItem: (tableKey: string, oldCartKey: string, nextItem: CartItem) => void;
  clearCart: (tableKey: string) => void;

  // Session & server-reflected state actions
  setInitialData: (payload: {
    restaurant: Restaurant;
    menu: MenuData;
    tableState: TableStateResponse;
    session: TableSession;
    orders: Order[];
  }) => void;
  setSession: (session: TableSession) => void;
  setMenu: (menu: MenuData) => void;
  setTableLifecycle: (state: TableStateResponse['state']) => void;
  setPhoneVerified: (maskedPhone: string) => void;
  setOrders: (orders: Order[]) => void;
  addOrder: (order: Order) => void;
  setActiveOrderId: (orderId: string | null) => void;
  setActiveScreen: (screen: ActiveScreen) => void;
  setBillRequested: (paymentMethod?: BillPaymentMethod) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useMenuStore = create<MenuStoreState>()(
  persist(
    (set) => ({
      cartByTable: {},
      restaurant: null,
      menu: null,
      tableState: null,
      session: null,
      orders: [],
      activeOrderId: null,
      activeScreen: 'menu',
      isLoading: true,
      error: null,

      addCartItem: (tableKey, item) =>
        set((state) => {
          const current = state.cartByTable[tableKey] ?? [];
          const existingIndex = current.findIndex((c) => c.cartKey === item.cartKey);
          const nextList =
            existingIndex >= 0
              ? current.map((c, i) =>
                  i === existingIndex ? { ...c, quantity: c.quantity + item.quantity } : c
                )
              : [...current, item];
          return {
            cartByTable: {
              ...state.cartByTable,
              [tableKey]: nextList,
            },
          };
        }),

      updateCartQuantity: (tableKey, cartKey, delta) =>
        set((state) => {
          const current = state.cartByTable[tableKey] ?? [];
          const nextList = current
            .map((c) =>
              c.cartKey === cartKey ? { ...c, quantity: c.quantity + delta } : c
            )
            .filter((c) => c.quantity > 0);
          return {
            cartByTable: {
              ...state.cartByTable,
              [tableKey]: nextList,
            },
          };
        }),

      removeCartItem: (tableKey, cartKey) =>
        set((state) => {
          const current = state.cartByTable[tableKey] ?? [];
          return {
            cartByTable: {
              ...state.cartByTable,
              [tableKey]: current.filter((c) => c.cartKey !== cartKey),
            },
          };
        }),

      replaceCartItem: (tableKey, oldCartKey, nextItem) =>
        set((state) => {
          const current = state.cartByTable[tableKey] ?? [];
          const filtered = current.filter((c) => c.cartKey !== oldCartKey);
          const existingIdx = filtered.findIndex((c) => c.cartKey === nextItem.cartKey);
          const nextList =
            existingIdx >= 0
              ? filtered.map((c, i) =>
                  i === existingIdx
                    ? { ...c, quantity: c.quantity + nextItem.quantity }
                    : c
                )
              : [...filtered, nextItem];
          return {
            cartByTable: {
              ...state.cartByTable,
              [tableKey]: nextList,
            },
          };
        }),

      clearCart: (tableKey) =>
        set((state) => ({
          cartByTable: {
            ...state.cartByTable,
            [tableKey]: [],
          },
        })),

      setInitialData: ({ restaurant, menu, tableState, session, orders }) =>
        set({
          restaurant,
          menu,
          tableState,
          session,
          orders,
          isLoading: false,
          error: null,
        }),

      setSession: (session) => set({ session }),

      setMenu: (menu) => set({ menu }),

      setTableLifecycle: (nextState) =>
        set((state) => ({
          tableState: state.tableState
            ? { ...state.tableState, state: nextState }
            : null,
          session: state.session ? { ...state.session, state: nextState } : null,
        })),

      setPhoneVerified: (maskedPhone) =>
        set((state) => ({
          session: state.session
            ? { ...state.session, phoneVerified: true, maskedPhone }
            : null,
        })),

      setOrders: (orders) => set({ orders }),

      addOrder: (order) =>
        set((state) => ({
          orders: [order, ...state.orders.filter((o) => o.id !== order.id)],
          activeOrderId: order.id,
        })),

      setActiveOrderId: (activeOrderId) => set({ activeOrderId }),

      setActiveScreen: (activeScreen) => set({ activeScreen }),

      setBillRequested: (paymentMethod) =>
        set((state) => ({
          session: state.session
            ? {
                ...state.session,
                billRequested: true,
                billPaymentMethod:
                  paymentMethod ?? state.session.billPaymentMethod,
              }
            : null,
        })),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error, isLoading: false }),
    }),
    {
      name: 'qr-menu-cart-v1',
      // Only persist non-sensitive cart selections; session/trust/orders remain in memory
      partialize: (state) => ({ cartByTable: state.cartByTable }),
    }
  )
);
