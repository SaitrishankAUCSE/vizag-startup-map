import { getAdminFirestore } from '@/lib/firebase/admin';
import { getListings, getJobs } from '@/lib/data';
import { getUpcomingEvents } from '@/lib/events/service';
import { fetchVizagStartupNews, fetchWorldTechNews } from '@/lib/news/techNews';

export interface WeeklyDigestDraft {
  id?: string;
  created_at: string;
  status: 'draft' | 'sent';
  sent_at?: string | null;
  subject: string;
  newsItems: Array<{ title: string; source: string; url: string }>;
  newJobsCount: number;
  topJobs: Array<{ title: string; companyName: string; companyPageUrl: string }>;
  newListings: Array<{ name: string; area: string; sector: string; profileUrl: string }>;
  upcomingEvents: Array<{ title: string; startAt: string; venue: string; eventUrl: string }>;
  html: string;
}

/**
 * Build a weekly digest DRAFT from real database + news data.
 * Strictly omits any section that has 0 real items (never pads with filler).
 */
export async function buildWeeklyDigestDraft(
  appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app'
): Promise<WeeklyDigestDraft> {
  const sevenDaysAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;

  const [listings, jobs, events, vizagNews, worldNews] = await Promise.all([
    getListings(),
    getJobs(),
    getUpcomingEvents(),
    fetchVizagStartupNews().catch(() => []),
    fetchWorldTechNews().catch(() => []),
  ]);

  // 1. Top 5 relevant news links
  const mergedNews = [...vizagNews, ...worldNews].slice(0, 5).map((n) => ({
    title: n.title,
    source: n.source_name || n.source || 'Tech Wire',
    url: n.url || n.link || '#',
  }));

  // 2. New verified jobs in last 7 days (or active verified roles)
  const newJobs = jobs.filter((j) => {
    if (!j.is_active) return false;
    const t = new Date(j.posted_at || j.first_seen_at || j.created_at || 0).getTime();
    return t >= sevenDaysAgoMs;
  });

  const topJobs = newJobs.slice(0, 5).map((j) => ({
    title: j.title,
    companyName: j.company_name || 'Vizag Startup',
    companyPageUrl: `${appUrl}/startup/${j.company_slug || ''}`,
  }));

  // 3. New verified listings in last 7 days
  const newListings = listings
    .filter((l) => {
      if (!l.is_verified) return false;
      const t = new Date(l.verified_at || l.created_at || 0).getTime();
      return t >= sevenDaysAgoMs;
    })
    .slice(0, 5)
    .map((l) => ({
      name: l.name,
      area: l.area,
      sector: l.sector || l.type,
      profileUrl: `${appUrl}/startup/${l.slug}`,
    }));

  // 4. Upcoming events
  const upcomingEvents = events.slice(0, 5).map((e) => ({
    title: e.title,
    startAt: new Date(e.start_at).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      timeZone: 'Asia/Kolkata',
    }),
    venue: e.venue_name,
    eventUrl: `${appUrl}/events/${e.slug}`,
  }));

  // Build HTML omitting any empty sections
  const sections: string[] = [];

  if (mergedNews.length > 0) {
    sections.push(`
      <h3 style="color:#3A0F34;margin-bottom:8px;">Top Tech &amp; Vizag News</h3>
      <ul style="padding-left:18px;margin-top:0;">
        ${mergedNews
          .map(
            (n) =>
              `<li style="margin-bottom:6px;"><a href="${n.url}" style="color:#3A0F34;font-weight:bold;">${n.title}</a> <span style="font-size:12px;">(${n.source})</span></li>`
          )
          .join('')}
      </ul>
    `);
  }

  if (newJobs.length > 0) {
    sections.push(`
      <h3 style="color:#3A0F34;margin-bottom:8px;">New Verified Jobs (${newJobs.length} open)</h3>
      <ul style="padding-left:18px;margin-top:0;">
        ${topJobs
          .map(
            (j) =>
              `<li style="margin-bottom:6px;"><strong>${j.title}</strong> at ${j.companyName} — <a href="${j.companyPageUrl}" style="color:#3A0F34;">View &amp; Apply</a></li>`
          )
          .join('')}
      </ul>
    `);
  }

  if (newListings.length > 0) {
    sections.push(`
      <h3 style="color:#3A0F34;margin-bottom:8px;">New Verified Startups on the Map</h3>
      <ul style="padding-left:18px;margin-top:0;">
        ${newListings
          .map(
            (l) =>
              `<li style="margin-bottom:6px;"><a href="${l.profileUrl}" style="color:#3A0F34;font-weight:bold;">${l.name}</a> (${l.sector} · ${l.area})</li>`
          )
          .join('')}
      </ul>
    `);
  }

  if (upcomingEvents.length > 0) {
    sections.push(`
      <h3 style="color:#3A0F34;margin-bottom:8px;">Upcoming Events in Vizag</h3>
      <ul style="padding-left:18px;margin-top:0;">
        ${upcomingEvents
          .map(
            (e) =>
              `<li style="margin-bottom:6px;"><a href="${e.eventUrl}" style="color:#3A0F34;font-weight:bold;">${e.title}</a> — ${e.startAt} at ${e.venue}</li>`
          )
          .join('')}
      </ul>
    `);
  }

  const dateLabel = new Date().toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });

  const html = `
    <div style="font-family:sans-serif;max-width:600px;margin:0 auto;background:#DDE3E8;color:#3A0F34;padding:24px;border-radius:14px;">
      <h1 style="margin-top:0;font-size:22px;">Vizag Startup Weekly · ${dateLabel}</h1>
      ${sections.join('<hr style="border:none;border-top:1px solid rgba(58,15,52,0.15);margin:16px 0;" />')}
      <p style="font-size:12px;margin-top:24px;">Weekly email. Unsubscribe anytime via the link in your email footer.<br/>Vizag Startup Map · Visakhapatnam, India</p>
    </div>
  `;

  const draft: WeeklyDigestDraft = {
    created_at: new Date().toISOString(),
    status: 'draft',
    sent_at: null,
    subject: `Vizag Startup Weekly — ${dateLabel}`,
    newsItems: mergedNews,
    newJobsCount: newJobs.length,
    topJobs,
    newListings,
    upcomingEvents,
    html,
  };

  const db = getAdminFirestore();
  if (db) {
    const ref = await db.collection('newsletter_drafts').add(draft);
    draft.id = ref.id;
  }

  return draft;
}
