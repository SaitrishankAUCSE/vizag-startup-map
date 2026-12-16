import { NextRequest, NextResponse } from 'next/server';
import { createReport, getListingById } from '@/lib/firebase/service';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { z } from 'zod';

const reportSchema = z.object({
  listing_id: z.string().min(1, 'Listing ID is required'),
  kind: z.enum(['incorrect_data', 'remove_listing', 'duplicate']),
  message: z.string().min(5, 'Please provide more details (min 5 chars)').max(2000),
  reporter_email: z.string().email('Valid email is required'),
  website_hp: z.string().optional(), // honeypot
});

async function sendAdminReportEmail(params: {
  reportId: string;
  listingName: string;
  listingId: string;
  kind: string;
  message: string;
  reporterEmail: string;
}) {
  const adminTo = process.env.ADMIN_REPORT_EMAIL || process.env.CONTACT_EMAIL;
  const apiKey = process.env.RESEND_API_KEY;
  if (!adminTo || !apiKey) return false;

  const fromEmail = process.env.NOTIFICATION_FROM_EMAIL || 'alerts@vizag-startup-map.vercel.app';
  const subject =
    params.kind === 'remove_listing'
      ? `[URGENT Removal Request] ${params.listingName}`
      : `[Data Report: ${params.kind}] ${params.listingName}`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [adminTo],
        reply_to: params.reporterEmail,
        subject,
        text: [
          `Report ID: ${params.reportId}`,
          `Listing: ${params.listingName} (${params.listingId})`,
          `Kind: ${params.kind}`,
          `Reporter: ${params.reporterEmail}`,
          '',
          `Details:\n${params.message}`,
          '',
          'Target SLA: 48 hours review, 7 days max for removal.',
        ].join('\n'),
      }),
    });
    return res.ok;
  } catch (err) {
    console.warn('[report] Admin notification email failed:', err);
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`report:${ip}`, 8, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many requests. Please try again in a few minutes.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = reportSchema.parse(body);

    // Honeypot triggered -> pretend success without storing spam
    if (parsed.website_hp && parsed.website_hp.trim().length > 0) {
      return NextResponse.json({
        success: true,
        id: 'ignored',
        message: 'Report submitted. Our moderation team will review this within 48 hours.',
      });
    }

    const result = await createReport(
      parsed.listing_id,
      parsed.kind,
      parsed.message,
      parsed.reporter_email
    );

    const listing = await getListingById(parsed.listing_id).catch(() => null);
    await sendAdminReportEmail({
      reportId: result.id,
      listingName: listing?.name || parsed.listing_id,
      listingId: parsed.listing_id,
      kind: parsed.kind,
      message: parsed.message,
      reporterEmail: parsed.reporter_email,
    });

    return NextResponse.json({
      success: true,
      id: result.id,
      message: 'Report submitted. Our moderation team will review this within 48 hours (removal within 7 days).',
    });
  } catch (err: any) {
    if (err instanceof z.ZodError) {
      const issueMessage = (err as any).issues?.[0]?.message || (err as any).errors?.[0]?.message;
      return NextResponse.json(
        { success: false, error: issueMessage || 'Invalid form input' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: err?.message || 'Server error' },
      { status: 500 }
    );
  }
}
