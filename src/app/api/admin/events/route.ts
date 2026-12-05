import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/verification/adminAuth';
import { getAllEventsForAdmin, updateEventModeration } from '@/lib/events/service';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const moderateEventSchema = z.object({
  eventId: z.string().min(1),
  status: z.enum(['pending', 'approved', 'rejected', 'cancelled']).optional(),
  title: z.string().min(3).max(120).optional(),
  venue_name: z.string().min(2).max(120).optional(),
  cost_text: z.string().min(1).max(60).optional(),
  short_description: z.string().min(10).max(200).optional(),
});

export async function GET(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized: Admin passkey required' }, { status: 401 });
  }
  try {
    const events = await getAllEventsForAdmin();
    return NextResponse.json({ events });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch events';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized: Admin passkey required' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const parsed = moderateEventSchema.parse(body);
    const { eventId, ...updates } = parsed;
    const ok = await updateEventModeration(eventId, updates);
    return NextResponse.json({ success: ok });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.issues?.[0]?.message || 'Invalid input' }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : 'Failed to update event';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
