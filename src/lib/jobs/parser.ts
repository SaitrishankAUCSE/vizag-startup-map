/**
 * Pure Job Posting Parser & Closure Signal Detection
 * Used by both liveVerifier.ts (Vercel Cron / Admin Sync) and unit tests.
 */

export interface DiscoveredJob {
  title: string;
  applyUrl: string;
  locationText: string;
  department: string | null;
  employmentType: string | null;
  source: 'ats' | 'jsonld' | 'careers_page';
  externalId: string | null;
  postedAt: string | null;
}

const CLOSED_PHRASES = [
  'this position has been filled',
  'position has been filled',
  'no longer accepting applications',
  'applications are closed',
  'this job has expired',
  'job has expired',
  'job is no longer available',
  'role has been closed',
  'no open positions',
  'currently no openings',
  'no current openings',
  'not hiring at the moment',
  '0 open roles',
  '0 open positions',
  'sorry, this job is closed',
];

const ROLE_KEYWORDS = [
  'engineer',
  'developer',
  'architect',
  'manager',
  'designer',
  'analyst',
  'intern',
  'lead',
  'specialist',
  'associate',
  'executive',
  'scientist',
  'devops',
  'qa',
  'tester',
  'product',
  'sales',
  'marketing',
  'operations',
  'firmware',
  'embedded',
  'rpa',
  'full stack',
  'fullstack',
  'frontend',
  'backend',
  'android',
  'ios',
  'flutter',
  'react',
  'node',
  'python',
  'java',
  'cloud',
  'data',
  'ai',
  'ml',
  'hr',
  'recruiter',
  'consultant',
  'support',
  'coordinator',
];

const NAV_BOILERPLATE = new Set([
  'home',
  'about',
  'about us',
  'contact',
  'contact us',
  'privacy',
  'privacy policy',
  'terms',
  'terms of service',
  'login',
  'sign in',
  'sign up',
  'register',
  'careers',
  'jobs',
  'read more',
  'learn more',
  'apply',
  'apply now',
  'view all',
  'see all',
  'back',
  'menu',
]);

/**
 * Strip HTML tags to clean lowercase plain text.
 */
function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Detect whether a fetched job page or careers page indicates the role is closed or dead.
 */
export function detectClosedPostingSignals(
  html: string,
  httpStatus: number
): { closed: boolean; reason?: string } {
  if (httpStatus === 404 || httpStatus === 410) {
    return { closed: true, reason: `HTTP ${httpStatus} (page removed)` };
  }
  if (httpStatus === 0) {
    return { closed: false };
  }

  const text = stripHtmlToText(html);
  for (const phrase of CLOSED_PHRASES) {
    if (text.includes(phrase)) {
      return { closed: true, reason: `Matched closure signal: "${phrase}"` };
    }
  }

  return { closed: false };
}

/**
 * Resolve a relative or absolute URL safely against a base URL.
 */
function resolveUrl(href: string, baseUrl: string): string | null {
  try {
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) {
      return null;
    }
    const resolved = new URL(href, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return null;
    }
    return resolved.toString();
  } catch {
    return null;
  }
}

/**
 * Extract schema.org/JobPosting entries from <script type="application/ld+json"> blocks.
 */
