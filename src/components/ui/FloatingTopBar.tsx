'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import {
  Search,
  SlidersHorizontal,
  LayoutGrid,
  Map as MapIcon,
  Zap,
  Plus,
  X,
  Briefcase,
} from 'lucide-react';
import { Listing, Job, FilterState } from '@/types';

interface FloatingTopBarProps {
  listings: Listing[];
  jobs: Job[];
  filters: FilterState;
  activeFilterCount: number;
  viewMode: 'map' | 'grid';
  hasSampleData?: boolean;
  onFilterChange: (updates: Partial<FilterState>) => void;
  onViewModeChange: (mode: 'map' | 'grid') => void;
  onFilterPanelOpen: () => void;
  onBoostClick?: () => void;
  onSelectListing: (listing: Listing) => void;
  onOpenJobsPanel?: () => void;
}

export const FloatingTopBar: React.FC<FloatingTopBarProps> = ({
  listings,
  jobs,
  filters,
  activeFilterCount,
  viewMode,
  hasSampleData = false,
  onFilterChange,
  onViewModeChange,
  onFilterPanelOpen,
  onBoostClick,
  onSelectListing,
  onOpenJobsPanel,
}) => {
  const [searchQuery, setSearchQuery] = useState(filters.search || '');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [hiringOnly, setHiringOnly] = useState(filters.hiringOnly || false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Ctrl+K / Cmd+K focuses search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  // Keep input synced with external filter resets
  useEffect(() => {
    setSearchQuery(filters.search || '');
  }, [filters.search]);

  // Build live suggestions grouped by category
  const suggestions = React.useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) return null;
    const q = searchQuery.toLowerCase().trim();

    const startups = listings
      .filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          (l.sector && l.sector.toLowerCase().includes(q)) ||
          (l.area && l.area.toLowerCase().includes(q)) ||
          (l.address && l.address.toLowerCase().includes(q)) ||
          (l.one_liner && l.one_liner.toLowerCase().includes(q)) ||
          (l.description && l.description.toLowerCase().includes(q))
      )
      .slice(0, 6);

    const areas = ['Rushikonda', 'Madhurawada', 'MVP Colony', 'Siripuram', 'Dwaraka Nagar', 'Beach Road', 'Asilmetta', 'Gajuwaka']
      .filter((a) => a.toLowerCase().includes(q))
      .slice(0, 3);

    const sectors = ['AI', 'SaaS', 'Fintech', 'Edtech', 'Healthtech', 'Deeptech', 'IT Services', 'Software', 'Coworking']
      .filter((s) => s.toLowerCase().includes(q))
      .slice(0, 3);

    if (!startups.length && !areas.length && !sectors.length) return null;
    return { startups, areas, sectors };
  }, [searchQuery, listings]);

  const hiringCount = listings.filter((l) => (l.jobs_count || 0) > 0).length;
  const totalJobs = jobs.length;

  const handleHiringToggle = () => {
    const next = !hiringOnly;
    setHiringOnly(next);
    onFilterChange({ hiringOnly: next });
  };

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onFilterChange({ search: value });
    setShowSuggestions(value.length >= 2);
  };

  const handleSelectSuggestion = (listing: Listing) => {
    setSearchQuery(listing.name);
    setShowSuggestions(false);
    onSelectListing(listing);
  };

  const handleAreaSuggestion = (area: string) => {
    setSearchQuery(area);
    setShowSuggestions(false);
    onFilterChange({ area, search: '' });
  };

  const handleSectorSuggestion = (sector: string) => {
    setSearchQuery(sector);
    setShowSuggestions(false);
    onFilterChange({ sector, search: '' });
  };

  return (
    <div className="absolute top-3 left-3 right-3 sm:top-4 sm:left-4 sm:right-auto md:max-w-[calc(100%-176px)] lg:left-1/2 lg:-translate-x-1/2 lg:w-full lg:max-w-[680px] z-[1100] flex flex-col items-center gap-2 pointer-events-none">
      {/* ── Main pill ── */}
      <div className="pointer-events-auto w-full bg-white/90 backdrop-blur-xl border border-[#3A0F34]/20 rounded-2xl shadow-[0_8px_30px_rgba(58,15,52,0.14)] flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {/* Logo mark + short name */}
          <Link href="/" className="flex items-center gap-1.5 shrink-0 select-none group">
            <svg width="22" height="22" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M32 61C32 61 10 40 10 24a22 22 0 0 1 44 0C54 40 32 61 32 61Z" fill="#3A0F34"/>
              <path d="M23 29a9 9 0 0 1 18 0Z" fill="#EAAA00"/>
              <path d="M20 34q3-3 6 0t6 0t6 0t6 0" stroke="#DDE3E8" strokeWidth="2" fill="none" strokeLinecap="round"/>
              <path d="M24 39q2.5-2.5 5 0t5 0t5 0" stroke="#DDE3E8" strokeWidth="2" fill="none" strokeLinecap="round"/>
            </svg>
            <span className="font-display font-extrabold text-sm text-[#3A0F34] tracking-[-0.02em] hidden md:inline">
              Vizag Startups
            </span>
          </Link>

          <div className="w-px h-5 bg-[#3A0F34]/15 shrink-0" />

          {/* Search field */}
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#3A0F34]/50 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => searchQuery.length >= 2 && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setShowSuggestions(false);
                  inputRef.current?.blur();
                } else if (e.key === 'Enter' && suggestions?.startups?.length) {
                  e.preventDefault();
                  handleSelectSuggestion(suggestions.startups[0]);
                }
              }}
              placeholder="Search startups or areas..."
              className="w-full bg-transparent pl-7 pr-6 py-1 text-sm text-[#3A0F34] placeholder-[#3A0F34]/45 outline-none"
              aria-label="Search startups, companies, areas, or sectors"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => { setSearchQuery(''); onFilterChange({ search: '' }); setShowSuggestions(false); }}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-[#3A0F34]/40 hover:text-[#3A0F34] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[9px] font-mono font-semibold text-[#3A0F34]/45 bg-[#3A0F34]/5 border border-[#3A0F34]/12 rounded-md absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none">
                Ctrl K
              </kbd>
            )}

          {/* Live suggestions dropdown */}
          {showSuggestions && suggestions && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-[#DDE3E8] border border-[#3A0F34]/15 rounded-2xl shadow-[0_8px_32px_rgba(58,15,52,0.18)] overflow-y-auto max-h-[60dvh] z-50 fade-in">
              {suggestions.startups.length > 0 && (
                <div>
                  <div className="px-3 pt-2.5 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#3A0F34]/50">Startups</div>
                  {suggestions.startups.map((l) => {
                    const q = searchQuery.toLowerCase().trim();
                    const nameMatch = l.name.toLowerCase().includes(q);
                    const matchHint = !nameMatch
                      ? l.sector?.toLowerCase().includes(q)
                        ? `Matched sector: ${l.sector}`
                        : l.area?.toLowerCase().includes(q)
                        ? `Matched area: ${l.area}`
                        : l.one_liner?.toLowerCase().includes(q)
                        ? l.one_liner
                        : l.description?.toLowerCase().includes(q)
                        ? l.description
                        : null
                      : null;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onMouseDown={() => handleSelectSuggestion(l)}
                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-[#3A0F34]/6 text-left cursor-pointer transition-colors"
                      >
                        <div className="w-7 h-7 rounded-lg bg-[#3A0F34] text-[#EAAA00] flex items-center justify-center text-xs font-bold shrink-0">
                          {l.name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[#3A0F34] truncate">{l.name}</div>
                          <div className="text-[10px] text-[#3A0F34]/60 truncate">
                            {l.area} · {l.sector}
                            {matchHint ? ` · Matches "${searchQuery.trim()}"` : ''}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
              {suggestions.areas.length > 0 && (
                <div>
                  <div className="px-3 pt-2 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#3A0F34]/50">Areas</div>
                  {suggestions.areas.map((a) => (
                    <button key={a} type="button" onMouseDown={() => handleAreaSuggestion(a)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#3A0F34]/6 text-sm text-[#3A0F34] cursor-pointer">
                      📍 {a}
                    </button>
                  ))}
                </div>
              )}
              {suggestions.sectors.length > 0 && (
                <div>
                  <div className="px-3 pt-2 pb-1 text-[9px] font-bold uppercase tracking-[0.18em] text-[#3A0F34]/50">Sectors</div>
                  {suggestions.sectors.map((s) => (
                    <button key={s} type="button" onMouseDown={() => handleSectorSuggestion(s)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-[#3A0F34]/6 text-sm text-[#3A0F34] cursor-pointer">
                      🏷 {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          </div>
        </div>

        {/* Controls row: Filters + Map/Grid with clear labels */}
        <div className="flex items-center justify-between sm:justify-end gap-1.5 pt-1.5 sm:pt-0 border-t sm:border-t-0 border-[#3A0F34]/10 shrink-0">
          {/* Filter button with label & count badge */}
          <button
            type="button"
            onClick={onFilterPanelOpen}
            className="relative shrink-0 h-8 px-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs font-bold text-[#3A0F34] bg-[#3A0F34]/6 hover:bg-[#3A0F34]/12 transition-colors cursor-pointer"
            aria-label={`Filters${activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#EAAA00] text-[#3A0F34] text-[10px] font-extrabold leading-none">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="hidden sm:block w-px h-5 bg-[#3A0F34]/15 shrink-0" />

          {/* Map / Grid toggle with clear labels */}
          <div className="shrink-0 flex items-center bg-[#3A0F34]/8 rounded-xl p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange('map')}
              className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
                viewMode === 'map' ? 'bg-[#3A0F34] text-[#DDE3E8]' : 'text-[#3A0F34] hover:bg-[#3A0F34]/10'
              }`}
              aria-label="Map view"
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>Map</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange('grid')}
              className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1 text-[11px] font-bold transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#3A0F34] text-[#DDE3E8]' : 'text-[#3A0F34] hover:bg-[#3A0F34]/10'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
