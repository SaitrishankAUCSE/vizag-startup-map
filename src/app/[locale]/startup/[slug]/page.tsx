import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getListingBySlug } from '@/lib/firebase/service';
import { generateStartupJsonLd, generateBreadcrumbJsonLd } from '@/lib/utils/seo';
import { StartupDetailClient } from './StartupDetailClient';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { slug } = await params;
    const listing = await getListingBySlug(slug);

    if (!listing) {
      return {
        title: 'Listing Not Found | Vizag Startup Map',
      };
    }

    return {
      title: `${listing.name} - ${listing.sector} in ${listing.area} | Vizag Startup Map`,
      description: listing.description || listing.one_liner || undefined,
      openGraph: {
        title: `${listing.name} | Vizag Startup Map`,
        description: listing.description || listing.one_liner || undefined,
        type: 'article',
      },
    };
  } catch {
    return {
      title: 'Startup Profile | Vizag Startup Map',
    };
  }
}

export default async function StartupDetailPage({ params }: PageProps) {
  const { slug } = await params;
  let listing = null;
  try {
    listing = await getListingBySlug(slug);
  } catch (err) {
    console.error('[StartupDetailPage] getListingBySlug failed:', err);
  }

  if (!listing) {
    notFound();
  }

  const jsonLd = generateStartupJsonLd(listing);
  const breadcrumbLd = generateBreadcrumbJsonLd([
    { name: 'Home', url: 'https://vizag-startup-map.vercel.app' },
    { name: listing.area, url: `https://vizag-startup-map.vercel.app/area/${listing.area.toLowerCase().replace(/\s+/g, '-')}` },
    { name: listing.name, url: `https://vizag-startup-map.vercel.app/startup/${listing.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />
      <StartupDetailClient listing={listing} />
    </>
  );
}
