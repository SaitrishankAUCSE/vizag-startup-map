#!/usr/bin/env node
/**
 * Weekly Digest Draft Builder (Runs weekly via GitHub Actions)
 * Builds a DRAFT newsletter entry in `newsletter_drafts` from Firestore data.
 * Never sends automatically unless `settings/newsletter.auto_send_enabled === true`.
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

if (getApps().length === 0) {
  if (
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY
  ) {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
      }),
    });
  } else {
    console.log('ℹ️ Missing Firebase credentials; skipping weekly digest draft.');
    process.exit(0);
  }
}

const db = getFirestore();
const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';

async function run() {
  const [listingsSnap, jobsSnap, eventsSnap] = await Promise.all([
    db.collection('listings').where('status', '==', 'approved').get(),
    db.collection('jobs').where('is_active', '==', true).get(),
    db.collection('events').where('status', '==', 'approved').get(),
  ]);

  const newListings = listingsSnap.docs
    .map((d) => d.data())
    .filter((l) => l.is_verified && new Date(l.verified_at || l.created_at || 0).getTime() >= sevenDaysAgo)
    .slice(0, 5)
    .map((l) => ({ name: l.name, area: l.area, sector: l.sector || l.type, profileUrl: `${appUrl}/startup/${l.slug}` }));

  const newJobs = jobsSnap.docs
    .map((d) => d.data())
    .filter((j) => new Date(j.posted_at || j.first_seen_at || j.created_at || 0).getTime() >= sevenDaysAgo);

  const upcomingEvents = eventsSnap.docs
    .map((d) => d.data())
    .filter((e) => new Date(e.end_at || e.start_at).getTime() >= Date.now())
    .slice(0, 5)
    .map((e) => ({ title: e.title, startAt: e.start_at, venue: e.venue_name, eventUrl: `${appUrl}/events/${e.slug}` }));

  const dateLabel = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  await db.collection('newsletter_drafts').add({
    created_at: new Date().toISOString(),
    status: 'draft',
    sent_at: null,
    subject: `Vizag Startup Weekly — ${dateLabel}`,
    newsItems: [],
    newJobsCount: newJobs.length,
    topJobs: newJobs.slice(0, 5).map((j) => ({ title: j.title, companyName: j.company_name || 'Vizag Startup', companyPageUrl: `${appUrl}/jobs` })),
    newListings,
    upcomingEvents,
    html: `<p>Draft generated for ${dateLabel}. Open Admin Console to preview and send.</p>`,
  });

  console.log(`✅ Created weekly digest draft (${newListings.length} listings, ${newJobs.length} jobs, ${upcomingEvents.length} events).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
