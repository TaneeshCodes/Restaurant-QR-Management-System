# QR Table Menu (Customer Frontend)

Mobile-first digital menu and table ordering interface built for Indian dine-in restaurants.

## Tech Stack
- **Next.js 16 (App Router)** + **TypeScript**
- **Tailwind CSS** with warm stoneware light/dark theme tokens
- **Zustand** (`cartByTable` persisted; session, trust, proofs, and orders kept in memory only)
- **Lucide React** icons & `next/image` with blur placeholders

## Folder Structure
```text
app/
  globals.css                       # Light/dark theme tokens & typography helpers
  layout.tsx                        # Instrument Sans + JetBrains Mono fonts
  page.tsx                          # Demo entry linking to table scenarios
  r/[restaurantSlug]/t/[tableCode]/ # QR landing route (supports ?nfc=...)
components/
  Header.tsx                        # Restaurant mark, table badge, search, theme toggle
  TableStatusBanner.tsx             # CLOSED/OPEN banner & "Verified at table" chip
  FilterBar.tsx                     # Search, Veg/Non-veg, Bestseller, Chef's special
  CategoryTabs.tsx                  # Sticky horizontal category tabs with scroll-spy
  MenuItemCard.tsx                  # Dish card, ₹ price, spice level, Add/stepper, Sold out
  ItemCustomisationSheet.tsx        # Variants, required/optional add-ons, kitchen note
  CartSheet.tsx                     # Cart review, GST estimate, Place order gate
  OtpModal.tsx                      # Phone + OTP verification stub
  JoinTablePinScreen.tsx            # 4-digit PIN gate for joining an active session
  OrderTrackingView.tsx             # PLACED -> VERIFIED -> ACCEPTED -> PREPARING -> SERVED (+ FLAGGED/BLOCKED)
  TableBillView.tsx                 # Session orders, running total, Request bill
  VegMark.tsx                       # FSSAI veg/non-veg/egg square-and-dot indicator
  MenuSkeleton.tsx                  # Loading skeleton
  EmptyErrorStates.tsx              # Empty filter & error retry states
  TableMenuShell.tsx                # Main client orchestrator
lib/
  api/
    types.ts                        # MenuApiClient TypeScript interface
    mock.ts                         # In-memory mock implementation
    index.ts                        # Active API client export
  store/useMenuStore.ts             # Zustand store
  format.ts                         # Integer paise -> ₹ formatter & UI GST helper
types/
  index.ts                          # Domain types (Restaurant, MenuItem, Order, Proof, etc.)
mocks/
  restaurant.ts                     # Mock restaurant metadata
  menu.ts                           # 5 categories, 20 Indian dishes (prices in paise)
```

## Swapping Mocks for FastAPI
1. Create `lib/api/http.ts` implementing `MenuApiClient` from `lib/api/types.ts` using `fetch` against your FastAPI endpoints (and `WebSocket` / SSE inside `subscribeToOrderUpdates`).
2. Update `lib/api/index.ts` to export `httpApiClient` instead of `mockApiClient`.
3. Keep all trust checks, OTP verification, and final price/GST calculations on the backend — the UI only sends `menuItemId`, `variantId`, `addOnIds`, `quantity`, and `specialInstructions`.

## Running Locally
```bash
npm run dev
```
Demo routes:
- `/r/tamarind-and-copper/t/T-04` — Open table (normal ordering)
- `/r/tamarind-and-copper/t/T-02` — Closed table (`CLOSED` banner & disabled order button)
- `/r/tamarind-and-copper/t/T-05` — Active session requiring 4-digit PIN (`1234`)
- `/r/tamarind-and-copper/t/T-09` — Order enters `FLAGGED` ("Waiting for staff confirmation")
