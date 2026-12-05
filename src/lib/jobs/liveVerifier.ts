import { getAdminFirestore } from '@/lib/firebase/admin';
import { detectAtsFromUrl } from '@/lib/ats/detect';
import { classifyJobExplicitly } from './classify';
import {
  DiscoveredJob,
  detectClosedPostingSignals,
  extractJsonLdJobPostings,
  extractStructuredCareerLinks,
  fuzzyTitleMatch,
  normalizeJobTitle,
} from './parser';

export interface LiveJobSyncReport {
  ok: boolean;
  startedAt: string;
  finishedAt: string;
  companiesScanned: number;
  checkedJobs: number;
  verifiedOpen: number;
  closedJobs: number;
  newJobsAdded: number;
  expiredFounderJobs: number;
  activeJobsTotal: number;
  closedDetails: Array<{ id: string; company: string; title: string; reason: string }>;
  addedDetails: Array<{ company: string; title: string; source: string }>;
}

const USER_AGENT = 'VizagStartupMap-JobVerifier/2.0 (+https://vizag-startup-map.vercel.app)';

async function safeFetchPage(url: string, timeoutMs = 5500): Promise<{ status: number; html: string; finalUrl: string }> {
  try {
    const target = url.startsWith('http') ? url : `https://${url}`;
    const res = await fetch(target, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
      },
      redirect: 'follow',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });

    const contentType = res.headers.get('content-type') || '';
    const html =
      res.status >= 200 && res.status < 500 && (contentType.includes('html') || contentType.includes('json') || contentType.includes('text'))
        ? await res.text()
        : '';

    return { status: res.status, html, finalUrl: res.url || target };
  } catch {
    return { status: 0, html: '', finalUrl: url };
  }
}

