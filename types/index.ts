export type DietaryType = 'veg' | 'non_veg' | 'egg';

export type SpiceLevel = 'mild' | 'medium' | 'hot';

export type Proof =
  | 'staff_open'
  | 'wifi'
  | 'gps'
  | 'otp'
  | 'nfc'
  | 'dynamic_qr';

export type TrustLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export type TableLifecycleState = 'CLOSED' | 'OPEN';

export type BillPaymentMethod = 'upi' | 'card' | 'cash';

export type OrderStatus =
  | 'PLACED'
  | 'VERIFIED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'SERVED'
  | 'FLAGGED'
  | 'BLOCKED';

export interface RestaurantTheme {
  fonts?: {
    display?: string;
    body?: string;
  };
}

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  cuisine: string;
  address: string;
  logoUrl: string;
  gstRatePercent: number;
  serviceChargePercent: number;
  currency: 'INR';
  googleReviewUrl?: string;
  theme?: RestaurantTheme;
}

export interface Variant {
  id: string;
  name: string;
  /** Price in integer paise (replaces base price when selected, or delta if configured) */
  pricePaise: number;
  isDefault?: boolean;
}

export interface AddOn {
  id: string;
  name: string;
  /** Additional price in integer paise */
  pricePaise: number;
  dietaryType?: DietaryType;
  imageUrl?: string;
  /** If set, selecting this add-on adds the linked menu item as its own cart row */
  linkedMenuItemId?: string;
}

export interface AddOnGroup {
  id: string;
  name: string;
  required: boolean;
  minSelect: number;
  maxSelect: number;
  addOns: AddOn[];
}

export interface MenuItem {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  /** Base price in integer paise */
  pricePaise: number;
  imageUrl: string;
  blurDataUrl: string;
  dietaryType: DietaryType;
  spiceLevel?: SpiceLevel;
  isBestseller?: boolean;
  isChefsSpecial?: boolean;
  isSoldOut?: boolean;
  variants?: Variant[];
  addOnGroups?: AddOnGroup[];
  suggestedPairIds?: string[];
}

export interface Category {
  id: string;
  name: string;
  sortOrder: number;
}

export interface MenuData {
  categories: Category[];
  items: MenuItem[];
}

export interface CartItem {
  /** Unique line-item key derived from itemId + variantId + sorted addOnIds + instructions */
  cartKey: string;
  menuItemId: string;
  name: string;
  dietaryType: DietaryType;
  imageUrl: string;
  variantId?: string;
  variantName?: string;
  addOnIds: string[];
  addOnNames: string[];
  /** Unit price in paise for UI display only (server recalculates on submit) */
  unitPricePaise: number;
  quantity: number;
  specialInstructions?: string;
}

export interface PlaceOrderItemPayload {
  menuItemId: string;
  variantId?: string;
  addOnIds: string[];
  quantity: number;
  specialInstructions?: string;
}

export interface OrderLineItem {
  id: string;
  menuItemId: string;
  name: string;
  dietaryType: DietaryType;
  variantName?: string;
  addOnNames: string[];
  quantity: number;
  /** Server-authoritative line total in integer paise */
  lineTotalPaise: number;
  specialInstructions?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  sessionId: string;
  status: OrderStatus;
  items: OrderLineItem[];
  subtotalPaise: number;
  gstPaise: number;
  totalPaise: number;
  placedAtIso: string;
  statusNote?: string;
}

export interface TableSession {
  sessionId: string;
  restaurantSlug: string;
  tableCode: string;
  state: TableLifecycleState;
  trustLevel: TrustLevel;
  proofs: Proof[];
  isMember: boolean;
  requiresPin: boolean;
  phoneVerified: boolean;
  maskedPhone?: string;
  billRequested?: boolean;
  billPaid?: boolean;
  billPaymentMethod?: BillPaymentMethod;
  joinPin?: string;
  isHost?: boolean;
  hostDeviceId?: string;
  memberDeviceIds?: string[];
}

export interface TableStateResponse {
  state: TableLifecycleState;
  sessionId?: string;
  trustLevel: TrustLevel;
  requiresPin?: boolean;
  isMember?: boolean;
  proofs?: Proof[];
}
