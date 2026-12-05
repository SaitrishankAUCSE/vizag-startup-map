'use client';

import React, { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { EventItem, EventType } from '@/types';
import { AREAS } from '@/config/constants';
import { COPY } from '@/content/copy';
import { isEventUpcoming, isEventThisWeek } from '@/lib/events/ics';
import { NewsletterSignupInline } from '@/components/ui/NewsletterSignupInline';
import {
  Calendar,
  MapPin,
  ExternalLink,
  Download,
  Plus,
  List,
  CalendarDays,
  X,
  CheckCircle2,
  AlertCircle,
  Clock,
} from 'lucide-react';

interface EventsClientProps {
  initialEvents: EventItem[];
}

const EVENT_TYPE_LABELS: Record<EventType, string> = {
  demo_day: 'Demo Day',
  hackathon: 'Hackathon',
  meetup: 'Meetup',
  workshop: 'Workshop',
  conference: 'Conference',
  other: 'Other',
};

export function EventsClient({ initialEvents }: EventsClientProps) {
  const te = useTranslations('events');
  const [scopeTab, setScopeTab] = useState<'upcoming' | 'archive'>('upcoming');
  const [viewMode, setViewMode] = useState<'list' | 'month'>('list');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedDateRange, setSelectedDateRange] = useState<'all' | 'week' | 'month'>('all');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [selectedPrice, setSelectedPrice] = useState<'all' | 'free' | 'paid'>('all');

  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const [form, setForm] = useState({
    title: '',
    type: 'meetup' as EventType,
    start_at: '',
    end_at: '',
    venue_name: '',
    address: '',
    area: 'Rushikonda',
    organizer_name: '',
    official_url: '',
    cost_text: 'Free',
    short_description: '',
    website_hp: '',
  });

  const nowMs = useMemo(() => Date.now(), []);

  const upcomingEvents = useMemo(
    () => initialEvents.filter((e) => isEventUpcoming(e, nowMs)),
    [initialEvents, nowMs]
  );

  const archiveEvents = useMemo(
    () => initialEvents.filter((e) => !isEventUpcoming(e, nowMs)),
    [initialEvents, nowMs]
  );

  const thisWeekEvents = useMemo(
    () => upcomingEvents.filter((e) => isEventThisWeek(e, nowMs)),
    [upcomingEvents, nowMs]
  );

  const filteredEvents = useMemo(() => {
    const pool = scopeTab === 'upcoming' ? upcomingEvents : archiveEvents;
    return pool.filter((e) => {
      if (selectedType !== 'all' && e.type !== selectedType) return false;
      if (selectedArea !== 'all' && (e.area || 'Other') !== selectedArea) return false;

      const isFree =
        e.is_free ??
        (e.cost_text?.toLowerCase().includes('free') || e.cost_text?.trim() === '₹0');
      if (selectedPrice === 'free' && !isFree) return false;
      if (selectedPrice === 'paid' && isFree) return false;

      if (scopeTab === 'upcoming' && selectedDateRange !== 'all') {
        const start = new Date(e.start_at).getTime();
        const horizon = selectedDateRange === 'week' ? 7 * 86400000 : 30 * 86400000;
        if (start > nowMs + horizon) return false;
      }
      return true;
    });
  }, [
    scopeTab,
    upcomingEvents,
    archiveEvents,
    selectedType,
    selectedArea,
    selectedPrice,
    selectedDateRange,
    nowMs,
  ]);

  // Month grid helper for current month
  const currentMonthGrid = useMemo(() => {
    const ref = new Date();
    const year = ref.getFullYear();
    const month = ref.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; events: EventItem[] }> = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({ day: null, events: [] });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dayEvents = filteredEvents.filter((ev) => {
        const dt = new Date(ev.start_at);
        return dt.getFullYear() === year && dt.getMonth() === month && dt.getDate() === d;
      });
      cells.push({ day: d, events: dayEvents });
    }
    return {
      label: ref.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }),
      cells,
    };
  }, [filteredEvents]);

  const handleSubmitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Could not submit event');
      }
      setSubmitSuccess(true);
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : 'Submission error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#3A0F34]/25 bg-[#DDE3E8]/90 text-[10px] font-bold uppercase tracking-[0.2em] text-[#3A0F34]">
            <Calendar className="w-3.5 h-3.5" />
            <span>{te('eyebrow')}</span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-[-0.03em] leading-tight text-[#3A0F34]">
            {te('title')}
          </h1>
          <p className="text-sm sm:text-base text-[#3A0F34]/80 max-w-2xl leading-relaxed">
            {te('subtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setSubmitSuccess(false);
            setSubmitError(null);
            setShowSubmitModal(true);
          }}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0 shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>{te('submitButton')}</span>
        </button>
      </div>

      {/* This Week in Vizag Strip */}
      {thisWeekEvents.length > 0 && (
        <section
          aria-label={COPY.events.thisWeekTitle}
          className="bg-[#3A0F34] text-[#DDE3E8] rounded-2xl p-5 border border-[#3A0F34]/20 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] px-3 py-1 rounded-full bg-[#EAAA00] text-[#3A0F34]">
              {COPY.events.thisWeekTitle}
            </span>
            <span className="text-xs text-[#DDE3E8]/75">
              {thisWeekEvents.length} {thisWeekEvents.length === 1 ? 'event' : 'events'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {thisWeekEvents.slice(0, 4).map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.slug}`}
                className="block rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition-colors"
              >
                <div className="text-xs font-bold text-[#DDE3E8]/80">
                  {new Date(ev.start_at).toLocaleDateString('en-IN', {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    timeZone: 'Asia/Kolkata',
                  })}{' '}
                  · {ev.venue_name}
                </div>
                <div className="font-display font-bold text-sm text-white mt-0.5 truncate">
                  {ev.title}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Tabs + View Switcher + Filters */}
      <div className="bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setScopeTab('upcoming')}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                scopeTab === 'upcoming'
                  ? 'bg-[#3A0F34] text-[#DDE3E8]'
                  : 'bg-[#DDE3E8] text-[#3A0F34] hover:bg-[#3A0F34]/10'
              }`}
            >
              Upcoming ({upcomingEvents.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeTab('archive')}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                scopeTab === 'archive'
                  ? 'bg-[#3A0F34] text-[#DDE3E8]'
                  : 'bg-[#DDE3E8] text-[#3A0F34] hover:bg-[#3A0F34]/10'
              }`}
            >
              Past Archive ({archiveEvents.length})
            </button>
          </div>

          <div className="flex items-center gap-1.5 bg-[#DDE3E8] p-1 rounded-xl border border-[#3A0F34]/15">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[#3A0F34] text-[#DDE3E8]'
                  : 'text-[#3A0F34]/75 hover:text-[#3A0F34]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-[#3A0F34] text-[#DDE3E8]'
                  : 'text-[#3A0F34]/75 hover:text-[#3A0F34]'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Month</span>
            </button>
          </div>
        </div>

        {/* Filter Controls */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#3A0F34]/10">
          <select
            aria-label="Filter by event type"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="min-h-[40px] bg-[#DDE3E8] border border-[#3A0F34]/20 rounded-xl px-3 text-xs font-semibold text-[#3A0F34]"
          >
            <option value="all">All Event Types</option>
            {Object.entries(EVENT_TYPE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by date range"
            value={selectedDateRange}
            onChange={(e) => setSelectedDateRange(e.target.value as 'all' | 'week' | 'month')}
            className="min-h-[40px] bg-[#DDE3E8] border border-[#3A0F34]/20 rounded-xl px-3 text-xs font-semibold text-[#3A0F34]"
          >
            <option value="all">Any Date</option>
            <option value="week">Next 7 Days</option>
            <option value="month">Next 30 Days</option>
          </select>

          <select
            aria-label="Filter by area"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="min-h-[40px] bg-[#DDE3E8] border border-[#3A0F34]/20 rounded-xl px-3 text-xs font-semibold text-[#3A0F34]"
          >
            <option value="all">All Areas</option>
            {AREAS.map((area) => (
              <option key={area} value={area}>
                {area}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by cost"
            value={selectedPrice}
            onChange={(e) => setSelectedPrice(e.target.value as 'all' | 'free' | 'paid')}
            className="min-h-[40px] bg-[#DDE3E8] border border-[#3A0F34]/20 rounded-xl px-3 text-xs font-semibold text-[#3A0F34]"
          >
            <option value="all">Free &amp; Paid</option>
            <option value="free">Free Only</option>
            <option value="paid">Paid Only</option>
          </select>
        </div>
      </div>

      {/* Empty State or List/Month Content */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white/80 border border-[#3A0F34]/15 rounded-2xl p-10 text-center space-y-4">
          <Calendar className="w-8 h-8 text-[#3A0F34]/60 mx-auto" />
          <p className="font-display font-bold text-lg text-[#3A0F34]">
            {scopeTab === 'upcoming' ? te('emptyUpcoming') : te('emptyArchive')}
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitSuccess(false);
              setSubmitError(null);
              setShowSubmitModal(true);
            }}
            className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full bg-[#EAAA00] text-[#3A0F34] hover:bg-[#3A0F34] hover:text-[#DDE3E8] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{COPY.events.submitButton}</span>
          </button>
        </div>
      ) : viewMode === 'month' ? (
        <div className="bg-white/80 border border-[#3A0F34]/15 rounded-2xl p-5 space-y-4">
          <h2 className="font-display font-bold text-lg text-[#3A0F34]">
            {currentMonthGrid.label}
          </h2>
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold uppercase tracking-wider text-[#3A0F34]/60">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {currentMonthGrid.cells.map((cell, idx) => (
              <div
                key={idx}
                className={`min-h-[84px] rounded-xl p-1.5 border text-left ${
                  cell.day
                    ? 'bg-[#DDE3E8]/50 border-[#3A0F34]/15'
                    : 'bg-transparent border-transparent'
                }`}
              >
                {cell.day && (
                  <>
                    <div className="text-[11px] font-bold text-[#3A0F34]/75 mb-1">
                      {cell.day}
                    </div>
                    <div className="space-y-1">
                      {cell.events.map((ev) => (
                        <Link
                          key={ev.id}
                          href={`/events/${ev.slug}`}
                          className="block truncate rounded bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] px-1.5 py-0.5 text-[10px] font-semibold"
                        >
                          {ev.title}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredEvents.map((ev) => {
            const start = new Date(ev.start_at);
            return (
              <article
                key={ev.id}
                className="bg-white/80 border border-[#3A0F34]/15 rounded-2xl p-5 shadow-xs space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] text-[10px] font-bold uppercase tracking-wider">
                      {EVENT_TYPE_LABELS[ev.type] || ev.type}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EAAA00] text-[#3A0F34] text-[10px] font-bold uppercase tracking-wider">
                      {ev.cost_text}
                    </span>
                    {ev.status === 'cancelled' && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#3A0F34] text-[#EAAA00] border border-[#EAAA00] text-[10px] font-bold uppercase tracking-wider">
                        {COPY.events.cancelledBadge}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3A0F34]/75">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {start.toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        timeZone: 'Asia/Kolkata',
                      })}{' '}
                      ·{' '}
                      {start.toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Asia/Kolkata',
                      })}{' '}
                      IST
                    </span>
                  </div>
                </div>

                <div>
                  <Link
                    href={`/events/${ev.slug}`}
                    className="font-display font-bold text-lg sm:text-xl text-[#3A0F34] hover:underline"
                  >
                    {ev.title}
                  </Link>
                  <p className="text-xs sm:text-sm text-[#3A0F34]/80 mt-1">
                    {ev.short_description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#3A0F34]/10 text-xs">
                  <div className="flex items-center gap-1.5 text-[#3A0F34]/75">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {ev.venue_name} · {ev.area || 'Visakhapatnam'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <a
                      href={`/api/events/${ev.slug}/ics`}
                      download={`${ev.slug}.ics`}
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-full bg-[#DDE3E8] border border-[#3A0F34]/20 text-[#3A0F34] hover:bg-[#EAAA00] font-bold text-[11px]"
                    >
                      <Download className="w-3 h-3" />
                      <span>.ics</span>
                    </a>
                    <a
                      href={ev.official_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 min-h-[36px] px-3.5 py-1 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] font-bold text-[11px]"
                    >
                      <span>Official Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Weekly Newsletter Signup */}
      <NewsletterSignupInline variant="light" />

      {/* Submit Event Modal */}
      {showSubmitModal && (
        <div
          className="fixed inset-0 z-[1500] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-event-title"
        >
          <div className="relative w-full max-w-lg bg-[#DDE3E8] text-[#3A0F34] border border-[#3A0F34]/20 rounded-2xl p-6 shadow-2xl my-8">
            <button
              type="button"
              onClick={() => setShowSubmitModal(false)}
              aria-label="Close modal"
              className="absolute top-4 right-4 w-9 h-9 rounded-full flex items-center justify-center hover:bg-[#3A0F34]/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {submitSuccess ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#3A0F34] mx-auto" />
                <h2 className="font-display font-bold text-xl">Event Submitted</h2>
                <p className="text-xs sm:text-sm text-[#3A0F34]/80">
                  Your event is pending moderation review and will appear on the calendar once approved.
                </p>
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(false)}
                  className="mt-2 min-h-[44px] px-6 py-2 rounded-full bg-[#3A0F34] text-[#DDE3E8] text-xs font-bold uppercase tracking-wider cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitEvent} className="space-y-4">
                <h2 id="submit-event-title" className="font-display font-bold text-xl">
                  {COPY.events.submitButton}
                </h2>
                <p className="text-xs text-[#3A0F34]/75">
                  All submissions require an official event link as proof and are reviewed before publishing.
                </p>

                <input
                  type="text"
                  value={form.website_hp}
                  onChange={(e) => setForm({ ...form, website_hp: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold mb-1">Event Title *</label>
                    <input
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })}
                      placeholder="e.g. Vizag AI Founders Meetup"
                      className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Event Type *</label>
                      <select
                        value={form.type}
                        onChange={(e) => setForm({ ...form, type: e.target.value as EventType })}
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      >
                        {Object.entries(EVENT_TYPE_LABELS).map(([v, l]) => (
                          <option key={v} value={v}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Cost *</label>
                      <input
                        type="text"
                        required
                        value={form.cost_text}
                        onChange={(e) => setForm({ ...form, cost_text: e.target.value })}
                        placeholder="Free or ₹299"
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Start (IST) *</label>
                      <input
                        type="datetime-local"
                        required
                        value={form.start_at}
                        onChange={(e) => setForm({ ...form, start_at: e.target.value })}
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">End (IST) *</label>
                      <input
                        type="datetime-local"
                        required
                        value={form.end_at}
                        onChange={(e) => setForm({ ...form, end_at: e.target.value })}
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Venue Name *</label>
                      <input
                        type="text"
                        required
                        value={form.venue_name}
                        onChange={(e) => setForm({ ...form, venue_name: e.target.value })}
                        placeholder="e.g. a-Hub, Andhra University"
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Area</label>
                      <select
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value })}
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      >
                        {AREAS.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">Street Address *</label>
                    <input
                      type="text"
                      required
                      value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      placeholder="Maddilapalem, Visakhapatnam"
                      className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold mb-1">Organizer *</label>
                      <input
                        type="text"
                        required
                        value={form.organizer_name}
                        onChange={(e) => setForm({ ...form, organizer_name: e.target.value })}
                        placeholder="Organizer or Startup Name"
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Official Event URL *</label>
                      <input
                        type="url"
                        required
                        value={form.official_url}
                        onChange={(e) => setForm({ ...form, official_url: e.target.value })}
                        placeholder="https://..."
                        className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1">
                      Short Description (your own words, max 200 chars) *
                    </label>
                    <textarea
                      required
                      maxLength={200}
                      rows={2}
                      value={form.short_description}
                      onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                      className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                {submitError && (
                  <div className="p-3 bg-white border border-red-400 text-red-700 rounded-xl text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[44px] py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Event for Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
