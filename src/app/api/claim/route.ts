import { NextRequest, NextResponse } from 'next/server';
import { createClaim, getClaims, getAdminFirestore } from '@/lib/firebase/service';
import { isFreeEmailDomain } from '@/lib/verification/earlyStage';
import { isDisposableEmail, isVerificationTokenValid } from '@/lib/verification/otp';
import { isDnsVerificationTokenValid, normalizeDomain } from '@/lib/verification/dnsTxt';
import { z } from 'zod';

const claimSchema = z.discriminatedUnion('verificationMethod', [
  z.object({
    verificationMethod: z.literal('email_otp').optional().default('email_otp'),
    listingId: z.string().min(1, 'Listing ID is required'),
    founderName: z.string().min(2, 'Founder name must be at least 2 characters'),
    workEmail: z.string().email('Please enter a valid company work email'),
    otpToken: z.string().min(10, 'Work email OTP verification is required'),
    proofUrl: z.string().min(3, 'Proof URL or description is required'),
    notes: z.string().optional(),
  }),
  z.object({
    verificationMethod: z.literal('dns_txt'),
    listingId: z.string().min(1, 'Listing ID is required'),
    founderName: z.string().min(2, 'Founder name must be at least 2 characters'),
    dnsDomain: z.string().min(3, 'Company domain is required'),
    dnsToken: z.string().min(10, 'DNS TXT verification is required'),
    contactEmail: z.string().email('Please enter a contact email').optional().or(z.literal('')),
    proofUrl: z.string().min(3, 'Proof URL or description is required'),
    notes: z.string().optional(),
  }),
]);

export async function GET() {
  try {
    const claims = await getClaims();
    return NextResponse.json({ claims });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to fetch claims';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.json();
    const body = rawBody?.verificationMethod ? rawBody : { ...rawBody, verificationMethod: 'email_otp' };
    const parsed = claimSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid claim submission' },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const { getListingById } = await import('@/lib/firebase/service');
    const listing = await getListingById(data.listingId);
    let method: 'domain_match' | 'admin_verification' = 'domain_match';
    let claimEmail = '';

    if (data.verificationMethod === 'dns_txt') {
      const cleanDomain = normalizeDomain(data.dnsDomain);
      if (!isDnsVerificationTokenValid(data.listingId, cleanDomain, data.dnsToken)) {
        return NextResponse.json(
          { error: 'DNS TXT verification failed or expired. Please re-verify your DNS TXT record.' },
          { status: 400 }
        );
      }
      if (listing && listing.website) {
        const listingHost = normalizeDomain(listing.website);
        if (
          listingHost &&
          cleanDomain !== listingHost &&
          !listingHost.endsWith(`.${cleanDomain}`) &&
          !cleanDomain.endsWith(`.${listingHost}`)
        ) {
          return NextResponse.json(
            { error: `Domain (${cleanDomain}) must match the company website (${listingHost}).` },
            { status: 400 }
          );
        }
      }
      claimEmail = data.contactEmail || `dns-verified@${cleanDomain}`;
    } else {
      const { workEmail, otpToken } = data;

      if (isFreeEmailDomain(workEmail) || isDisposableEmail(workEmail)) {
        return NextResponse.json(
          { error: 'Only official company work emails are accepted (Gmail, Yahoo, Outlook, and disposable emails are not allowed).' },
          { status: 400 }
        );
      }

      if (!isVerificationTokenValid(workEmail, otpToken)) {
        return NextResponse.json(
          { error: 'Work email OTP verification failed or expired. Please request a new OTP.' },
          { status: 400 }
        );
      }

      if (listing && listing.website) {
        const listingHost = normalizeDomain(listing.website);
        const emailDomain = workEmail.split('@')[1]?.toLowerCase().trim() || '';
        if (
          listingHost &&
          emailDomain !== listingHost &&
          !listingHost.endsWith(`.${emailDomain}`) &&
          !emailDomain.endsWith(`.${listingHost}`)
        ) {
          return NextResponse.json(
            { error: `Work email domain (@${emailDomain}) must match the company website (${listingHost}).` },
            { status: 400 }
          );
        }
      } else {
        method = 'admin_verification';
      }
      claimEmail = workEmail;
    }

    const result = await createClaim(data.listingId, 'claimed_user', claimEmail, method);

    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Failed to submit claim' }, { status: 400 });
    }

    return NextResponse.json(
      {
        success: true,
        id: result.id,
        autoApproved: method === 'domain_match',
        message:
          method === 'domain_match'
            ? 'Domain ownership verified! Listing ownership confirmed.'
            : 'Claim submitted for admin verification.',
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { claimId } = body;

    if (!claimId) {
      return NextResponse.json({ error: 'claimId is required' }, { status: 400 });
    }

    // Approve claim: update status to approved in Firestore
    const db = getAdminFirestore();
    if (db) {
      await db.collection('claims').doc(claimId).update({
        status: 'approved',
        updated_at: new Date().toISOString(),
      });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to approve claim';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
