'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { COPY } from '@/content/copy';
import { isProbationActive } from '@/lib/verification/earlyStage';
import {
  ArrowLeft,
  MapPin,
  Globe,
  Calendar,
  Users,
  Banknote,
  CheckCircle2,
  Sparkles,
  Briefcase,
  ExternalLink,
  ShieldCheck,
  X,
} from 'lucide-react';
import { CoastlineWaveAccent } from '@/components/ui/VizagCoastAnimations';
import { Listing } from '@/types';
import type { WebsiteIntel } from '@/lib/enrichment/websiteIntel';
import dynamic from 'next/dynamic';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { ReportModal } from '@/components/ui/ReportModal';
import { getOriginalLogoUrl } from '@/lib/logos';

const MiniMap = dynamic(() => import('@/components/map/MiniMap').then((m) => m.MiniMap), {
  ssr: false,
  loading: () => <div className="h-64 w-full bg-[#3A0F34]/5 animate-pulse rounded-2xl border border-[#3A0F34]/10" />,
});

interface StartupDetailClientProps {
  listing: Listing;
  websiteIntel?: WebsiteIntel | null;
}

const ENTERPRISE_NAMES = [
  'tcs',
  'tata consultancy',
  'ibm',
  'cognizant',
  'infosys',
  'wipro',
  'tech mahindra',
  'hcl',
  'capgemini',
  'accenture',
  'genpact',
  'concentrix',
  'sutherland',
];

function getEntityTypeLabel(listing: Listing): string {
  if (listing.type === 'startup') {
    const lower = (listing.name || '').toLowerCase();
    if (listing.stage === 'Enterprise' || ENTERPRISE_NAMES.some((k) => lower.includes(k))) {
      return 'Enterprise';
    }
  }
  return listing.type ? listing.type.charAt(0).toUpperCase() + listing.type.slice(1) : 'Startup';
}

