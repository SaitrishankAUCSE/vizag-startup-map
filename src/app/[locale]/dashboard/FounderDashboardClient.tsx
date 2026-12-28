'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Listing, Job } from '@/types';
import {
  Building,
  Briefcase,
  BarChart3,
  CheckCircle2,
  Clock,
  ExternalLink,
  PlusCircle,
  Sparkles,
  AlertCircle,
  Eye,
  MousePointerClick,
  ShieldCheck,
  Save,
  Trash2,
} from 'lucide-react';

interface FounderDashboardClientProps {
  listings: Listing[];
  initialJobs: Job[];
}

export function FounderDashboardClient({
  listings,
  initialJobs,
}: FounderDashboardClientProps) {
  const searchParams = useSearchParams();
  const claimParam = searchParams.get('claim');
  const matchedClaimListing = claimParam
    ? listings.find((l) => l.slug === claimParam || l.id === claimParam)
    : undefined;

  // Select active listing to manage (defaults to claimed listing if ?claim= is present, else first listing)
  const [selectedListingId, setSelectedListingId] = useState<string>(
    matchedClaimListing?.id || listings[0]?.id || ''
  );

  const selectedListing = listings.find((l) => l.id === selectedListingId) || listings[0];

  // Active tab (auto-open 'claim' tab when arriving via ?claim=...)
  const [activeTab, setActiveTab] = useState<'analytics' | 'profile' | 'jobs' | 'claim'>(
    claimParam ? 'claim' : 'analytics'
  );

  // Jobs state for the selected listing
  const [jobs, setJobs] = useState<Job[]>(initialJobs);
  const listingJobs = jobs.filter((j) => j.listing_id === selectedListing?.id);

  // New Job Form State
  const [jobTitle, setJobTitle] = useState('');
  const [jobLocation, setJobLocation] = useState(selectedListing?.area ? `${selectedListing.area}, Visakhapatnam` : 'Rushikonda, Visakhapatnam');
  const [jobApplyUrl, setJobApplyUrl] = useState('');
  const [jobPostingLoading, setJobPostingLoading] = useState(false);
  const [jobError, setJobError] = useState('');
  const [jobSuccess, setJobSuccess] = useState('');

  // Profile Edit State
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (toast) {
      const t = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const [editDesc, setEditDesc] = useState(selectedListing?.description || '');
  const [editWebsite, setEditWebsite] = useState(selectedListing?.website || '');
  const [editLinkedin, setEditLinkedin] = useState(selectedListing?.linkedin_url || selectedListing?.linkedin || '');
  const [editLogoUrl, setEditLogoUrl] = useState(selectedListing?.logo_url || '');
  const [editAtsUrl, setEditAtsUrl] = useState('');
  const [editTeamSize, setEditTeamSize] = useState(selectedListing?.team_size || '1-10');
  const [editFunding, setEditFunding] = useState(selectedListing?.funding_text || selectedListing?.funding_range || 'Bootstrapped');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');

  // Claim Listing State
  const [claimListingId, setClaimListingId] = useState(
    matchedClaimListing?.id || listings[0]?.id || ''
  );
  const [claimFounderName, setClaimFounderName] = useState('');
  const [claimWorkEmail, setClaimWorkEmail] = useState('');
  const [claimProofUrl, setClaimProofUrl] = useState('');
  const [claimNotes, setClaimNotes] = useState('');
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claimError, setClaimError] = useState('');
  const [claimOtpCode, setClaimOtpCode] = useState('');
  const [claimOtpSent, setClaimOtpSent] = useState(false);
  const [claimOtpSending, setClaimOtpSending] = useState(false);
  const [claimDevOtp, setClaimDevOtp] = useState('');
  const [claimVerifyMethod, setClaimVerifyMethod] = useState<'email_otp' | 'dns_txt'>('email_otp');
  const [claimDnsDomain, setClaimDnsDomain] = useState('');
  const [claimDnsRecord, setClaimDnsRecord] = useState('');
  const [claimDnsVerifying, setClaimDnsVerifying] = useState(false);
  const [claimDnsToken, setClaimDnsToken] = useState('');
  const [claimContactEmail, setClaimContactEmail] = useState('');

  // Auto-open Claim tab and pre-select company when navigated via /dashboard?claim=<slug>
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const claimParam = params.get('claim');
    if (claimParam) {
      const matched = listings.find(
        (l) => l.slug === claimParam || l.id === claimParam
      );
      if (matched) {
        setSelectedListingId(matched.id);
        setClaimListingId(matched.id);
      }
      setActiveTab('claim');
    }
  }, [listings]);

  // Analytics Stats state
  const [analytics, setAnalytics] = useState({ views: 0, clicks: 0 });
  const [notifications, setNotifications] = useState<
    Array<{ id: string; title: string; message: string; created_at: string; read?: boolean }>
  >([]);

  // Update form fields when selected listing changes
  useEffect(() => {
    if (selectedListing) {
      setEditDesc(selectedListing.description || '');
      setEditWebsite(selectedListing.website || '');
      setEditLinkedin(selectedListing.linkedin_url || selectedListing.linkedin || '');
      setEditLogoUrl(selectedListing.logo_url || '');
      setEditTeamSize(selectedListing.team_size || '1-10');
      setEditFunding(selectedListing.funding_text || selectedListing.funding_range || 'Bootstrapped');
      setJobLocation(selectedListing.area ? `${selectedListing.area}, Visakhapatnam` : 'Rushikonda, Visakhapatnam');
    }
  }, [selectedListing]);

  // Fetch real analytics when selected listing changes
  useEffect(() => {
    if (!selectedListing?.id) return;
    async function fetchStats() {
      try {
        const res = await fetch(`/api/analytics?listingId=${selectedListing.id}`);
        if (res.ok) {
          const data = await res.json();
          setAnalytics(data);
        }
      } catch {
        // Fallback to default
      }
    }
    fetchStats();
  }, [selectedListing?.id]);

  // Fetch founder notifications (works even when Resend domain isn't verified yet)
  useEffect(() => {
    const email =
      selectedListing?.founder_email ||
      (typeof window !== 'undefined' ? window.localStorage.getItem('vsm_onboarding_email') : '') ||
      '';
    if (!email) return;
    fetch(`/api/founder/notifications?email=${encodeURIComponent(email)}`)
      .then((r) => r.json())
      .then((d) => setNotifications(d.notifications || []))
      .catch(() => {});
  }, [selectedListing?.founder_email]);

  // Handle Post New Job
  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setJobError('');
    setJobSuccess('');
    setJobPostingLoading(true);

    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: selectedListing.id,
          title: jobTitle,
          location: jobLocation,
          applyUrl: jobApplyUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setJobError(data.error || 'Failed to post job');
      } else {
        setJobSuccess('Job posted successfully and is now live on the jobs board!');
        setJobs((prev) => [data.job, ...prev]);
        setJobTitle('');
        setJobApplyUrl('');
      }
    } catch {
      setJobError('Network error while posting job');
    } finally {
      setJobPostingLoading(false);
    }
  };

  // Handle Toggle Job Active/Inactive
  const handleToggleJob = async (jobId: string, currentStatus: boolean) => {
    try {
      const res = await fetch('/api/jobs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, isActive: !currentStatus }),
      });
      if (res.ok) {
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, is_active: !currentStatus } : j))
        );
      }
    } catch {
      // Ignore
    }
  };

  // One-click renew job post for 60 days
  const handleRenewJob = async (jobId: string) => {
    try {
      const res = await fetch('/api/jobs', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId, action: 'renew' }),
      });
      const data = await res.json();
      if (res.ok) {
        setToast({ message: data.message || 'Job post renewed for an additional 60 days!', type: 'success' });
        setJobs((prev) =>
          prev.map((j) => (j.id === jobId ? { ...j, is_active: true } : j))
        );
      } else {
        setToast({ message: data.error || 'Failed to renew job', type: 'error' });
      }
    } catch {
      setToast({ message: 'Failed to renew job', type: 'error' });
    }
  };

  // Handle Delete Job
  const handleDeleteJob = async (jobId: string) => {
    if (!confirm('Are you sure you want to delete this job listing?')) return;
    try {
      const res = await fetch(`/api/jobs?jobId=${jobId}`, { method: 'DELETE' });
      if (res.ok) {
        setJobs((prev) => prev.filter((j) => j.id !== jobId));
      }
    } catch {
      // Ignore
    }
  };

  // Handle Save Profile
  const handleSaveProfile = async () => {
    if (!selectedListing?.id) return;
    try {
      setProfileSaving(true);
      setProfileSuccess('');
      const res = await fetch('/api/founder/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: selectedListing.id,
          description: editDesc,
          website: editWebsite,
          linkedin: editLinkedin,
          logo_url: editLogoUrl,
          team_size: editTeamSize,
          funding_text: editFunding,
          ats_url: editAtsUrl,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setProfileSuccess(data.message || 'Profile updated successfully!');
      }
    } catch {
      // Error
    } finally {
      setProfileSaving(false);
    }
  };

  // Send OTP to official company work email
  const handleSendClaimOtp = async () => {
    setClaimError('');
    setClaimDevOtp('');
    if (!claimWorkEmail || !claimWorkEmail.includes('@')) {
      setClaimError('Please enter a valid company work email first.');
      return;
    }
    const domain = claimWorkEmail.split('@')[1]?.toLowerCase().trim() || '';
    const freeDomains = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com', 'proton.me', 'protonmail.com', 'live.com', 'aol.com', 'zoho.com', 'yandex.com', 'rediffmail.com']);
    if (freeDomains.has(domain)) {
      setClaimError('Only official company work emails are accepted (no Gmail, Yahoo, Outlook, etc.).');
      return;
    }
    setClaimOtpSending(true);
    try {
      const targetListing = listings.find((l) => l.id === claimListingId);
      const res = await fetch('/api/submit/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: claimWorkEmail.trim(),
          startupName: targetListing?.name || 'Company',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setClaimError(data.error || 'Failed to send OTP');
      } else {
        setClaimOtpSent(true);
        if (data.dev_code) setClaimDevOtp(data.dev_code);
      }
    } catch {
      setClaimError('Network error while sending OTP');
    } finally {
      setClaimOtpSending(false);
    }
  };

  // Fetch DNS TXT record token when DNS TXT method or domain changes
  useEffect(() => {
    if (claimVerifyMethod !== 'dns_txt') return;
    const targetListing = listings.find((l) => l.id === claimListingId);
    let domainToUse = claimDnsDomain.trim();
    if (!domainToUse && targetListing?.website) {
      try {
        domainToUse = new URL(
          targetListing.website.startsWith('http')
            ? targetListing.website
            : `https://${targetListing.website}`
        ).hostname.replace(/^www\./i, '');
        setClaimDnsDomain(domainToUse);
      } catch {}
    }
    if (!claimListingId || !domainToUse || !domainToUse.includes('.')) {
      setClaimDnsRecord('');
      return;
    }
    fetch(
      `/api/claim/dns-verify?listingId=${encodeURIComponent(claimListingId)}&domain=${encodeURIComponent(domainToUse)}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.value) setClaimDnsRecord(d.value);
      })
      .catch(() => {});
  }, [claimVerifyMethod, claimListingId, claimDnsDomain, listings]);

  const handleVerifyDnsTxt = async () => {
    setClaimError('');
    if (!claimDnsDomain.trim()) {
      setClaimError('Please enter your company domain (e.g. company.com).');
      return;
    }
    setClaimDnsVerifying(true);
    try {
      const res = await fetch('/api/claim/dns-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: claimListingId,
          domain: claimDnsDomain.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.verified) {
        setClaimError(data.error || 'DNS TXT record not found yet.');
      } else {
        setClaimDnsToken(data.dnsToken);
        setToast({ message: `DNS TXT record verified for ${data.domain}!`, type: 'success' });
      }
    } catch {
      setClaimError('Network error while checking DNS TXT record.');
    } finally {
      setClaimDnsVerifying(false);
    }
  };

  // Handle Submit Claim (verifies Email OTP or DNS TXT, then submits claim)
  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError('');
    setClaimSuccess(false);

    if (claimVerifyMethod === 'dns_txt') {
      if (!claimDnsToken) {
        setClaimError('Please click "Verify DNS TXT Record" first.');
        return;
      }
      setClaimSubmitting(true);
      try {
        const res = await fetch('/api/claim', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            verificationMethod: 'dns_txt',
            listingId: claimListingId,
            founderName: claimFounderName,
            dnsDomain: claimDnsDomain.trim(),
            dnsToken: claimDnsToken,
            contactEmail: claimContactEmail.trim(),
            proofUrl: claimProofUrl,
            notes: claimNotes,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setClaimError(data.error || 'Failed to submit claim');
        } else {
          setClaimSuccess(true);
          setClaimFounderName('');
          setClaimDnsToken('');
          setClaimProofUrl('');
          setClaimNotes('');
        }
      } catch {
        setClaimError('Network error while submitting claim');
      } finally {
        setClaimSubmitting(false);
      }
      return;
    }

    if (!claimOtpSent || claimOtpCode.trim().length !== 6) {
      setClaimError('Please send and enter the 6-digit OTP sent to your work email.');
      return;
    }

    setClaimSubmitting(true);
    try {
      const verifyRes = await fetch('/api/submit/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: claimWorkEmail.trim(),
          code: claimOtpCode.trim(),
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyRes.ok || !verifyData.token) {
        setClaimError(verifyData.error || 'Invalid or expired OTP code.');
        setClaimSubmitting(false);
        return;
      }

      const res = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          verificationMethod: 'email_otp',
          listingId: claimListingId,
          founderName: claimFounderName,
          workEmail: claimWorkEmail.trim(),
          otpToken: verifyData.token,
          proofUrl: claimProofUrl,
          notes: claimNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setClaimError(data.error || 'Failed to submit claim');
      } else {
        setClaimSuccess(true);
        setClaimFounderName('');
        setClaimWorkEmail('');
        setClaimOtpCode('');
        setClaimOtpSent(false);
        setClaimDevOtp('');
        setClaimProofUrl('');
        setClaimNotes('');
      }
    } catch {
      setClaimError('Network error while submitting claim');
    } finally {
      setClaimSubmitting(false);
    }
  };

  const maxAllowedJobs = selectedListing?.is_featured ? 5 : 1;
  const activeJobsCount = listingJobs.filter((j) => j.is_active).length;

  return (
    <div className="space-y-6">
      {/* Top Banner & Listing Switcher */}
      <div className="bg-white rounded-2xl p-6 border border-[#E6E0D4] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
              Founder Portal
            </span>
            {selectedListing?.is_featured ? (
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-600" />
                Featured Listing
              </span>
            ) : (
              <span className="text-xs font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                Free Tier
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            {selectedListing?.name || 'Visakhapatnam Organization'}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {selectedListing?.area} • {selectedListing?.sector} • {selectedListing?.stage}
          </p>
        </div>

        {/* Switch Organization Selector */}
        <div className="flex items-center gap-2">
          <Building className="w-4 h-4 text-gray-400" />
          <select
            value={selectedListingId}
            onChange={(e) => setSelectedListingId(e.target.value)}
            className="text-xs font-medium bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
          >
            {listings.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name} ({l.area})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Founder Notifications */}
      {notifications.length > 0 && (
        <div className="rounded-2xl border border-[#3A0F34]/20 bg-[#DDE3E8]/50 p-4 space-y-2">
          <h2 className="text-xs font-black uppercase tracking-wider text-[#3A0F34]">
            Review &amp; Account Notifications
          </h2>
          <div className="space-y-2">
            {notifications.slice(0, 5).map((n) => (
              <div
                key={n.id}
                className="rounded-xl border border-[#3A0F34]/15 bg-white px-3.5 py-2.5 flex items-start justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-bold text-[#3A0F34]">{n.title}</p>
                  <p className="text-[11px] text-[#3A0F34]/80 mt-0.5">{n.message}</p>
                </div>
                <span className="text-[10px] text-[#3A0F34]/60 shrink-0">
                  {n.created_at ? new Date(n.created_at).toLocaleDateString() : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#E6E0D4] pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('analytics')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'analytics'
              ? 'bg-[#0E4D64] text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Stats & Analytics</span>
        </button>
        <button
          onClick={() => setActiveTab('jobs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'jobs'
              ? 'bg-[#0E4D64] text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Briefcase className="w-4 h-4" />
          <span>Open Jobs ({activeJobsCount}/{maxAllowedJobs})</span>
        </button>
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'profile'
              ? 'bg-[#0E4D64] text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>Edit Profile</span>
        </button>
        <button
          onClick={() => setActiveTab('claim')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'claim'
              ? 'bg-[#0E4D64] text-white shadow-xs'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Claim Organization</span>
        </button>
      </div>

      {/* TAB 1: Analytics & Overview */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl p-5 border border-[#E6E0D4] shadow-xs">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold">Total Profile Views</span>
                <Eye className="w-4 h-4 text-teal-600" />
              </div>
              <div className="text-3xl font-extrabold text-gray-900">{analytics.views}</div>
              <p className="text-[11px] text-gray-400 mt-1">Visitors viewing your interactive map popup</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-[#E6E0D4] shadow-xs">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold">Website & Link Clicks</span>
                <MousePointerClick className="w-4 h-4 text-[#0E4D64]" />
              </div>
              <div className="text-3xl font-extrabold text-gray-900">{analytics.clicks}</div>
              <p className="text-[11px] text-gray-400 mt-1">Direct outbound traffic sent to your domain</p>
            </div>

            <div className="bg-white rounded-xl p-5 border border-[#E6E0D4] shadow-xs">
              <div className="flex items-center justify-between text-gray-500 mb-2">
                <span className="text-xs font-semibold">Active Jobs Posted</span>
                <Briefcase className="w-4 h-4 text-[#E04F36]" />
              </div>
              <div className="text-3xl font-extrabold text-gray-900">
                {activeJobsCount} / {maxAllowedJobs}
              </div>
              <p className="text-[11px] text-gray-400 mt-1">
                {selectedListing?.is_featured ? 'Featured limit: 5 jobs' : 'Free tier limit: 1 job'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Manage Jobs */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          {/* Post New Job Card */}
          <div className="bg-white rounded-2xl p-6 border border-[#E6E0D4] shadow-xs">
            <h3 className="text-base font-bold text-gray-900 mb-1">Post a New Job in Vizag</h3>
            <p className="text-xs text-gray-500 mb-4">
              Your role will appear instantly in the open jobs board and under your startup profile.
            </p>

            {jobError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{jobError}</span>
              </div>
            )}

            {jobSuccess && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{jobSuccess}</span>
              </div>
            )}

            <form onSubmit={handlePostJob} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Job Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer (Node.js/Go)"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Location / Work Model *
                  </label>
                  <input
                    type="text"
                    required
                    value={jobLocation}
                    onChange={(e) => setJobLocation(e.target.value)}
                    placeholder="e.g. Rushikonda, Visakhapatnam (Hybrid)"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Apply URL or Email *
                </label>
                <input
                  type="url"
                  required
                  value={jobApplyUrl}
                  onChange={(e) => setJobApplyUrl(e.target.value)}
                  placeholder="https://yourcompany.com/careers/job-id or https://linkedin.com/jobs/..."
                  className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                />
              </div>

              <div className="flex items-center justify-between pt-2">
                <div className="text-xs text-gray-400">
                  Active jobs: <span className="font-bold text-gray-700">{activeJobsCount}</span> /{' '}
                  <span className="font-bold text-gray-700">{maxAllowedJobs}</span>
                </div>
                <button
                  type="submit"
                  disabled={jobPostingLoading || activeJobsCount >= maxAllowedJobs}
                  className="px-4 py-2 bg-[#0E4D64] hover:bg-[#093345] disabled:bg-gray-300 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>{jobPostingLoading ? 'Publishing...' : 'Publish Job Post'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Current Jobs List */}
          <div className="bg-white rounded-2xl p-6 border border-[#E6E0D4] shadow-xs">
            <h3 className="text-base font-bold text-gray-900 mb-3">
              Existing Job Posts for {selectedListing?.name}
            </h3>

            {listingJobs.length === 0 ? (
              <p className="text-xs text-gray-500 py-4 text-center">
                No active or closed jobs posted yet for this listing.
              </p>
            ) : (
              <div className="divide-y divide-gray-100">
                {listingJobs.map((j) => (
                  <div key={j.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-gray-900">{j.title}</span>
                        {j.is_active ? (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            Active
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md">
                            Closed
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">{j.location}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      {j.is_active && (
                        <button
                          onClick={() => handleRenewJob(j.id)}
                          className="text-xs px-2.5 py-1 rounded-md font-semibold bg-[#DDE3E8] text-[#3A0F34] hover:bg-[#EAAA00] transition-colors cursor-pointer"
                          title="Renew active status for 30 days"
                        >
                          Renew
                        </button>
                      )}
                      <button
                        onClick={() => handleToggleJob(j.id, j.is_active)}
                        className={`text-xs px-2.5 py-1 rounded-md font-medium transition-colors ${
                          j.is_active
                            ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                      >
                        {j.is_active ? 'Close Job' : 'Reactivate'}
                      </button>
                      <button
                        onClick={() => handleDeleteJob(j.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        title="Delete Job"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Edit Profile */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl p-6 border border-[#E6E0D4] shadow-xs">
          {selectedListing?.listing_tier === 'early_stage' && (
            <div className="mb-5 rounded-xl border border-[#3A0F34]/25 bg-[#DDE3E8]/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-black text-[#3A0F34]">
                  Early-stage startup listing
                </p>
                <p className="text-[11px] text-[#3A0F34]/80 mt-0.5">
                  Once you incorporate (CIN/LLPIN & GSTIN), upgrade to a Registered company badge.
                </p>
              </div>
              <Link
                href={`/add-startup?upgrade=${encodeURIComponent(selectedListing.id)}`}
                className="inline-flex items-center justify-center rounded-lg bg-[#EAAA00] px-3.5 py-2 text-xs font-black text-[#3A0F34] shrink-0"
              >
                Add your registration number
              </Link>
            </div>
          )}
          <h3 className="text-base font-bold text-gray-900 mb-1">
            Edit Profile: {selectedListing?.name}
          </h3>
          <p className="text-xs text-gray-500 mb-5">
            Keep your startup details fresh to attract founders, talent, and investors in Visakhapatnam.
          </p>

          {profileSuccess && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                One-line Description
              </label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className="w-full text-xs p-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
              />
            </div>

            {/* Logo Upload Section */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Company Logo (PNG, SVG, or WebP · Max 500 KB)
              </label>
              <div className="flex flex-col sm:flex-row gap-2 mb-2">
                <input
                  type="file"
                  accept=".png,.svg,.webp,.jpg,.jpeg"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 512 * 1024) {
                      setToast({ message: 'Logo file size must be 500 KB or less.', type: 'error' });
                      return;
                    }
                    const fd = new FormData();
                    fd.append('file', file);
                    try {
                      const res = await fetch('/api/upload/logo', { method: 'POST', body: fd });
                      const data = await res.json();
                      if (data.url) {
                        setEditLogoUrl(data.url);
                        setToast({ message: 'Logo uploaded successfully!', type: 'success' });
                      } else {
                        setToast({ message: data.error || 'Failed to upload logo.', type: 'error' });
                      }
                    } catch {
                      setToast({ message: 'Failed to upload logo.', type: 'error' });
                    }
                  }}
                  className="text-xs text-gray-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-gray-100 file:text-gray-700 hover:file:bg-gray-200 cursor-pointer"
                />
              </div>
              <input
                type="url"
                placeholder="Or enter logo URL (https://...)"
                value={editLogoUrl}
                onChange={(e) => setEditLogoUrl(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
              />
              <p className="text-[10px] text-gray-500 mt-1">
                Upload your own logo or one you have permission to use.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Website URL</label>
                <input
                  type="url"
                  value={editWebsite}
                  onChange={(e) => setEditWebsite(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">LinkedIn URL</label>
                <input
                  type="url"
                  value={editLinkedin}
                  onChange={(e) => setEditLinkedin(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                />
              </div>
            </div>

            {/* ATS Board Link */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                ATS Careers Board Link (Greenhouse, Lever, Ashby)
              </label>
              <input
                type="url"
                placeholder="e.g. jobs.lever.co/company or boards.greenhouse.io/company"
                value={editAtsUrl}
                onChange={(e) => setEditAtsUrl(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
              />
              <p className="text-[10px] text-gray-500 mt-1">
                We will automatically sync public jobs every 6 hours and display live openings.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Team Size</label>
                <select
                  value={editTeamSize}
                  onChange={(e) => setEditTeamSize(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 bg-white"
                >
                  <option value="1-10">1-10 members</option>
                  <option value="11-50">11-50 members</option>
                  <option value="51-200">51-200 members</option>
                  <option value="201-500">201-500 members</option>
                  <option value="500+">500+ members</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Funding Range</label>
                <select
                  value={editFunding}
                  onChange={(e) => setEditFunding(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 bg-white"
                >
                  <option value="Bootstrapped">Bootstrapped</option>
                  <option value="Under $500K">Under $500K (₹4 Cr)</option>
                  <option value="$500K - $2M">$500K - $2M (₹4-16 Cr)</option>
                  <option value="$2M - $10M">$2M - $10M</option>
                  <option value="$10M+">$10M+</option>
                </select>
              </div>
            </div>

            <div className="pt-3">
              <button
                onClick={handleSaveProfile}
                disabled={profileSaving}
                className="px-4 py-2 bg-[#0E4D64] hover:bg-[#093345] text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{profileSaving ? 'Saving...' : 'Save Profile Changes'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Claim an Organization */}
      {activeTab === 'claim' && (
        <div className="bg-white rounded-2xl p-6 border border-[#E6E0D4] shadow-xs max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="w-5 h-5 text-teal-700" />
            <h3 className="text-base font-bold text-gray-900">Claim Your Startup or Campus</h3>
          </div>
          <p className="text-xs text-gray-500 mb-5 leading-relaxed">
            Are you the founder or authorized leadership of an organization on the Vizag Startup Map?
            Verify ownership using your company email domain or LinkedIn profile proof to gain full dashboard editing rights.
          </p>

          {claimSuccess && (
            <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <p className="font-bold">Claim submitted for administrative review!</p>
                <p className="mt-0.5 text-emerald-700">
                  Our team checks company email domains and LinkedIn profiles within 24 hours. Once approved, you will receive full ownership access.
                </p>
              </div>
            </div>
          )}

          {claimError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{claimError}</span>
            </div>
          )}

          <form onSubmit={handleSubmitClaim} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Select Listing to Claim *
              </label>
              <select
                value={claimListingId}
                onChange={(e) => setClaimListingId(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
              >
                {listings.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name} ({l.area} - {l.sector})
                  </option>
                ))}
              </select>
            </div>

            {/* Verification Method Switcher */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Verification Method *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setClaimVerifyMethod('email_otp');
                    setClaimError('');
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    claimVerifyMethod === 'email_otp'
                      ? 'bg-[#3A0F34] text-[#DDE3E8] border-[#3A0F34]'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  Work Email OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClaimVerifyMethod('dns_txt');
                    setClaimError('');
                  }}
                  className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                    claimVerifyMethod === 'dns_txt'
                      ? 'bg-[#3A0F34] text-[#DDE3E8] border-[#3A0F34]'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  DNS TXT Record (No Work Email)
                </button>
              </div>
            </div>

            {claimVerifyMethod === 'email_otp' ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={claimFounderName}
                      onChange={(e) => setClaimFounderName(e.target.value)}
                      placeholder="e.g. Ramesh Naidu"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Official Work Email * (Company domain only)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        required
                        value={claimWorkEmail}
                        onChange={(e) => {
                          setClaimWorkEmail(e.target.value);
                          setClaimOtpSent(false);
                        }}
                        placeholder="e.g. founder@company.com"
                        className="flex-1 text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                      />
                      <button
                        type="button"
                        onClick={handleSendClaimOtp}
                        disabled={claimOtpSending}
                        className="px-3 py-2 bg-[#3A0F34] hover:bg-[#EAAA00] text-[#DDE3E8] hover:text-[#3A0F34] disabled:opacity-50 rounded-lg text-xs font-bold transition-colors shrink-0 cursor-pointer"
                      >
                        {claimOtpSending ? 'Sending...' : claimOtpSent ? 'Resend OTP' : 'Send OTP'}
                      </button>
                    </div>
                  </div>
                </div>

                {claimOtpSent && (
                  <div className="p-3 bg-teal-50/70 border border-teal-200 rounded-xl space-y-2">
                    <label className="block text-xs font-semibold text-teal-900">
                      Enter 6-digit OTP sent to {claimWorkEmail} *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={claimOtpCode}
                      onChange={(e) => setClaimOtpCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="6-digit OTP"
                      className="w-full sm:w-48 text-sm font-mono tracking-widest px-3 py-2 rounded-lg border border-teal-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                    />
                    {claimDevOtp && (
                      <p className="text-[11px] text-amber-800 font-mono">
                        Dev preview code (no email key configured locally): <strong>{claimDevOtp}</strong>
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-xl">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={claimFounderName}
                      onChange={(e) => setClaimFounderName(e.target.value)}
                      placeholder="e.g. Ramesh Naidu"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Company Domain *
                    </label>
                    <input
                      type="text"
                      required
                      value={claimDnsDomain}
                      onChange={(e) => {
                        setClaimDnsDomain(e.target.value);
                        setClaimDnsToken('');
                      }}
                      placeholder="e.g. company.com"
                      className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                    />
                  </div>
                </div>

                {claimDnsRecord && (
                  <div className="p-3 bg-white border border-gray-200 rounded-lg space-y-2">
                    <p className="text-xs font-semibold text-gray-800">
                      Add this TXT record to your domain&apos;s DNS settings:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono bg-gray-50 p-2.5 rounded border border-gray-200">
                      <div><span className="text-gray-500">Type:</span> <strong>TXT</strong></div>
                      <div><span className="text-gray-500">Host/Name:</span> <strong>@</strong></div>
                      <div className="sm:col-span-3 flex items-center justify-between gap-2 pt-1 border-t border-gray-200">
                        <span className="break-all">
                          <span className="text-gray-500">Value:</span>{' '}
                          <strong className="text-[#3A0F34]">{claimDnsRecord}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(claimDnsRecord);
                            setToast({ message: 'DNS TXT value copied!', type: 'success' });
                          }}
                          className="px-2.5 py-1 rounded bg-gray-200 hover:bg-gray-300 text-gray-800 font-sans text-[11px] font-semibold shrink-0 cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={handleVerifyDnsTxt}
                        disabled={claimDnsVerifying}
                        className="px-3.5 py-2 bg-[#3A0F34] hover:bg-[#EAAA00] text-[#DDE3E8] hover:text-[#3A0F34] disabled:opacity-50 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                      >
                        {claimDnsVerifying ? 'Checking DNS...' : claimDnsToken ? 'DNS Verified ✓' : 'Verify DNS TXT Record'}
                      </button>
                      {claimDnsToken && (
                        <span className="text-xs font-semibold text-emerald-700">
                          Verified! Now submit below.
                        </span>
                      )}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Contact Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={claimContactEmail}
                    onChange={(e) => setClaimContactEmail(e.target.value)}
                    placeholder="Optional email for claim confirmation"
                    className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Founder Proof URL (LinkedIn or Press) *
              </label>
              <input
                type="url"
                required
                value={claimProofUrl}
                onChange={(e) => setClaimProofUrl(e.target.value)}
                placeholder="https://linkedin.com/in/your-profile"
                className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Additional Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={claimNotes}
                onChange={(e) => setClaimNotes(e.target.value)}
                placeholder="e.g. Co-founder based at Rushikonda incubation hub"
                className="w-full text-xs p-3 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#0E4D64]"
              />
            </div>

            <button
              type="submit"
              disabled={claimSubmitting}
              className="px-5 py-2.5 bg-[#0E4D64] hover:bg-[#093345] disabled:bg-gray-400 text-white rounded-lg text-xs font-semibold transition-all shadow-xs flex items-center gap-1.5"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{claimSubmitting ? 'Submitting Claim...' : 'Submit Claim for Verification'}</span>
            </button>
          </form>
        </div>
      )}
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-xl border text-xs font-bold transition-all ${
            toast.type === 'success'
              ? 'bg-[#3A0F34] text-[#EAAA00] border-[#EAAA00]/40'
              : 'bg-rose-950 text-rose-100 border-rose-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#EAAA00]" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
