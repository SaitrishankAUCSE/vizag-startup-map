'use client';

import React, { useState, useCallback, useEffect } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Share2, Plus, MessageSquare, Calendar, MapPin, ExternalLink, Download, X } from 'lucide-react';
import { CartoonButton } from '@/components/ui/cartoon-button';
import { Listing, Job, EventItem, FilterState, PublicStats } from '@/types';
import { FloatingTopBar } from '@/components/ui/FloatingTopBar';
import { FilterPanel } from '@/components/ui/FilterPanel';
import { StartupDetailCard } from '@/components/ui/StartupDetailCard';
import { FloatingCreatorCard } from '@/components/ui/FloatingCreatorCard';
import { ShareModal } from '@/components/ui/ShareModal';
import { CommunitySurveyWidget } from '@/components/ui/CommunitySurveyWidget';
import { MapPuzzleIntro } from '@/components/ui/MapPuzzleIntro';
import { FEATURES } from '@/config/features';
import { MAP_CONFIG } from '@/config/map';

// SSR-disabled map (MapLibre requires browser APIs)
const FullScreenMap = dynamic(
  () => import('@/components/map/FullScreenMap').then((m) => m.FullScreenMap),
  {
    ssr: false,
    loading: () => (
      <div className="absolute inset-0 bg-[#DDE3E8] flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-3 animate-pulse">
          <div className="h-10 rounded-full bg-[#3A0F34]/10" />
          <div className="h-64 rounded-2xl bg-[#3A0F34]/10" />
        </div>
      </div>
    ),
  }
);

interface LandingMapViewProps {
  initialListings: Listing[];
  initialJobs: Job[];
  initialEvents?: EventItem[];
  initialStats?: PublicStats;
}

const DEFAULT_FILTERS: FilterState = {
  type: 'all',
  area: 'all',
  stage: 'all',
  sector: 'all',
  hiringOnly: false,
  showEvents: false,
  search: '',
};

function applyFilters(listings: Listing[], jobs: Job[], filters: FilterState): Listing[] {
  let result = listings;

  if (filters.search?.trim()) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        (l.description && l.description.toLowerCase().includes(q)) ||
        (l.one_liner && l.one_liner.toLowerCase().includes(q)) ||
        l.area.toLowerCase().includes(q) ||
        (l.sector && l.sector.toLowerCase().includes(q))
    );
  }
  if (filters.type && filters.type !== 'all') {
    const t = filters.type.toLowerCase().trim();
    result = result.filter((l) => l.type.toLowerCase() === t);
  }
  if (filters.area && filters.area !== 'all') {
    const a = filters.area.toLowerCase().trim();
    result = result.filter((l) => (l.area || '').toLowerCase() === a);
  }
  if (filters.sector && filters.sector !== 'all') {
    const s = filters.sector.toLowerCase().trim();
    result = result.filter((l) => (l.sector || '').toLowerCase().includes(s));
  }
  if (filters.stage && filters.stage !== 'all') {
    const st = filters.stage.toLowerCase().trim();
    result = result.filter((l) => (l.stage || '').toLowerCase() === st);
  }
  if (filters.hiringOnly) {
    result = result.filter((l) => (l.jobs_count || 0) > 0);
  }

  // Explicit job role filters (never include "unknown" jobs under these chips)
  if (filters.fresherOnly || filters.internshipOnly || filters.remoteOnly) {
    const matchingListingIds = new Set(
      jobs
        .filter((j) => {
          if (!j.is_active) return false;
          if (filters.fresherOnly && j.experience_level !== 'fresher') return false;
          if (filters.internshipOnly && j.employment_type !== 'internship') return false;
          if (filters.remoteOnly && j.work_mode !== 'remote') return false;
          return true;
        })
        .map((j) => j.listing_id)
    );
    result = result.filter((l) => matchingListingIds.has(l.id));
  }

  return result;
}

function countActiveFilters(filters: FilterState): number {
  let n = 0;
  if (filters.type && filters.type !== 'all') n++;
  if (filters.area && filters.area !== 'all') n++;
  if (filters.sector && filters.sector !== 'all') n++;
  if (filters.stage && filters.stage !== 'all') n++;
  if (filters.hiringOnly) n++;
  if (filters.fresherOnly) n++;
  if (filters.internshipOnly) n++;
  if (filters.remoteOnly) n++;
  if (filters.search?.trim()) n++;
  return n;
}

