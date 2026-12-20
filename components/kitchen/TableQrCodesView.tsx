'use client';

import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Printer,
  QrCode,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useState } from 'react';
import type { KitchenTableOverview } from '@/lib/server/store';

interface TableQrCodesViewProps {
  restaurantSlug: string;
  restaurantName: string;
  tables: KitchenTableOverview[];
  qrTokens?: Record<string, string>;
}

const EIGHT_TABLES = [
  'T-01',
  'T-02',
  'T-03',
  'T-04',
  'T-05',
  'T-06',
  'T-07',
  'T-08',
];

const STORAGE_KEY = 'qr-customer-base-url';

export function TableQrCodesView({
  restaurantSlug,
  restaurantName,
  tables,
  qrTokens = {},
}: TableQrCodesViewProps) {
  const [baseUrl, setBaseUrl] = useState<string>(
    () => process.env.NEXT_PUBLIC_CUSTOMER_URL ?? ''
  );
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setBaseUrl(saved);
    } else if (!process.env.NEXT_PUBLIC_CUSTOMER_URL) {
      setBaseUrl(window.location.origin);
    }
  }, []);

  const normalizedBaseUrl = useMemo(() => {
    const trimmed = baseUrl.trim().replace(/\/+$/, '');
    if (trimmed) return trimmed;
    if (typeof window !== 'undefined') return window.location.origin;
    return 'http://localhost:3000';
  }, [baseUrl]);

  const tableList = useMemo(() => {
    const stateMap = new Map(tables.map((t) => [t.tableCode, t.state]));
    return EIGHT_TABLES.map((code) => {
      const token = qrTokens[code];
      const query = token ? `?k=${encodeURIComponent(token)}` : '';
      return {
        tableCode: code,
        state: stateMap.get(code) ?? 'CLOSED',
        url: `${normalizedBaseUrl}/r/${encodeURIComponent(restaurantSlug)}/t/${encodeURIComponent(code)}${query}`,
      };
    });
  }, [normalizedBaseUrl, restaurantSlug, tables, qrTokens]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const entries = await Promise.all(
        tableList.map(async (t) => {
          const dataUrl = await QRCode.toDataURL(t.url, {
            width: 512,
            margin: 2,
            errorCorrectionLevel: 'M',
            color: {
              dark: '#1C1917',
              light: '#FFFFFF',
            },
          });
          return [t.tableCode, dataUrl] as const;
        })
      );
      if (!cancelled) {
        setQrMap(Object.fromEntries(entries));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tableList]);

  const handleBaseUrlChange = (value: string) => {
    setBaseUrl(value);
    window.localStorage.setItem(STORAGE_KEY, value);
  };

  const handleCopy = async (code: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <section className="space-y-5">
      {/* Controls bar (hidden when printing) */}
      <div
        className="flex flex-col gap-3 rounded-[14px] border bg-[var(--bg-card)] p-4 sm:flex-row sm:items-end sm:justify-between print:hidden"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <label
            htmlFor="customer-base-url"
            className="block text-[12px] font-semibold uppercase tracking-[0.04em] text-[var(--text-muted)]"
          >
            Customer Site URL (used inside all 8 QR codes)
          </label>
          <input
            id="customer-base-url"
            type="url"
            value={baseUrl}
            onChange={(e) => handleBaseUrlChange(e.target.value)}
            placeholder="https://your-customer-site.vercel.app"
            className="h-10 w-full rounded-[10px] border bg-[var(--bg-page)] px-3 font-mono text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none sm:max-w-lg"
            style={{ borderColor: 'var(--hairline)' }}
          />
          <p className="text-[12px] text-[var(--text-secondary)]">
            If your customer site is on a different Vercel URL than the kitchen
            site, paste the customer URL above so scanning these QRs opens the
            customer menu.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] px-4 text-[13px] font-semibold text-[var(--accent-fg)] transition-opacity hover:opacity-90"
        >
          <Printer className="h-4 w-4" strokeWidth={1.75} />
          <span>Print all 8 QRs</span>
        </button>
      </div>

      {/* 8-table QR grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:grid-cols-2 print:gap-4">
        {tableList.map((table) => {
          const qrSrc = qrMap[table.tableCode];
          const isCopied = copiedCode === table.tableCode;
          return (
            <article
              key={table.tableCode}
              className="flex flex-col items-center rounded-[16px] border bg-[var(--bg-card)] p-4 text-center break-inside-avoid"
              style={{
                borderColor: 'var(--hairline)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--bg-raised)] text-[var(--accent)]">
                    <QrCode className="h-4 w-4" strokeWidth={1.75} />
                  </span>
                  <h3 className="text-[16px] font-semibold text-[var(--text-primary)]">
                    Table {table.tableCode}
                  </h3>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
                    table.state === 'OPEN'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {table.state}
                </span>
              </div>

              <p className="mt-1 w-full text-left text-[12px] text-[var(--text-secondary)]">
                {restaurantName} · Scan to view menu &amp; order
              </p>

              <div className="mt-3 flex aspect-square w-full max-w-[210px] items-center justify-center rounded-[12px] border bg-white p-2.5">
                {qrSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrSrc}
                    alt={`QR code for Table ${table.tableCode}`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <div className="h-full w-full animate-pulse rounded-[8px] bg-stone-200" />
                )}
              </div>

              <p className="mt-2.5 w-full truncate font-mono text-[11px] text-[var(--text-muted)]">
                {table.url}
              </p>

              <div className="mt-3 grid w-full grid-cols-3 gap-1.5 print:hidden">
                <button
                  type="button"
                  onClick={() => void handleCopy(table.tableCode, table.url)}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-[8px] border bg-[var(--bg-page)] px-2 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                <a
                  href={qrSrc ?? '#'}
                  download={`table-${table.tableCode}-qr.png`}
                  aria-disabled={!qrSrc}
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-[8px] border bg-[var(--bg-page)] px-2 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>PNG</span>
                </a>

                <a
                  href={table.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center justify-center gap-1 rounded-[8px] border bg-[var(--bg-page)] px-2 text-[12px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                  style={{ borderColor: 'var(--hairline)' }}
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>Open</span>
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
