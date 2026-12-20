import { QrCode } from 'lucide-react';
import { Suspense } from 'react';
import { MenuSkeleton } from '@/components/MenuSkeleton';
import { TableMenuShell } from '@/components/TableMenuShell';
import { getDeviceIdFromCookies } from '@/lib/server/deviceCookie';
import {
  createOrJoinServerSession,
  getServerMenu,
  getServerOrdersBySession,
  getServerRestaurant,
  getServerTableState,
} from '@/lib/server/store';
import { verifyTableQrToken } from '@/lib/server/tableQrToken';
import type { Proof } from '@/types';

interface TablePageProps {
  params: Promise<{
    restaurantSlug: string;
    tableCode: string;
  }>;
  searchParams: Promise<{
    nfc?: string;
    k?: string;
    [key: string]: string | string[] | undefined;
  }>;
}

async function TableRouteContent({ params, searchParams }: TablePageProps) {
  const { restaurantSlug, tableCode } = await params;
  const resolvedSearch = await searchParams;
  const nfcToken =
    typeof resolvedSearch.nfc === 'string' ? resolvedSearch.nfc : undefined;
  const qrToken =
    typeof resolvedSearch.k === 'string' ? resolvedSearch.k : undefined;

  if (!verifyTableQrToken(restaurantSlug, tableCode, qrToken)) {
    return (
      <main className="mx-auto flex min-h-screen max-w-[440px] flex-col justify-center px-5 py-12">
        <div
          className="rounded-[16px] border bg-[var(--bg-card)] p-6 text-center"
          style={{
            borderColor: 'var(--hairline)',
            boxShadow: 'var(--shadow-sm)',
          }}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[var(--bg-raised)] text-[var(--negative)]">
            <QrCode className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h1 className="mt-4 text-[18px] font-semibold text-[var(--text-primary)]">
            Invalid table QR link
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--text-secondary)]">
            You cannot switch tables by editing the URL. Please scan the physical
            QR code printed on your table.
          </p>
        </div>
      </main>
    );
  }

  const proofs: Proof[] = nfcToken ? ['nfc'] : [];
  const deviceId = await getDeviceIdFromCookies();

  // Only prefetch on SSR when the device cookie is present AND the table already has an active session.
  // When a table is CLOSED, the client requests browser geolocation before opening it via POST /api/tables/...
  if (deviceId) {
    const existingTableState = await getServerTableState(
      restaurantSlug,
      tableCode,
      deviceId
    );
    if (existingTableState.state === 'OPEN') {
      const restaurant = getServerRestaurant(restaurantSlug);
      const [menu, session] = await Promise.all([
        getServerMenu(restaurantSlug),
        createOrJoinServerSession(restaurantSlug, tableCode, proofs, deviceId),
      ]);
      const orders = await getServerOrdersBySession(session.sessionId);

      return (
        <TableMenuShell
          restaurantSlug={restaurantSlug}
          tableCode={tableCode}
          nfcToken={nfcToken}
          qrToken={qrToken}
          initialData={{
            restaurant,
            menu,
            tableState: existingTableState,
            session,
            orders,
          }}
        />
      );
    }
  }

  return (
    <TableMenuShell
      restaurantSlug={restaurantSlug}
      tableCode={tableCode}
      nfcToken={nfcToken}
      qrToken={qrToken}
    />
  );
}

export default function TableMenuPage(props: TablePageProps) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <TableRouteContent {...props} />
    </Suspense>
  );
}