export const LandingMapView: React.FC<LandingMapViewProps> = ({
  initialListings,
  initialJobs,
  initialEvents = [],
  initialStats,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [showFilterPanel, setShowFilterPanel] = useState(false);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(
    searchParams.get('startup') || null
  );
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [showJobsPanel, setShowJobsPanel] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [coastalTourActive, setCoastalTourActive] = useState(false);
  const [coastalStopIndex, setCoastalStopIndex] = useState(0);

  const filteredListings = applyFilters(initialListings, initialJobs, filters);
  const activeFilterCount = countActiveFilters(filters);
  const selectedListing = selectedSlug
    ? initialListings.find((l) => l.slug === selectedSlug) || null
    : null;

  // Real-time dynamic counts from database/stats
  const hiringCount =
    initialStats?.companies_hiring ??
    initialListings.filter((l) => (l.jobs_count || 0) > 0).length;

  const currentStop = MAP_CONFIG.coastalTourStops[coastalStopIndex];
  const stopListings = initialListings.filter((l) => l.area === currentStop?.area);
  const stopSectors = Array.from(
    new Set(stopListings.map((l) => l.sector).filter(Boolean))
  ).slice(0, 2);

  const handleStartCoastalTour = useCallback(() => {
    setCoastalStopIndex(0);
    setCoastalTourActive(true);
    setSelectedSlug(null);
    setShowJobsPanel(false);
  }, []);

  const handleNextCoastalStop = useCallback(() => {
    if (coastalStopIndex < MAP_CONFIG.coastalTourStops.length - 1) {
      setCoastalStopIndex((i) => i + 1);
    } else {
      setCoastalTourActive(false);
    }
  }, [coastalStopIndex]);

  const handleExitCoastalTour = useCallback(() => {
    setCoastalTourActive(false);
  }, []);

  // Sync URL when selection changes

  // Hydrate filters from URL & keep URL synced
  useEffect(() => {
    const type = searchParams.get('type');
    const area = searchParams.get('area');
    const sector = searchParams.get('sector');
    const stage = searchParams.get('stage');
    const q = searchParams.get('q');
    const fresher = searchParams.get('freshers') === '1';
    const internship = searchParams.get('internships') === '1';
    const remote = searchParams.get('remote') === '1';
    if (type || area || sector || stage || q || fresher || internship || remote) {
      setFilters((prev) => ({
        ...prev,
        ...(type ? { type } : {}),
        ...(area ? { area } : {}),
        ...(sector ? { sector } : {}),
        ...(stage ? { stage } : {}),
        ...(q ? { search: q } : {}),
        fresherOnly: fresher,
        internshipOnly: internship,
        remoteOnly: remote,
      }));
    }
  }, [searchParams]);

  const handleFilterChange = useCallback((updates: Partial<FilterState>) => {
    setFilters((prev) => {
      const next = { ...prev, ...updates };
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        if (next.fresherOnly) params.set('freshers', '1');
        else params.delete('freshers');
        if (next.internshipOnly) params.set('internships', '1');
        else params.delete('internships');
        if (next.remoteOnly) params.set('remote', '1');
        else params.delete('remote');
        const qs = params.toString();
        window.history.replaceState(null, '', qs ? `?${qs}` : window.location.pathname);
      }
      return next;
    });
  }, []);

  const handleClearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const handleSelectListing = useCallback((listing: Listing) => {
    setSelectedSlug(listing.slug);
    setSelectedEvent(null);
    setShowJobsPanel(false);
    setShowFilterPanel(false);
    setCoastalTourActive(false);
  }, []);

  const handleSelectEvent = useCallback((event: EventItem) => {
    setSelectedEvent(event);
    setSelectedSlug(null);
    setShowJobsPanel(false);
    setShowFilterPanel(false);
    setCoastalTourActive(false);
  }, []);

  const handleDeselectListing = useCallback(() => {
    setSelectedSlug(null);
    setSelectedEvent(null);
  }, []);

  // Desktop & keyboard polish: Escape closes open overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (showShareModal) {
        setShowShareModal(false);
      } else if (showSurveyModal) {
        setShowSurveyModal(false);
      } else if (showFilterPanel) {
        setShowFilterPanel(false);
      } else if (selectedSlug || selectedEvent) {
        setSelectedSlug(null);
        setSelectedEvent(null);
      } else if (coastalTourActive) {
        setCoastalTourActive(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showShareModal, showSurveyModal, showFilterPanel, selectedSlug, selectedEvent, coastalTourActive]);

  const handleViewModeChange = useCallback(
    (mode: 'map' | 'grid') => {
      if (mode === 'grid') {
        const params = new URLSearchParams();
        if (filters.type && filters.type !== 'all') params.set('type', filters.type);
        if (filters.area && filters.area !== 'all') params.set('area', filters.area);
        if (filters.sector && filters.sector !== 'all') params.set('sector', filters.sector);
        if (filters.stage && filters.stage !== 'all') params.set('stage', filters.stage);
        if (filters.search?.trim()) params.set('q', filters.search.trim());
        const qs = params.toString();
        window.location.assign(qs ? `/grid?${qs}` : '/grid');
      }
    },
    [filters]
  );

  const handleSharePage = useCallback(() => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, []);

  // Format "Data updated X minutes/hours/days ago"
  const minutesAgo = (() => {
    if (!initialStats?.last_updated_at) return null;
    const diffMs = Date.now() - new Date(initialStats.last_updated_at).getTime();
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  })();

  return (
    <div className="fixed inset-0 w-full h-[100dvh] overflow-hidden" role="main">
      <MapPuzzleIntro />
      {/* ── Full-screen map ── */}
      <FullScreenMap
        listings={filteredListings}
        events={initialEvents}
        showEvents={Boolean(filters.showEvents)}
        selectedSlug={selectedSlug}
        onSelectListing={handleSelectListing}
        onSelectEvent={handleSelectEvent}
        onDeselectListing={handleDeselectListing}
        coastalTourActive={coastalTourActive}
        coastalStopIndex={coastalStopIndex}
      />

      {/* ── Floating top bar (search + filters + toggle + boost) ── */}
      <FloatingTopBar
        listings={initialListings}
        jobs={initialJobs}
        filters={filters}
        activeFilterCount={activeFilterCount}
        viewMode="map"
        hasSampleData={false}
        onFilterChange={handleFilterChange}
        onViewModeChange={handleViewModeChange}
        onFilterPanelOpen={() => setShowFilterPanel((v) => !v)}
        onSelectListing={handleSelectListing}
        onOpenJobsPanel={() => setShowJobsPanel(true)}
      />

      {/* ── Filter panel (appears below top bar) ── */}
      {showFilterPanel && (
        <FilterPanel
          filters={filters}
          onFilterChange={handleFilterChange}
          onClose={() => setShowFilterPanel(false)}
          onClearAll={handleClearFilters}
          totalResults={filteredListings.length}
        />
      )}

      {/* ── Top-Right Dedicated Action: Submit Startup ── */}
      <div className="absolute top-[66px] right-3 sm:top-4 sm:right-4 z-[1100] flex items-center gap-2 pointer-events-auto scale-90 sm:scale-100 origin-top-right">
        <CartoonButton
          label="Submit Startup"
          href="/submit"
          variant="aubergine"
          size="sm"
          icon={<Plus className="w-3.5 h-3.5 stroke-[2.5]" />}
          iconPosition="left"
          aria-label="Submit your startup to Vizag Startup Map"
        />
      </div>

      {/* ── Non-intrusive empty filter toast ── */}
      {filteredListings.length === 0 && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-[1150] pointer-events-auto bg-[#DDE3E8]/95 border border-[#3A0F34]/20 rounded-full px-5 py-2.5 shadow-lg backdrop-blur-md flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <span className="text-xs text-[#3A0F34] font-medium">
            No startups match this filter.
          </span>
          <button
            type="button"
            onClick={handleClearFilters}
            className="text-xs font-bold text-[#3A0F34] underline hover:text-[#EAAA00] cursor-pointer"
          >
            Clear filters
          </button>
          <span className="text-[#3A0F34]/30">|</span>
          <Link
            href="/submit"
            className="text-xs font-bold text-[#3A0F34] hover:text-[#EAAA00] flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3 h-3 stroke-[2.5]" />
            Submit one
          </Link>
        </div>
      )}

      {/* ── Startup detail card ── */}
      {selectedListing && (
        <StartupDetailCard
          listing={selectedListing}
          jobs={initialJobs}
          onClose={handleDeselectListing}
        />
      )}

      {/* ── Event detail card (when event pin clicked) ── */}
      {selectedEvent && (
        <div
          className="fixed z-[1300] md:left-4 md:top-[108px] md:w-[350px] max-md:bottom-0 max-md:left-0 max-md:right-0 max-md:rounded-t-2xl md:rounded-2xl bg-[#DDE3E8] border border-[#3A0F34]/20 shadow-[0_12px_48px_rgba(58,15,52,0.25)] p-5 text-[#3A0F34] space-y-3"
          role="dialog"
          aria-label={selectedEvent.title}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAAA00] text-[#3A0F34] text-[10px] font-bold uppercase tracking-wider">
              {selectedEvent.type.replace('_', ' ')} · {selectedEvent.cost_text}
            </span>
            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              aria-label="Close event card"
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#3A0F34]/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <h3 className="font-display font-extrabold text-lg leading-snug">
            {selectedEvent.title}
          </h3>
          <p className="text-xs text-[#3A0F34]/80 leading-relaxed">
            {selectedEvent.short_description}
          </p>
          <div className="space-y-1.5 text-xs text-[#3A0F34]/85">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              <span>
                {new Date(selectedEvent.start_at).toLocaleString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                  timeZone: 'Asia/Kolkata',
                })}{' '}
                IST
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{selectedEvent.venue_name}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#3A0F34]/15">
            <a
              href={`/api/events/${selectedEvent.slug}/ics`}
              download={`${selectedEvent.slug}.ics`}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#EAAA00] text-[#3A0F34] text-xs font-bold"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Add to calendar</span>
            </a>
            <a
              href={selectedEvent.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] text-xs font-bold"
            >
              <span>Event page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* ── Coastal Tour Stop Card ── */}
      {coastalTourActive && currentStop && (
        <div className="absolute top-24 right-4 z-[1200] max-w-[280px] bg-[#DDE3E8] border border-[#3A0F34]/20 rounded-2xl p-4 shadow-xl text-[#3A0F34] animate-in fade-in">
          <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#EAAA00] bg-[#3A0F34] px-2 py-0.5 rounded-full inline-block mb-1.5">
            Coastal Tour · Stop {coastalStopIndex + 1} of {MAP_CONFIG.coastalTourStops.length}
          </div>
          <h3 className="font-display font-extrabold text-base leading-tight">
            {currentStop.name}
          </h3>
          <p className="text-xs text-[#3A0F34]/70 mt-1">
            <strong>{stopListings.length}</strong> listings in this area.
          </p>
          {Array.isArray(stopSectors) && stopSectors.length > 0 && (
            <p className="text-[11px] text-[#3A0F34]/80 mt-0.5">
              Top sectors: <span className="font-semibold">{stopSectors.join(', ')}</span>
            </p>
          )}
          <div className="flex gap-2 mt-3 pt-2 border-t border-[#3A0F34]/15">
            <button
              type="button"
              onClick={handleNextCoastalStop}
              className="flex-1 bg-[#EAAA00] text-[#3A0F34] hover:bg-[#3A0F34] hover:text-[#EAAA00] font-bold text-xs py-1.5 px-3 rounded-full transition-colors cursor-pointer"
            >
              {coastalStopIndex < MAP_CONFIG.coastalTourStops.length - 1 ? 'Next stop →' : 'Finish tour ✓'}
            </button>
            <button
              type="button"
              onClick={handleExitCoastalTour}
              className="border border-[#3A0F34]/25 text-[#3A0F34] hover:bg-[#3A0F34]/10 text-xs font-semibold py-1.5 px-2.5 rounded-full transition-colors cursor-pointer"
            >
              Exit
            </button>
          </div>
        </div>
      )}

      {/* ── Bottom left: Stats/links above compact Developed By badge in bottom-left corner ── */}
      <div className="absolute bottom-3 left-3 sm:bottom-5 sm:left-4 z-[1100] flex flex-col items-start gap-1.5 sm:gap-2 max-w-[calc(100vw-72px)] sm:max-w-[460px]">
        {/* Link row: Sculpted Geometric Micro-Cards (above creator badge on mobile, below on desktop) */}
        <div className="flex flex-wrap items-center gap-1 sm:gap-1.5 sm:order-2">
          <div className="bg-white/95 backdrop-blur-md border border-[#3A0F34]/18 text-[#3A0F34] rounded-lg sm:rounded-xl px-2 sm:px-3 py-1 sm:py-1.5 text-[8.5px] sm:text-[10px] font-display font-extrabold uppercase tracking-wider flex items-center gap-1 shadow-xs">
            <span>
              {initialListings.length} total ·{' '}
              {initialListings.filter((l) => l.type === 'startup').length} companies ·{' '}
              {initialListings.filter((l) => l.type === 'incubator').length} incubators ·{' '}
              {initialListings.filter((l) => l.type !== 'startup' && l.type !== 'incubator').length} hubs
            </span>
          </div>
          {[
            { href: '/about', label: 'About', hideMobile: false },
            { href: '/for-founders', label: 'Founders', hideMobile: false },
            { href: '/add-startup?suggest=1', label: 'Suggest a startup', hideMobile: true },
          ].map(({ href, label, hideMobile }) => (
            <Link
              key={href}
              href={href}
              className={`${hideMobile ? 'hidden sm:inline-flex' : 'inline-flex'} bg-white/90 hover:bg-[#3A0F34] border border-[#3A0F34]/18 hover:border-[#3A0F34] backdrop-blur-md text-[#3A0F34] hover:text-[#DDE3E8] rounded-lg sm:rounded-xl px-2 sm:px-3 py-1 sm:py-1.5 text-[8.5px] sm:text-[10px] font-display font-extrabold uppercase tracking-wider transition-all duration-200 shadow-xs active:scale-95`}
            >
              {label}
            </Link>
          ))}
        </div>

        {/* Creator badge pinned at bottom-left corner on mobile */}
        <div className="sm:order-1 max-w-full">
          {FEATURES.creatorCard && initialListings.length > 0 && (
            <FloatingCreatorCard
              totalListings={initialListings.length}
              hiringCount={hiringCount}
              onOpen={handleDeselectListing}
            />
          )}
        </div>
      </div>

      {/* ── Bottom right: Unified mobile action pill + desktop action row ── */}
      <div className="absolute bottom-[268px] right-3 sm:bottom-5 sm:right-12 z-[1100] flex flex-col sm:flex-row items-end sm:items-center gap-0 sm:gap-2 max-sm:bg-white/95 max-sm:backdrop-blur-md max-sm:border max-sm:border-[#3A0F34]/18 max-sm:rounded-xl max-sm:shadow-[0_6px_24px_rgba(58,15,52,0.14)] max-sm:overflow-hidden">
        {minutesAgo && (
          <div className="hidden sm:flex items-center gap-1.5 bg-white border border-[#3A0F34]/20 text-[#3A0F34] rounded-xl px-3 py-1.5 text-[10px] font-medium shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
            <span>Data updated {minutesAgo}</span>
          </div>
        )}
        {FEATURES.coastalTour && !coastalTourActive && (
          <button
            type="button"
            onClick={handleStartCoastalTour}
            className="w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:bg-white/85 hover:bg-[#3A0F34] sm:border sm:border-[#3A0F34]/20 hover:border-[#3A0F34] sm:backdrop-blur-md text-[#3A0F34] hover:text-[#EAAA00] sm:rounded-xl sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-display font-extrabold uppercase tracking-wider transition-all duration-200 sm:shadow-xs cursor-pointer max-sm:border-b max-sm:border-[#3A0F34]/12"
            aria-label="Start coastal tour"
          >
            <span>🌊</span> <span className="hidden sm:inline">Coastal tour</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowShareModal(true)}
          className="w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:bg-white/85 hover:bg-[#3A0F34] sm:border sm:border-[#3A0F34]/20 hover:border-[#3A0F34] sm:backdrop-blur-md text-[#3A0F34] hover:text-[#DDE3E8] sm:rounded-xl sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-display font-extrabold uppercase tracking-wider transition-all duration-200 sm:shadow-xs cursor-pointer max-sm:border-b max-sm:border-[#3A0F34]/12"
          aria-label="Share this map"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Share</span>
        </button>
        <button
          type="button"
          onClick={() => setShowSurveyModal(true)}
          className="w-9 h-9 sm:w-auto sm:h-auto flex items-center justify-center gap-1.5 sm:bg-white/85 hover:bg-[#3A0F34] sm:border sm:border-[#3A0F34]/20 hover:border-[#3A0F34] sm:backdrop-blur-md text-[#3A0F34] hover:text-[#EAAA00] sm:rounded-xl sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-display font-extrabold uppercase tracking-wider transition-all duration-200 sm:shadow-xs cursor-pointer"
          aria-label="Give feedback on the map"
        >
          <MessageSquare className="w-3.5 h-3.5 text-[#EAAA00]" />
          <span className="hidden sm:inline">Feedback</span>
        </button>
      </div>

      {/* ── Multi-Platform Share Modal ── */}
      {showShareModal && (
        <ShareModal
          title="Vizag Startup Map — Visakhapatnam Tech Ecosystem"
          url={typeof window !== 'undefined' ? window.location.href : 'https://vizag-startup-map.vercel.app'}
          description="Explore startups, investors, incubators, campuses, and coworking spaces across Visakhapatnam."
          onClose={() => setShowShareModal(false)}
        />
      )}

      {/* ── Community Pulse Survey Dialog (Triggered cleanly from bottom-right Feedback action) ── */}
      <CommunitySurveyWidget
        isOpen={showSurveyModal}
        onClose={() => setShowSurveyModal(false)}
      />
    </div>
  );
};
