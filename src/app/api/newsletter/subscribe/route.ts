import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { isNewsletterConfigured, sendDoubleOptInEmail } from '@/lib/newsletter/provider';
import { COPY } from '@/content/copy';

const subscribeSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  consent: z.literal(true, {
    message: 'Please confirm weekly email consent to subscribe.',
  }),
  website_hp: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`newsletter:${ip}`, 5, 10 * 60_000);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many subscription attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = subscribeSchema.parse(body);

    // Honeypot check
    if (parsed.website_hp && parsed.website_hp.trim().length > 0) {
      return NextResponse.json({
        success: true,
        message: COPY.newsletter.successConfirm,
      });
    }

    if (!isNewsletterConfigured()) {
      return NextResponse.json(
        {
          success: false,
          notConfigured: true,
          error: COPY.newsletter.notConfigured,
        },
        { status: 503 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';
    const result = await sendDoubleOptInEmail(parsed.email.toLowerCase().trim(), appUrl);

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || 'Subscription failed.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: COPY.newsletter.successConfirm,
    });
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: err.issues?.[0]?.message || 'Invalid email or consent' },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : 'Subscription error';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
