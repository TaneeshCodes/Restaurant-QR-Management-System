'use client';

import {
  ArrowLeft,
  Banknote,
  ChevronRight,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Loader2,
  QrCode,
  Star,
  X,
} from 'lucide-react';
import Image from 'next/image';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import {
  ReceiptCheckout,
  type ReceiptActionHelpers,
  type ReceiptItem,
} from '@/components/ui/receipt-checkout';
import { apiClient } from '@/lib/api';
import { estimateGstPaise } from '@/lib/format';
import type { Order, Restaurant } from '@/types';

interface TableBillViewProps {
  restaurant: Restaurant;
  tableCode: string;
  sessionId: string;
  orders: Order[];
  billRequested?: boolean;
  onBillRequested: () => void;
  onBackToMenu: () => void;
}

function buildUniversalUpiUri(
  restaurantName: string,
  tableCode: string,
  totalPaise: number
) {
  const amount = (totalPaise / 100).toFixed(2);
  const txnRef = `TC-${tableCode.toUpperCase()}-${Date.now().toString().slice(-6)}`;
  const params = new URLSearchParams({
    pa: 'taneeshsawant05@oksbi',
    pn: restaurantName,
    am: amount,
    cu: 'INR',
    tn: `Table ${tableCode.toUpperCase()} Bill`,
    tr: txnRef,
  });
  return `upi://pay?${params.toString()}`;
}

