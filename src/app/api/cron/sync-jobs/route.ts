import { NextRequest, NextResponse } from 'next/server';
import { runLiveJobSync } from '@/lib/jobs/liveVerifier';
import { verifyAdminRequest } from '@/lib/verification/adminAuth';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorizedCronOrAdmin(req: NextRequest): boolean {
  if (verifyAdminRequest(req)) {
    return true;
  }

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  if (cronSecret && authHeader === `Bearer ${cronSecret}`) {
    return true;
  }

  // Vercel Cron invocations include x-vercel-cron header when CRON_SECRET is not set
  if (!cronSecret && req.headers.get('x-vercel-cron') === '1') {
    return true;
  }

  return false;
}

/**
 * Scheduled Daily Live Job Verification & Discovery (Vercel Cron — 9:00 AM IST / 03:30 UTC)
 */
export async function GET(req: NextRequest) {
  if (!isAuthorizedCronOrAdmin(req)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const report = await runLiveJobSync();
    return NextResponse.json(report);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Job sync failed';
    console.error('[Cron /sync-jobs] Error:', err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
