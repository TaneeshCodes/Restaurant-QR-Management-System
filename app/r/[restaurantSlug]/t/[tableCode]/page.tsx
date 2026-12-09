import { Suspense } from 'react';
import { MenuSkeleton } from '@/components/MenuSkeleton';
import { TableMenuShell } from '@/components/TableMenuShell';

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
