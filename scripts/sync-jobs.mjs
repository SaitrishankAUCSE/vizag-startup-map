#!/usr/bin/env node
/**
 * Scheduled ATS Job Synchronizer (Runs every 6 hours via GitHub Actions)
 *
 * Rules:
 *  1. Only syncs approved listings with valid ATS boards (Greenhouse, Lever, Ashby).
 *  2. Polite polling with delays between companies.
 *  3. Upsert by (listing_id, source, external_id).
 *  4. Missing in 2 consecutive syncs -> set is_active = false (never delete history).
 *  5. Board failures >= 5 -> flag board, hide after 3 days.
 *  6. Auto-expire founder-posted jobs older than 60 days.
 *  7. Updates stats/public document for instant caching.
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// ── 1. Initialize Firebase Admin ──
if (getApps().length === 0) {
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID.trim().replace(/^["']|["']$/g, ''),
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL.trim().replace(/^["']|["']$/g, ''),
        privateKey: process.env.FIREBASE_PRIVATE_KEY.trim().replace(/^["']|["']$/g, '').replace(/\\n/g, '\n'),
      }),
    });
  } else {
    console.error('❌ Missing Firebase Admin environment credentials.');
    process.exit(1);
  }
}

const db = getFirestore();

// ── 2. ATS Adapters ──
async function fetchGreenhouse(slug) {
  const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs?content=true`, {
    headers: { 'User-Agent': 'VizagStartupMapSync/1.0 (+https://vizagstartupmap.com)' },
  });
  if (!res.ok) throw new Error(`Greenhouse HTTP ${res.status}`);
  const data = await res.json();
  return (data.jobs || []).map((j) => ({
    externalId: String(j.id),
    title: j.title || 'Untitled Role',
    locationText: j.location?.name || 'Visakhapatnam, Andhra Pradesh',
    department: j.departments?.[0]?.name || null,
    applyUrl: j.absolute_url || `https://boards.greenhouse.io/${slug}/jobs/${j.id}`,
    postedAt: j.updated_at || null,
  }));
}

async function fetchLever(slug) {
  const res = await fetch(`https://api.lever.co/v0/postings/${encodeURIComponent(slug)}?mode=json`, {
    headers: { 'User-Agent': 'VizagStartupMapSync/1.0 (+https://vizagstartupmap.com)' },
  });
  if (!res.ok) throw new Error(`Lever HTTP ${res.status}`);
  const data = await res.json();
  return (data || []).map((j) => ({
    externalId: String(j.id),
    title: j.text || 'Untitled Role',
    locationText: j.categories?.location || 'Visakhapatnam, Andhra Pradesh',
    department: j.categories?.department || null,
    employmentType: j.categories?.commitment || null,
    applyUrl: j.hostedUrl || `https://jobs.lever.co/${slug}/${j.id}`,
    postedAt: j.createdAt ? new Date(j.createdAt).toISOString() : null,
  }));
}

async function fetchAshby(slug) {
  const res = await fetch(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`, {
    headers: { 'User-Agent': 'VizagStartupMapSync/1.0 (+https://vizagstartupmap.com)' },
  });
  if (!res.ok) throw new Error(`Ashby HTTP ${res.status}`);
  const data = await res.json();
  return (data.jobs || []).map((j) => ({
    externalId: String(j.id),
    title: j.title || 'Untitled Role',
    locationText: j.location || 'Visakhapatnam, Andhra Pradesh',
    department: j.department || null,
    applyUrl: j.jobUrl || `https://jobs.ashbyhq.com/${slug}/${j.id}`,
    postedAt: j.publishedAt || null,
  }));
}

async function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ── 3. Main Sync Loop ──
async function runSync() {
  const startTime = new Date().toISOString();
  console.log(`\n🚀 Starting ATS Job Sync at ${startTime}...`);

  // A. Fetch approved listings
  const listingsSnap = await db.collection('listings').where('status', '==', 'approved').get();
  const approvedMap = new Map();
  listingsSnap.docs.forEach((doc) => {
    approvedMap.set(doc.id, { id: doc.id, ...doc.data() });
  });
  console.log(`📋 Found ${approvedMap.size} approved listings.`);

  // B. Auto-expire founder-posted jobs older than 60 days
  const now = new Date();
  const founderJobsSnap = await db
    .collection('jobs')
    .where('source', '==', 'founder')
    .where('is_active', '==', true)
    .get();

  let expiredFounderJobs = 0;
  for (const doc of founderJobsSnap.docs) {
    const job = doc.data();
    if (job.expires_at && new Date(job.expires_at) < now) {
      await doc.ref.update({ is_active: false, updated_at: now.toISOString() });
      expiredFounderJobs++;
    }
  }
  if (expiredFounderJobs > 0) {
    console.log(`⏳ Expired ${expiredFounderJobs} founder jobs (>60 days).`);
  }

  // C. Fetch ATS boards
  const boardsSnap = await db.collection('ats_boards').get();
  console.log(`🏢 Found ${boardsSnap.docs.length} ATS boards configured.`);

  let totalUpserted = 0;
  let totalDeactivated = 0;

  for (const boardDoc of boardsSnap.docs) {
    const board = boardDoc.data();
    const listing = approvedMap.get(board.listing_id);

    if (!listing) {
      console.log(`⏩ Skipping board for non-approved listing: ${board.listing_id}`);
      continue;
    }

    console.log(`\n🔍 Polling ${board.provider} for "${listing.name}" (${board.board_slug})...`);
    await delay(1200); // Polite delay between requests

    try {
      let fetchedJobs = [];
      if (board.provider === 'greenhouse') {
        fetchedJobs = await fetchGreenhouse(board.board_slug);
      } else if (board.provider === 'lever') {
        fetchedJobs = await fetchLever(board.board_slug);
      } else if (board.provider === 'ashby') {
        fetchedJobs = await fetchAshby(board.board_slug);
      }

      console.log(`   Found ${fetchedJobs.length} active jobs.`);

      // Load existing active jobs for this listing + provider
      const existingJobsSnap = await db
        .collection('jobs')
        .where('listing_id', '==', listing.id)
        .where('source', '==', 'ats')
        .get();

      const existingJobsMap = new Map();
      existingJobsSnap.docs.forEach((d) => {
        const jd = d.data();
        if (jd.external_id) existingJobsMap.set(String(jd.external_id), { ref: d.ref, ...jd });
      });

      const seenExternalIds = new Set();

      for (const job of fetchedJobs) {
        seenExternalIds.add(job.externalId);
        const existing = existingJobsMap.get(job.externalId);

        if (existing) {
          // Update last seen
          await existing.ref.update({
            title: job.title,
            location_text: job.locationText,
            location: job.locationText,
            department: job.department,
            apply_url: job.applyUrl,
            is_active: true,
            missing_checks: 0,
            last_seen_at: now.toISOString(),
            updated_at: now.toISOString(),
          });
        } else {
          // Create new job (store only title, location, type, dates, apply_url - NEVER descriptions)
          await db.collection('jobs').add({
            listing_id: listing.id,
            title: job.title,
            location_text: job.locationText,
            location: job.locationText,
            department: job.department,
            employment_type: job.employmentType || null,
            apply_url: job.applyUrl,
            source: 'ats',
            external_id: job.externalId,
            missing_checks: 0,
            posted_at: job.postedAt || now.toISOString(),
            first_seen_at: now.toISOString(),
            last_seen_at: now.toISOString(),
            is_active: true,
            created_at: now.toISOString(),
            updated_at: now.toISOString(),
          });
          totalUpserted++;
        }
      }

      // Check for missing jobs in 2 consecutive syncs
      for (const [extId, existing] of existingJobsMap.entries()) {
        if (!seenExternalIds.has(extId) && existing.is_active) {
          const missingChecks = (existing.missing_checks || 0) + 1;
          if (missingChecks >= 2) {
            // Missing in 2 consecutive checks: deactivate
            await existing.ref.update({
              is_active: false,
              missing_checks: missingChecks,
              updated_at: now.toISOString(),
            });
            totalDeactivated++;
          } else {
            // First time missing, record check
            await existing.ref.update({
              missing_checks: missingChecks,
              updated_at: now.toISOString(),
            });
          }
        }
      }

      // Update listing careers_status based on active verified openings
      const activeJobsSnap = await db
        .collection('jobs')
        .where('listing_id', '==', listing.id)
        .where('is_active', '==', true)
        .get();

      const newCareersStatus = activeJobsSnap.docs.length > 0 ? 'verified_openings' : 'no_openings';
      await db.collection('listings').doc(listing.id).update({
        careers_status: newCareersStatus,
        updated_at: now.toISOString(),
      });

      // Update board status as healthy
      await boardDoc.ref.update({
        last_synced_at: now.toISOString(),
        last_status: 'ok',
        consecutive_failures: 0,
      });
    } catch (err) {
      console.error(`   ❌ Failed polling ${listing.name}: ${err.message}`);
      const failures = (board.consecutive_failures || 0) + 1;
      await boardDoc.ref.update({
        last_status: `error: ${err.message}`,
        consecutive_failures: failures,
      });

      // If failed 5 times in a row, hide jobs older than 3 days
      if (failures >= 5) {
        console.warn(`   ⚠️ Board failed 5 consecutive times. Checking 3-day stale threshold...`);
        const threeDaysAgo = new Date(Date.now() - 3 * 86400000).toISOString();
        const staleJobs = await db
          .collection('jobs')
          .where('listing_id', '==', listing.id)
          .where('source', '==', 'ats')
          .where('is_active', '==', true)
          .get();

        for (const sj of staleJobs.docs) {
          if (sj.data().last_seen_at < threeDaysAgo) {
            await sj.ref.update({ is_active: false, updated_at: now.toISOString() });
          }
        }
      }
    }
  }

  // C2. Manual job 30-day expiry + 3-day-before reminder, plus early-stage probation & 90-day re-check
  const sendSyncEmail = async (to, subject, text) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || !to) return false;
    const from = process.env.RESEND_FROM_EMAIL || 'Vizag Startup Map <noreply@vizagstartupmap.in>';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, subject, text }),
      });
      return res.ok;
    } catch {
      return false;
    }
  };

  const manualJobsSnap = await db
    .collection('jobs')
    .where('source', '==', 'founder')
    .where('is_active', '==', true)
    .get();

  const nowMs = Date.now();
  const THIRTY_DAYS_MS = 30 * 86400000;
  const TWENTY_SEVEN_DAYS_MS = 27 * 86400000;

  for (const mj of manualJobsSnap.docs) {
    const jData = mj.data();
    const refDate = new Date(jData.renewed_at || jData.posted_at || jData.created_at || nowMs).getTime();
    const ageMs = nowMs - refDate;
    if (ageMs >= THIRTY_DAYS_MS) {
      await mj.ref.update({ is_active: false, updated_at: new Date().toISOString() });
      expiredFounderJobs += 1;
    } else if (ageMs >= TWENTY_SEVEN_DAYS_MS && !jData.expiry_reminded_at && jData.listing_id) {
      const lSnap = await db.collection('listings').doc(jData.listing_id).get();
      const founderEmail = lSnap.exists ? lSnap.data()?.founder_email || lSnap.data()?.contact_email : null;
      if (founderEmail) {
        const sent = await sendSyncEmail(
          founderEmail,
          `Your job post "${jData.title}" expires in 3 days`,
          `Hello,\n\nYour manual job posting "${jData.title}" on Vizag Startup Map will expire in 3 days. Visit your Founder Dashboard to click Renew.\n\nVizag Startup Map`
        );
        if (sent) {
          await mj.ref.update({ expiry_reminded_at: new Date().toISOString() });
        }
      }
    }
  }

  // Early-stage probation auto-end & 90-day website/activity-link re-check
  const earlySnap = await db
    .collection('listings')
    .where('listing_tier', '==', 'early_stage')
    .where('is_published', '==', true)
    .get();

  const userAgent = process.env.USER_AGENT || 'VizagStartupMapBot/1.0';
  const ninetyDaysMs = 90 * 86400000;

  for (const doc of earlySnap.docs) {
    const l = doc.data();
    // Auto-end 30-day probation if 0 open reports and consecutive_website_failures === 0
    if (!l.probation_ended && l.probation_until && nowMs >= new Date(l.probation_until).getTime()) {
      const openReportsSnap = await db
        .collection('reports')
        .where('listing_id', '==', doc.id)
        .where('status', '==', 'open')
        .limit(1)
        .get();
      if (openReportsSnap.empty && (l.consecutive_website_failures || 0) === 0) {
        await doc.ref.update({ probation_ended: true, updated_at: new Date().toISOString() });
      }
    }

    // 90-day re-check (or retry if already failing)
    const lastRecheck = l.last_recheck_at ? new Date(l.last_recheck_at).getTime() : 0;
    const isFailing = (l.consecutive_website_failures || 0) > 0;
    if (isFailing || nowMs - lastRecheck >= ninetyDaysMs) {
      let ok = true;
      for (const urlToCheck of [l.website, l.activity_proof_url].filter(Boolean)) {
        try {
          const res = await fetch(urlToCheck, {
            method: 'GET',
            headers: { 'User-Agent': userAgent },
            signal: AbortSignal.timeout(8000),
          });
          if (!res.ok) ok = false;
        } catch {
          ok = false;
        }
      }

      if (ok) {
        await doc.ref.update({
          last_recheck_at: new Date().toISOString(),
          consecutive_website_failures: 0,
        });
      } else {
        const failures = (l.consecutive_website_failures || 0) + 1;
        const updates = {
          consecutive_website_failures: failures,
          last_recheck_at: new Date().toISOString(),
        };
        if (failures >= 3) {
          updates.is_published = false;
          const founderEmail = l.founder_email || l.contact_email;
          if (founderEmail) {
            await sendSyncEmail(
              founderEmail,
              `${l.name} was hidden due to website check failure`,
              `Hello,\n\nYour early-stage listing ${l.name} failed our automated website/proof check 3 days in a row and has been temporarily hidden. Please fix your website and update/re-submit from your dashboard.\n\nVizag Startup Map`
            );
          }
        }
        await doc.ref.update(updates);
      }
    }
  }

  // D. Recompute public stats document
  console.log('\n📊 Recomputing public stats document...');
  const [allListingsSnap, allJobsSnap] = await Promise.all([
    db.collection('listings').where('status', '==', 'approved').get(),
    db.collection('jobs').where('is_active', '==', true).get(),
  ]);

  const listingsList = allListingsSnap.docs.map((d) => d.data());
  const jobsList = allJobsSnap.docs.map((d) => d.data());
  const hiringCompanyIds = new Set(jobsList.map((j) => j.listing_id));

  const stats = {
    total_startups: listingsList.filter((l) => l.type === 'startup').length,
    total_investors: listingsList.filter((l) => l.type === 'investor').length,
    total_incubators: listingsList.filter((l) => l.type === 'incubator').length,
    total_campuses: listingsList.filter((l) => l.type === 'campus').length,
    total_coworking: listingsList.filter((l) => l.type === 'coworking').length,
    companies_hiring: hiringCompanyIds.size,
    open_roles: jobsList.length,
    jobs_posted_last_7_days: jobsList.filter((j) => {
      const p = j.posted_at || j.first_seen_at || j.created_at;
      return p && Date.now() - new Date(p).getTime() <= 7 * 86400000;
    }).length,
    new_listings_last_30_days: listingsList.filter((l) => {
      return l.created_at && Date.now() - new Date(l.created_at).getTime() <= 30 * 86400000;
    }).length,
    last_updated_at: new Date().toISOString(),
  };

  await db.collection('stats').doc('public').set(stats);

  // E. Record sync log
  await db.collection('sync_logs').add({
    type: 'daily_jobs_and_health',
    job_name: 'ats_jobs_sync',
    ran_at: new Date().toISOString(),
    started_at: startTime,
    finished_at: new Date().toISOString(),
    ok: true,
    status: 'ok',
    summary: `Upserted ${totalUpserted}, closed ${totalDeactivated}, expired ${expiredFounderJobs} manual.`,
    details: {
      total_upserted: totalUpserted,
      total_deactivated: totalDeactivated,
      expired_founder_jobs: expiredFounderJobs,
      active_jobs_total: jobsList.length,
    },
  });

  console.log(`\n✨ Job sync finished successfully!`);
  console.log(`   - New jobs added: ${totalUpserted}`);
  console.log(`   - Inactive jobs closed: ${totalDeactivated}`);
  console.log(`   - Total active roles now: ${jobsList.length}`);
}

runSync().catch((err) => {
  console.error('Fatal sync failure:', err);
  process.exit(1);
});
