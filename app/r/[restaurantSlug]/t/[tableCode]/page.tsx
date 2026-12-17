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
import type { Proof } from '@/types';

interface TablePageProps {
  params: Promise<{
    restaurantSlug: string;
    tableCode: string;
  }>;
  searchParams: Promise<{
    nfc?: string;
    [key: string]: string | string[] | undefined;
  }>;
}

async function TableRouteContent({ params, searchParams }: TablePageProps) {
  const { restaurantSlug, tableCode } = await params;
  const resolvedSearch = await searchParams;
  const nfcToken =
    typeof resolvedSearch.nfc === 'string' ? resolvedSearch.nfc : undefined;
  const proofs: Proof[] = nfcToken ? ['nfc'] : [];

  const deviceId = await getDeviceIdFromCookies();

  // If the device already has its cookie, prefetch everything on the server.
  // First-time scanners hydrate via POST /api/tables/... so the cookie is set.
  if (deviceId) {
    const restaurant = getServerRestaurant(restaurantSlug);
    const [menu, session] = await Promise.all([
      getServerMenu(restaurantSlug),
      createOrJoinServerSession(restaurantSlug, tableCode, proofs, deviceId),
    ]);
    const [tableState, orders] = await Promise.all([
      getServerTableState(restaurantSlug, tableCode, deviceId),
      getServerOrdersBySession(session.sessionId),
    ]);

    return (
      <TableMenuShell
        restaurantSlug={restaurantSlug}
        tableCode={tableCode}
        nfcToken={nfcToken}
        initialData={{
          restaurant,
          menu,
          tableState,
          session,
          orders,
        }}
      />
    );
  }

  return (
    <TableMenuShell
      restaurantSlug={restaurantSlug}
      tableCode={tableCode}
      nfcToken={nfcToken}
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
