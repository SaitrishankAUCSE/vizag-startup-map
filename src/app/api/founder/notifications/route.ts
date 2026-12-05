import { NextRequest, NextResponse } from 'next/server';
import { getAdminFirestore } from '@/lib/firebase/admin';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const email = (searchParams.get('email') || '').trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ notifications: [] });
  }

  const db = getAdminFirestore();
  if (!db) {
    return NextResponse.json({ notifications: [] });
  }

  try {
    const snap = await db
      .collection('founder_notifications')
      .where('founder_email', '==', email)
      .limit(20)
      .get();

    const notifications = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a: Record<string, unknown>, b: Record<string, unknown>) =>
        String(b.created_at || '').localeCompare(String(a.created_at || ''))
      );

    return NextResponse.json({ notifications });
  } catch (err) {
    console.error('[api/founder/notifications GET]', err);
    return NextResponse.json({ notifications: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { id } = (await req.json()) as { id?: string };
    if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
    const db = getAdminFirestore();
    if (!db) return NextResponse.json({ ok: true });
    await db.collection('founder_notifications').doc(id).update({ read: true });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to mark read' }, { status: 500 });
  }
}
