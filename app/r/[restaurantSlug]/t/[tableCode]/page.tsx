import { Suspense } from 'react';
import { MenuSkeleton } from '@/components/MenuSkeleton';
import { TableMenuShell } from '@/components/TableMenuShell';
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

  const restaurant = getServerRestaurant(restaurantSlug);
  const [menu, tableState, session] = await Promise.all([
    getServerMenu(restaurantSlug),
    getServerTableState(restaurantSlug, tableCode),
    createOrJoinServerSession(restaurantSlug, tableCode, proofs),
  ]);
  const orders = await getServerOrdersBySession(session.sessionId);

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

export default function TableMenuPage(props: TablePageProps) {
  return (
    <Suspense fallback={<MenuSkeleton />}>
      <TableRouteContent {...props} />
    </Suspense>
  );
}
