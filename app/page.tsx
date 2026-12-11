import { QrCode } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';

async function HomeContent() {
  await connection();
  if (process.env.KITCHEN_MODE === '1') {
    redirect('/kitchen/tamarind-and-copper');
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-5 py-12">
      <div
        className="rounded-[16px] border bg-[var(--bg-card)] p-6"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-[10px] bg-[var(--bg-raised)] text-[var(--accent)]">
            <QrCode className="h-5 w-5" strokeWidth={1.5} />
          </span>
          <div>
            <h1 className="text-[18px] font-semibold text-[var(--text-primary)]">
              Tamarind &amp; Copper
            </h1>
            <p className="text-[13px] text-[var(--text-secondary)]">
              QR table menu preview
            </p>
          </div>
        </div>

        <p className="mt-4 text-[14px] leading-5 text-[var(--text-secondary)]">
          Select a table scenario below to test the dine-in guest experience.
        </p>

        <div className="mt-5 space-y-2.5">
          <Link
            href="/r/tamarind-and-copper/t/T-04"
            className="flex h-12 items-center justify-between rounded-[10px] bg-[var(--accent)] px-4 text-[14px] font-medium text-[var(--accent-fg)] transition-colors duration-150 hover:bg-[var(--accent-hover)]"
          >
            <span>Open table (T-04)</span>
            <span className="font-mono text-[12px] opacity-90">OPEN</span>
          </Link>

          <Link
            href="/r/tamarind-and-copper/t/T-02"
            className="flex h-12 items-center justify-between rounded-[10px] border bg-[var(--bg-raised)] px-4 text-[14px] font-medium text-[var(--text-primary)]"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <span>Closed table (T-02)</span>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">
              CLOSED
            </span>
          </Link>

          <Link
            href="/r/tamarind-and-copper/t/T-05"
            className="flex h-12 items-center justify-between rounded-[10px] border bg-[var(--bg-raised)] px-4 text-[14px] font-medium text-[var(--text-primary)]"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <span>Join with PIN (T-05, PIN 1234)</span>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">
              PIN
            </span>
          </Link>

          <Link
            href="/r/tamarind-and-copper/t/T-09"
            className="flex h-12 items-center justify-between rounded-[10px] border bg-[var(--bg-raised)] px-4 text-[14px] font-medium text-[var(--text-primary)]"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <span>Flagged order flow (T-09)</span>
            <span className="font-mono text-[12px] text-[var(--text-muted)]">
              FLAGGED
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeContent />
    </Suspense>
  );
}
