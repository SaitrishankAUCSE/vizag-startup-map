import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { getEventBySlug } from '@/lib/events/service';
import { COPY } from '@/content/copy';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ExternalLink,
  Download,
  UserCheck,
  Tag,
  AlertTriangle,
} from 'lucide-react';

export const revalidate = 300;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) {
    return { title: 'Event Not Found | Vizag Startup Map' };
  }
  return {
    title: `${event.title} | Vizag Startup Events`,
    description: event.short_description,
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await getEventBySlug(slug);
  if (!event) notFound();

  const startDate = new Date(event.start_at);
  const endDate = new Date(event.end_at || event.start_at);

  const formattedDate = startDate.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const formattedTime = `${startDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })} – ${endDate.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })} IST`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    startDate: event.start_at,
    endDate: event.end_at,
    eventStatus:
      event.status === 'cancelled'
        ? 'https://schema.org/EventCancelled'
        : 'https://schema.org/EventScheduled',
    location: {
      '@type': 'Place',
      name: event.venue_name,
      address: {
        '@type': 'PostalAddress',
        streetAddress: event.address,
        addressLocality: 'Visakhapatnam',
        addressRegion: 'Andhra Pradesh',
        addressCountry: 'IN',
      },
    },
    organizer: {
      '@type': 'Organization',
      name: event.organizer_name,
      url: event.official_url,
    },
    description: event.short_description,
    url: event.official_url,
  };

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <main className="flex-1 relative py-10 lg:py-16 px-4 md:px-8 max-w-3xl mx-auto w-full">
        <Strips animate={false} />

        <div className="relative z-10 space-y-6">
          <Link
            href="/events"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#3A0F34]/75 hover:text-[#3A0F34] min-h-[44px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Events</span>
          </Link>

          {event.status === 'cancelled' && (
            <div className="bg-[#3A0F34] text-[#DDE3E8] rounded-2xl p-4 flex items-center gap-3 border border-[#EAAA00]">
              <AlertTriangle className="w-5 h-5 text-[#EAAA00] shrink-0" />
              <div className="text-xs sm:text-sm font-bold">
                {COPY.events.cancelledBadge}: This event has been marked cancelled by the organizer.
              </div>
            </div>
          )}

          <div className="bg-white/80 border border-[#3A0F34]/20 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-3 py-1 rounded-full bg-[#3A0F34] text-[#EAAA00] text-[10px] font-bold uppercase tracking-wider">
                  {event.type.replace('_', ' ')}
                </span>
                <span className="px-3 py-1 rounded-full bg-[#EAAA00] text-[#3A0F34] text-[10px] font-bold uppercase tracking-wider">
                  {event.cost_text}
                </span>
              </div>

              <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#3A0F34] leading-tight">
                {event.title}
              </h1>

              <p className="text-sm sm:text-base text-[#3A0F34]/85 leading-relaxed">
                {event.short_description}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#3A0F34]/15 text-sm">
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-[#3A0F34] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#3A0F34]">{formattedDate}</div>
                  <div className="text-xs text-[#3A0F34]/70">{formattedTime}</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#3A0F34] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-[#3A0F34]">{event.venue_name}</div>
                  <div className="text-xs text-[#3A0F34]/70">{event.address}</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <UserCheck className="w-4 h-4 text-[#3A0F34] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#3A0F34]/60">
                    Organizer
                  </div>
                  <div className="font-bold text-[#3A0F34]">{event.organizer_name}</div>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Tag className="w-4 h-4 text-[#3A0F34] shrink-0 mt-0.5" />
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#3A0F34]/60">
                    Admission
                  </div>
                  <div className="font-bold text-[#3A0F34]">{event.cost_text}</div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#3A0F34]/15">
              <a
                href={event.official_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <span>Official Event Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>

              <a
                href={`/api/events/${event.slug}/ics`}
                download={`${event.slug}.ics`}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#EAAA00] text-[#3A0F34] hover:bg-[#3A0F34] hover:text-[#DDE3E8] text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{COPY.events.addToCalendar}</span>
              </a>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
