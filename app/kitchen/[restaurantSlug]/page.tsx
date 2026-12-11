import { Suspense } from 'react';
import { KitchenBoard } from '@/components/kitchen/KitchenBoard';

interface KitchenPageProps {
  params: Promise<{
    restaurantSlug: string;
  }>;
}

async function KitchenRouteContent({ params }: KitchenPageProps) {
  const { restaurantSlug } = await params;
  return <KitchenBoard restaurantSlug={restaurantSlug} />;
}

export default function KitchenPage(props: KitchenPageProps) {
  return (
    <Suspense
      fallback={
        <div className="p-6 text-[14px] text-[var(--text-secondary)]">
          Loading kitchen display...
        </div>
      }
    >
      <KitchenRouteContent {...props} />
    </Suspense>
  );
}
