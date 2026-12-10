import type { Restaurant } from '@/types';

export const MOCK_RESTAURANTS: Record<string, Restaurant> = {
  'tamarind-and-copper': {
    id: 'rest-01',
    slug: 'tamarind-and-copper',
    name: 'Tamarind & Copper',
    cuisine: 'Modern Indian Kitchen',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    logoUrl: '/images/dishes/butter-chicken.jpg',
    gstRatePercent: 5,
    serviceChargePercent: 0,
    currency: 'INR',
    googleReviewUrl:
      'https://www.google.com/search?q=good+old+days+malad+west&sxsrf=AKL5yDjECyfNWs2ioUkyejM2QTs96c72mw%3A1796881195796#lrd=0x3be7b7002086109f:0x95f739173b47a66f,3,,,,',
  },
};

export function getMockRestaurantBySlug(slug: string): Restaurant {
  return (
    MOCK_RESTAURANTS[slug] ?? {
      ...MOCK_RESTAURANTS['tamarind-and-copper'],
      slug,
      name: slug
        .split('-')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' '),
    }
  );
}
