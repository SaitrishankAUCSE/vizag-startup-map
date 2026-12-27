import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { getListings } from '@/lib/firebase/service';
import { checkRateLimit, getClientIp } from '@/lib/security/rateLimit';
import { isVerificationTokenValid } from '@/lib/verification/otp';
import {
  validateCIN,
  validateLLPIN,
  validateGSTIN,
  checkCinGstinConsistency,
} from '@/lib/verification/govId';
import {
  evaluateEarlyStageFraudFlags,
  extractDomain,
  extractEmailDomain,
  isFreeEmailDomain,
} from '@/lib/verification/earlyStage';
import { getSlaStatus } from '@/lib/verification/sla';
import { ALLOW_EARLY_STAGE, REVIEW_SLA_DAYS } from '@/config/features';

const addStartupSchema = z.object({
  path: z.enum(['registered', 'early_stage']),
  founder_name: z.string().min(2, 'Founder name is required').max(120),
  contact_email: z.string().email('Valid company email is required'),
  email_verification_token: z.string().min(10, 'Please verify your company email with the 6-digit OTP code before submitting.'),
  name: z.string().min(2, 'Company name is required').max(120),
  one_liner: z
    .string()
    .min(10, 'One-line description must be at least 10 characters')
    .max(140, 'One-line description must be 140 characters or fewer'),
  sector: z.string().min(2),
  stage: z.string().min(2),
  website: z.string().min(4, 'Website URL is required'),
  address: z.string().min(5, 'Visakhapatnam address is required').max(250),
  area: z.string().default('Rushikonda'),
  lat: z.number().min(17.5).max(18.0),
  lng: z.number().min(83.0).max(83.55),
  careers_url: z.string().optional().default(''),
  linkedin_url: z.string().optional().default(''),
  logo_url: z.string().optional().default(''),
  // Path A fields
  reg_type: z.enum(['cin', 'llpin']).optional(),
  reg_number: z.string().optional().default(''),
  gstin: z.string().optional().default(''),
  show_cin_publicly: z.boolean().optional().default(false),
  // Path B fields
  activity_proof_type: z
    .enum(['linkedin', 'github', 'app_store', 'play_store', 'live_demo', 'social_90d'])
    .optional(),
  activity_proof_url: z.string().optional().default(''),
  vizag_proof_url: z.string().optional().default(''),
  consent: z.literal(true, { message: 'Please confirm accuracy and consent to review.' }),
  website_hp: z.string().optional().default(''),
  upgrade_listing_id: z.string().optional(),
});

async function checkWebsiteLive(urlStr: string): Promise<{ status: number; text: string }> {
  try {
    const target = urlStr.startsWith('http') ? urlStr : `https://${urlStr}`;
    const res = await fetch(target, {
      headers: {
        'User-Agent': process.env.USER_AGENT || 'VizagStartupMapBot/1.0',
      },
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });
    const html = res.ok ? await res.text() : '';
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return { status: res.status, text };
  } catch {
    return { status: 0, text: '' };
  }
}

