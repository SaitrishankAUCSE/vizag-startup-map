'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { VerificationReviewQueue } from '@/components/admin/VerificationReviewQueue';
import { FEATURES } from '@/config/features';
import {
  ShieldCheck,
  Check,
  X,
  Upload,
  Download,
  ArrowLeft,
  Building2,
  Clock,
  ExternalLink,
  MapPin,
  AlertTriangle,
  Globe,
  FileText,
  CheckCircle2,
  HelpCircle,
  Copy,
  Layers,
  Filter,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  Calendar,
} from 'lucide-react';
import { Listing, Submission, Claim, EventItem } from '@/types';
import { ImportReport } from '@/app/api/admin/import/route';
import { LeadQueueTab } from '@/components/admin/LeadQueueTab';

export default function AdminPage() {
  // Authentication state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<'queue' | 'leads' | 'quality' | 'claims' | 'events' | 'newsletter' | 'all'>('queue');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [pendingListings, setPendingListings] = useState<Listing[]>([]);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [eventsList, setEventsList] = useState<EventItem[]>([]);
  const [newsletterDrafts, setNewsletterDrafts] = useState<any[]>([]);
  const [newsletterAutoSend, setNewsletterAutoSend] = useState(false);
  const [newsletterConfigured, setNewsletterConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Import state
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);

  // Pin edit modal state
  const [editingPinListing, setEditingPinListing] = useState<Listing | null>(null);
  const [newLat, setNewLat] = useState<string>('');
  const [newLng, setNewLng] = useState<string>('');

  // Fetch all admin data with auth token
  const loadData = async (tokenOverride?: string) => {
    try {
      setLoading(true);
      const token = tokenOverride || adminToken || (typeof window !== 'undefined' ? sessionStorage.getItem('vsm_admin_token') : null);
      const headers: Record<string, string> = {};
      if (token) {
        headers['x-admin-token'] = token;
      }

      const [subsRes, listingsRes, claimsRes, eventsRes, newsletterRes] = await Promise.all([
        fetch('/api/admin/submissions', { headers }).catch(() => null),
        fetch('/api/listings?status=all', { headers }).catch(() => null),
        fetch('/api/claim', { headers }).catch(() => null),
        fetch('/api/admin/events', { headers }).catch(() => null),
        fetch('/api/admin/newsletter', { headers }).catch(() => null),
      ]);

      if (subsRes && subsRes.ok) {
        const subsData = await subsRes.json();
        setSubmissions(subsData.submissions || []);
      }

      if (listingsRes && listingsRes.ok) {
        const listData = await listingsRes.json();
        const list = listData.listings || [];
        setAllListings(list);
        setPendingListings(
          list.filter((l: Listing) => l.status === 'pending' || l.status === 'needs_review')
        );
      }

      if (claimsRes && claimsRes.ok) {
        const claimsData = await claimsRes.json();
        setClaims(claimsData.claims || []);
      }

      if (eventsRes && eventsRes.ok) {
        const eventsData = await eventsRes.json();
        setEventsList(eventsData.events || []);
      }

      if (newsletterRes && newsletterRes.ok) {
        const nlData = await newsletterRes.json();
        setNewsletterDrafts(nlData.drafts || []);
        setNewsletterAutoSend(Boolean(nlData.autoSendEnabled));
        setNewsletterConfigured(Boolean(nlData.configured));
      }
    } catch (err) {
      console.error('Failed to load admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Check existing session on load
  useEffect(() => {
    const checkSession = async () => {
      try {
        const savedToken = typeof window !== 'undefined' ? sessionStorage.getItem('vsm_admin_token') : null;
        const res = await fetch('/api/admin/auth', {
          headers: savedToken ? { 'x-admin-token': savedToken } : {},
        });
        const data = await res.json();
        if (data.authenticated) {
          setIsAuthenticated(true);
          if (savedToken) setAdminToken(savedToken);
          await loadData(savedToken || undefined);
        }
      } catch {
        // Not authenticated
      } finally {
        setCheckingAuth(false);
      }
    };
    checkSession();
  }, []);

  // Unlock Admin Portal with Password
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError(null);

    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: passwordInput.trim() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAuthError(data.error || 'Incorrect Admin Passkey. Access Denied.');
        return;
      }

      setIsAuthenticated(true);
      setAdminToken(data.token);
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('vsm_admin_token', data.token);
      }
      setPasswordInput('');
      await loadData(data.token);
    } catch (err: unknown) {
      setAuthError((err as Error).message || 'Authentication error.');
    } finally {
      setAuthLoading(false);
    }
  };

  // Lock Admin Portal
  const handleLock = async () => {
    try {
      await fetch('/api/admin/auth', { method: 'DELETE' });
    } catch {}
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('vsm_admin_token');
    }
    setIsAuthenticated(false);
    setAdminToken(null);
  };

  const getAuthHeaders = (extra: Record<string, string> = {}) => {
    const token = adminToken || (typeof window !== 'undefined' ? sessionStorage.getItem('vsm_admin_token') : null);
    const headers: Record<string, string> = { ...extra };
    if (token) headers['x-admin-token'] = token;
    return headers;
  };

  // Bulk approve pending listings that passed checks
  const handleBulkApprove = async () => {
    const validPendingIds = pendingListings
      .filter((l) => l.status === 'pending' && l.lat && l.lng)
      .map((l) => l.id);

    if (validPendingIds.length === 0) {
      setActionMessage('No pending listings ready for bulk approval.');
      return;
    }

    try {
      const res = await fetch('/api/admin/moderate', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'bulk_approve',
          listingIds: validPendingIds,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(data.message || `Bulk approved ${validPendingIds.length} listings!`);
        await loadData();
      }
    } catch {
      setActionMessage('Failed to run bulk approval.');
    }
  };

  // Moderate listing (approve / reject / duplicate)
  const handleModerateListing = async (
    listingId: string,
    action: 'approve' | 'reject' | 'mark_duplicate'
  ) => {
    try {
      const res = await fetch('/api/admin/moderate', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ action, listingId }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(data.message || `Listing ${action}ed.`);
        setPendingListings((prev) => prev.filter((l) => l.id !== listingId));
        await loadData();
      }
    } catch {
      setActionMessage(`Failed to ${action} listing.`);
    }
  };

  // Approve verified founder submission
  const handleApproveSubmission = async (submissionId: string) => {
    try {
      const res = await fetch('/api/admin/approve', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ submissionId, action: 'approve' }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(data.message || 'Verified submission approved and charted onto map!');
        await loadData();
      } else {
        setActionMessage(data.error || 'Failed to approve submission');
      }
    } catch {
      setActionMessage('Failed to approve submission.');
    }
  };

  // Reject founder submission
  const handleRejectSubmission = async (submissionId: string) => {
    try {
      const res = await fetch('/api/admin/approve', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ submissionId, action: 'reject' }),
      });
      const data = await res.json();
      if (res.ok) {
        setActionMessage(data.message || 'Submission rejected.');
        await loadData();
      } else {
        setActionMessage(data.error || 'Failed to reject submission');
      }
    } catch {
      setActionMessage('Failed to reject submission.');
    }
  };

  // Save new pin coordinates
  const handleSavePin = async () => {
    if (!editingPinListing) return;
    const lat = parseFloat(newLat);
    const lng = parseFloat(newLng);
    if (isNaN(lat) || isNaN(lng)) {
      setActionMessage('Please enter valid numerical latitude and longitude.');
      return;
    }

    try {
      const res = await fetch('/api/admin/moderate', {
        method: 'POST',
        headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          action: 'update_pin',
          listingId: editingPinListing.id,
          lat,
          lng,
        }),
      });
      if (res.ok) {
        setActionMessage(`Updated pin coordinates for ${editingPinListing.name}!`);
        setEditingPinListing(null);
        await loadData();
      }
    } catch {
      setActionMessage('Failed to update pin.');
    }
  };

  // CSV Import
  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImporting(true);
      setActionMessage('Parsing, geocoding via Nominatim, and validating CSV...');
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.report) {
        setImportReport(data.report);
        setActionMessage(
          `Import finished! Created: ${data.report.created.length}, Skipped: ${data.report.skipped.length}, Failed: ${data.report.failed.length}`
        );
        await loadData();
      } else {
        setActionMessage(data.error || 'Import failed.');
      }
    } catch (err) {
      setActionMessage((err as Error).message || 'Import network request failed.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  // Quality Audit Filters (Phase 5)
  const qualityListings = allListings.filter((l) => {
    const hasMissingLogo = !l.logo_url;
    const hasMissingPin = !l.lat || !l.lng || (l.lat === 17.72 && l.lng === 83.32);
    const hasDeadWebsite = l.website_status !== null && l.website_status !== 200 && l.website_status !== 301 && l.website_status !== 302;
    const hasNoSources = !l.sources || l.sources.length === 0;
    return hasMissingLogo || hasMissingPin || hasDeadWebsite || hasNoSources;
  });

  // 1. Initial Auth Check Loading State
  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex flex-col items-center justify-center p-4 font-sans">
        <div className="flex flex-col items-center gap-3 text-gray-500">
          <Loader2 className="w-8 h-8 animate-spin text-[#0E4D64]" />
          <p className="text-xs font-semibold tracking-wide uppercase text-gray-600">
            Verifying Admin Session...
          </p>
        </div>
      </div>
    );
  }

  // 2. Passkey Gate Screen (Protected)
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] flex flex-col items-center justify-center p-4 sm:p-6 font-sans">
        <div className="w-full max-w-md bg-white rounded-3xl border border-gray-200 shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-[#3A0F34] text-[#EAAA00] shadow-md">
              <Lock className="w-7 h-7" />
            </div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight">Admin Console</h1>
            <p className="text-xs text-gray-500 max-w-xs mx-auto">
              This portal is restricted to ecosystem administrators. Enter your master passkey to unlock.
            </p>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Master Passkey
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter admin password..."
                  required
                  autoFocus
                  className="w-full pl-10 pr-11 py-3 text-sm rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#3A0F34] focus:border-transparent transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading || !passwordInput.trim()}
              className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#3A0F34] text-white hover:bg-[#2A0B26] disabled:opacity-50 transition-all flex items-center justify-center gap-2 shadow-md hover:shadow-lg cursor-pointer"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Unlocking...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4 text-[#EAAA00]" />
                  <span>Unlock Admin Portal</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-2 text-center border-t border-gray-100">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-800 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Public Directory</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9F5] py-8 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-xl bg-white border border-gray-200 text-[#0E4D64] hover:bg-gray-50 transition-colors shadow-2xs"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="p-1 rounded bg-[#0E4D64] text-white">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Ecosystem Admin Panel
                </h1>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Review submissions, CSV imports, geocoded pins, and verify real data
              </p>
            </div>
          </div>

          {/* Quick Actions: Import / Export / Lock */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-gray-200 hover:border-gray-300 text-gray-700 cursor-pointer shadow-2xs transition-colors">
              <Upload className="w-3.5 h-3.5 text-teal-700" />
              <span>{importing ? 'Importing...' : 'Import CSV'}</span>
              <input
                type="file"
                accept=".csv"
                disabled={importing}
                className="hidden"
                onChange={handleCsvFileUpload}
              />
            </label>

            <a
              href="/api/listings/export?plan=admin"
              download
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[#0E4D64] hover:bg-[#093345] text-white shadow-2xs transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-teal-300" />
              <span>Export CSV</span>
            </a>

            <button
              onClick={handleLock}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 shadow-2xs transition-colors cursor-pointer"
              title="Lock and sign out of admin session"
            >
              <Lock className="w-3.5 h-3.5 text-red-600" />
              <span>Lock Console</span>
            </button>
          </div>
        </div>

        {/* Action Message Banner */}
        {actionMessage && (
          <div className="p-3 bg-teal-50 border border-teal-200 text-teal-900 text-xs rounded-xl flex items-center justify-between shadow-2xs animate-in fade-in">
            <span>{actionMessage}</span>
            <button
              onClick={() => setActionMessage(null)}
              className="text-teal-700 font-bold ml-2 hover:text-teal-900"
            >
              &times;
            </button>
          </div>
        )}

        {/* CSV Import Report Drawer / Box */}
        {importReport && (
          <div className="bg-white rounded-2xl border border-teal-200 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600" />
                <span>CSV Import Report ({importReport.totalRows} Total Rows Processed)</span>
              </h3>
              <button
                onClick={() => setImportReport(null)}
                className="text-xs text-gray-400 hover:text-gray-700 font-semibold"
              >
                Close Report
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="p-2.5 bg-green-50 text-green-800 rounded-xl font-bold">
                Created: {importReport.created.length}
              </div>
              <div className="p-2.5 bg-amber-50 text-amber-800 rounded-xl font-bold">
                Skipped: {importReport.skipped.length}
              </div>
              <div className="p-2.5 bg-red-50 text-red-800 rounded-xl font-bold">
                Failed: {importReport.failed.length}
              </div>
            </div>

            {importReport.skipped.length > 0 && (
              <div className="mt-2 text-xs text-amber-800 bg-amber-50/50 p-2.5 rounded-xl border border-amber-100 max-h-36 overflow-y-auto">
                <p className="font-bold mb-1">Skipped Duplicates or Matches:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {importReport.skipped.map((s, idx) => (
                    <li key={idx}>
                      <strong>{s.name}</strong>: {s.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('queue')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'queue'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Review Queue</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {pendingListings.length + submissions.filter((s) => s.status === 'pending').length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('leads')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'leads'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Lead Queue</span>
          </button>

          <button
            onClick={() => setActiveTab('quality')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'quality'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Data Quality Audit</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-500 text-white">
              {qualityListings.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('claims')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'claims'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Founder Claims</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {claims.filter((c) => c.status === 'pending').length}
            </span>
          </button>

            {FEATURES.events && (
          <button
            onClick={() => setActiveTab('events')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'events'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Events</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
              {eventsList.filter((e) => e.status === 'pending').length}
            </span>
          </button>
            )}

          {FEATURES.newsletter && (
          <button
            onClick={() => setActiveTab('newsletter')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'newsletter'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Newsletter</span>
          </button>
          )}

          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'bg-[#0E4D64] text-white shadow-2xs'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>All Listings ({allListings.length})</span>
          </button>
        </div>

        {/* ── TAB 1: REVIEW QUEUE (SIDE-BY-SIDE VIEW) ── */}
        {activeTab === 'queue' && (
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                  Pending Moderation Queue
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Review side-by-side data, verify OpenStreetMap pins, and approve real listings
                </p>
              </div>
              {pendingListings.length > 0 && (
                <button
                  type="button"
                  onClick={handleBulkApprove}
                  className="px-3.5 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                >
                  Bulk Approve ({pendingListings.filter((l) => l.status === 'pending').length} Ready)
                </button>
              )}
            </div>

            {loading ? (
              <div className="p-8 text-center text-xs text-gray-500">Loading queue items...</div>
            ) : (
              <div className="p-5 space-y-6">
                <VerificationReviewQueue adminToken={adminToken || ''} />
              </div>
            )}
            {!loading && pendingListings.length === 0 &&
              submissions.filter((s) => s.status === 'pending').length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                No legacy items currently waiting in review queue.
              </div>
            ) : !loading ? (
              <div className="divide-y divide-gray-100">
                {/* ── Verified Founder Submissions ── */}
                {submissions.filter((s) => s.status === 'pending').map((sub) => (
                  <div
                    key={sub.id}
                    className="p-5 flex flex-col lg:flex-row items-start justify-between gap-6 hover:bg-gray-50/50 transition-colors bg-amber-50/20"
                  >
                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base text-gray-900">{sub.listing_data.name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#3A0F34] text-[#EAAA00] uppercase">
                          {sub.listing_data.type || 'startup'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700">
                          {sub.listing_data.area || 'Vizag'}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Trust Score: {sub.verification_score || 85}/100
                        </span>
                        {sub.is_email_verified && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            ✓ Email OTP Verified
                          </span>
                        )}
                        {sub.domain_matched && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800">
                            ✓ Domain Match
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                        {sub.listing_data.description || 'No description provided.'}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                        <div className="p-2 rounded-lg bg-white border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">Submitter</span>
                          <span className="font-semibold text-gray-800 truncate block">
                            {sub.founder_name} ({sub.founder_role || 'Founder'})
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-white border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">Contact Email</span>
                          <span className="font-semibold text-gray-800 truncate block">{sub.contact_email}</span>
                        </div>
                        <div className="p-2 rounded-lg bg-white border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">Proof Type</span>
                          <span className="font-semibold text-gray-800 truncate block uppercase text-[10px]">
                            {sub.verification_proof_type || 'corporate'}
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-white border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">Proof Reference</span>
                          <span className="font-mono text-xs font-bold text-gray-800 truncate block">
                            {sub.verification_proof_value || 'Attached'}
                          </span>
                        </div>
                      </div>

                      {/* Links */}
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-gray-500 pt-1">
                        {sub.listing_data.website && (
                          <a href={sub.listing_data.website} target="_blank" rel="noopener noreferrer" className="text-[#3A0F34] underline font-bold flex items-center gap-1">
                            <Globe className="w-3 h-3" /> Website
                          </a>
                        )}
                        {sub.founder_linkedin && (
                          <a href={sub.founder_linkedin} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline font-semibold flex items-center gap-1">
                            <ExternalLink className="w-3 h-3" /> Submitter LinkedIn
                          </a>
                        )}
                        <span className="text-gray-400">
                          Submitted: {new Date(sub.created_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleApproveSubmission(sub.id)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 bg-[#3A0F34] hover:bg-[#EAAA00] text-[#EAAA00] hover:text-[#3A0F34] rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve & Publish</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRejectSubmission(sub.id)}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-red-50 text-gray-600 hover:text-red-700 rounded-xl text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                ))}

                {/* ── Pending Listings from CSV/Leads ── */}
                {pendingListings.map((listing) => (
                  <div
                    key={listing.id}
                    className="p-5 flex flex-col lg:flex-row items-start justify-between gap-6 hover:bg-gray-50/50 transition-colors"
                  >
                    {/* Left: Submitted Data & Sources */}
                    <div className="space-y-3 flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-base text-gray-900">{listing.name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#0E4D64]/10 text-[#0E4D64] uppercase">
                          {listing.type}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-100 text-gray-700">
                          {listing.area}
                        </span>
                        {listing.status === 'needs_review' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                            Needs Pin Verification
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                            Pending Approval
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-gray-600 line-clamp-2 leading-relaxed">
                        {listing.description || listing.one_liner || 'No description provided.'}
                      </p>

                      {/* Side-by-side metadata row */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-[11px]">
                        <div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">
                            Sector
                          </span>
                          <span className="font-semibold text-gray-800">{listing.sector || 'None'}</span>
                        </div>
                        <div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">
                            Stage
                          </span>
                          <span className="font-semibold text-gray-800">{listing.stage || 'None'}</span>
                        </div>
                        <div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">
                            Website Status
                          </span>
                          <span className="font-semibold flex items-center gap-1">
                            {listing.website_status === 200 ||
                            listing.website_status === 301 ||
                            listing.website_status === 302 ? (
                              <span className="text-green-700 font-bold">
                                HTTP {listing.website_status} OK
                              </span>
                            ) : listing.website ? (
                              <span className="text-amber-700 font-bold">
                                {listing.website_status ? `HTTP ${listing.website_status}` : 'Pending Check'}
                              </span>
                            ) : (
                              <span className="text-gray-400">No URL</span>
                            )}
                          </span>
                        </div>
                        <div className="p-2 rounded-lg bg-gray-50 border border-gray-100">
                          <span className="text-gray-400 block text-[9px] uppercase font-bold">
                            Primary Source
                          </span>
                          <span className="font-semibold truncate block text-teal-800">
                            {listing.sources?.[0]?.source_type || 'manual_research'}
                          </span>
                        </div>
                      </div>

                      {/* Source URL link */}
                      {listing.sources?.[0]?.source_url && (
                        <div className="text-[11px] text-gray-500 flex items-center gap-1">
                          <span className="font-bold">Source URL:</span>
                          <a
                            href={listing.sources[0].source_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#0E4D64] underline truncate max-w-sm"
                          >
                            {listing.sources[0].source_url}
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Middle: Mini Map Preview with Coordinates */}
                    <div className="w-full lg:w-48 shrink-0 bg-gray-50 border border-gray-200 rounded-xl p-3 text-center space-y-2">
                      <div className="h-20 bg-teal-900/10 rounded-lg flex items-center justify-center relative overflow-hidden border border-teal-900/15">
                        <MapPin className="w-6 h-6 text-teal-800" />
                        <span className="absolute bottom-1 right-1.5 text-[9px] text-gray-500 bg-white/80 px-1 rounded">
                          OSM
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-gray-600">
                        {listing.lat ? `${listing.lat.toFixed(4)}°N, ${listing.lng.toFixed(4)}°E` : 'No Pin'}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPinListing(listing);
                          setNewLat(String(listing.lat || 17.72));
                          setNewLng(String(listing.lng || 83.32));
                        }}
                        className="text-[10px] font-bold text-teal-800 hover:text-teal-950 underline cursor-pointer block mx-auto"
                      >
                        Adjust Pin Drop
                      </button>
                    </div>

                    {/* Right: Actions */}
                    <div className="flex sm:flex-col gap-2 shrink-0 w-full sm:w-auto">
                      <button
                        type="button"
                        onClick={() => handleModerateListing(listing.id, 'approve')}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleModerateListing(listing.id, 'reject')}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-1 px-3 py-1.5 border border-red-200 text-red-700 hover:bg-red-50 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleModerateListing(listing.id, 'mark_duplicate')}
                        className="flex-1 sm:flex-none text-[11px] text-gray-500 hover:text-gray-800 py-1 font-semibold"
                      >
                        Mark Duplicate
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}

        {/* ── TAB 2: DATA QUALITY AUDIT (PHASE 5) ── */}
        {activeTab === 'quality' && (
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Data Quality & Integrity Dashboard</span>
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Surfaces listings missing logos, pins, active websites, or traceable sources (Golden Rules #1, #3)
              </p>
            </div>

            {qualityListings.length === 0 ? (
              <div className="p-8 text-center text-xs text-green-700 bg-green-50 rounded-xl font-bold">
                ✓ 100% Data Integrity! All listings have valid pins, sources, logos, and websites.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {qualityListings.map((listing) => {
                  const missingLogo = !listing.logo_url;
                  const missingPin = !listing.lat || !listing.lng || (listing.lat === 17.72 && listing.lng === 83.32);
                  const deadWebsite = listing.website_status !== null && listing.website_status !== 200 && listing.website_status !== 301 && listing.website_status !== 302;
                  const noSources = !listing.sources || listing.sources.length === 0;

                  return (
                    <div key={listing.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-gray-900">{listing.name}</h4>
                        <div className="flex items-center gap-1.5 mt-1">
                          {missingLogo && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-amber-100 text-amber-900">
                              Missing Logo
                            </span>
                          )}
                          {missingPin && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-900">
                              Missing / Default Pin
                            </span>
                          )}
                          {deadWebsite && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-red-100 text-red-900">
                              Dead Website (HTTP {listing.website_status})
                            </span>
                          )}
                          {noSources && (
                            <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-purple-100 text-purple-900">
                              No Traceable Sources
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingPinListing(listing);
                          setNewLat(String(listing.lat || 17.72));
                          setNewLng(String(listing.lng || 83.32));
                        }}
                        className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                      >
                        Fix Pin / Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: FOUNDER CLAIMS ── */}
        {activeTab === 'claims' && (
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              Founder Ownership Verification Claims
            </h2>

            {claims.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">No founder claims submitted yet.</div>
            ) : (
              <div className="divide-y divide-gray-100">
                {claims.map((claim) => (
                  <div key={claim.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <h4 className="text-xs font-bold text-gray-900">
                        {claim.listing_name || 'Listing'} ({claim.work_email})
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        Method: {claim.method} · Status: <span className="font-semibold">{claim.status}</span>
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 4: ALL LISTINGS ── */}
        {activeTab === 'all' && (
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm overflow-hidden p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              All Database Listings ({allListings.length})
            </h2>
            <div className="divide-y divide-gray-100 text-xs">
              {allListings.map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <span className="font-bold text-gray-900">{l.name}</span>
                    <span className="text-gray-400 ml-2">({l.area})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        l.status === 'approved'
                          ? 'bg-green-100 text-green-900'
                          : l.status === 'rejected'
                          ? 'bg-red-100 text-red-900'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {l.status}
                    </span>
                    <Link
                      href={`/startup/${l.slug}`}
                      className="text-[#0E4D64] hover:underline font-semibold"
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── TAB 6: WEEKLY NEWSLETTER DRAFTS ── */}
        {activeTab === 'newsletter' && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
                  Vizag Startup Weekly Drafts
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Provider status: {newsletterConfigured ? 'Configured' : 'Pending provider credentials'} · Auto-send: {newsletterAutoSend ? 'ON' : 'OFF (Manual approval required)'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/newsletter', {
                      method: 'POST',
                      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                      body: JSON.stringify({ action: 'toggle_auto_send', autoSendEnabled: !newsletterAutoSend }),
                    });
                    await loadData();
                  }}
                  className="px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  {newsletterAutoSend ? 'Disable Auto-Send' : 'Enable Auto-Send'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/admin/newsletter', {
                      method: 'POST',
                      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                      body: JSON.stringify({ action: 'generate' }),
                    });
                    await loadData();
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#0E4D64] text-white text-xs font-bold cursor-pointer"
                >
                  Build Weekly Draft
                </button>
              </div>
            </div>

            {newsletterDrafts.length === 0 ? (
              <p className="text-xs text-gray-500">No weekly drafts generated yet. Click &ldquo;Build Weekly Draft&rdquo; to preview.</p>
            ) : (
              <div className="space-y-4">
                {newsletterDrafts.map((d) => (
                  <div key={d.id} className="border border-gray-200 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm text-gray-900">{d.subject}</div>
                        <div className="text-gray-500">
                          Status: <strong>{d.status}</strong> · {d.newsItems?.length || 0} news · {d.newJobsCount || 0} jobs · {d.newListings?.length || 0} listings · {d.upcomingEvents?.length || 0} events
                        </div>
                      </div>
                      {d.status === 'draft' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch('/api/admin/newsletter', {
                              method: 'POST',
                              headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ action: 'send', draftId: d.id }),
                            });
                            const resJson = await res.json();
                            setActionMessage(resJson.message || resJson.error || 'Updated.');
                            await loadData();
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-green-600 text-white font-bold cursor-pointer"
                        >
                          Send
                        </button>
                      )}
                    </div>
                    {d.html && (
                      <div
                        className="border border-gray-100 rounded-lg p-3 bg-gray-50 max-h-60 overflow-y-auto"
                        dangerouslySetInnerHTML={{ __html: d.html }}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 5: EVENTS MODERATION ── */}
        {activeTab === 'events' && (
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-900 uppercase tracking-wider">
              Events Moderation Queue ({eventsList.length})
            </h2>
            {eventsList.length === 0 ? (
              <p className="text-xs text-gray-500">No events submitted yet.</p>
            ) : (
              <div className="divide-y divide-gray-100 text-xs">
                {eventsList.map((ev) => (
                  <div key={ev.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="font-bold text-gray-900">{ev.title}</div>
                      <div className="text-gray-500">
                        {ev.organizer_name} · {ev.venue_name} ·{' '}
                        {new Date(ev.start_at).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          timeZone: 'Asia/Kolkata',
                        })}
                      </div>
                      <a
                        href={ev.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-teal-700 hover:underline inline-flex items-center gap-1"
                      >
                        Official Proof <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 font-bold uppercase text-[10px]">
                        {ev.status}
                      </span>
                      {ev.status !== 'approved' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch('/api/admin/events', {
                              method: 'PATCH',
                              headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ eventId: ev.id, status: 'approved' }),
                            });
                            await loadData();
                          }}
                          className="px-2.5 py-1 rounded bg-green-600 text-white font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {ev.status === 'approved' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch('/api/admin/events', {
                              method: 'PATCH',
                              headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ eventId: ev.id, status: 'cancelled' }),
                            });
                            await loadData();
                          }}
                          className="px-2.5 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      {ev.status !== 'rejected' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fetch('/api/admin/events', {
                              method: 'PATCH',
                              headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
                              body: JSON.stringify({ eventId: ev.id, status: 'rejected' }),
                            });
                            await loadData();
                          }}
                          className="px-2.5 py-1 rounded bg-red-600 text-white font-bold cursor-pointer"
                        >
                          Reject
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── TAB 1B: LEAD QUEUE ── */}
        {activeTab === 'leads' && <LeadQueueTab />}

        {/* Pin Edit Modal */}
        {editingPinListing && (
          <div className="fixed inset-0 z-[1500] bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-xl border border-gray-200">
              <h3 className="text-sm font-bold text-gray-900">
                Adjust Map Pin: {editingPinListing.name}
              </h3>
              <p className="text-xs text-gray-500">
                Enter precise latitude and longitude for this company. Coordinates will be updated immediately.
              </p>
              <div className="space-y-2">
                <div>
                  <label className="text-[10px] font-bold uppercase text-gray-600 block mb-1">
                    Latitude (°N)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={newLat}
                    onChange={(e) => setNewLat(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold uppercase text-gray-600 block mb-1">
                    Longitude (°E)
                  </label>
                  <input
                    type="number"
                    step="0.0001"
                    value={newLng}
                    onChange={(e) => setNewLng(e.target.value)}
                    className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSavePin}
                  className="flex-1 bg-[#0E4D64] hover:bg-[#093345] text-white text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Save Pin
                </button>
                <button
                  type="button"
                  onClick={() => setEditingPinListing(null)}
                  className="px-4 border border-gray-300 text-gray-700 text-xs font-bold py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
