import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getPublicEvents, createEventSubmission } from '@/lib/events/service';
import { isEventUpcoming } from '@/lib/events/ics';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';

const eventSubmitSchema = z.object({
  title: z.string().min(3, 'Event title must be at least 3 characters').max(120),
  type: z.enum(['demo_day', 'hackathon', 'meetup', 'workshop', 'conference', 'other']),
  start_at: z.string().min(10, 'Start date & time is required'),
  end_at: z.string().min(10, 'End date & time is required'),
  venue_name: z.string().min(2, 'Venue name is required').max(120),
  address: z.string().min(4, 'Address is required').max(250),
  area: z.string().optional().default('Other'),
  lat: z.number().min(17.5).max(18.0).default(17.782),
  lng: z.number().min(83.0).max(83.55).default(83.374),
  organizer_name: z.string().min(2, 'Organizer name is required').max(120),
  organizer_listing_id: z.string().nullable().optional(),
  official_url: z.string().url('A valid official event URL is required as proof'),
  cost_text: z.string().min(1, 'Cost details are required (e.g. Free or ₹499)').max(60),
  short_description: z
    .string()
    .min(10, 'Short description must be at least 10 characters')
    .max(200, 'Short description must be 200 characters or fewer'),
  source_url: z.string().url('Valid source URL is required').optional(),
  website_hp: z.string().optional(), // spam honeypot
});

export async function GET(req: NextRequest) {
  try {
    const scope = req.nextUrl.searchParams.get('scope') || 'upcoming';
    const all = await getPublicEvents();
    const now = Date.now();
    const events =
      scope === 'all'
        ? all
        : scope === 'past'
        ? all.filter((e) => !isEventUpcoming(e, now))
        : all.filter((e) => isEventUpcoming(e, now));

    return NextResponse.json(
      { events, total: events.length },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch events';
    return NextResponse.json({ events: [], error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`event-submit:${ip}`, 5, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many event submissions. Please wait a few minutes.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = eventSubmitSchema.parse(body);

    // Honeypot check
    if (parsed.website_hp && parsed.website_hp.trim().length > 0) {
      return NextResponse.json({
        success: true,
        id: 'ignored',
        message: 'Event submitted for moderation review.',
      });
    }

    const startMs = new Date(parsed.start_at).getTime();
    const endMs = new Date(parsed.end_at).getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs < startMs) {
      return NextResponse.json(
        { success: false, error: 'End time must be after start time.' },
        { status: 400 }
      );
    }

    const isFree =
      parsed.cost_text.toLowerCase().includes('free') ||
      parsed.cost_text.trim() === '0' ||
      parsed.cost_text.trim() === '₹0';

    const result = await createEventSubmission({
      title: parsed.title.trim(),
      type: parsed.type,
      start_at: new Date(parsed.start_at).toISOString(),
      end_at: new Date(parsed.end_at).toISOString(),
      timezone: 'Asia/Kolkata',
      venue_name: parsed.venue_name.trim(),
      address: parsed.address.trim(),
      area: parsed.area,
      lat: parsed.lat,
      lng: parsed.lng,
      organizer_name: parsed.organizer_name.trim(),
      organizer_listing_id: parsed.organizer_listing_id || null,
      official_url: parsed.official_url.trim(),
      cost_text: parsed.cost_text.trim(),
      is_free: isFree,
      short_description: parsed.short_description.trim(),
      source_url: (parsed.source_url || parsed.official_url).trim(),
    });

    return NextResponse.json(
      {
        success: true,
        id: result.id,
        slug: result.slug,
        message: 'Event submitted! An administrator will review and publish it shortly.',
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      const msg = err.issues?.[0]?.message || 'Invalid event input';
      return NextResponse.json({ success: false, error: msg }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to submit event';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
