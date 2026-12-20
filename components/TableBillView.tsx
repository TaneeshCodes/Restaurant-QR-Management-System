'use client';

import {
  ArrowLeft,
  Banknote,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Smartphone,
  Star,
} from 'lucide-react';
import { useState } from 'react';
import {
  ReceiptCheckout,
  type ReceiptItem,
} from '@/components/ui/receipt-checkout';
import { apiClient } from '@/lib/api';
import { estimateGstPaise } from '@/lib/format';
import type { BillPaymentMethod, Order, Restaurant } from '@/types';

interface TableBillViewProps {
  restaurant: Restaurant;
  tableCode: string;
  sessionId: string;
  orders: Order[];
  billRequested?: boolean;
  billPaymentMethod?: BillPaymentMethod;
  onBillRequested: (paymentMethod?: BillPaymentMethod) => void;
  onBackToMenu: () => void;
}

const PAYMENT_MODE_MESSAGE: Record<BillPaymentMethod, string> = {
  upi: 'UPI payment requested — staff is on the way',
  card: 'Card machine requested — staff is on the way',
  cash: 'Cash payment requested — staff is on the way',
};

const PAYMENT_MODE_LABEL: Record<BillPaymentMethod, string> = {
  upi: 'UPI',
  card: 'Card machine',
  cash: 'Cash',
};

