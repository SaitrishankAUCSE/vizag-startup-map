import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getListings, getEcosystemStats } from '@/lib/data';
import { getUpcomingEvents } from '@/lib/events/service';
import { LandingMapView } from '@/components/map/LandingMapView';
import { alternatesFor, OG_IMAGE } from '@/lib/seo';

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
  title: 'Vizag Startup Map | Startups in Visakhapatnam on One Map',
  description:
    'Vizag Startup Map: discover startups in Visakhapatnam (Vizag) — investors, incubators, campuses and coworking spaces on one interactive map. Free directory.',
  keywords: [
    'Vizag Startup Map',
    'startups in Visakhapatnam',
    'Visakhapatnam startups',
    'Vizag startups',
    'startup ecosystem Visakhapatnam',
    'incubators in Vizag',
    'coworking spaces Vizag',
  ],
  alternates: alternatesFor('', locale),
  openGraph: {
    title: 'Vizag Startup Map | Startups in Visakhapatnam on One Map',
    description:
      'Explore 106 startups, incubators, coworking spaces, campuses and investors in Visakhapatnam on one interactive map. Search by company, sector and area.',
    url: BASE_URL,
    siteName: 'Vizag Startup Map',
    locale: 'en_IN',
    type: 'website',
    images: [OG_IMAGE],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Vizag Startup Map | Startups in Visakhapatnam on One Map',
    description:
      'Explore 106 startups, incubators, coworking spaces, campuses and investors in Visakhapatnam on one interactive map. Search by company, sector and area.',
    images: [OG_IMAGE.url],
  },
  };
}

// Revalidate every 5 minutes (300 seconds) for real-time live counts
export const revalidate = 300;

export default async function HomePage() {
  const [listings, stats, events] = await Promise.all([
    getListings(),
    getEcosystemStats(),
    getUpcomingEvents(),
  ]);
  const jobs: never[] = [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Vizag Startup Map Directory',
    numberOfItems: listings.length,
    itemListElement: listings.slice(0, 100).map((l, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      item: {
        '@type': 'Organization',
        name: l.name,
        url: `${BASE_URL}/startup/${l.slug}`,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="sr-only" aria-label="Visakhapatnam Startups Directory">
        <h1>Vizag Startup Map — Visakhapatnam Startup Ecosystem</h1>
        <ul>
          {listings.map((l) => (
            <li key={l.id}>
              <a href={`/startup/${l.slug}`}>
                {l.name} — {l.type} · {l.sector} · {l.area}
              </a>
            </li>
          ))}
        </ul>
      </section>
      <Suspense fallback={<div className="fixed inset-0 bg-[#DDE3E8]" />}>
        <LandingMapView
          initialListings={listings}
          initialJobs={jobs}
          initialEvents={events}
          initialStats={stats}
        />
      </Suspense>
    </>
  );
}
