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
      'https://www.google.com/search?sca_esv=16df0835c679c851&sxsrf=AKL5yDjuAuiICokSPn4_tTMeto7w4GmNLg:1796885188649&q=good+old+days+mumbai+reviews&uds=AE2AFgbaH4KobmorCgZnFezs66uIOAWoGsGjH0j1gRAfbKSnWiyN_EK02OG00uxPuUQMvULMm8HMPI9Uc2TgatK7h4sJjEBFHph8VBPQrnmpLp1TorLki1Be9b54WCykmpOlpbOWCUifdjbpOdmdhlhcb28ucpS7jvZk3tvmx_FquOp61ELdSkQG5Zse-V7x77KuJXr7xPYfOmt5tbCZGhNwZm6EGACu19wkxwPmzXVGq8np5vGoo7Ov9f4zA5alpXMG-NjZX4g7-scQRAh3bGh6-5R8JlCtmXn3b5AN8hARi_-Nf2ttzBbh1pNxbUGtpTOAM2F5MGj-Tql2OuSpHIg6tTFdFhOY1GvQU2p0Uo6ieA2uEkVxSxxJLFAkBveROqUC_cVkd5TDnmg6KH8ByMuFPIfFNDoVdunpd9AaKYCOmUW8IcV3LzmYf3jjPR-hYmzHcO1L1Ybl8uhihJxdlI5-V5ba7UkdsMbmScP8N5uhztLDNSkQjbk&si=AE1YtOqiKPb2pdLXAi8quZ9vbH4aVq_aX8-3H9iFBLpRNK95cwXpQXSFt8HYhg1btXZyx5B-nI0Nq8DT80_pja_9G4GixmPfA-nnVdrwT6kDukfE6zNKJ61r_GjEUiXUdctWwBzNDHROsN3_1zTVzjdDhqO7k7E6Xg%3D%3D&sa=X&ved=2ahUKEwis0Pv6nsiYAxXgiuEIHbuiFYUQk8gLegQIGRAB&ictx=1&stq=1&cs=1&lei=xEoaa6zeJuCVhvcPu8XWqAg#ebo=3',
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
