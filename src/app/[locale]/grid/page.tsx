import React from 'react';
import { Metadata } from 'next';
import { getListings, getJobs } from '@/lib/data';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { BlurHeadline } from '@/components/ui/BlurHeadline';
import { VizagHeroHorizon } from '@/components/ui/VizagCoastAnimations';
import { GridDirectoryClient } from './GridDirectoryClient';
import { alternatesFor, OG_IMAGE } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: 'Startups in Visakhapatnam – Full Directory | Vizag Startup Map',
    description:
      'Browse all startups in Visakhapatnam (Vizag): tech companies, investors, incubators, campuses and coworking spaces. Search by area, sector and stage.',
    alternates: alternatesFor('/grid', locale),
    openGraph: {
      title: 'Startups in Visakhapatnam – Full Directory | Vizag Startup Map',
      description:
        'Browse all startups in Visakhapatnam (Vizag): tech companies, investors, incubators, campuses and coworking spaces.',
      url: 'https://vizag-startup-map.vercel.app/grid',
      siteName: 'Vizag Startup Map',
      type: 'website',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Startups in Visakhapatnam – Full Directory | Vizag Startup Map',
      description:
        'Browse all startups in Visakhapatnam (Vizag): tech companies, investors, incubators, campuses and coworking spaces.',
      images: [OG_IMAGE.url],
    },
  };
}

export const revalidate = 300;

export default async function GridPage() {
  const [listings, jobs] = await Promise.all([getListings(), getJobs()]);

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative py-4 sm:py-7 lg:py-10 px-4 md:px-8 max-w-7xl w-full mx-auto">
        {/* Background Vertical Strips */}
        <Strips animate={false} />

        {/* Compact Hero Section */}
        <div className="relative z-10 max-w-3xl mb-4 sm:mb-6">
          <div className="inline-block px-2.5 py-0.5 rounded-full border border-[#3A0F34]/20 bg-[#DDE3E8]/90 text-[10px] font-bold uppercase tracking-[0.18em] text-[#3A0F34] mb-1.5 sm:mb-2">
            VIZAG ECOSYSTEM DIRECTORY
          </div>

          <h1 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl tracking-[-0.03em] leading-[1.08] text-[#3A0F34]">
            Every Startup, Workspace &amp; Lab, Catalogued.
          </h1>

          <p className="mt-1.5 sm:mt-2 text-xs sm:text-sm text-[#3A0F34]/80 leading-relaxed max-w-xl">
            Browse and filter all {listings.length} verified startups, incubators, and hubs across Visakhapatnam.
          </p>
          <VizagHeroHorizon className="mt-2" />
        </div>

        {/* Interactive Directory Grid */}
        <div className="relative z-10">
          <GridDirectoryClient initialListings={listings} jobs={jobs} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