export function TableBillView({
  restaurant,
  tableCode,
  sessionId,
  orders,
  billRequested,
  onBillRequested,
  onBackToMenu,
}: TableBillViewProps) {
  const [qrHelpers, setQrHelpers] = useState<ReceiptActionHelpers | null>(null);
  const [waitingForUpiApp, setWaitingForUpiApp] = useState(false);
  const [showQrCode, setShowQrCode] = useState(false);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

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

  // Generate scannable UPI QR data URL when QR preview is toggled open
  useEffect(() => {
    if (!qrHelpers || !showQrCode) {
      setUpiQrDataUrl(null);
      return;
    }

    let cancelled = false;
    const uri = buildUniversalUpiUri(
      restaurant.name,
      tableCode,
      qrHelpers.total
    );

    QRCode.toDataURL(uri, {
      width: 320,
      margin: 1,
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setUpiQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setUpiQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [qrHelpers, showQrCode, restaurant.name, tableCode]);

  // Launch OS UPI intent (which shows only installed UPI apps on Android) & detect return
  useEffect(() => {
    if (!qrHelpers || !waitingForUpiApp) return;

    const uri = buildUniversalUpiUri(
      restaurant.name,
      tableCode,
      qrHelpers.total
    );

    const anchor = document.createElement('a');
    anchor.href = uri;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }, [qrHelpers, waitingForUpiApp, restaurant.name, tableCode]);

  const handlePayAction = async (order: { method?: string }) => {
    const isPaymentSettlement =
      order.method === 'qr' ||
      order.method === 'card' ||
      order.method === 'cash';
    await apiClient.requestBill(sessionId, { paid: isPaymentSettlement });
    onBillRequested();
    if (order.method === 'qr') {
      setStatusBanner('Payment confirmed via UPI');
    } else if (order.method === 'card') {
      setStatusBanner('Card machine requested — staff is on the way');
    } else if (order.method === 'cash') {
      setStatusBanner('Cash payment requested — staff is on the way');
    } else {
      setStatusBanner('Bill requested — staff is on the way');
    }
  };

  const closeUpiSheet = () => {
    setQrHelpers(null);
    setWaitingForUpiApp(false);
    setShowQrCode(false);
  };

  return (
    <section
      aria-label="My table bill"
      className="animate-fade-rise mx-auto max-w-3xl space-y-4 px-4 pb-24 pt-4 sm:px-6"
    >
      <div className="flex items-center justify-between">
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
          {(billRequested || statusBanner) && (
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
                <span>{statusBanner ?? 'Bill requested — staff is on the way'}</span>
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
            renderActions={(helpers) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <button
                  type="button"
                  className="rt-pay"
                  disabled={helpers.isPaying}
                  aria-busy={helpers.isPaying}
                  onClick={() => {
                    setWaitingForUpiApp(false);
                    setShowQrCode(false);
                    setQrHelpers(helpers);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                  }}
                >
                  <QrCode className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>Pay via QR / UPI · {helpers.totalFormatted}</span>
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
                        successMessage: 'Card machine requested — staff is on the way',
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
                        successMessage: 'Cash payment requested — staff is on the way',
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
            )}
          />
        </div>
      )}

      {/* UPI Intent Chooser & QR Modal */}
      {qrHelpers && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-pay-title"
          className="animate-backdrop-fade fixed inset-0 z-[70] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
          onClick={closeUpiSheet}
        >
          <div
            className="animate-sheet-rise w-full max-w-[420px] rounded-t-[20px] border bg-[var(--bg-card)] p-5 sm:rounded-[20px]"
            style={{
              borderColor: 'var(--hairline)',
              boxShadow: 'var(--shadow-float)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="qr-pay-title"
                  className="font-display text-[20px] font-semibold leading-[1.2] text-[var(--text-primary)]"
                >
                  {waitingForUpiApp ? 'Waiting for UPI app' : 'UPI apps'}
                </h2>
                <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
                  {restaurant.name} · {tableCode.toUpperCase()} ·{' '}
                  <span className="font-display font-semibold tabular-nums text-[var(--text-primary)]">
                    {qrHelpers.totalFormatted}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeUpiSheet}
                aria-label="Close UPI payment"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-raised)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            {waitingForUpiApp ? (
              <div
                className="mt-5 rounded-[14px] border bg-[var(--bg-page)] p-5 text-center"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <Loader2
                  className="mx-auto h-7 w-7 animate-spin text-[var(--accent)]"
                  strokeWidth={1.75}
                />
                <p className="mt-3 text-[15px] font-semibold text-[var(--text-primary)]">
                  Complete {qrHelpers.totalFormatted} in your UPI app
                </p>
                <p className="mt-1 text-[13px] text-[var(--text-secondary)]">
                  After completing payment in your UPI app, please show the confirmation screen to our staff to settle your bill.
                </p>

                <div className="mt-5 space-y-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await apiClient.requestBill(sessionId, { paid: false });
                      onBillRequested();
                      closeUpiSheet();
                      setStatusBanner(
                        'UPI verification requested — please show your payment screen to staff'
                      );
                    }}
                    className="flex h-11 w-full items-center justify-center rounded-[10px] bg-[var(--accent)] text-[14px] font-semibold text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
                  >
                    I&apos;ve paid — notify staff to verify
                  </button>
                  <button
                    type="button"
                    onClick={() => setWaitingForUpiApp(false)}
                    className="flex h-10 w-full items-center justify-center rounded-[10px] text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  >
                    Back to UPI options
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mt-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => setWaitingForUpiApp(true)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 rounded-[14px] border bg-[var(--bg-page)] px-4 py-3 text-left transition-colors duration-150 hover:bg-[var(--bg-raised)] active:scale-[0.99]"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border bg-white p-1" style={{ borderColor: 'var(--hairline)' }}>
                        <Image
                          src="/images/icons/upi-logo.png"
                          alt="UPI"
                          width={32}
                          height={32}
                          className="h-full w-full object-contain"
                        />
                      </span>
                      <div>
                        <p className="text-[15px] font-semibold text-[var(--text-primary)]">
                          Open installed UPI app
                        </p>
                        <p className="text-[12px] text-[var(--text-secondary)]">
                          Shows only the UPI apps available on your phone
                        </p>
                      </div>
                    </div>
                    <ChevronRight
                      className="h-5 w-5 shrink-0 text-[var(--accent)]"
                      strokeWidth={1.75}
                    />
                  </button>

                  <p className="px-1 text-[12px] leading-4 text-[var(--text-muted)]">
                    Your phone&apos;s OS picker will display only the UPI apps installed on this device.
                  </p>
                </div>

                <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--hairline)' }}>
                  <button
                    type="button"
                    onClick={() => setShowQrCode((v) => !v)}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-[10px] border bg-[var(--bg-page)] text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    style={{ borderColor: 'var(--hairline)' }}
                  >
                    <QrCode className="h-4 w-4" strokeWidth={1.5} />
                    <span>
                      {showQrCode ? 'Hide QR code' : 'Or scan QR from another phone'}
                    </span>
                  </button>

                  {showQrCode && (
                    <div className="mt-3 flex flex-col items-center rounded-[12px] bg-white p-4 text-[#111827]">
                      {upiQrDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={upiQrDataUrl}
                          alt={`UPI QR code for ${qrHelpers.totalFormatted}`}
                          className="h-36 w-36 rounded-[6px]"
                        />
                      ) : (
                        <div className="h-36 w-36 animate-pulse rounded-[6px] bg-neutral-200" />
                      )}
                      <p className="mt-2 text-[12px] text-[#4b5563]">
                        taneeshsawant05@oksbi
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
