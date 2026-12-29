export interface WebsiteIntel {
  tagline?: string | null;
  overview?: string | null;
  cover_image_url?: string | null;
  logo_url?: string | null;
  highlights?: string[];
  social_links?: {
    linkedin?: string;
    twitter?: string;
    github?: string;
    youtube?: string;
  };
  public_email?: string | null;
  fetched_at: string;
}

const intelCache = new Map<string, { data: WebsiteIntel | null; expiresAt: number }>();

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolveUrl(raw: string | undefined | null, baseUrl: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  try {
    return new URL(trimmed, baseUrl).toString();
  } catch {
    return null;
  }
}

function extractMeta(html: string, attrName: string, attrVal: string): string | null {
  const escaped = attrVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re1 = new RegExp(
    `<meta[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const re2 = new RegExp(
    `<meta[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${escaped}["'][^>]*>`,
    'i'
  );
  const m = html.match(re1) || html.match(re2);
  return m?.[1] ? decodeHtmlEntities(m[1]) : null;
}

export function extractWebsiteIntelFromHtml(html: string, baseUrl: string): WebsiteIntel {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const rawTitle = titleMatch?.[1] ? decodeHtmlEntities(titleMatch[1]) : null;
  const ogTitle = extractMeta(html, 'property', 'og:title');
  const tagline = (ogTitle || rawTitle || null)?.slice(0, 140) || null;

  const ogDesc = extractMeta(html, 'property', 'og:description');
  const metaDesc = extractMeta(html, 'name', 'description');
  const twitterDesc = extractMeta(html, 'name', 'twitter:description');
  const overview = (ogDesc || metaDesc || twitterDesc || null)?.slice(0, 420) || null;

  const ogImage = resolveUrl(
    extractMeta(html, 'property', 'og:image') || extractMeta(html, 'name', 'twitter:image'),
    baseUrl
  );

  const iconMatch =
    html.match(/<link[^>]*rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*href=["']([^"']+)["'][^>]*>/i) ||
    html.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["'](?:apple-touch-icon|icon|shortcut icon)["'][^>]*>/i);
  const logoUrl = resolveUrl(iconMatch?.[1], baseUrl);

  // Extract social links
  const social_links: WebsiteIntel['social_links'] = {};
  const linkedinMatch = html.match(/https?:\/\/(?:www\.)?linkedin\.com\/company\/[a-zA-Z0-9\-_%]+/i);
  if (linkedinMatch) social_links.linkedin = linkedinMatch[0];
  const twitterMatch = html.match(/https?:\/\/(?:www\.)?(?:twitter|x)\.com\/(?!share|intent)[a-zA-Z0-9_]{2,30}/i);
  if (twitterMatch) social_links.twitter = twitterMatch[0];
  const githubMatch = html.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9\-_]+/i);
  if (githubMatch) social_links.github = githubMatch[0];
  const youtubeMatch = html.match(/https?:\/\/(?:www\.)?youtube\.com\/(?:@|channel\/|c\/)[a-zA-Z0-9\-_]+/i);
  if (youtubeMatch) social_links.youtube = youtubeMatch[0];

  // Extract highlights from meta keywords or clean headings
  const highlightsSet = new Set<string>();
  const metaKeywords = extractMeta(html, 'name', 'keywords');
  if (metaKeywords) {
    for (const kw of metaKeywords.split(',')) {
      const clean = kw.trim();
      if (clean.length >= 3 && clean.length <= 38 && !/home|welcome|index/i.test(clean)) {
        highlightsSet.add(clean);
      }
      if (highlightsSet.size >= 6) break;
    }
  }

  // Also check public contact email on homepage
  const emailMatch = html.match(/\b(?:info|hello|contact|support|sales|careers)@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/i);

  return {
    tagline,
    overview,
    cover_image_url: ogImage,
    logo_url: logoUrl,
    highlights: Array.from(highlightsSet).slice(0, 6),
    social_links,
    public_email: emailMatch ? emailMatch[0].toLowerCase() : null,
    fetched_at: new Date().toISOString(),
  };
}

export async function fetchWebsiteIntel(websiteUrl?: string | null): Promise<WebsiteIntel | null> {
  if (!websiteUrl) return null;
  const target = websiteUrl.startsWith('http') ? websiteUrl.trim() : `https://${websiteUrl.trim()}`;

  // Skip third-party directory links
  if (target.includes('zaubacorp.com') || target.includes('tracxn.com') || target.includes('linkedin.com')) {
    return null;
  }

  const cached = intelCache.get(target);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.data;
  }

  try {
    const res = await fetch(target, {
      headers: {
        'User-Agent': process.env.USER_AGENT || 'Mozilla/5.0 (compatible; VizagStartupMapBot/1.0)',
        Accept: 'text/html,application/xhtml+xml',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(2500),
    });

    if (!res.ok) {
      intelCache.set(target, { data: null, expiresAt: Date.now() + 15 * 60 * 1000 });
      return null;
    }

    const html = await res.text();
    const intel = extractWebsiteIntelFromHtml(html, target);
    intelCache.set(target, { data: intel, expiresAt: Date.now() + 60 * 60 * 1000 });
    return intel;
  } catch {
    intelCache.set(target, { data: null, expiresAt: Date.now() + 10 * 60 * 1000 });
    return null;
  }
}