async function fetchAtsBoardJobs(provider: string, slug: string): Promise<DiscoveredJob[]> {
  try {
    if (provider === 'greenhouse') {
      const res = await fetch(
        `https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=false`,
        { headers: { 'User-Agent': USER_AGENT }, cache: 'no-store', signal: AbortSignal.timeout(5500) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.jobs || []).map((j: any) => ({
        title: j.title || 'Untitled Role',
        applyUrl: j.absolute_url || `https://boards.greenhouse.io/${slug}/jobs/${j.id}`,
        locationText: j.location?.name || 'Visakhapatnam, Andhra Pradesh',
        department: j.departments?.[0]?.name || null,
        employmentType: null,
        source: 'ats' as const,
        externalId: String(j.id),
        postedAt: j.updated_at || null,
      }));
    }

    if (provider === 'lever') {
      const res = await fetch(
        `https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`,
        { headers: { 'User-Agent': USER_AGENT }, cache: 'no-store', signal: AbortSignal.timeout(5500) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (Array.isArray(data) ? data : []).map((j: any) => ({
        title: j.text || 'Untitled Role',
        applyUrl: j.hostedUrl || `https://jobs.lever.co/${slug}/${j.id}`,
        locationText: j.categories?.location || 'Visakhapatnam, Andhra Pradesh',
        department: j.categories?.department || null,
        employmentType: j.categories?.commitment || null,
        source: 'ats' as const,
        externalId: String(j.id),
        postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
      }));
    }

    if (provider === 'ashby') {
      const res = await fetch(
        `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`,
        { headers: { 'User-Agent': USER_AGENT }, cache: 'no-store', signal: AbortSignal.timeout(5500) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.jobs || []).map((j: any) => ({
        title: j.title || 'Untitled Role',
        applyUrl: j.jobUrl || `https://jobs.ashbyhq.com/${slug}/${j.id}`,
        locationText: j.location || 'Visakhapatnam, Andhra Pradesh',
        department: j.department || null,
        employmentType: null,
        source: 'ats' as const,
        externalId: String(j.id),
        postedAt: j.publishedAt || null,
      }));
    }

    if (provider === 'workable') {
      const res = await fetch(
        `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(slug)}`,
        { headers: { 'User-Agent': USER_AGENT }, cache: 'no-store', signal: AbortSignal.timeout(5500) }
      );
      if (!res.ok) return [];
      const data = await res.json();
      return (data.jobs || []).map((j: any) => ({
        title: j.title || 'Untitled Role',
        applyUrl: j.url || `https://apply.workable.com/${slug}/j/${j.shortcode}/`,
        locationText: [j.city, j.state, j.country].filter(Boolean).join(', ') || 'Visakhapatnam, Andhra Pradesh',
        department: j.department || null,
        employmentType: j.employment_type || null,
        source: 'ats' as const,
        externalId: String(j.shortcode || j.id),
        postedAt: j.published_on || null,
      }));
    }
  } catch {
    return [];
  }

  return [];
}

/**
 * Discover live open jobs for a company from ATS boards and/or its careers page.
 */
async function discoverCompanyJobs(listing: any, board?: any): Promise<{
  discovered: DiscoveredJob[];
  pageStatus: number;
  pageClosedSignal: { closed: boolean; reason?: string };
}> {
  const provider = board?.provider || listing.ats_provider || detectAtsFromUrl(listing.careers_url).provider;
  const slug = board?.board_slug || listing.ats_board_slug || detectAtsFromUrl(listing.careers_url).boardSlug;

  if (provider && slug) {
    const atsJobs = await fetchAtsBoardJobs(provider, slug);
    if (atsJobs.length > 0) {
      return {
        discovered: atsJobs,
        pageStatus: 200,
        pageClosedSignal: { closed: false },
      };
    }
  }

  const careersUrl = listing.careers_url;
  if (!careersUrl) {
    return { discovered: [], pageStatus: 0, pageClosedSignal: { closed: false } };
  }

  const { status, html, finalUrl } = await safeFetchPage(careersUrl);
  if (!html && status === 0) {
    return { discovered: [], pageStatus: 0, pageClosedSignal: { closed: false } };
  }

  const pageClosedSignal = detectClosedPostingSignals(html, status);
  const jsonLdJobs = extractJsonLdJobPostings(html, finalUrl);
  const linkJobs = extractStructuredCareerLinks(html, finalUrl);

  // Merge JSON-LD + structured links, deduplicating by normalized title
  const merged: DiscoveredJob[] = [];
  const seenTitles = new Set<string>();
  for (const job of [...jsonLdJobs, ...linkJobs]) {
    const key = normalizeJobTitle(job.title);
    if (!key || seenTitles.has(key)) continue;
    seenTitles.add(key);
    merged.push(job);
  }

  return {
    discovered: merged.slice(0, 25),
    pageStatus: status,
    pageClosedSignal,
  };
}

/**
 * Run a full live job verification & auto-discovery pass across Firestore.
 */
export async function runLiveJobSync(): Promise<LiveJobSyncReport> {
  const startedAt = new Date().toISOString();
  const db = getAdminFirestore();

  if (!db) {
    throw new Error('Firebase Admin Firestore is not configured.');
  }

  const [listingsSnap, jobsSnap, boardsSnap] = await Promise.all([
    db.collection('listings').where('status', '==', 'approved').get(),
    db.collection('jobs').get(),
    db.collection('ats_boards').get(),
  ]);

  const approvedMap = new Map<string, any>();
  listingsSnap.docs.forEach((doc) => {
    approvedMap.set(doc.id, { id: doc.id, ...doc.data() });
  });

  const boardsByListing = new Map<string, any>();
  boardsSnap.docs.forEach((doc) => {
    const data = doc.data();
    if (data.listing_id) boardsByListing.set(data.listing_id, { id: doc.id, ref: doc.ref, ...data });
  });

  const jobsByListing = new Map<string, Array<{ id: string; ref: FirebaseFirestore.DocumentReference; data: any }>>();
  jobsSnap.docs.forEach((doc) => {
    const data = doc.data();
    const list = jobsByListing.get(data.listing_id) || [];
    list.push({ id: doc.id, ref: doc.ref, data });
    jobsByListing.set(data.listing_id, list);
  });

  const nowIso = new Date().toISOString();
  const nowDate = new Date();

  let checkedJobs = 0;
  let verifiedOpen = 0;
  let closedJobs = 0;
  let newJobsAdded = 0;
  let expiredFounderJobs = 0;
  let companiesScanned = 0;
  const closedDetails: LiveJobSyncReport['closedDetails'] = [];
  const addedDetails: LiveJobSyncReport['addedDetails'] = [];

  // Process companies that either have active jobs, a careers_url, or an ATS board
  const targetListingIds = Array.from(approvedMap.keys()).filter((id) => {
    const listing = approvedMap.get(id);
    const hasActive = (jobsByListing.get(id) || []).some((j) => j.data.is_active);
    return Boolean(hasActive || listing.careers_url || boardsByListing.has(id) || listing.ats_provider);
  });

  const BATCH_SIZE = 6;
  for (let i = 0; i < targetListingIds.length; i += BATCH_SIZE) {
    const batch = targetListingIds.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (listingId) => {
        const listing = approvedMap.get(listingId);
        const board = boardsByListing.get(listingId);
        const companyJobs = jobsByListing.get(listingId) || [];
        companiesScanned++;

        // 1. Discover live jobs on company's ATS / careers page
        const { discovered, pageStatus, pageClosedSignal } = await discoverCompanyJobs(listing, board);
        const discoveredTitles = discovered.map((d) => d.title);

        // 2. Verify existing active jobs for this company
        for (const jobEntry of companyJobs) {
          const job = jobEntry.data;
          if (!job.is_active) continue;
          checkedJobs++;

          // 2a. Founder job 60-day expiration check
          if (job.source === 'founder' && job.expires_at && new Date(job.expires_at) < nowDate) {
            await jobEntry.ref.update({
              is_active: false,
              closure_reason: 'expired_60d',
              last_verified_at: nowIso,
              updated_at: nowIso,
            });
            expiredFounderJobs++;
            closedJobs++;
            closedDetails.push({
              id: jobEntry.id,
              company: listing.name,
              title: job.title,
              reason: 'Founder posting expired (>60 days)',
            });
            continue;
          }

          // 2b. Direct apply_url check when it points to a dedicated role URL (not identical to generic careers_url)
          let closedReason: string | null = null;
          let confirmedOpen = false;

          if (job.apply_url && job.apply_url !== listing.careers_url) {
            const { status: applyStatus, html: applyHtml } = await safeFetchPage(job.apply_url, 4500);
            const sig = detectClosedPostingSignals(applyHtml, applyStatus);
            if (sig.closed) {
              closedReason = sig.reason || 'Role URL returned closed/404';
            } else if (applyStatus >= 200 && applyStatus < 400) {
              confirmedOpen = true;
            }
          }

          // 2c. Cross-check against live discovered titles from ATS / careers page
          if (!closedReason && discovered.length > 0) {
            const matched = fuzzyTitleMatch(job.title, discoveredTitles);
            if (matched) {
              confirmedOpen = true;
            } else if (job.source === 'ats' || job.source === 'jsonld') {
              // Missing from structured ATS/JSON-LD feed
              const nextMissing = (job.missing_checks || 0) + 1;
              if (nextMissing >= 2) {
                closedReason = 'Removed from company ATS / careers feed (2 consecutive checks)';
              } else {
                await jobEntry.ref.update({
                  missing_checks: nextMissing,
                  last_verified_at: nowIso,
                  updated_at: nowIso,
                });
                continue;
              }
            }
          } else if (!closedReason && pageClosedSignal.closed && listing.careers_url) {
            closedReason = pageClosedSignal.reason || 'Company careers page reports no open roles';
          }

          if (closedReason) {
            await jobEntry.ref.update({
              is_active: false,
              missing_checks: (job.missing_checks || 0) + 1,
              closure_reason: closedReason,
              last_verified_at: nowIso,
              updated_at: nowIso,
            });
            closedJobs++;
            closedDetails.push({
              id: jobEntry.id,
              company: listing.name,
              title: job.title,
              reason: closedReason,
            });
          } else if (confirmedOpen || (pageStatus >= 200 && pageStatus < 400 && !pageClosedSignal.closed)) {
            await jobEntry.ref.update({
              missing_checks: 0,
              last_seen_at: nowIso,
              last_verified_at: nowIso,
              updated_at: nowIso,
            });
            verifiedOpen++;
          }
        }

        // 3. Auto-discover & add genuinely new jobs not yet tracked for this company
        const existingNormTitles = new Set(
          companyJobs.map((j) => normalizeJobTitle(j.data.title || '')).filter(Boolean)
        );
        const existingExtIds = new Set(
          companyJobs.map((j) => (j.data.external_id ? String(j.data.external_id) : '')).filter(Boolean)
        );

        for (const candidate of discovered) {
          const normTitle = normalizeJobTitle(candidate.title);
          if (!normTitle || existingNormTitles.has(normTitle)) continue;
          if (candidate.externalId && existingExtIds.has(candidate.externalId)) continue;

          // Double-check it's not just a fuzzy duplicate of an existing active job
          const activeTitles = companyJobs.filter((j) => j.data.is_active).map((j) => j.data.title);
          if (fuzzyTitleMatch(candidate.title, activeTitles)) continue;

          const classified = classifyJobExplicitly({
            title: candidate.title,
            locationText: candidate.locationText,
            rawEmploymentType: candidate.employmentType,
          });

          await db.collection('jobs').add({
            listing_id: listingId,
            title: candidate.title,
            location_text: candidate.locationText,
            location: candidate.locationText,
            department: candidate.department,
            employment_type: classified.employment_type,
            experience_level: classified.experience_level,
            work_mode: classified.work_mode,
            classification_reason: classified.classification_reason,
            apply_url: candidate.applyUrl,
            source: candidate.source,
            external_id: candidate.externalId,
            missing_checks: 0,
            posted_at: candidate.postedAt || nowIso,
            first_seen_at: nowIso,
            last_seen_at: nowIso,
            last_verified_at: nowIso,
            is_active: true,
            created_at: nowIso,
            updated_at: nowIso,
          });

          existingNormTitles.add(normTitle);
          newJobsAdded++;
          addedDetails.push({
            company: listing.name,
            title: candidate.title,
            source: candidate.source,
          });
        }
      })
    );
  }

  // 4. Recompute stats/public so directory & map pills reflect exact live counts
  const [freshListingsSnap, freshActiveJobsSnap] = await Promise.all([
    db.collection('listings').where('status', '==', 'approved').get(),
    db.collection('jobs').where('is_active', '==', true).get(),
  ]);

  const approvedListings = freshListingsSnap.docs.map((d) => d.data());
  const activeJobs = freshActiveJobsSnap.docs.map((d) => d.data());
  const hiringCompanies = new Set(activeJobs.map((j) => j.listing_id));

  await db.collection('stats').doc('public').set({
    total_startups: approvedListings.filter((l) => l.type === 'startup').length,
    total_investors: approvedListings.filter((l) => l.type === 'investor').length,
    total_incubators: approvedListings.filter((l) => l.type === 'incubator').length,
    total_campuses: approvedListings.filter((l) => l.type === 'campus').length,
    total_coworking: approvedListings.filter((l) => l.type === 'coworking').length,
    companies_hiring: hiringCompanies.size,
    open_roles: activeJobs.length,
    jobs_posted_last_7_days: activeJobs.filter((j) => {
      const p = j.posted_at || j.first_seen_at || j.created_at;
      return p && Date.now() - new Date(p).getTime() <= 7 * 86400000;
    }).length,
    new_listings_last_30_days: approvedListings.filter((l) => {
      return l.created_at && Date.now() - new Date(l.created_at).getTime() <= 30 * 86400000;
    }).length,
    last_updated_at: nowIso,
  });

  const finishedAt = new Date().toISOString();

  await db.collection('sync_logs').add({
    job_name: 'live_job_verifier',
    started_at: startedAt,
    finished_at: finishedAt,
    ok: true,
    details: {
      companiesScanned,
      checkedJobs,
      verifiedOpen,
      closedJobs,
      newJobsAdded,
      expiredFounderJobs,
      activeJobsTotal: activeJobs.length,
    },
  });

  return {
    ok: true,
    startedAt,
    finishedAt,
    companiesScanned,
    checkedJobs,
    verifiedOpen,
    closedJobs,
    newJobsAdded,
    expiredFounderJobs,
    activeJobsTotal: activeJobs.length,
    closedDetails,
    addedDetails,
  };
}
