import React from 'react';
import { alternatesFor } from '@/lib/seo';
import { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { getPublicEvents } from '@/lib/events/service';
import { isEventUpcoming } from '@/lib/events/ics';
import { EventsClient } from './EventsClient';

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: alternatesFor('/events'),
  title: 'Vizag Startup & Tech Events | Vizag Startup Map',
  description:
    'Upcoming demo days, hackathons, developer meetups, and startup workshops in Visakhapatnam.',
};

export default async function EventsPage() {
  const events = await getPublicEvents();
  const upcoming = events.filter((e) => isEventUpcoming(e));

  const jsonLd = upcoming.slice(0, 20).map((e) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: e.title,
    startDate: e.start_at,
    endDate: e.end_at,
    eventStatus:
      e.status === 'cancelled'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: e.venue_name,
      address: {
        '@type': 'PostalAddress',
        streetAddress: e.address,
        addressLocality: 'Visakhapatnam',
        addressRegion: 'Andhra Pradesh',
        addressCountry: 'IN',
      },
    },
    organizer: {
      '@type': 'Organization',
      name: e.organizer_name,
      url: e.official_url,
    },
    description: e.short_description,
    url: e.official_url,
  }));

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      {jsonLd.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}

      <main className="flex-1 relative py-10 lg:py-16 px-4 md:px-8 max-w-5xl mx-auto w-full">
        <Strips animate={false} />

        <div className="relative z-10">
          <EventsClient initialEvents={events} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
