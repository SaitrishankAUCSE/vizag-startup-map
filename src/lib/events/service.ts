import { getAdminFirestore } from '@/lib/firebase/admin';
import type { EventItem, EventStatus } from '@/types';
import { isEventUpcoming } from './ics';

export function slugifyEventTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 64);
}

/**
 * Fetch all public events (approved or cancelled) ordered by start_at ascending.
 */
export async function getPublicEvents(): Promise<EventItem[]> {
  const db = getAdminFirestore();
  if (!db) return [];

  try {
    const snap = await db.collection('events').get();
    const events: EventItem[] = snap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() as Omit<EventItem, 'id'>) }))
      .filter((e) => e.status === 'approved' || e.status === 'cancelled');

    events.sort((a, b) => new Date(a.start_at).getTime() - new Date(b.start_at).getTime());
    return events;
  } catch (err) {
    console.error('[events/service] getPublicEvents error:', err);
    return [];
  }
}

/**
 * Fetch upcoming events only (auto-hides events 24h after they end).
 */
export async function getUpcomingEvents(): Promise<EventItem[]> {
  const all = await getPublicEvents();
  const now = Date.now();
  return all.filter((e) => isEventUpcoming(e, now));
}

/**
 * Fetch a single public event by slug.
 */
export async function getEventBySlug(slug: string): Promise<EventItem | null> {
  const db = getAdminFirestore();
  if (!db) return null;

  try {
    const snap = await db.collection('events').where('slug', '==', slug).limit(1).get();
    if (snap.empty) return null;
    const doc = snap.docs[0];
    const data = doc.data() as Omit<EventItem, 'id'>;
    if (data.status !== 'approved' && data.status !== 'cancelled') return null;
    return { id: doc.id, ...data };
  } catch (err) {
    console.error('[events/service] getEventBySlug error:', err);
    return null;
  }
}

/**
 * Fetch all events for Admin moderation (including pending & rejected).
 */
export async function getAllEventsForAdmin(): Promise<EventItem[]> {
  const db = getAdminFirestore();
  if (!db) return [];

  try {
    const snap = await db.collection('events').get();
    const events: EventItem[] = snap.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<EventItem, 'id'>),
    }));
    events.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return events;
  } catch (err) {
    console.error('[events/service] getAllEventsForAdmin error:', err);
    return [];
  }
}

/**
 * Create a new pending event submission.
 */
export async function createEventSubmission(
  input: Omit<EventItem, 'id' | 'slug' | 'status' | 'created_at' | 'updated_at'>
): Promise<{ id: string; slug: string }> {
  const db = getAdminFirestore();
  if (!db) {
    throw new Error('Database not configured');
  }

  const baseSlug = slugifyEventTitle(input.title) || 'vizag-event';
  const suffix = Date.now().toString(36).slice(-4);
  const slug = `${baseSlug}-${suffix}`;
  const now = new Date().toISOString();

  const payload: Omit<EventItem, 'id'> = {
    ...input,
    slug,
    timezone: 'Asia/Kolkata',
    short_description: input.short_description.slice(0, 200),
    status: 'pending',
    created_at: now,
    updated_at: now,
  };

  const ref = await db.collection('events').add(payload);
  return { id: ref.id, slug };
}

/**
 * Moderate or edit an event in Admin Console.
 */
export async function updateEventModeration(
  eventId: string,
  updates: Partial<EventItem> & { status?: EventStatus }
): Promise<boolean> {
  const db = getAdminFirestore();
  if (!db) return false;

  await db
    .collection('events')
    .doc(eventId)
    .update({
      ...updates,
      updated_at: new Date().toISOString(),
    });
  return true;
}

/**
 * Optional official organizer ICS/RSS feed importer.
 * Strictly disabled unless EVENT_ICS_FEEDS env var is configured by the owner.
 * Never scrapes Meetup, LinkedIn, Facebook, or third-party event platforms.
 */
export async function importConfiguredEventFeeds(): Promise<{
  enabled: boolean;
  imported: number;
}> {
  const rawFeeds = process.env.EVENT_ICS_FEEDS || '';
  const feedUrls = rawFeeds
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);

  if (feedUrls.length === 0) {
    return { enabled: false, imported: 0 };
  }

  // Feed parsing hook ready once owner provides official organizer ICS URLs
  return { enabled: true, imported: 0 };
}
