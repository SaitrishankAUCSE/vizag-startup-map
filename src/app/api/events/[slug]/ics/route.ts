import { NextRequest, NextResponse } from 'next/server';
import { getEventBySlug } from '@/lib/events/service';
import { generateEventIcs } from '@/lib/events/ics';

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const event = await getEventBySlug(slug);
    if (!event) {
      return NextResponse.json({ error: 'Event not found' }, { status: 404 });
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';
    const icsBody = generateEventIcs(event, appUrl);

    return new NextResponse(icsBody, {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': `attachment; filename="${event.slug}.ics"`,
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate ICS';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