async function sendSubmissionConfirmationEmail(params: {
  to: string;
  companyName: string;
  path: 'registered' | 'early_stage';
  expectedDateFormatted: string;
}) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;
  const fromEmail = process.env.NOTIFICATION_FROM_EMAIL || 'alerts@vizag-startup-map.vercel.app';

  await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `Vizag Startup Map <${fromEmail}>`,
      to: [params.to],
      subject: `Submission received for ${params.companyName} — Review within ${REVIEW_SLA_DAYS} working days`,
      text: [
        `Hi,`,
        ``,
        `We received your submission for ${params.companyName} (${
          params.path === 'registered' ? 'Path A: Registered company' : 'Path B: Early-stage startup'
        }).`,
        `Expected review date: ${params.expectedDateFormatted} (within ${REVIEW_SLA_DAYS} working days).`,
        ``,
        `Note: Every listing is reviewed by an administrator before appearing on the map.`,
        ``,
        `Vizag Startup Map · Visakhapatnam`,
      ].join('\n'),
    }),
  }).catch(() => {});
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const limit = checkRateLimit(`add-startup:${ip}`, 5, 24 * 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { success: false, error: 'Daily submission rate limit reached from this IP. Please try again tomorrow.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = addStartupSchema.parse(body);

    // Honeypot check
    if (parsed.website_hp && parsed.website_hp.trim().length > 0) {
      return NextResponse.json({
        success: true,
        message: `We will review within ${REVIEW_SLA_DAYS} working days.`,
      });
    }

    if (parsed.path === 'early_stage' && !ALLOW_EARLY_STAGE) {
      return NextResponse.json(
        { success: false, error: 'Early-stage submissions are currently disabled.' },
        { status: 400 }
      );
    }

    const webDomain = extractDomain(parsed.website);
    const emailDomain = extractEmailDomain(parsed.contact_email);
    const isFree = isFreeEmailDomain(parsed.contact_email);

    if (isFree || !emailDomain || (webDomain && emailDomain !== webDomain && !emailDomain.endsWith(`.${webDomain}`))) {
      const contactEmail = process.env.CONTACT_EMAIL || 'the site administrator';
      return NextResponse.json(
        {
          success: false,
          error: `Sign-in email (@${emailDomain || 'invalid'}) must be a company email matching your website domain (${webDomain}). Free providers like Gmail/Yahoo are not accepted. Contact ${contactEmail} if your domain differs.`,
        },
        { status: 400 }
      );
    }

    if (!isVerificationTokenValid(parsed.contact_email, parsed.email_verification_token)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Email verification code is invalid or expired. Please verify your company email again in Step 1.',
        },
        { status: 403 }
      );
    }

    const db = getAdminFirestore();

    const existingListings = await getListings();
    let subDocs: Array<Record<string, unknown>> = [];
    let privateDocs: Array<Record<string, unknown>> = [];

    if (db) {
      try {
        const [subsSnap, privateSnap] = await Promise.all([
          db.collection('submissions').limit(200).get(),
          db.collection('company_private').limit(200).get(),
        ]);
        subDocs = subsSnap.docs.map((d) => d.data() as Record<string, unknown>);
        privateDocs = privateSnap.docs.map((d) => d.data() as Record<string, unknown>);
      } catch (readErr) {
        console.warn('[add-startup] Firestore read warning (proceeding with cached listings):', readErr);
      }
    }

    const existingDomains = [
      ...existingListings.map((l) => l.website || ''),
      ...subDocs.map((d) => String((d.listing_data as Record<string, unknown> | undefined)?.website || '')),
    ].filter(Boolean);

    if (webDomain && existingListings.some((l) => extractDomain(l.website || '') === webDomain)) {
      return NextResponse.json(
        {
          success: false,
          error: `A listing with website domain "${webDomain}" already exists on Vizag Startup Map.`,
        },
        { status: 409 }
      );
    }

    const websiteCheck = await checkWebsiteLive(parsed.website);
    const flags: string[] = [];
    if (websiteCheck.status !== 200) {
      flags.push(`Website returned HTTP ${websiteCheck.status || 'unreachable'} (expected HTTP 200).`);
    }

    let foundedYearFromCin: number | null = null;
    let regNumberNormalized = '';
    let gstinNormalized = '';
    const requireGstin = process.env.REQUIRE_GSTIN === 'true';

    if (parsed.path === 'registered') {
      if (!parsed.reg_type || !parsed.reg_number.trim()) {
        return NextResponse.json(
          { success: false, error: 'CIN or LLPIN is required for Registered company onboarding.' },
          { status: 400 }
        );
      }

      const regRes =
        parsed.reg_type === 'cin'
          ? validateCIN(parsed.reg_number)
          : validateLLPIN(parsed.reg_number);

      if (!regRes.valid) {
        return NextResponse.json({ success: false, error: regRes.reason }, { status: 400 });
      }
      regNumberNormalized = regRes.normalized;

      if (regRes.details?.incorporationYear) {
        foundedYearFromCin = regRes.details.incorporationYear;
      }
      if (parsed.reg_type === 'cin' && regRes.details?.isAndhraPradesh === false) {
        flags.push(`CIN state code is "${regRes.details.stateCode}" (not AP) — needs manual review.`);
      }

      // Duplicate CIN/LLPIN check in company_private
      if (
        privateDocs.some(
          (d) => String(d.reg_number || '').toUpperCase() === regNumberNormalized
        )
      ) {
        return NextResponse.json(
          { success: false, error: `Registration number ${regNumberNormalized} is already listed.` },
          { status: 409 }
        );
      }

      if (requireGstin && !parsed.gstin.trim()) {
        return NextResponse.json(
          { success: false, error: 'GSTIN is required (REQUIRE_GSTIN=true).' },
          { status: 400 }
        );
      }

      if (parsed.gstin.trim()) {
        const gstRes = validateGSTIN(parsed.gstin);
        if (!gstRes.valid) {
          return NextResponse.json({ success: false, error: gstRes.reason }, { status: 400 });
        }
        gstinNormalized = gstRes.normalized;

        if (gstRes.details?.isAndhraPradesh === false) {
          flags.push(`GSTIN state code is "${gstRes.details.stateCode}" (not Andhra Pradesh "37") — needs manual review.`);
        }

        const consistency = checkCinGstinConsistency(parsed.reg_type, gstinNormalized);
        if (!consistency.consistent && consistency.reason) {
          flags.push(consistency.reason);
        }

        if (
          privateDocs.some(
            (d) => String(d.gstin || '').toUpperCase() === gstinNormalized
          )
        ) {
          return NextResponse.json(
            { success: false, error: `GSTIN ${gstinNormalized} is already listed.` },
            { status: 409 }
          );
        }
      }
    } else {
      // Path B: Early-stage startup
      if (!parsed.activity_proof_type || !parsed.activity_proof_url.trim()) {
        return NextResponse.json(
          { success: false, error: 'Please select and provide one public proof of real activity.' },
          { status: 400 }
        );
      }

      const normEmail = parsed.contact_email.trim().toLowerCase();
      const existingEarlyByFounder =
        existingListings.filter(
          (l) =>
            l.listing_tier === 'early_stage' &&
            (l.founder_email || '').toLowerCase() === normEmail
        ).length +
        subDocs.filter(
          (d) =>
            d.path === 'early_stage' &&
            String(d.contact_email || '').toLowerCase() === normEmail &&
            d.status !== 'rejected'
        ).length;

      if (existingEarlyByFounder >= 1) {
        return NextResponse.json(
          {
            success: false,
            error: 'Only one Early-stage startup listing is allowed per founder account.',
          },
          { status: 409 }
        );
      }

      const fraudFlags = evaluateEarlyStageFraudFlags({
        founderEmail: parsed.contact_email,
        websiteUrl: parsed.website,
        activityProofUrl: parsed.activity_proof_url,
        websiteHttpStatus: websiteCheck.status,
        websiteText: websiteCheck.text,
        existingDomains,
        existingFounderEmails: [
          ...existingListings.map((l) => l.founder_email || ''),
          ...subDocs.map((d) => String(d.contact_email || '')),
        ].filter(Boolean),
        existingActivityUrls: [
          ...existingListings.map((l) => l.activity_proof_url || ''),
          ...subDocs.map((d) => String(d.activity_proof_url || '')),
        ].filter(Boolean),
        existingEarlyStageByFounderCount: existingEarlyByFounder,
      });

      flags.push(...fraudFlags);
    }

    const nowIso = new Date().toISOString();
    const sla = getSlaStatus(nowIso);

    const submissionDoc = {
      path: parsed.path,
      founder_name: parsed.founder_name.trim(),
      contact_email: parsed.contact_email.trim().toLowerCase(),
      is_email_verified: true,
      domain_matched: true,
      website_verified: websiteCheck.status === 200,
      fraud_flags: flags,
      activity_proof_type: parsed.activity_proof_type || null,
      activity_proof_url: parsed.activity_proof_url?.trim() || null,
      vizag_proof_url: parsed.vizag_proof_url?.trim() || null,
      show_cin_publicly: parsed.show_cin_publicly,
      upgrade_listing_id: parsed.upgrade_listing_id || null,
      expected_review_at: sla.expectedReviewDate.toISOString(),
      status: 'pending' as const,
      submitted_at: nowIso,
      company_name: parsed.name.trim(),
      description: parsed.one_liner.trim(),
      sector: parsed.sector,
      stage: parsed.stage,
      area: parsed.area,
      address: parsed.address.trim(),
      lat: parsed.lat,
      lng: parsed.lng,
      website: parsed.website.startsWith('http') ? parsed.website.trim() : `https://${parsed.website.trim()}`,
      careers_url: parsed.careers_url?.trim() || null,
      linkedin: parsed.linkedin_url?.trim() || null,
      logo_url: parsed.logo_url?.trim() || null,
      founder_email: parsed.contact_email.trim().toLowerCase(),
      listing_data: {
        name: parsed.name.trim(),
        one_liner: parsed.one_liner.trim(),
        description: parsed.one_liner.trim(),
        type: 'startup',
        sector: parsed.sector,
        stage: parsed.stage,
        area: parsed.area,
        address: parsed.address.trim(),
        lat: parsed.lat,
        lng: parsed.lng,
        website: parsed.website.startsWith('http') ? parsed.website.trim() : `https://${parsed.website.trim()}`,
        careers_url: parsed.careers_url?.trim() || null,
        linkedin_url: parsed.linkedin_url?.trim() || null,
        logo_url: parsed.logo_url?.trim() || null,
        founded_year: foundedYearFromCin,
        founded_year_source: foundedYearFromCin ? 'CIN' : null,
        listing_tier: parsed.path,
      },
      created_at: nowIso,
      updated_at: nowIso,
    };

    let submissionId = `sub_${Date.now()}`;
    let persistedToFirestore = false;

    if (db) {
      try {
        const subRef = await db.collection('submissions').add(submissionDoc);
        submissionId = subRef.id;
        persistedToFirestore = true;

        // Store CIN, LLPIN, GSTIN strictly in private server-only collection
        if (parsed.path === 'registered') {
          await db.collection('company_private').doc(subRef.id).set({
            submission_id: subRef.id,
            company_name: parsed.name.trim(),
            reg_type: parsed.reg_type,
            reg_number: regNumberNormalized,
            gstin: gstinNormalized || null,
            show_cin_publicly: Boolean(parsed.show_cin_publicly),
            created_at: nowIso,
          });
        }

        await db.collection('founder_notifications').add({
          founder_email: parsed.contact_email.trim().toLowerCase(),
          submission_id: subRef.id,
          company_name: parsed.name.trim(),
          type: 'submission_received',
          title: `Submission received for ${parsed.name.trim()}`,
          message: `We will review within ${REVIEW_SLA_DAYS} working days (expected by ${sla.expectedReviewDateFormatted}).`,
          read: false,
          created_at: nowIso,
        });
      } catch (writeErr) {
        console.warn('[add-startup] Firestore write fallback triggered:', writeErr);
      }
    }

    if (!persistedToFirestore) {
      // Fallback: notify admin via Resend email so no submission is ever lost during Firestore quota exhaustion
      const apiKey = process.env.RESEND_API_KEY;
      const adminEmail = process.env.ADMIN_REPORT_EMAIL || process.env.CONTACT_EMAIL;
      const fromEmail = process.env.NOTIFICATION_FROM_EMAIL || 'alerts@vizag-startup-map.vercel.app';
      if (apiKey && adminEmail) {
        await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: `Vizag Startup Map <${fromEmail}>`,
            to: [adminEmail],
            subject: `[New Submission] ${parsed.name.trim()} (${parsed.path})`,
            text: JSON.stringify(
              {
                id: submissionId,
                ...submissionDoc,
                private_registration:
                  parsed.path === 'registered'
                    ? { reg_type: parsed.reg_type, reg_number: regNumberNormalized, gstin: gstinNormalized || null }
                    : null,
              },
              null,
              2
            ),
          }),
        }).catch(() => {});
      }
    }

    await sendSubmissionConfirmationEmail({
      to: parsed.contact_email.trim(),
      companyName: parsed.name.trim(),
      path: parsed.path,
      expectedDateFormatted: sla.expectedReviewDateFormatted,
    });

    return NextResponse.json(
      {
        success: true,
        id: submissionId,
        expectedReviewDate: sla.expectedReviewDateFormatted,
        message: `We will review within ${REVIEW_SLA_DAYS} working days.`,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: err.issues?.[0]?.message || 'Invalid submission data' },
        { status: 400 }
      );
    }
    const message = err instanceof Error ? err.message : 'Submission failed';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
