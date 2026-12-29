import React from 'react';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getListingBySlug } from '@/lib/firebase/service';
import { generateStartupJsonLd, generateBreadcrumbJsonLd } from '@/lib/utils/seo';
import { fetchWebsiteIntel, type WebsiteIntel } from '@/lib/enrichment/websiteIntel';
import { alternatesFor, OG_IMAGE } from '@/lib/seo';
import { StartupDetailClient } from './StartupDetailClient';

interface PageProps {
  params: Promise<{ slug: string; locale?: string }>;
}

export const revalidate = 300;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { slug, locale } = await params;
    const listing = await getListingBySlug(slug);

    if (!listing) {
      return {
        title: 'Listing Not Found | Vizag Startup Map',
      };
    }

    return {
      title: `${listing.name} - ${listing.sector} in ${listing.area} | Vizag Startup Map`,
      description: listing.description || listing.one_liner || undefined,
      alternates: alternatesFor(`/startup/${slug}`, locale),
      openGraph: {
        title: `${listing.name} | Vizag Startup Map`,
        description: listing.description || listing.one_liner || undefined,
        type: 'article',
        images: [OG_IMAGE],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${listing.name} | Vizag Startup Map`,
        description: listing.description || listing.one_liner || undefined,
        images: [OG_IMAGE.url],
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

  const safeListing = JSON.parse(JSON.stringify(listing));
  const websiteIntel: WebsiteIntel | null =
    (safeListing.website_intel as WebsiteIntel | undefined) ||
    (await fetchWebsiteIntel(safeListing.website));

  let jsonLd: Record<string, unknown> | null = null;
  let breadcrumbLd: Record<string, unknown> | null = null;
  try {
    jsonLd = generateStartupJsonLd(safeListing);
    const areaName = safeListing.area || 'Visakhapatnam';
    breadcrumbLd = generateBreadcrumbJsonLd([
      { name: 'Home', url: 'https://vizag-startup-map.vercel.app' },
      { name: areaName, url: `https://vizag-startup-map.vercel.app/area/${areaName.toLowerCase().replace(/\s+/g, '-')}` },
      { name: safeListing.name, url: `https://vizag-startup-map.vercel.app/startup/${safeListing.slug}` },
    ]);
  } catch (err) {
    console.error('[StartupDetailPage] JSON-LD generation failed:', err);
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {breadcrumbLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
        />
      )}
      <StartupDetailClient listing={safeListing} websiteIntel={websiteIntel} />
    </>
  );
}