export function StartupDetailClient({ listing, websiteIntel }: StartupDetailClientProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [reportKind, setReportKind] = useState<'incorrect_data' | 'remove_listing' | null>(null);
  const [previewImage, setPreviewImage] = useState<{ src: string; title: string; externalUrl?: string } | null>(null);
  const [websiteShotState, setWebsiteShotState] = useState<'loading' | 'loaded' | 'error'>('loading');

  useEffect(() => {
    setWebsiteShotState('loading');
    const timer = setTimeout(() => {
      setWebsiteShotState((prev) => (prev === 'loading' ? 'error' : prev));
    }, 5500);
    return () => clearTimeout(timer);
  }, [listing.id]);
  const logoSrc = getOriginalLogoUrl(listing);
  const verifiedDateStr = listing.verified_at || listing.last_verified_at;

  const initials = (listing.name || 'Startup')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w ? w.charAt(0).toUpperCase() : ''))
    .join('') || 'VS';

  const hasFounded = Boolean(listing.founded_year && listing.founded_year_source);
  const hasTeam = Boolean(listing.team_size && listing.team_size_source);
  const fundingVal = listing.funding_text || listing.funding_range;
  const hasFunding = Boolean(fundingVal && listing.funding_source_url);
  const hasCoast = listing.distance_to_beach_km !== undefined && listing.distance_to_beach_km !== null;
  const hasAnyMeta = hasFounded || hasTeam || hasFunding || hasCoast;

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative overflow-hidden py-8 lg:py-12 px-4 md:px-8 max-w-4xl w-full mx-auto">
        <Strips animate={false} />

        <div className="relative z-10 space-y-6">
          {/* Top Navigation Row */}
          <div className="flex items-center justify-between">
            <Link
              href="/grid"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3A0F34] hover:text-[#EAAA00] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Directory</span>
            </Link>

            <Link
              href={`/dashboard?claim=${listing.id}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full border border-[#3A0F34]/30 text-[#3A0F34] hover:bg-[#3A0F34] hover:text-[#DDE3E8] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#EAAA00]" />
              <span>Claim this listing</span>
            </Link>
          </div>

          {/* Main Company Card */}
          <div className="bg-[#DDE3E8] rounded-2xl border border-[#3A0F34]/25 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col sm:flex-row items-start gap-5">
              {/* Logo Tile */}
              <div
                className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl flex items-center justify-center text-xl sm:text-2xl font-display font-extrabold border shrink-0 overflow-hidden shadow-xs ${
                  listing.is_featured
                    ? 'border-[#EAAA00] ring-4 ring-[#EAAA00]/30 bg-[#3A0F34] text-[#EAAA00]'
                    : 'border-[#3A0F34]/20 bg-[#3A0F34] text-[#DDE3E8]'
                }`}
              >
                {logoSrc && !logoFailed ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoSrc}
                    alt={listing.name}
                    className="w-full h-full object-contain p-2"
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth <= 16 && img.naturalHeight <= 16) {
                        setLogoFailed(true);
                      }
                    }}
                    onError={() => setLogoFailed(true)}
                  />
                ) : (
                  initials
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#3A0F34] tracking-tight">
                    {listing.name}
                  </h1>
                  <span className="inline-flex items-center bg-[#3A0F34]/10 text-[#3A0F34] rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
                    {getEntityTypeLabel(listing)}
                  </span>
                  {listing.listing_tier === 'early_stage' ? (
                    <>
                      <span className="inline-flex items-center gap-1 bg-[#DDE3E8] text-[#3A0F34] border border-[#3A0F34]/30 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                        {COPY.labels.earlyStageStartup}
                      </span>
                      {isProbationActive(listing) && (
                        <span className="inline-flex items-center bg-[#EAAA00] text-[#3A0F34] rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide">
                          {COPY.labels.probationNew}
                        </span>
                      )}
                    </>
                  ) : listing.is_verified ? (
                    <span
                      title="Verified Listing"
                      className="inline-flex items-center gap-1 bg-[#DDE3E8] text-[#3A0F34] border border-[#3A0F34]/30 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#3A0F34] shrink-0" />
                      <span>
                        {listing.listing_tier === 'registered'
                          ? COPY.labels.registeredCompany
                          : listing.verified_on
                          ? `Verified on ${listing.verified_on}`
                          : listing.verified_at
                          ? `Verified on ${new Date(listing.verified_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                          : 'Verified'}
                      </span>
                    </span>
                  ) : null}
                  {listing.show_cin_publicly && listing.public_cin && (
                    <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#3A0F34]/20 text-[11px] font-mono text-[#3A0F34]">
                      CIN: {listing.public_cin}
                    </span>
                  )}
                  {listing.is_featured && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EAAA00] text-[#3A0F34] flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" />
                      Featured
                    </span>
                  )}
                </div>

                {listing.listing_tier === 'early_stage' && (
                  <p className="text-xs text-[#3A0F34]/75 mb-2 font-medium">
                    {COPY.labels.earlyStageSubtext}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 text-xs text-[#3A0F34]/70 mb-4 font-semibold">
                  {listing.stage && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#3A0F34]/10 text-[#3A0F34]">
                      {listing.stage}
                    </span>
                  )}
                  {listing.sector && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#3A0F34]/10 text-[#3A0F34]">
                      {listing.sector}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[#3A0F34]/70">
                    <MapPin className="w-3.5 h-3.5 text-[#3A0F34]/50" />
                    {listing.area}
                  </span>
                </div>

                {/* Primary Action Buttons */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  {listing.website && (
                    <a
                      href={listing.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] transition-colors shadow-xs"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      <span>VISIT WEBSITE</span>
                      <ExternalLink className="w-3 h-3 opacity-60" />
                    </a>
                  )}
                  {listing.lat && listing.lng && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${listing.lat},${listing.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-white border border-[#3A0F34]/20 text-[#3A0F34] hover:bg-[#3A0F34] hover:text-[#DDE3E8] transition-colors shadow-xs"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>GET DIRECTIONS</span>
                    </a>
                  )}
                  {listing.linkedin && (
                    <a
                      href={listing.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3A0F34] hover:text-[#EAAA00] transition-colors px-2 py-1"
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                      </svg>
                      <span>LinkedIn</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Detailed Description & Company Overview */}
            <div className="mt-6 pt-6 border-t border-[#3A0F34]/15 space-y-4">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#3A0F34]/70 mb-2">
                  About {listing.name}
                </h2>
                {listing.one_liner && listing.one_liner !== listing.description && (
                  <p className="text-base font-semibold text-[#3A0F34] leading-snug mb-2">
                    {listing.one_liner}
                  </p>
                )}
                <p className="text-sm text-[#3A0F34]/85 leading-relaxed">
                  {listing.description || listing.one_liner}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-white/50 p-4 rounded-xl border border-[#3A0F34]/12">
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 font-bold block mb-0.5">
                    Sector / Focus
                  </span>
                  <span className="text-xs font-bold text-[#3A0F34]">
                    {listing.sector || 'Technology'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 font-bold block mb-0.5">
                    Stage / Scale
                  </span>
                  <span className="text-xs font-bold text-[#3A0F34]">
                    {listing.stage || 'Active'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 font-bold block mb-0.5">
                    Visakhapatnam Hub
                  </span>
                  <span className="text-xs font-bold text-[#3A0F34]">
                    {listing.area}
                  </span>
                </div>
                {listing.founder_name && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 font-bold block mb-0.5">
                      Leadership / Founder
                    </span>
                    <span className="text-xs font-bold text-[#3A0F34]">
                      {listing.founder_name}
                    </span>
                  </div>
                )}
                {listing.address && (
                  <div className="sm:col-span-2">
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 font-bold block mb-0.5">
                      Office Address
                    </span>
                    <span className="text-xs font-medium text-[#3A0F34]/85">
                      {listing.address}
                    </span>
                  </div>
                )}
                {hasCoast && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 font-bold block mb-0.5">
                      Coastline Proximity
                    </span>
                    <span className="text-xs font-bold text-[#3A0F34] inline-flex items-center gap-1.5">
                      <span>{listing.distance_to_beach_km} km from coast</span>
                      <CoastlineWaveAccent />
                    </span>
                  </div>
                )}
              </div>

              {/* Auto-Enriched Official Website Intelligence */}
              {websiteIntel && (websiteIntel.overview || websiteIntel.tagline || (websiteIntel.highlights && websiteIntel.highlights.length > 0) || websiteIntel.public_email || (websiteIntel.social_links && Object.keys(websiteIntel.social_links).length > 0)) && (
                <div className="bg-white/65 border border-[#3A0F34]/15 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34]/65 flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-[#EAAA00]" />
                      <span>From Official Website</span>
                    </span>
                    <a
                      href={`https://news.google.com/search?q=${encodeURIComponent(`${listing.name} Visakhapatnam`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-bold text-[#3A0F34] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Search News &amp; Press</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  {websiteIntel.tagline && (
                    <p className="text-sm font-bold text-[#3A0F34] leading-snug">
                      {websiteIntel.tagline}
                    </p>
                  )}
                  {websiteIntel.overview && websiteIntel.overview !== listing.description && (
                    <p className="text-xs text-[#3A0F34]/80 leading-relaxed">
                      {websiteIntel.overview}
                    </p>
                  )}
                  {websiteIntel.highlights && websiteIntel.highlights.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {websiteIntel.highlights.map((tag) => (
                        <span
                          key={tag}
                          className="px-2.5 py-0.5 rounded-full bg-[#3A0F34]/8 border border-[#3A0F34]/12 text-[10px] font-semibold text-[#3A0F34]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {(websiteIntel.public_email || (websiteIntel.social_links && Object.keys(websiteIntel.social_links).length > 0)) && (
                    <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-[#3A0F34]/10 text-[11px] font-semibold text-[#3A0F34]/80">
                      {websiteIntel.public_email && (
                        <a href={`mailto:${websiteIntel.public_email}`} className="hover:underline">
                          ✉ {websiteIntel.public_email}
                        </a>
                      )}
                      {websiteIntel.social_links?.linkedin && (
                        <a href={websiteIntel.social_links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          LinkedIn ↗
                        </a>
                      )}
                      {websiteIntel.social_links?.twitter && (
                        <a href={websiteIntel.social_links.twitter} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          X / Twitter ↗
                        </a>
                      )}
                      {websiteIntel.social_links?.github && (
                        <a href={websiteIntel.social_links.github} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          GitHub ↗
                        </a>
                      )}
                      {websiteIntel.social_links?.youtube && (
                        <a href={websiteIntel.social_links.youtube} target="_blank" rel="noopener noreferrer" className="hover:underline">
                          YouTube ↗
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Official Banner + Website Visual Preview */}
            {(() => {
              const websiteUrl =
                listing.website && !listing.website.includes('zaubacorp.com') && !listing.website.includes('tracxn.com')
                  ? listing.website.startsWith('http')
                    ? listing.website
                    : `https://${listing.website}`
                  : null;
              const websiteShotUrl = websiteUrl
                ? `https://api.microlink.io/?url=${encodeURIComponent(websiteUrl)}&screenshot=true&meta=false&embed=screenshot.url`
                : null;
              const coverImg = websiteIntel?.cover_image_url || (listing as any).cover_image_url || null;
              const showWebsiteShot = Boolean(websiteShotUrl && websiteShotState !== 'error');
              if (!coverImg && !showWebsiteShot) return null;
              return (
                <div className={`mt-6 grid grid-cols-1 ${coverImg && showWebsiteShot ? 'sm:grid-cols-2' : ''} gap-4`}>
                  {coverImg && (
                    <div className="rounded-xl overflow-hidden border border-[#3A0F34]/15 bg-white shadow-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: coverImg,
                            title: `${listing.name} — Official Cover`,
                            externalUrl: websiteUrl || undefined,
                          })
                        }
                        className="relative w-full h-52 overflow-hidden bg-[#3A0F34]/5 block cursor-pointer group"
                        title="Click to enlarge official cover image"
                      >
                        <img
                          src={coverImg}
                          alt={`${listing.name} official cover`}
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget.parentElement!.parentElement as HTMLElement).style.display = 'none';
                          }}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </button>
                      <div className="px-3.5 py-2 text-[11px] font-bold text-[#3A0F34] flex items-center justify-between border-t border-[#3A0F34]/10">
                        <span>Official Brand Cover</span>
                      </div>
                    </div>
                  )}
                  {showWebsiteShot && websiteShotUrl && (
                    <div className="rounded-xl overflow-hidden border border-[#3A0F34]/15 bg-white shadow-xs">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewImage({
                            src: websiteShotUrl,
                            title: `${listing.name} — Website Preview`,
                            externalUrl: websiteUrl!,
                          })
                        }
                        className="relative w-full h-52 overflow-hidden bg-[#3A0F34]/5 block cursor-pointer group"
                        title="Click to enlarge website preview"
                      >
                        {websiteShotState === 'loading' && (
                          <div className="absolute inset-0 bg-[#3A0F34]/10 animate-pulse flex items-center justify-center">
                            <Globe className="w-6 h-6 text-[#3A0F34]/35" />
                          </div>
                        )}
                        <img
                          src={websiteShotUrl}
                          alt={`${listing.name} website preview`}
                          loading="lazy"
                          onLoad={() => setWebsiteShotState('loaded')}
                          onError={() => setWebsiteShotState('error')}
                          className={`w-full h-full object-cover object-top transition-all duration-300 group-hover:scale-105 ${
                            websiteShotState === 'loaded' ? 'opacity-100' : 'opacity-0'
                          }`}
                        />
                      </button>
                      <div className="px-3.5 py-2 text-[11px] font-bold text-[#3A0F34] flex items-center justify-between border-t border-[#3A0F34]/10">
                        <span>Website Preview (click image to enlarge)</span>
                        {websiteUrl && (
                          <a href={websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[#3A0F34]/70 hover:text-[#3A0F34] inline-flex items-center gap-1">
                            Visit <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Key Metadata Grid (only shown when Founded, Team Size, or Funding exist) */}
            {(hasFounded || hasTeam || hasFunding) && (
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#3A0F34]/8 p-4 rounded-xl border border-[#3A0F34]/15">
                {hasFounded && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 flex items-center gap-1 mb-1 font-bold">
                      <Calendar className="w-3 h-3 text-[#EAAA00]" /> Founded
                    </span>
                    <span className="text-xs font-extrabold text-[#3A0F34]">
                      {listing.founded_year}
                    </span>
                  </div>
                )}
                {hasTeam && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 flex items-center gap-1 mb-1 font-bold">
                      <Users className="w-3 h-3 text-[#EAAA00]" /> Team Size
                    </span>
                    <span className="text-xs font-extrabold text-[#3A0F34]">
                      {listing.team_size}
                    </span>
                  </div>
                )}
                {hasFunding && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 flex items-center gap-1 mb-1 font-bold">
                      <Banknote className="w-3 h-3 text-[#EAAA00]" /> Funding
                    </span>
                    <span className="text-xs font-extrabold text-[#3A0F34]">
                      {fundingVal}
                    </span>
                  </div>
                )}
                {hasCoast && (
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-[#3A0F34]/60 flex items-center gap-1 mb-1 font-bold">
                      <MapPin className="w-3 h-3 text-[#EAAA00]" /> Coast Dist.
                    </span>
                    <span className="text-xs font-extrabold text-[#3A0F34] inline-flex items-center gap-1.5">
                      <span>{listing.distance_to_beach_km} km</span>
                      <CoastlineWaveAccent />
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Source Line & Trust Footer */}
            <div className="mt-6 pt-4 border-t border-[#3A0F34]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#3A0F34]/70">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="font-bold">Source:</span>
                {listing.sources?.[0]?.source_url ? (
                  <a
                    href={listing.sources[0].source_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline text-[#3A0F34] font-semibold flex items-center gap-1"
                  >
                    <span>{listing.sources[0].source_type.replace(/_/g, ' ')}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ) : (
                  <span>{listing.sources?.[0]?.source_type?.replace(/_/g, ' ') || 'Ecosystem verified'}</span>
                )}
                {verifiedDateStr && (
                  <span className="text-[11px] text-[#3A0F34]/65">
                    · Last verified:{' '}
                    {new Date(verifiedDateStr).toLocaleDateString('en-IN', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </span>
                )}
                <span>·</span>
                <Link href="/data-and-trust" className="underline hover:text-[#3A0F34] font-semibold">
                  How we verify
                </Link>
              </div>

              <div className="flex items-center gap-3 text-[11px] flex-wrap">
                <Link
                  href={`/dashboard?claim=${listing.slug}`}
                  className="hover:text-[#3A0F34] font-semibold underline text-[#3A0F34]"
                >
                  Claim this listing
                </Link>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setReportKind('incorrect_data')}
                  className="hover:text-[#3A0F34] font-semibold text-[#3A0F34]/80 cursor-pointer"
                >
                  Report wrong data
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => setReportKind('remove_listing')}
                  className="text-red-700 hover:text-red-800 font-semibold cursor-pointer"
                >
                  Remove my listing
                </button>
              </div>
            </div>
          </div>

          {/* Location & Mini Map Section */}
          <div className="bg-[#DDE3E8] rounded-2xl border border-[#3A0F34]/25 p-6 space-y-4 shadow-sm">
            <h2 className="font-display font-extrabold text-lg text-[#3A0F34] flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#EAAA00]" />
              <span>Location in Visakhapatnam</span>
            </h2>
            <p className="text-xs text-[#3A0F34]/75">{listing.address}</p>

            <div className="rounded-xl overflow-hidden border border-[#3A0F34]/20">
              <MiniMap
                center={[listing.lng, listing.lat]}
                zoom={14}
                pins={[
                  {
                    lat: listing.lat,
                    lng: listing.lng,
                    type: listing.type,
                    name: listing.name,
                  },
                ]}
                className="h-72 w-full"
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />

      {reportKind && (
        <ReportModal
          listing={listing}
          initialKind={reportKind}
          onClose={() => setReportKind(null)}
        />
      )}

      {previewImage && (
        <div
          className="fixed inset-0 z-[1600] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewImage(null)}
          role="dialog"
          aria-label={previewImage.title}
        >
          <div
            className="bg-[#DDE3E8] rounded-2xl border border-[#3A0F34]/20 max-w-3xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#3A0F34]/12">
              <span className="text-xs font-bold text-[#3A0F34] truncate">{previewImage.title}</span>
              <div className="flex items-center gap-2">
                {previewImage.externalUrl && (
                  <a
                    href={previewImage.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#3A0F34] text-[#EAAA00] text-[11px] font-bold"
                  >
                    <span>Visit Website</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="w-7 h-7 rounded-full hover:bg-[#3A0F34]/10 flex items-center justify-center text-[#3A0F34] cursor-pointer"
                  aria-label="Close preview"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-white max-h-[75dvh] overflow-auto">
              <img src={previewImage.src} alt={previewImage.title} className="w-full h-auto object-contain" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

