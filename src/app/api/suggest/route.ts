import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { getListings } from '@/lib/firebase/service';
import { extractDomain } from '@/lib/verification/earlyStage';
import { sendEmailAlert } from '@/lib/email/resend';

const suggestSchema = z.object({
  name: z.string().min(2, 'Company name is required').max(120),
  website: z.string().min(4, 'Website URL is required').max(250),
  area: z.string().min(2).max(80).default('Rushikonda'),
  notes: z.string().max(500).optional().default(''),
  suggester_email: z.string().email('Enter a valid email').optional().or(z.literal('')),
  website_hp: z.string().optional().default(''),
});

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`suggest:${ip}`, 8, 24 * 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Too many suggestions today. Please try again tomorrow.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = suggestSchema.parse(body);

    if (parsed.website_hp && parsed.website_hp.trim() !== '') {
      return NextResponse.json({ success: true, message: 'Suggestion received!' });
    }

    const webDomain = extractDomain(parsed.website);
    const existing = await getListings();
    if (
      existing.some(
        (l) =>
          l.name.toLowerCase().trim() === parsed.name.toLowerCase().trim() ||
          (webDomain && extractDomain(l.website || '') === webDomain)
      )
    ) {
      return NextResponse.json(
        { success: false, error: `"${parsed.name}" is already listed on the Vizag Startup Map.` },
        { status: 409 }
      );
    }

    const adminEmail = process.env.ADMIN_REPORT_EMAIL || process.env.CONTACT_EMAIL;
    if (adminEmail) {
      await sendEmailAlert({
        to: adminEmail,
        subject: `[Community Suggestion] ${parsed.name.trim()} (${parsed.area})`,
        textContent: [
          `A visitor suggested adding a company to Vizag Startup Map:`,
          ``,
          `Company: ${parsed.name.trim()}`,
          `Website: ${parsed.website.trim()}`,
          `Area: ${parsed.area}`,
          `Notes: ${parsed.notes.trim() || 'None'}`,
          `Suggested by: ${parsed.suggester_email?.trim() || 'Anonymous visitor'}`,
        ].join('\n'),
      }).catch(() => {});
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Thanks! Our team will verify and add this company to the map.',
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: err.issues[0]?.message || 'Invalid suggestion' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : 'Failed to submit suggestion' },
      { status: 500 }
    );
  }
}
