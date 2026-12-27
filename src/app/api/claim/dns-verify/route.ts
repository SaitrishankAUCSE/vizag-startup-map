import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getListingById } from '@/lib/firebase/service';
import {
  normalizeDomain,
  generateDnsTxtToken,
  verifyDnsTxtRecord,
  createDnsVerificationToken,
} from '@/lib/verification/dnsTxt';

const verifySchema = z.object({
  listingId: z.string().min(1, 'Listing ID is required'),
  domain: z.string().min(3, 'Domain is required'),
});

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const listingId = searchParams.get('listingId') || '';
  const rawDomain = searchParams.get('domain') || '';

  if (!listingId || !rawDomain) {
    return NextResponse.json(
      { error: 'listingId and domain are required' },
      { status: 400 }
    );
  }

  const domain = normalizeDomain(rawDomain);
  const txtRecord = generateDnsTxtToken(listingId, domain);

  return NextResponse.json({
    domain,
    host: '@',
    type: 'TXT',
    value: txtRecord,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid domain request' },
        { status: 400 }
      );
    }

    const { listingId, domain: rawDomain } = parsed.data;
    const domain = normalizeDomain(rawDomain);

    const listing = await getListingById(listingId);
    if (listing && listing.website) {
      const listingHost = normalizeDomain(listing.website);
      if (
        listingHost &&
        domain !== listingHost &&
        !listingHost.endsWith(`.${domain}`) &&
        !domain.endsWith(`.${listingHost}`)
      ) {
        return NextResponse.json(
          { error: `Domain (${domain}) must match the company website (${listingHost}).` },
          { status: 400 }
        );
      }
    }

    const expectedToken = generateDnsTxtToken(listingId, domain);
    const check = await verifyDnsTxtRecord(domain, expectedToken);

    if (!check.verified) {
      return NextResponse.json(
        { verified: false, error: check.error || 'DNS TXT verification failed' },
        { status: 400 }
      );
    }

    const dnsToken = createDnsVerificationToken(listingId, domain);
    return NextResponse.json({
      verified: true,
      dnsToken,
      domain,
      message: `DNS TXT record verified for ${domain}!`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'DNS verification failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
