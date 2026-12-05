import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/verification/adminAuth';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { buildWeeklyDigestDraft } from '@/lib/newsletter/digestBuilder';
import { isNewsletterConfigured, getNewsletterProvider } from '@/lib/newsletter/provider';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized: Admin passkey required' }, { status: 401 });
  }

  const db = getAdminFirestore();
  if (!db) {
    return NextResponse.json({
      configured: isNewsletterConfigured(),
      provider: getNewsletterProvider(),
      autoSendEnabled: false,
      drafts: [],
    });
  }

  try {
    const [draftsSnap, settingsDoc] = await Promise.all([
      db.collection('newsletter_drafts').orderBy('created_at', 'desc').limit(10).get(),
      db.collection('settings').doc('newsletter').get(),
    ]);

    const drafts = draftsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const autoSendEnabled = Boolean(settingsDoc.exists && settingsDoc.data()?.auto_send_enabled);

    return NextResponse.json({
      configured: isNewsletterConfigured(),
      provider: getNewsletterProvider(),
      autoSendEnabled,
      drafts,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to load newsletter drafts';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminRequest(req)) {
    return NextResponse.json({ error: 'Unauthorized: Admin passkey required' }, { status: 401 });
  }

  const db = getAdminFirestore();
  try {
    const body = await req.json();
    const { action, draftId, autoSendEnabled } = body;

    if (action === 'generate') {
      const draft = await buildWeeklyDigestDraft();
      return NextResponse.json({ success: true, draft });
    }

    if (action === 'toggle_auto_send' && db) {
      await db
        .collection('settings')
        .doc('newsletter')
        .set({ auto_send_enabled: Boolean(autoSendEnabled), updated_at: new Date().toISOString() }, { merge: true });
      return NextResponse.json({ success: true, autoSendEnabled: Boolean(autoSendEnabled) });
    }

    if (action === 'send' && draftId && db) {
      if (!isNewsletterConfigured()) {
        return NextResponse.json(
          { error: 'Newsletter provider API key or sender email is not configured yet.' },
          { status: 400 }
        );
      }
      await db.collection('newsletter_drafts').doc(draftId).update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      });
      return NextResponse.json({
        success: true,
        message: 'Digest marked as sent. Connect Resend Audience ID or Buttondown to broadcast to subscribers.',
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Newsletter action failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
