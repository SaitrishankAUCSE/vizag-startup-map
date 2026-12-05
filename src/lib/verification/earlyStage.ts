/**
 * Early-stage (Path B) Fraud Flags, 30-day Probation Rules, and 90-day Re-check Helpers
 */

const FREE_AND_DISPOSABLE_DOMAINS = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'aol.com',
  'zoho.com',
  'yandex.com',
  'mailinator.com',
  'guerrillamail.com',
  'tempmail.com',
  '10minutemail.com',
  'yopmail.com',
]);

const PARKED_SIGNALS = [
  'domain is for sale',
  'buy this domain',
  'parked free',
  'godaddy',
  'sedo',
  'coming soon',
  'under construction',
  'lorem ipsum',
];

export function extractDomain(raw: string): string {
  if (!raw) return '';
  try {
    const formatted = raw.startsWith('http') ? raw : `https://${raw}`;
    return new URL(formatted).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return raw.toLowerCase().replace(/^www\./, '').trim();
  }
}

export function extractEmailDomain(email: string): string {
  const parts = (email || '').trim().toLowerCase().split('@');
  return parts.length === 2 ? parts[1] : '';
}

export function isFreeEmailDomain(email: string): boolean {
  const domain = extractEmailDomain(email);
  return !domain || FREE_AND_DISPOSABLE_DOMAINS.has(domain);
}

export interface FraudFlagInput {
  founderEmail: string;
  websiteUrl: string;
  activityProofUrl: string;
  websiteHttpStatus: number;
  websiteText?: string;
  existingDomains: string[];
  existingFounderEmails: string[];
  existingActivityUrls: string[];
  existingEarlyStageByFounderCount: number;
  submissionsFromIpToday?: number;
}

/**
 * Evaluate automatic fraud flags for Early-stage (Path B) submissions.
 * Never auto-rejects: returns plain-language flags for the admin review card.
 */
export function evaluateEarlyStageFraudFlags(input: FraudFlagInput): string[] {
  const flags: string[] = [];

  const emailDomain = extractEmailDomain(input.founderEmail);
  const webDomain = extractDomain(input.websiteUrl);
  const normEmail = (input.founderEmail || '').trim().toLowerCase();
  const normActivity = (input.activityProofUrl || '').trim().toLowerCase().replace(/\/+$/, '');

  if (isFreeEmailDomain(input.founderEmail)) {
    flags.push(`Free or disposable email domain used (${emailDomain || 'missing'}).`);
  }

  if (emailDomain && webDomain && emailDomain !== webDomain && !emailDomain.endsWith(`.${webDomain}`)) {
    flags.push(`Sign-in email domain (@${emailDomain}) does not match website domain (${webDomain}).`);
  }

  if (webDomain && input.existingDomains.some((d) => extractDomain(d) === webDomain)) {
    flags.push(`Website domain (${webDomain}) is already used by another listing.`);
  }

  if (normEmail && input.existingFounderEmails.some((e) => e.trim().toLowerCase() === normEmail)) {
    flags.push(`Founder email (${normEmail}) is already linked to another listing.`);
  }

  if (
    normActivity &&
    input.existingActivityUrls.some((u) => u.trim().toLowerCase().replace(/\/+$/, '') === normActivity)
  ) {
    flags.push('Activity proof URL is already used by another listing.');
  }

  if (input.websiteHttpStatus === 0 || input.websiteHttpStatus >= 400) {
    flags.push(`Website domain did not resolve cleanly (HTTP ${input.websiteHttpStatus || 'unreachable'}).`);
  } else if (input.websiteText !== undefined) {
    const trimmed = input.websiteText.replace(/\s+/g, ' ').trim();
    const wordCount = trimmed ? trimmed.split(' ').length : 0;
    const lower = trimmed.toLowerCase();
    if (wordCount < 30) {
      flags.push(`Website has very little text content (${wordCount} words).`);
    }
    if (PARKED_SIGNALS.some((sig) => lower.includes(sig))) {
      flags.push('Website contains parked-domain or placeholder template text.');
    }
  }

  if (input.existingEarlyStageByFounderCount >= 1) {
    flags.push('This founder account already has an Early-stage startup submission.');
  }

  if ((input.submissionsFromIpToday || 0) >= 3) {
    flags.push(`High submission velocity from the same IP today (${input.submissionsFromIpToday} submissions).`);
  }

  return flags;
}

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export function isProbationActive(
  listing: {
    listing_tier?: string;
    probation_ended?: boolean;
    probation_until?: string | null;
    verified_at?: string | null;
    created_at?: string;
  },
  nowMs: number = Date.now()
): boolean {
  if (listing.listing_tier !== 'early_stage') return false;
  if (listing.probation_ended === true) return false;

  if (listing.probation_until) {
    const until = new Date(listing.probation_until).getTime();
    if (!isNaN(until)) return nowMs < until;
  }

  const baseStr = listing.verified_at || listing.created_at;
  if (!baseStr) return true;
  const baseMs = new Date(baseStr).getTime();
  if (isNaN(baseMs)) return true;
  return nowMs - baseMs < THIRTY_DAYS_MS;
}

export function shouldEndProbation(
  listing: {
    listing_tier?: string;
    probation_ended?: boolean;
    probation_until?: string | null;
    verified_at?: string | null;
    created_at?: string;
    consecutive_website_failures?: number;
  },
  openReportsCount: number,
  nowMs: number = Date.now()
): boolean {
  if (listing.listing_tier !== 'early_stage' || listing.probation_ended) return false;
  if (isProbationActive(listing, nowMs)) return false;
  return openReportsCount === 0 && (listing.consecutive_website_failures || 0) === 0;
}

export function canPostJobDuringProbation(
  listing: {
    listing_tier?: string;
    probation_ended?: boolean;
    probation_until?: string | null;
    verified_at?: string | null;
    created_at?: string;
  },
  activeJobsCount: number,
  nowMs: number = Date.now()
): { allowed: boolean; reason?: string } {
  if (isProbationActive(listing, nowMs) && activeJobsCount >= 3) {
    return {
      allowed: false,
      reason: 'Early-stage startups in 30-day probation can have at most 3 active jobs.',
    };
  }
  return { allowed: true };
}

export function needsNinetyDayRecheck(
  listing: { last_recheck_at?: string | null; verified_at?: string | null },
  nowMs: number = Date.now()
): boolean {
  const last = listing.last_recheck_at || listing.verified_at;
  if (!last) return true;
  const lastMs = new Date(last).getTime();
  if (isNaN(lastMs)) return true;
  return nowMs - lastMs >= NINETY_DAYS_MS;
}
