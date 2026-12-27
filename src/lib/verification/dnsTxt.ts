import crypto from 'node:crypto';
import { resolveTxt } from 'node:dns/promises';

const DNS_SECRET =
  process.env.VERIFICATION_SECRET ||
  'vizag-startup-map-secure-verification-secret-key-2026';

export function normalizeDomain(raw: string): string {
  const trimmed = (raw || '').trim().toLowerCase();
  if (!trimmed) return '';
  try {
    const withProto = trimmed.startsWith('http') ? trimmed : `https://${trimmed}`;
    return new URL(withProto).hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return trimmed.replace(/^www\./i, '').split('/')[0].split(':')[0];
  }
}

export function generateDnsTxtToken(listingId: string, domain: string): string {
  const cleanDomain = normalizeDomain(domain);
  const sig = crypto
    .createHmac('sha256', DNS_SECRET)
    .update(`dns-txt:${listingId}:${cleanDomain}`)
    .digest('hex')
    .slice(0, 16);
  return `vizag-verify=${sig}`;
}

export function createDnsVerificationToken(listingId: string, domain: string): string {
  const cleanDomain = normalizeDomain(domain);
  const expiresAt = Date.now() + 30 * 60 * 1000;
  const payload = `${listingId}|${cleanDomain}|${expiresAt}`;
  const sig = crypto
    .createHmac('sha256', DNS_SECRET)
    .update(`dns-verified:${payload}`)
    .digest('hex');
  return Buffer.from(`${payload}|${sig}`).toString('base64url');
}

export function isDnsVerificationTokenValid(
  listingId: string,
  domain: string,
  token: string
): boolean {
  try {
    const cleanDomain = normalizeDomain(domain);
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split('|');
    if (parts.length !== 4) return false;
    const [tListingId, tDomain, tExpStr, tSig] = parts;
    if (tListingId !== listingId || tDomain !== cleanDomain) return false;
    if (Date.now() > Number(tExpStr)) return false;

    const expectedSig = crypto
      .createHmac('sha256', DNS_SECRET)
      .update(`dns-verified:${tListingId}|${tDomain}|${tExpStr}`)
      .digest('hex');
    return crypto.timingSafeEqual(Buffer.from(tSig), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

export async function verifyDnsTxtRecord(
  domain: string,
  expectedToken: string
): Promise<{ verified: boolean; error?: string }> {
  const cleanDomain = normalizeDomain(domain);
  if (!cleanDomain || !cleanDomain.includes('.')) {
    return { verified: false, error: 'Please enter a valid domain name (e.g. company.com).' };
  }

  try {
    const records = await resolveTxt(cleanDomain);
    const flattened = records.map((chunks) => chunks.join('').trim());
    const matched = flattened.some(
      (txt) => txt === expectedToken || txt.includes(expectedToken)
    );
    if (!matched) {
      return {
        verified: false,
        error: `TXT record "${expectedToken}" was not found on ${cleanDomain}. DNS changes can take a few minutes to propagate.`,
      };
    }
    return { verified: true };
  } catch {
    return {
      verified: false,
      error: `Could not resolve TXT records for ${cleanDomain}. Make sure the domain exists and the TXT record is published.`,
    };
  }
}
