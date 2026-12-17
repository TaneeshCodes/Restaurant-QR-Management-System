import { QrCode } from 'lucide-react';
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
        className="rounded-[16px] border bg-[var(--bg-card)] p-6 text-center"
        style={{
          borderColor: 'var(--hairline)',
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[var(--bg-raised)] text-[var(--accent)]">
          <QrCode className="h-6 w-6" strokeWidth={1.6} />
        </div>
        <h1 className="mt-4 text-[20px] font-semibold text-[var(--text-primary)]">
          Tamarind &amp; Copper
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-secondary)]">
          Please scan the QR code on your table to view the live menu, place
          orders, and request your bill.
        </p>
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