export function extractJsonLdJobPostings(html: string, baseUrl: string): DiscoveredJob[] {
  const results: DiscoveredJob[] = [];
  const seen = new Set<string>();
  const scriptRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    const rawJson = match[1]?.trim();
    if (!rawJson) continue;

    try {
      const parsed = JSON.parse(rawJson);
      const nodes: any[] = [];

      const collect = (item: any) => {
        if (!item || typeof item !== 'object') return;
        if (Array.isArray(item)) {
          item.forEach(collect);
        } else if (Array.isArray(item['@graph'])) {
          item['@graph'].forEach(collect);
        } else {
          nodes.push(item);
        }
      };
      collect(parsed);

      for (const node of nodes) {
        const type = node['@type'];
        const isJob =
          type === 'JobPosting' ||
          (Array.isArray(type) && type.includes('JobPosting'));
        if (!isJob || !node.title) continue;

        // Skip expired JobPostings
        if (node.validThrough) {
          const validDate = new Date(node.validThrough).getTime();
          if (!isNaN(validDate) && validDate < Date.now()) {
            continue;
          }
        }

        const title = String(node.title).trim();
        const applyUrl = resolveUrl(String(node.url || ''), baseUrl) || baseUrl;
        const key = `${title.toLowerCase()}::${applyUrl}`;
        if (seen.has(key)) continue;
        seen.add(key);

        let locationText = 'Visakhapatnam, Andhra Pradesh';
        const loc = Array.isArray(node.jobLocation) ? node.jobLocation[0] : node.jobLocation;
        const addr = loc?.address;
        if (addr) {
          const parts = [addr.addressLocality, addr.addressRegion, addr.addressCountry].filter(Boolean);
          if (parts.length > 0) locationText = parts.join(', ');
        } else if (node.jobLocationType === 'TELECOMMUTE') {
          locationText = 'Remote (Vizag / India)';
        }

        const empType = Array.isArray(node.employmentType)
          ? node.employmentType[0]
          : node.employmentType || null;

        results.push({
          title,
          applyUrl,
          locationText,
          department: node.occupationalCategory ? String(node.occupationalCategory) : null,
          employmentType: empType ? String(empType) : null,
          source: 'jsonld',
          externalId: node.identifier?.value ? String(node.identifier.value) : null,
          postedAt: node.datePosted ? String(node.datePosted) : null,
        });
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return results;
}

/**
 * Extract structured job links from careers HTML pages (e.g. /jobs/..., /careers/..., ATS links).
 */
export function extractStructuredCareerLinks(html: string, baseUrl: string): DiscoveredJob[] {
  const results: DiscoveredJob[] = [];
  const seen = new Set<string>();
  const anchorRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;

  let match: RegExpExecArray | null;
  while ((match = anchorRegex.exec(html)) !== null) {
    const rawHref = match[1];
    const innerText = match[2]
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!innerText || innerText.length < 4 || innerText.length > 90) continue;

    const lowerText = innerText.toLowerCase();
    if (NAV_BOILERPLATE.has(lowerText)) continue;

    const resolved = resolveUrl(rawHref, baseUrl);
    if (!resolved) continue;

    const lowerHref = resolved.toLowerCase();
    const looksLikeJobUrl =
      /\/(job|jobs|career|careers|opening|openings|position|positions|apply|role|roles|vacancy|vacancies)\b/.test(
        lowerHref
      ) ||
      /(greenhouse\.io|lever\.co|ashbyhq\.com|workable\.com|zohorecruit|keka\.com|darwinbox|freshteam|bamboohr)/.test(
        lowerHref
      );

    const hasRoleKeyword = ROLE_KEYWORDS.some((kw) => {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`\\b${escaped}\\b`, 'i').test(lowerText);
    });

    if (looksLikeJobUrl && hasRoleKeyword) {
      const key = `${lowerText}::${resolved}`;
      if (seen.has(key)) continue;
      seen.add(key);

      results.push({
        title: innerText,
        applyUrl: resolved,
        locationText: 'Visakhapatnam, Andhra Pradesh',
        department: null,
        employmentType: null,
        source: 'careers_page',
        externalId: null,
        postedAt: null,
      });
    }
  }

  return results;
}

/**
 * Normalize a job title into lowercase alphanumeric tokens for fuzzy matching.
 */
export function normalizeJobTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fuzzy match an existing job title against a list of live candidate titles.
 */
export function fuzzyTitleMatch(existingTitle: string, candidateTitles: string[]): boolean {
  const normA = normalizeJobTitle(existingTitle);
  if (!normA) return false;

  const tokensA = new Set(normA.split(' ').filter((t) => t.length > 1));

  for (const cand of candidateTitles) {
    const normB = normalizeJobTitle(cand);
    if (!normB) continue;

    if (normA === normB || normA.includes(normB) || normB.includes(normA)) {
      return true;
    }

    const tokensB = new Set(normB.split(' ').filter((t) => t.length > 1));
    if (tokensA.size === 0 || tokensB.size === 0) continue;

    let overlap = 0;
    for (const t of tokensA) {
      if (tokensB.has(t)) overlap++;
    }

    const ratio = overlap / Math.min(tokensA.size, tokensB.size);
    if (ratio >= 0.6) {
      return true;
    }
  }

  return false;
}
