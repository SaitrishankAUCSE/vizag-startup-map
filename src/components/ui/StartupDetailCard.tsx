'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { COPY } from '@/content/copy';
import { isProbationActive } from '@/lib/verification/earlyStage';
import {
  X,
  ExternalLink,
  Briefcase,
  MapPin,
  Globe,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Flag,
  Trash2,
  Calendar,
  Users,
  DollarSign,
  Info,
  Newspaper,
  Layers,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { Listing, Job } from '@/types';
import { ReportModal } from './ReportModal';
import { ShareModal } from './ShareModal';
import { StartupCardCoastDivider } from './VizagCoastAnimations';
import { getOriginalLogoUrl } from '@/lib/logos';

interface StartupDetailCardProps {
  listing: Listing;
  jobs: Job[];
  onClose: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  startup: 'Startup',
  investor: 'Investor',
  incubator: 'Incubator',
  campus: 'Campus',
  coworking: 'Coworking',
};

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
  return TYPE_LABELS[listing.type] || listing.type;
}

function getDaysAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${days}d ago`;
}

interface MetaCellProps {
  label: string;
  value: string;
  sourceUrl?: string;
}

const MetaCell: React.FC<MetaCellProps> = ({ label, value, sourceUrl }) => (
  <div className="bg-[#3A0F34]/5 border border-[#3A0F34]/8 rounded-xl p-2.5 space-y-0.5">
    <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34]/60">{label}</div>
    <div className="text-xs font-bold text-[#3A0F34] flex items-center gap-1">
      <span>{value}</span>
      {sourceUrl && (
        <a
          href={sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#3A0F34]/40 hover:text-[#3A0F34] transition-colors"
          title="Verified from public source"
        >
          <ExternalLink className="w-2.5 h-2.5" />
        </a>
      )}
    </div>
  </div>
);

export const StartupDetailCard: React.FC<StartupDetailCardProps> = ({ listing, jobs, onClose }) => {
  const [reportModalKind, setReportModalKind] = useState<'incorrect_data' | 'remove_listing' | null>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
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

  const listingJobs = (jobs || []).filter((j) => j && j.listing_id === listing?.id && j.is_active);
  const initials = (listing?.name || 'Startup')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w ? w[0] : ''))
    .join('')
    .toUpperCase() || 'VS';

  const colorIdx = ((listing?.name || 'S').charCodeAt(0) || 0) % 2;
  const bgColor = colorIdx === 0 ? '#EAAA00' : '#3A0F34';
  const textColor = colorIdx === 0 ? '#3A0F34' : '#DDE3E8';

  // Business Model: Product-based vs Service-based
  const isProductBased =
    (listing as any).business_model === 'product' ||
    ['SaaS', 'AI', 'Agritech', 'Healthtech', 'Deeptech', 'Fintech', 'Gaming', 'D2C', 'Pharma'].includes(
      listing.sector || ''
    );

  // Check 120-day freshness
  const verifiedDateStr = listing.verified_at || listing.last_verified_at;
  const isOutOfDate = (() => {
    if (!verifiedDateStr) {
      const createdTime = new Date(listing.created_at).getTime();
      return Date.now() - createdTime > 120 * 86400000;
    }
    const verifiedTime = new Date(verifiedDateStr).getTime();
    return Date.now() - verifiedTime > 120 * 86400000;
  })();

  const formattedVerifiedDate = verifiedDateStr
    ? new Date(verifiedDateStr).toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    : null;

  // Primary source
  const primarySource = listing.sources?.[0];
  const sourceLabel =
    primarySource?.source_type === 'founder_submission'
      ? 'Submitted by founder'
      : primarySource?.source_type === 'incubator_page'
        ? 'Incubator portfolio'
        : primarySource?.source_type === 'startup_india'
          ? 'Startup India directory'
          : primarySource?.source_type === 'company_website'
            ? 'Official company website'
            : primarySource?.source_type === 'news'
              ? 'Verified news source'
              : primarySource?.source_url
                ? 'Verified source'
                : 'Verified directory entry';

  // Traceable facts
  const hasFounded = Boolean(listing.founded_year && listing.founded_year_source);
  const hasTeam = Boolean(listing.team_size && listing.team_size_source);
  const fundingVal = listing.funding_text || listing.funding_range;
  const hasFunding = Boolean(fundingVal && listing.funding_source_url);

  return (
    <>
      <motion.div
        key={listing.id}
        initial={{ opacity: 0, x: 40, scale: 0.98 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: 40, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 320, damping: 30, mass: 0.85 }}
        className={`
          fixed z-[1400]
          md:right-4 md:top-[84px] md:bottom-4 ${isExpanded ? 'md:w-[min(760px,62vw)]' : 'md:w-[400px]'} md:rounded-2xl
          max-md:bottom-0 max-md:left-0 max-md:right-0 ${isExpanded ? 'max-md:h-[92dvh] max-md:max-h-[92dvh]' : 'max-md:max-h-[82dvh]'} max-md:rounded-t-2xl max-md:pb-[env(safe-area-inset-bottom)]
          bg-[#DDE3E8] border border-[#3A0F34]/12 shadow-[0_20px_60px_rgba(58,15,52,0.28)]
          flex flex-col overflow-hidden text-[#3A0F34] transition-[width,height] duration-300 ease-out
        `}
      >
        {/* Google Maps-style Hero Image / Live Satellite Preview */}
        {(() => {
          const heroImg =
            (listing as any).cover_image_url ||
            (Array.isArray((listing as any).images) && (listing as any).images[0]) ||
            null;
          const mapQuery =
            listing.lat && listing.lng
              ? `${listing.lat},${listing.lng}`
              : `${listing.name}, ${listing.address || listing.area || 'Visakhapatnam'}`;
          const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
          const googleMapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=k&z=17&ie=UTF8&iwloc=&output=embed`;
          return (
            <div className={`relative w-full ${isExpanded ? 'h-56' : 'h-40'} shrink-0 overflow-hidden bg-[#3A0F34] transition-[height] duration-300 ease-out`}>
              {/* Mobile bottom-sheet grab handle */}
              <div className="md:hidden pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-20 w-10 h-1 rounded-full bg-white/60 shadow-xs" />
              {heroImg ? (
                <img
                  src={heroImg}
                  alt={`${listing.name} location`}
                  className="w-full h-full object-cover transition-transform duration-700 hover:scale-105"
                />
              ) : (
                <iframe
                  title={`${listing.name} Google Maps preview`}
                  src={googleMapsEmbedUrl}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0 pointer-events-none scale-[1.35]"
                />
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#3A0F34]/90 via-[#3A0F34]/20 to-black/25" />
              <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setIsExpanded((v) => !v)}
                  className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer"
                  title={isExpanded ? 'Collapse view' : 'Expand view'}
                  aria-label={isExpanded ? 'Collapse view' : 'Expand view'}
                >
                  {isExpanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-8 h-8 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md text-white flex items-center justify-center transition-all duration-200 hover:scale-105 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="pointer-events-none absolute bottom-3 left-3.5 right-32">
                <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#EAAA00]">
                  <MapPin className="w-3 h-3" />
                  <span className="truncate">{listing.area || 'Visakhapatnam'}</span>
                </div>
                <div className="text-sm font-display font-extrabold text-white leading-tight truncate mt-0.5">
                  {listing.sector || TYPE_LABELS[listing.type] || 'Tech & Innovation'}
                </div>
              </div>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 hover:bg-white text-[#3A0F34] text-[10px] font-bold px-2.5 py-1 shadow-md transition-all duration-200 hover:scale-105"
                title="Open in Google Maps"
              >
                <MapPin className="w-3 h-3" />
                <span>View on Maps</span>
              </a>
            </div>
          );
        })()}

        {/* Delicate coastal ridge + wave divider between satellite hero and company title */}
        <StartupCardCoastDivider />

        {/* Header */}
        <div className="flex items-start gap-3 p-4 border-b border-[#3A0F34]/10 bg-white/40">
          <div
            className="w-14 h-14 rounded-2xl shrink-0 flex items-center justify-center text-xl font-extrabold shadow-sm overflow-hidden"
            style={{ backgroundColor: bgColor, color: textColor }}
          >
            {!logoFailed && logoSrc ? (
              <img
                src={logoSrc}
                alt={listing.name}
                className="w-full h-full object-contain p-2 rounded-2xl bg-white"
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

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display font-extrabold text-base leading-tight">
                  {listing.name}
                </h2>
                <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                  <span className="bg-[#3A0F34]/8 text-[#3A0F34] rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                    {getEntityTypeLabel(listing)}
                  </span>

                  {/* Business Model: Product or Service Based */}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wide border ${isProductBased
                      ? 'bg-emerald-500/10 text-emerald-800 border-emerald-500/25'
                      : 'bg-indigo-500/10 text-indigo-900 border-indigo-500/25'
                      }`}
                  >
                    {isProductBased ? '📦 Product' : '⚙️ Service'}
                  </span>

                  {listing.listing_tier === 'early_stage' ? (
                    <>
                      <span className="bg-[#DDE3E8] text-[#3A0F34] border border-[#3A0F34]/25 rounded-full px-2 py-0.5 text-[10px] font-bold">
                        {COPY.labels.earlyStageStartup}
                      </span>
                      {isProbationActive(listing) && (
                        <span className="bg-[#EAAA00] text-[#3A0F34] rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                          {COPY.labels.probationNew}
                        </span>
                      )}
                    </>
                  ) : listing.is_verified ? (
                    <span className="flex items-center gap-1 text-[10px] text-[#3A0F34] bg-[#DDE3E8] border border-[#3A0F34]/25 rounded-full px-2 py-0.5 font-bold">
                      <CheckCircle className="w-3 h-3 text-[#3A0F34]" />
                      <span>
                        {listing.listing_tier === 'registered'
                          ? COPY.labels.registeredCompany
                          : listing.verified_on
                            ? `Verified on ${listing.verified_on}`
                            : listing.verified_at
                              ? `Verified on ${new Date(listing.verified_at).toLocaleDateString('en-US', {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                              })}`
                              : 'Verified'}
                      </span>
                    </span>
                  ) : null}

                  {listing.show_cin_publicly && listing.public_cin && (
                    <span className="bg-[#3A0F34]/8 text-[#3A0F34] rounded-full px-2 py-0.5 text-[10px] font-mono">
                      CIN: {listing.public_cin}
                    </span>
                  )}

                  {listing.is_boosted && (
                    <span className="bg-[#EAAA00] text-[#3A0F34] rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide">
                      Featured
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Google Maps-style Photos Strip */}
          {(() => {
            const customImages: string[] = Array.isArray((listing as any).images)
              ? (listing as any).images
              : (listing as any).cover_image_url
                ? [(listing as any).cover_image_url]
                : [];
            const websiteUrl =
              listing.website &&
                !listing.website.includes('zaubacorp.com') &&
                !listing.website.includes('tracxn.com')
                ? listing.website.startsWith('http')
                  ? listing.website
                  : `https://${listing.website}`
                : null;
            const websiteShotUrl = websiteUrl
              ? `https://api.microlink.io/?url=${encodeURIComponent(websiteUrl)}&screenshot=true&meta=false&embed=screenshot.url`
              : null;
            const googlePhotosUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
              `${listing.name} ${listing.area || ''} Visakhapatnam`
            )}`;
            const streetEmbedUrl =
              listing.lat && listing.lng
                ? `https://maps.google.com/maps?q=${listing.lat},${listing.lng}&t=m&z=18&ie=UTF8&iwloc=&output=embed`
                : null;

            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34]/60">
                    Photos &amp; Views
                  </span>
                  <a
                    href={googlePhotosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] font-bold text-[#3A0F34] hover:underline flex items-center gap-1"
                  >
                    <span>All Google Maps photos</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </a>
                </div>
                <div className={`grid grid-cols-2 ${isExpanded ? 'sm:grid-cols-3' : ''} gap-2.5`}>
                  {customImages.map((imgUrl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setPreviewImage({ src: imgUrl, title: `${listing.name} — Photo ${idx + 1}` })}
                      className="relative w-full h-24 rounded-xl overflow-hidden border border-[#3A0F34]/12 bg-white shadow-xs group cursor-pointer text-left"
                    >
                      <img
                        src={imgUrl}
                        alt={`${listing.name} photo ${idx + 1}`}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                  {websiteShotUrl && websiteShotState !== 'error' && (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          src: websiteShotUrl,
                          title: `${listing.name} — Website Preview`,
                          externalUrl: websiteUrl!,
                        })
                      }
                      className="relative w-full h-24 rounded-xl overflow-hidden border border-[#3A0F34]/12 bg-[#3A0F34]/5 shadow-xs group cursor-pointer text-left"
                      title="Preview website screenshot"
                    >
                      {websiteShotState === 'loading' && (
                        <div className="absolute inset-0 bg-[#3A0F34]/10 animate-pulse flex items-center justify-center">
                          <Globe className="w-4 h-4 text-[#3A0F34]/35" />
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
                      <span className="absolute bottom-1.5 left-1.5 rounded-md bg-black/70 backdrop-blur-xs text-white text-[9px] font-semibold px-1.5 py-0.5">
                        Website Preview
                      </span>
                    </button>
                  )}
                  {streetEmbedUrl && (
                    <a
                      href={googlePhotosUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative w-full h-24 rounded-xl overflow-hidden border border-[#3A0F34]/15 bg-gradient-to-br from-[#DDE3E8] to-[#cfd8df] shadow-xs group flex flex-col items-center justify-center p-2 text-center"
                      title="Open location & Street View on Google Maps"
                    >
                      <MapPin className="w-5 h-5 text-[#3A0F34] mb-1 group-hover:scale-110 transition-transform" />
                      <span className="text-[10px] font-bold text-[#3A0F34] truncate max-w-full px-1">
                        {listing.area || 'Visakhapatnam'}
                      </span>
                      <span className="text-[9px] font-semibold text-[#3A0F34]/65">
                        Open Street View →
                      </span>
                    </a>
                  )}
                  <a
                    href={googlePhotosUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-32 h-24 shrink-0 rounded-xl border border-dashed border-[#3A0F34]/25 bg-white/50 hover:bg-white/80 flex flex-col items-center justify-center gap-1 text-center px-2 transition-colors"
                  >
                    <MapPin className="w-4 h-4 text-[#3A0F34]" />
                    <span className="text-[10px] font-bold text-[#3A0F34] leading-tight">
                      Google Maps Photos
                    </span>
                  </a>
                </div>
              </div>
            );
          })()}

          {listing.listing_tier === 'early_stage' && (
            <p className="text-[11px] font-medium text-[#3A0F34]/80 bg-[#DDE3E8] border border-[#3A0F34]/20 rounded-xl px-3 py-2">
              {COPY.labels.earlyStageSubtext}
            </p>
          )}
          {/* Out of date freshness notice */}
          {isOutOfDate && (
            <div className="flex items-center gap-2 bg-white/75 border border-[#3A0F34]/12 rounded-lg px-3 py-2 text-[11px] font-medium text-[#3A0F34]/75">
              <Info className="w-3.5 h-3.5 text-[#3A0F34]/55 shrink-0" />
              <span>May be out of date. Re-verified every 120 days.</span>
            </div>
          )}

          {/* Verification date & How we verify */}
          <div className="text-[11px] text-[#3A0F34]/70 flex items-center justify-between gap-2 flex-wrap">
            {formattedVerifiedDate ? (
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-3 h-3 text-[#10B981]" />
                <span>Last verified: {formattedVerifiedDate}</span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <CheckCircle className="w-3 h-3 text-[#3A0F34]/50" />
                <span>Directory listing</span>
              </span>
            )}
            <Link
              href="/data-and-trust"
              className="underline font-semibold text-[#3A0F34] hover:opacity-75"
            >
              How we verify
            </Link>
          </div>

          {/* Description */}
          {listing.one_liner ? (
            <div>
              <p className="text-xs font-semibold text-[#3A0F34] mb-1">{listing.one_liner}</p>
              <p className="text-xs text-[#3A0F34]/80 leading-relaxed">{listing.description}</p>
            </div>
          ) : (
            <p className="text-xs text-[#3A0F34]/80 leading-relaxed">{listing.description}</p>
          )}

          {/* Meta grid */}
          <div className="grid grid-cols-2 gap-2">
            {listing.sector && <MetaCell label="Sector" value={listing.sector} />}
            {listing.stage && <MetaCell label="Stage" value={listing.stage} />}
            {listing.area && <MetaCell label="Area" value={listing.area} />}

            {hasFounded && (
              <MetaCell
                label="Founded"
                value={String(listing.founded_year)}
                sourceUrl={listing.founded_year_source || undefined}
              />
            )}
            {hasTeam && (
              <MetaCell
                label="Team size"
                value={listing.team_size!}
                sourceUrl={listing.team_size_source || undefined}
              />
            )}
            {hasFunding && (
              <MetaCell
                label="Funding"
                value={fundingVal!}
                sourceUrl={listing.funding_source_url || undefined}
              />
            )}
          </div>

          {/* 1. Funds Gained & Stage Capital Card */}
          <div className="bg-white/70 border border-[#3A0F34]/12 rounded-xl p-3 space-y-1">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#3A0F34]/60 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-[#EAAA00]" />
                <span>Funds Gained & Capital</span>
              </span>
              {listing.stage && (
                <span className="bg-[#3A0F34]/8 text-[#3A0F34] px-2 py-0.5 rounded-full text-[9px] font-bold">
                  {listing.stage}
                </span>
              )}
            </div>
            <div className="text-xs font-bold text-[#3A0F34]">
              {fundingVal || (listing.stage ? `${listing.stage} Stage Capital` : 'Bootstrapped / Early Stage')}
            </div>
            <div className="text-[10px] text-[#3A0F34]/60">
              {listing.funding_source_url ? (
                <a
                  href={listing.funding_source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#3A0F34]"
                >
                  Verified from public records ↗
                </a>
              ) : (
                <span>Ecosystem verified data</span>
              )}
            </div>
          </div>

          {/* 2. Leadership / Founder (only shown when real data exists) */}
          {(listing.founder_name || listing.founder_linkedin || listing.linkedin_url || listing.linkedin) && (
            <div className="bg-[#3A0F34]/5 border border-[#3A0F34]/12 rounded-xl p-3 space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#3A0F34] flex items-center gap-1.5">
                <Users className="w-3 h-3 text-[#EAAA00]" />
                <span>Leadership</span>
              </div>
              {listing.founder_name && (
                <div className="text-xs font-bold text-[#3A0F34]">
                  {listing.founder_name}
                </div>
              )}
              {(listing.founder_linkedin || listing.linkedin_url || listing.linkedin) && (
                <a
                  href={listing.founder_linkedin || listing.linkedin_url || listing.linkedin || '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0077B5] hover:underline"
                >
                  <span>LinkedIn Profile ↗</span>
                </a>
              )}
            </div>
          )}

          {/* 3. Press & News Search */}
          <div className="flex items-center justify-between pt-2 border-t border-[#3A0F34]/10">
            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#3A0F34]/60 flex items-center gap-1.5">
              <Newspaper className="w-3 h-3 text-[#3A0F34]" />
              <span>News &amp; Press</span>
            </span>
            <a
              href={`https://news.google.com/search?q=${encodeURIComponent(`${listing.name} Visakhapatnam OR Vizag`)}&hl=en-IN&gl=IN&ceid=IN:en`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold text-[#3A0F34] hover:underline flex items-center gap-1"
            >
              <span>Search Google News</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          {/* Location */}
          {(listing.address || listing.area) && (
            <div className="flex items-start gap-2.5 bg-white/60 border border-[#3A0F34]/10 rounded-xl px-3.5 py-2.5 text-xs text-[#3A0F34]/85">
              <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#3A0F34]" />
              <span className="leading-snug">{listing.address || `${listing.area}, Visakhapatnam`}</span>
            </div>
          )}

          {/* Action Buttons: VISIT WEBSITE & GET DIRECTIONS (desktop inline; mobile uses sticky bar below) */}
          <div className="hidden md:flex gap-2 flex-wrap pt-1">
            {listing.lat && listing.lng && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${listing.lat},${listing.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#3A0F34]/25 bg-[#DDE3E8] hover:bg-[#3A0F34] text-[#3A0F34] hover:text-[#DDE3E8] px-3.5 py-2 text-xs font-bold transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Get directions</span>
              </a>
            )}
            {listing.website && (
              <a
                href={listing.website}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  fetch('/api/analytics', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ listingId: listing.id, event: 'website_click' }),
                  }).catch(() => { });
                }}
                className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 bg-[#3A0F34] hover:bg-[#EAAA00] text-[#DDE3E8] hover:text-[#3A0F34] rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors shadow-2xs"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>VISIT WEBSITE</span>
              </a>
            )}

            {listing.careers_url && (
              <a
                href={listing.careers_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  fetch('/api/analytics', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ listingId: listing.id, event: 'website_click' }),
                  }).catch(() => { });
                }}
                className="flex-1 min-w-[110px] flex items-center justify-center gap-1.5 bg-white border border-[#3A0F34]/20 hover:border-[#3A0F34] text-[#3A0F34] rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider transition-colors shadow-2xs"
              >
                <Briefcase className="w-3.5 h-3.5 text-teal-700" />
                <span>CAREERS</span>
              </a>
            )}
          </div>

          {/* Secondary Links: LinkedIn */}
          {(listing.linkedin_url || listing.linkedin) && (
            <div className="pt-0.5">
              <a
                href={listing.linkedin_url || listing.linkedin || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[11px] text-[#3A0F34]/70 hover:text-[#3A0F34] font-medium"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9h2.77v8.37H6.46v-8.37M7.84 6.7a1.61 1.61 0 1 0 0 3.22 1.61 1.61 0 0 0 0-3.22Z" />
                </svg>
                <span>Company LinkedIn ↗</span>
              </a>
            </div>
          )}

          {/* Traceable Source Line */}
          <div className="pt-2 border-t border-[#3A0F34]/10 text-[11px] text-[#3A0F34]/70 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[#3A0F34]/50 shrink-0" />
            <span>Source: </span>
            {primarySource?.source_url ? (
              <a
                href={primarySource.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 hover:text-[#3A0F34] font-medium flex items-center gap-1"
              >
                <span>{sourceLabel}</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </a>
            ) : (
              <span className="font-medium">{sourceLabel}</span>
            )}
          </div>

          {/* Full profile button */}
          <div className="pt-2 flex items-center gap-2">
            <a
              href={`/startup/${listing.slug || listing.id}`}
              className="relative z-10 flex-1 flex items-center justify-center gap-2 bg-[#3A0F34] hover:bg-[#EAAA00] text-[#DDE3E8] hover:text-[#3A0F34] rounded-full py-2.5 text-xs font-bold uppercase tracking-wider transition-colors shadow-2xs cursor-pointer"
            >
              <span>Full profile</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              className="flex items-center justify-center px-4 py-2.5 bg-white/70 border border-[#3A0F34]/20 hover:border-[#3A0F34] rounded-full text-xs font-bold text-[#3A0F34] transition-colors cursor-pointer"
            >
              Share
            </button>
          </div>

          {/* Claim / Report / Remove links */}
          <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] text-[#3A0F34]/70 pt-3 border-t border-[#3A0F34]/10">
            <Link
              href={`/dashboard?claim=${listing.slug}`}
              className="hover:text-[#3A0F34] font-semibold underline"
            >
              Claim this listing
            </Link>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setReportModalKind('incorrect_data')}
                className="hover:text-[#3A0F34] flex items-center gap-1 cursor-pointer min-h-[32px]"
              >
                <Flag className="w-3 h-3" />
                <span>Report wrong data</span>
              </button>
              <button
                type="button"
                onClick={() => setReportModalKind('remove_listing')}
                className="hover:text-red-700 flex items-center gap-1 cursor-pointer min-h-[32px]"
              >
                <Trash2 className="w-3 h-3" />
                <span>Remove my listing</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sticky Mobile Bottom CTA Bar: Thumb-friendly Directions + Website */}
        {(listing.website || (listing.lat && listing.lng)) && (
          <div className="md:hidden shrink-0 border-t border-[#3A0F34]/12 bg-[#DDE3E8]/95 backdrop-blur-md px-4 py-2.5 flex items-center gap-2">
            {listing.lat && listing.lng && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${listing.lat},${listing.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#3A0F34]/25 bg-white/80 text-[#3A0F34] px-3.5 py-2 text-xs font-bold active:scale-95"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Directions</span>
              </a>
            )}
            {listing.website && (
              <a
                href={listing.website}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  fetch('/api/analytics', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ listingId: listing.id, event: 'website_click' }),
                  }).catch(() => {});
                }}
                className="min-h-[40px] flex-1 inline-flex items-center justify-center gap-1.5 bg-[#3A0F34] text-[#DDE3E8] rounded-xl px-4 py-2 text-xs font-bold active:scale-95"
              >
                <Globe className="w-3.5 h-3.5 text-[#EAAA00]" />
                <span>Visit Website</span>
              </a>
            )}
          </div>
        )}
      </motion.div>

      {reportModalKind && (
        <ReportModal
          listing={listing}
          initialKind={reportModalKind}
          onClose={() => setReportModalKind(null)}
        />
      )}

      {showShareModal && (
        <ShareModal
          title={`${listing.name} on Vizag Startup Map`}
          description={listing.one_liner || listing.description}
          url={`https://vizag-startup-map.vercel.app/?startup=${listing.slug}`}
          onClose={() => setShowShareModal(false)}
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
            className="bg-[#DDE3E8] rounded-2xl border border-[#3A0F34]/20 max-w-2xl w-full overflow-hidden shadow-2xl"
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
    </>
  );
};