export function TableBillView({
  restaurant,
  tableCode,
  sessionId,
  orders,
  billRequested,
  billPaymentMethod,
  onBillRequested,
  onBackToMenu,
}: TableBillViewProps) {
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<
    BillPaymentMethod | undefined
  >(undefined);

  const activeMethod = selectedMethod ?? billPaymentMethod;
  const isBillRequested = Boolean(billRequested || statusBanner);
  const activeBannerText =
    statusBanner ??
    (activeMethod
      ? PAYMENT_MODE_MESSAGE[activeMethod]
      : 'Bill requested — staff is on the way');

  const billableOrders = orders.filter((o) => o.status !== 'BLOCKED');

  const receiptItems: ReceiptItem[] = billableOrders.flatMap((order) =>
    order.items.map((item) => {
      const unitPaise = Math.round(item.lineTotalPaise / Math.max(1, item.quantity));
      const meta = [item.variantName, ...item.addOnNames, order.orderNumber]
        .filter(Boolean)
        .join(' · ');
      return {
        id: item.id,
        name: item.name,
        description: meta || undefined,
        quantity: item.quantity,
        price: unitPaise,
      };
    })
  );

  const subtotalPaise = receiptItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const gstPaise = estimateGstPaise(subtotalPaise, restaurant.gstRatePercent);
  const reviewUrl =
    restaurant.googleReviewUrl ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${restaurant.name} ${restaurant.address}`
    )}`;

  const handlePayAction = async (order: { method?: string }) => {
    const method: BillPaymentMethod =
      order.method === 'upi' || order.method === 'card' || order.method === 'cash'
        ? order.method
        : 'cash';

    await apiClient.requestBill(sessionId, {
      paid: true,
      paymentMethod: method,
    });
    setSelectedMethod(method);
    onBillRequested(method);
    setStatusBanner(PAYMENT_MODE_MESSAGE[method]);
  };

  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-2 sm:px-6">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToMenu}
          className="inline-flex h-11 items-center gap-2 rounded-[10px] px-2 text-[14px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back to menu
        </button>
        <span className="text-[12px] font-medium text-[var(--text-muted)] tabular-nums">
          {tableCode.toUpperCase()}
        </span>
      </div>

      {receiptItems.length === 0 ? (
        <div
          className="rounded-[16px] border bg-[var(--bg-card)] p-8 text-center"
          style={{
            borderColor: 'var(--hairline)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <p className="text-[14px] text-[var(--text-secondary)]">
            No items billed to this table yet.
          </p>
        </div>
      ) : (
        <div className="pt-1">
          {isBillRequested && (
            <div
              role="status"
              className="mx-auto mb-4 max-w-[480px] rounded-[14px] border bg-[var(--bg-card)] p-4"
              style={{
                borderColor: 'var(--hairline)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div className="flex items-center gap-2 text-[14px] font-semibold text-[var(--positive)]">
                <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{activeBannerText}</span>
              </div>
              <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
                Your bill is below. While our staff is on the way, we&apos;d love your feedback!
              </p>
              <a
                href={reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-[10px] bg-[var(--bg-raised)] px-3 text-[13px] font-semibold text-[var(--text-primary)] transition-colors duration-150 hover:opacity-90"
              >
                <Star className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" strokeWidth={2} />
                <span>Leave a Google review</span>
                <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={2} />
              </a>
            </div>
          )}

          <ReceiptCheckout
            items={receiptItems}
            storeName={restaurant.name.toUpperCase()}
            orderNumber={tableCode.toUpperCase()}
            currency="INR"
            locale="en-IN"
            shipping={0}
            tax={gstPaise}
            taxLabel={`GST (${restaurant.gstRatePercent}%)`}
            hideShipping
            onPay={handlePayAction}
            renderPostPay={() => (
              <a
                href={reviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  width: '100%',
                  minHeight: '44px',
                  padding: '10px 14px',
                  borderRadius: '5px',
                  background: '#111827',
                  color: '#fffaf6',
                  fontFamily: 'inherit',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                <Star className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>Leave a Google review</span>
                <ExternalLink className="h-3 w-3 shrink-0" strokeWidth={2} />
              </a>
            )}
            renderActions={(helpers) =>
              isBillRequested ? (
                <div
                  style={{
                    borderRadius: '6px',
                    border: '1px dashed #d1d5db',
                    padding: '10px 12px',
                    textAlign: 'center',
                    fontSize: '12px',
                    fontWeight: 600,
                    color: '#374151',
                  }}
                >
                  {activeMethod
                    ? `Payment mode chosen: ${PAYMENT_MODE_LABEL[activeMethod]} · Staff is on the way`
                    : 'Bill requested · Staff is on the way'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <p
                    style={{
                      margin: 0,
                      fontSize: '11px',
                      fontWeight: 600,
                      textAlign: 'center',
                      color: '#4b5563',
                    }}
                  >
                    Choose payment mode to request bill
                  </p>
                  <button
                    type="button"
                    className="rt-pay"
                    disabled={helpers.isPaying}
                    aria-busy={helpers.isPaying}
                    onClick={() =>
                      helpers.triggerPay({
                        method: 'upi',
                        stampLabel: 'UPI',
                        successMessage: PAYMENT_MODE_MESSAGE.upi,
                      })
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                    }}
                  >
                    <Smartphone className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>Pay via UPI · {helpers.totalFormatted}</span>
                  </button>

                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr 1fr',
                      gap: '8px',
                    }}
                  >
                    <button
                      type="button"
                      disabled={helpers.isPaying}
                      onClick={() =>
                        helpers.triggerPay({
                          method: 'card',
                          stampLabel: 'CARD POS',
                          successMessage: PAYMENT_MODE_MESSAGE.card,
                        })
                      }
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        minHeight: '44px',
                        padding: '8px 10px',
                        borderRadius: '5px',
                        border: '1.5px solid #242225',
                        background: 'transparent',
                        color: '#242225',
                        fontFamily: 'inherit',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <CreditCard className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>Card machine</span>
                    </button>

                    <button
                      type="button"
                      disabled={helpers.isPaying}
                      onClick={() =>
                        helpers.triggerPay({
                          method: 'cash',
                          stampLabel: 'CASH',
                          successMessage: PAYMENT_MODE_MESSAGE.cash,
                        })
                      }
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        minHeight: '44px',
                        padding: '8px 10px',
                        borderRadius: '5px',
                        border: '1.5px solid #242225',
                        background: 'transparent',
                        color: '#242225',
                        fontFamily: 'inherit',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      <Banknote className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span>Pay in cash</span>
                    </button>
                  </div>
                </div>
              )
            }
          />
        </div>
      )}
    </div>
  );
}
