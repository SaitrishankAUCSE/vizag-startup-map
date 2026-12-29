import React from 'react';
import { alternatesFor } from '@/lib/seo';
import { Link } from '@/i18n/routing';
import { Metadata } from 'next';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { COPY } from '@/content/copy';
import { getListings, getJobs, getEcosystemStats } from '@/lib/data';
import {
  ShieldCheck,
  Database,
  CheckCircle2,
  Clock,
  Briefcase,
  Ban,
  Flag,
  Trash2,
  Mail,
  ArrowLeft,
} from 'lucide-react';

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: alternatesFor('/data-and-trust'),
  title: 'Data & Trust Policy | Vizag Startup Map',
  description:
    'How Vizag Startup Map collects, verifies, and updates company profiles, job counts, and ecosystem metrics in Visakhapatnam.',
};

export default async function DataAndTrustPage() {
  let listings: Awaited<ReturnType<typeof getListings>> = [];
  let jobs: Awaited<ReturnType<typeof getJobs>> = [];
  let stats: Awaited<ReturnType<typeof getEcosystemStats>> = {
    total_startups: 0,
    total_investors: 0,
    total_incubators: 0,
    total_campuses: 0,
    total_coworking: 0,
    companies_hiring: 0,
    open_roles: 0,
    jobs_posted_last_7_days: 0,
    new_listings_last_30_days: 0,
    last_updated_at: new Date().toISOString(),
    startups: 0,
    investors: 0,
    incubators: 0,
    campuses: 0,
    coworking: 0,
    jobs: 0,
    total: 0,
  };

  try {
    const [fetchedListings, fetchedJobs, fetchedStats] = await Promise.all([
      getListings(),
      getJobs(),
      getEcosystemStats(),
    ]);
    if (Array.isArray(fetchedListings)) listings = fetchedListings;
    if (Array.isArray(fetchedJobs)) jobs = fetchedJobs;
    if (fetchedStats && typeof fetchedStats === 'object') stats = fetchedStats;
  } catch {
    // Fallback to empty defaults if Firestore is temporarily unreachable
  }

  const verifiedCount = listings.filter((l) => l?.is_verified).length;
  const totalApproved = listings.length;
  const activeJobsCount = jobs.filter((j) => j?.is_active).length;
  const contactEmail = process.env.CONTACT_EMAIL || null;

  const lastUpdatedFormatted = stats?.last_updated_at
    ? new Date(stats.last_updated_at).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : 'Unavailable';

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative py-10 lg:py-16 px-4 md:px-8 max-w-4xl mx-auto w-full">
        <Strips animate={false} />

        <div className="relative z-10 space-y-8">
          {/* Top Breadcrumb */}
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#3A0F34]/75 hover:text-[#3A0F34] transition-colors min-h-[44px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Map</span>
          </Link>

          {/* Hero */}
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#3A0F34]/25 bg-[#DDE3E8]/90 text-[10px] font-bold uppercase tracking-[0.2em] text-[#3A0F34]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>{COPY.dataAndTrust.eyebrow}</span>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-[-0.03em] leading-tight text-[#3A0F34]">
              {COPY.dataAndTrust.title}
            </h1>

            <p className="text-sm sm:text-base text-[#3A0F34]/80 max-w-2xl leading-relaxed">
              {COPY.dataAndTrust.subtitle}
            </p>
          </div>

          {/* Live Database Metrics Strip */}
          <section
            aria-label="Live verification statistics"
            className="grid grid-cols-1 sm:grid-cols-3 gap-4"
          >
            <div className="bg-[#3A0F34] text-[#DDE3E8] rounded-2xl p-5 border border-[#3A0F34]/20 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#DDE3E8]/70">
                Verified Organizations
              </div>
              <div className="font-display font-extrabold text-3xl mt-1">
                {verifiedCount}{' '}
                <span className="text-sm font-sans font-semibold text-[#DDE3E8]/70">
                  / {totalApproved} listed
                </span>
              </div>
            </div>

            <div className="bg-[#DDE3E8] text-[#3A0F34] rounded-2xl p-5 border border-[#3A0F34]/20 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34]/65">
                Active Verified Roles
              </div>
              <div className="font-display font-extrabold text-3xl mt-1">
                {activeJobsCount}
              </div>
            </div>

            <div className="bg-[#DDE3E8] text-[#3A0F34] rounded-2xl p-5 border border-[#3A0F34]/20 shadow-sm">
              <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34]/65">
                Last Data Update
              </div>
              <div className="font-display font-extrabold text-xl sm:text-2xl mt-2">
                {lastUpdatedFormatted}
              </div>
            </div>
          </section>

          {/* Policy Cards */}
          <div className="space-y-5">
            {/* 1. Where our data comes from */}
            <section className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2 text-[#3A0F34]">
                <Database className="w-5 h-5 text-[#3A0F34]" />
                <span>1. Where Our Data Comes From</span>
              </h2>
              <p className="text-sm text-[#3A0F34]/85 leading-relaxed">
                Every approved organization on Vizag Startup Map is backed by at least one traceable public or founder-submitted source:
              </p>
              <ul className="list-disc pl-5 text-sm text-[#3A0F34]/85 space-y-1.5">
                <li>Official company websites and careers pages</li>
                <li>Direct founder submissions (verified via email OTP or corporate domain)</li>
                <li>Official Visakhapatnam incubator portfolios (e.g., Andhra University a-Hub, STPI, AMTZ)</li>
                <li>Public news links (linking out to original reporting—never copying articles)</li>
                <li>Official ATS job feeds (Greenhouse, Lever, Ashby, Workable) and structured JobPosting schema</li>
              </ul>
            </section>

            {/* 2. How a listing becomes Verified */}
            <section className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2 text-[#3A0F34]">
                <CheckCircle2 className="w-5 h-5 text-[#3A0F34]" />
                <span>2. How a Listing Becomes &ldquo;Verified&rdquo;</span>
              </h2>
              <p className="text-sm text-[#3A0F34]/85 leading-relaxed">
                Our submission and verification pipeline checks the following before marking a profile Verified:
              </p>
              <ul className="list-disc pl-5 text-sm text-[#3A0F34]/85 space-y-1.5">
                <li><strong>Reachable Website:</strong> Live HTTP reachability check on the company&apos;s domain.</li>
                <li><strong>Email &amp; Domain Check:</strong> Disposable email blocking, email OTP verification, and work-domain matching against the company website.</li>
                <li><strong>Statutory Registration Validation:</strong> Format and checksum checks for GSTIN (Modulo-36 checksum &amp; Andhra Pradesh state code), CIN, DPIIT Startup India, or UDYAM IDs, plus entity name matching against government registry records when provided.</li>
                <li><strong>Visakhapatnam Location Guard:</strong> Coordinates are checked to sit on valid land within Visakhapatnam boundaries.</li>
                <li><strong>Moderation Review:</strong> Any submission scoring below our automated threshold is held in the admin review queue before publishing.</li>
              </ul>
            </section>

            {/* 3. What Last Verified means */}
            <section className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2 text-[#3A0F34]">
                <Clock className="w-5 h-5 text-[#3A0F34]" />
                <span>3. What the &ldquo;Last Verified&rdquo; Date Means</span>
              </h2>
              <p className="text-sm text-[#3A0F34]/85 leading-relaxed">
                The <strong>Last verified</strong> date on a profile indicates the most recent date an administrator or automated verifier confirmed the organization&apos;s website, location, and active status. Profiles older than 120 days without re-verification are flagged for review so stale listings are caught early.
              </p>
            </section>

            {/* 4. How job counts are made */}
            <section className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2 text-[#3A0F34]">
                <Briefcase className="w-5 h-5 text-[#3A0F34]" />
                <span>4. How Job Counts Are Made</span>
              </h2>
              <p className="text-sm text-[#3A0F34]/85 leading-relaxed">
                Job counts include only active roles linked to approved Vizag organizations. Our daily 9:00 AM IST job verifier checks company ATS feeds and careers pages: roles returning 404/closed notices or missing from the source for two consecutive checks are automatically deactivated, and founder-posted roles expire after 60 days unless renewed.
              </p>
            </section>

            {/* 5. What we do NOT do */}
            <section className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2 text-[#3A0F34]">
                <Ban className="w-5 h-5 text-[#3A0F34]" />
                <span>5. What We Do NOT Do</span>
              </h2>
              <ul className="list-disc pl-5 text-sm text-[#3A0F34]/85 space-y-1.5">
                <li>We do <strong>not</strong> scrape LinkedIn, Naukri, Indeed, Meetup, or private job boards.</li>
                <li>We do <strong>not</strong> copy full news articles, event pages, or job descriptions—we only link out to official sources.</li>
                <li>We do <strong>not</strong> invent startups, fake stats, or paid rankings.</li>
                <li>We do <strong>not</strong> display personal phone numbers or private email addresses on public listings.</li>
              </ul>
            </section>

            {/* 6. Report a mistake or remove a listing */}
            <section className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-6 space-y-3">
              <h2 className="font-display font-bold text-xl flex items-center gap-2 text-[#3A0F34]">
                <Flag className="w-5 h-5 text-[#3A0F34]" />
                <span>6. Report a Mistake or Remove a Listing</span>
              </h2>
              <p className="text-sm text-[#3A0F34]/85 leading-relaxed">
                Every listing card and company profile page includes <strong>Report wrong data</strong>, <strong>Claim this listing</strong>, and <strong>Remove my listing</strong> actions. Submitting a report records it in our moderation queue and alerts the site administrator.
              </p>
              <div className="flex items-start gap-2.5 bg-[#EAAA00]/25 border border-[#3A0F34]/20 rounded-xl p-3.5 text-xs font-semibold text-[#3A0F34]">
                <Trash2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{COPY.dataAndTrust.removalSla}</span>
              </div>
              <div className="pt-1 flex flex-wrap items-center gap-3 text-sm">
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Mail className="w-4 h-4" />
                  <span>Direct contact:</span>
                </span>
                {contactEmail ? (
                  <a
                    href={`mailto:${contactEmail}`}
                    className="underline font-semibold text-[#3A0F34] hover:opacity-80"
                  >
                    {contactEmail}
                  </a>
                ) : (
                  <span className="text-xs text-[#3A0F34]/70">
                    Contact email not yet configured (`CONTACT_EMAIL` pending from owner). Use the in-app Report / Remove buttons on any listing.
                  </span>
                )}
              </div>
            </section>
          </div>

          <div className="text-xs text-[#3A0F34]/65 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#3A0F34]/15">
            <span>Policy last updated: {lastUpdatedFormatted}</span>
            <Link href="/privacy" className="underline hover:text-[#3A0F34] font-semibold">
              Privacy Policy
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
