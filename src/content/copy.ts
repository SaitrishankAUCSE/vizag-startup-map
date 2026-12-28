import { REVIEW_SLA_DAYS } from '@/config/features';

export const REVIEW_PROMISE = `within ${REVIEW_SLA_DAYS} working days`;

/**
 * Centralized editorial copy for Vizag Startup Map
 * All user-facing strings are located here for effortless editing.
 */

export const COPY = {
  brand: {
    name: 'vizag',
    subTitle: 'STARTUP MAP',
    metaTitle: 'Vizag Startup Map | Visakhapatnam Startup & Tech Ecosystem',
    metaDescription:
      'An editorial living directory and map of startups, investors, incubators, campuses, and coworking spaces in Visakhapatnam (Vizag), India.',
  },
  hero: {
    microLabel: 'A VIZAG ECOSYSTEM, MAPPED',
    headline: ['Vizag', 'builds', 'by the bay.'],
    description:
      'Every startup, investor, campus and workspace in Visakhapatnam, on one living map.',
    exploreButton: 'EXPLORE THE MAP',
    coordinates: '17.6868° N, 83.2185° E',
  },
  nav: {
    map: 'MAP',
    explore: 'EXPLORE',
    grid: 'GRID',
    jobs: 'JOBS',
    events: 'EVENTS',
    news: 'NEWS',
    pricing: 'PRICING',
    about: 'ABOUT',
    dataAndTrust: 'DATA & TRUST',
    more: 'MORE',
    addStartup: 'ADD YOUR STARTUP',
  },
  explore: {
    title: 'Vizag Startup Map',
    searchPlaceholder: 'Search by startup, sector, founder, or tech...',
    clearFilters: 'Clear filters',
    hiringOnly: 'Hiring now',
    mapView: 'MAP',
    gridView: 'GRID',
    noResults: 'No matches found in this corner of Vizag.',
    resetPrompt: 'Reset filters to view all listings.',
    emptyMapTitle: 'No startups on the map yet.',
    emptyMapSubtitle: 'Be the first to add yours and put your company on the Vizag tech map.',
    submitButton: '+ Submit Startup',
  },
  filters: {
    type: 'Type',
    area: 'Area',
    sector: 'Sector',
    stage: 'Stage',
  },
  detail: {
    claimListing: 'CLAIM THIS LISTING',
    share: 'Share',
    website: 'Visit Website',
    openJobs: 'Open Positions',
    location: 'Location',
  },
  jobs: {
    panelTitle: 'JOBS',
    applyButton: 'APPLY',
    proPromptTitle: 'Get Instant Job Alerts',
    proPromptDesc:
      'Receive hand-curated engineering and product roles in Visakhapatnam straight to your inbox.',
    proPromptButton: 'GET JOB ALERTS (PRO)',
  },
  submit: {
    title: 'Submit your startup to the Vizag map',
    subtitle: `Free to join. Reviewed within ${REVIEW_SLA_DAYS} working days for the tech community.`,
    steps: ['Sign In', 'Company Details', 'Registration / Proof', 'Review & Submit'],
    successHeadline: `We will review within ${REVIEW_SLA_DAYS} working days.`,
    successSub:
      'We have sent a confirmation email with your expected review date. Your contribution helps map Visakhapatnam technology.',
  },
  labels: {
    registeredCompany: 'Registered company',
    earlyStageStartup: 'Early-stage startup',
    earlyStageSubtext: 'Not yet registered. Verified by website and company email.',
    probationNew: 'New',
    emptyNews: 'No Vizag startup news right now.',
  },
  pricing: {
    headline: '100% Free Community Platform',
    subheadline: 'All tools, data exports, and directory listings are completely free for everyone.',
    freeButton: 'EXPLORE DIRECTORY',
    proButton: 'EXPLORE JOBS',
    featuredButton: 'SUBMIT STARTUP (FREE)',
  },
  login: {
    welcome: 'Welcome back to the map.',
    subtext: 'Access saved lists, company updates, and verified badges.',
    googleButton: 'Continue with Google',
  },
  account: {
    title: 'Community Profile',
    managePlan: 'FREE COMMUNITY PASS',
    savedListings: 'Saved Companies',
  },
  about: {
    headline: 'A small map for a coast that is building big.',
    lead:
      'Visakhapatnam is penning its next chapter. From the sea-breeze shores of Rushikonda IT SEZ to the research hubs of Andhra University, innovators are building generational companies right here by the bay.',
  },
  news: {
    title: 'World Tech & Software News',
    subtitle: 'Everyday hourly dispatches across software engineering, AI, IT, and technology.',
  },
  notFound: {
    headline: 'This spot is not on the map.',
    subtext: 'The coordinates you were looking for could not be charted.',
    button: 'BACK TO THE MAP',
  },
  footer: {
    madeIn: 'Made in Visakhapatnam',
    attribution: 'Map data © OpenStreetMap contributors',
    links: [
      { label: 'Events', href: '/events' },
      { label: 'About', href: '/about' },
      { label: 'Data & Trust', href: '/data-and-trust' },
      { label: 'Submit', href: '/submit' },
      { label: 'Jobs', href: '/jobs' },
      { label: 'News', href: '/news' },
    ],
  },
  dataAndTrust: {
    eyebrow: 'TRANSPARENCY & VERIFICATION',
    title: 'Data & Trust Policy',
    subtitle:
      'Every pin, verification badge, and open role on Vizag Startup Map follows strict source-first rules. Here is exactly how our data is collected, verified, and updated.',
    howWeVerifyLink: 'How we verify',
    lastVerifiedPrefix: 'Last verified:',
    reportWrongData: 'Report wrong data',
    removeMyListing: 'Remove my listing',
    claimListing: 'Claim this listing',
    removalSla: `Target turnaround: review within ${REVIEW_SLA_DAYS} working days, removal completed within 7 days.`,
  },
  events: {
    eyebrow: 'COMMUNITY CALENDAR',
    title: 'Vizag Startup & Tech Events',
    subtitle:
      'Demo days, hackathons, developer meetups, and startup workshops across Visakhapatnam.',
    thisWeekTitle: 'This week in Vizag',
    submitButton: 'Submit an event',
    emptyUpcoming: 'No upcoming events yet. Know one? Add it.',
    emptyArchive: 'No past events archived yet.',
    showEventsToggle: 'Show events',
    addToCalendar: 'Add to calendar (.ics)',
    cancelledBadge: 'CANCELLED',
  },
  newsletter: {
    title: 'Vizag Startup Weekly',
    subtitle: 'One concise weekly digest of new startups, verified Vizag jobs, and upcoming events.',
    consentText: 'Weekly email. Unsubscribe anytime.',
    placeholder: 'you@company.com',
    cta: 'Subscribe',
    successConfirm: 'Check your inbox to confirm your subscription.',
    notConfigured: 'Weekly newsletter confirmation is pending provider setup.',
  },
  jobFilters: {
    freshers: 'Freshers',
    internships: 'Internships',
    remote: 'Remote',
    fresherFriendly: 'Fresher friendly',
  },
  forFounders: {
    eyebrow: 'FOUNDER GUIDE',
    title: 'How adding your startup works',
    subtitle: `Free, verified listings for Visakhapatnam startups. Every submission is reviewed by a person within ${REVIEW_SLA_DAYS} working days.`,
    howItWorksTitle: 'How it works',
    steps: [
      {
        title: '1. Sign in with your company email',
        body: 'We send a 6-digit verification code (OTP) to your email on your company’s own domain (for example founder@yourcompany.in). Free providers like Gmail, Yahoo, Outlook, Proton, and iCloud are blocked.',
      },
      {
        title: '2. Choose Registered or Early-stage',
        body: 'Registered company (Path A) requires a valid CIN or LLPIN (GSTIN is optional). Early-stage startup (Path B) is for teams not yet incorporated and requires a live product website, company-domain email, one public proof of activity in the last 90 days, and Vizag location proof.',
      },
      {
        title: `3. Human review within ${REVIEW_SLA_DAYS} working days`,
        body: 'We check MCA master data for Registered companies or verify all 5 public evidence checks for Early-stage startups. Nothing goes live until approved.',
      },
      {
        title: '4. Keep your profile & registration up to date',
        body: 'Update your startup details anytime from your Founder Dashboard. Early-stage startups start with a 30-day "New" probation and can upgrade to Registered anytime.',
      },
    ],
    faqTitle: 'Frequently asked questions',
    faqs: [
      {
        q: 'Why do I need a company-domain email instead of Gmail?',
        a: 'Matching your sign-in email domain to your website domain proves you control the organization and prevents impersonation.',
      },
      {
        q: 'Is my CIN, LLPIN, or GSTIN shown publicly?',
        a: 'No. Registration numbers are stored in a private server-only collection for verification. You can optionally choose to display your CIN publicly; GSTIN is never shown publicly.',
      },
      {
        q: 'What counts as public proof of activity for Early-stage startups?',
        a: 'A LinkedIn company page or founder profile with recent posts, a GitHub organization with recent commits, an App Store or Play Store listing, a live product demo, or a social account active in the last 90 days.',
      },
      {
        q: 'How long does review take?',
        a: `Within ${REVIEW_SLA_DAYS} working days (Monday–Friday, excluding public holidays). You can check updates in your Founder Dashboard.`,
      },
      {
        q: 'Can I upgrade from Early-stage to Registered company later?',
        a: 'Yes. Open your Founder Dashboard and click "Add your registration number" to submit your CIN or LLPIN.',
      },
    ],
  },
};
