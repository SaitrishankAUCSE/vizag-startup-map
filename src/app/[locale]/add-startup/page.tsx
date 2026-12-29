'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import { Link } from '@/i18n/routing';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Strips } from '@/components/ui/Strips';
import { VizagSubmitCelebration } from '@/components/ui/VizagCoastAnimations';
import { AREAS, SECTORS, STAGES } from '@/config/constants';
import { ALLOW_EARLY_STAGE, REVIEW_SLA_DAYS } from '@/config/features';
import { COPY } from '@/content/copy';
import { isFreeEmailDomain, extractDomain, extractEmailDomain } from '@/lib/verification/earlyStage';
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Building2,
  Sparkles,
  Mail,
} from 'lucide-react';

const LocationPicker = dynamic(
  () => import('@/components/map/LocationPicker').then((m) => m.LocationPicker),
  { ssr: false, loading: () => <div className="h-60 w-full rounded-xl bg-white/50 animate-pulse" /> }
);

export default function AddStartupPage() {
  const [isSuggestMode, setIsSuggestMode] = useState(() =>
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('suggest') === '1'
  );
  const [suggestForm, setSuggestForm] = useState({
    name: '',
    website: '',
    area: 'Rushikonda',
    notes: '',
    suggester_email: '',
    website_hp: '',
  });
  const [suggestSent, setSuggestSent] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    expectedReviewDate?: string;
    message?: string;
  } | null>(null);

  // Work Email OTP verification state
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [emailVerified, setEmailVerified] = useState(false);
  const [emailVerificationToken, setEmailVerificationToken] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);

  const [form, setForm] = useState({
    founder_name: '',
    contact_email: '',
    name: '',
    one_liner: '',
    sector: 'SaaS',
    stage: 'Seed',
    website: '',
    area: 'Rushikonda',
    address: '',
    lat: 17.782,
    lng: 83.374,
    careers_url: '',
    linkedin_url: '',
    logo_url: '',
    path: 'registered' as 'registered' | 'early_stage',
    reg_type: 'cin' as 'cin' | 'llpin',
    reg_number: '',
    gstin: '',
    show_cin_publicly: false,
    activity_proof_type: 'linkedin' as
      | 'linkedin'
      | 'github'
      | 'app_store'
      | 'play_store'
      | 'live_demo'
      | 'social_90d',
    activity_proof_url: '',
    vizag_proof_url: '',
    consent: false,
    website_hp: '',
  });

  const handleSendOtp = async () => {
    setError(null);
    if (!form.contact_email.includes('@')) {
      setError('Enter a valid company email address.');
      return;
    }
    if (isFreeEmailDomain(form.contact_email)) {
      setError(
        'Free email providers (Gmail, Yahoo, Outlook, Proton, iCloud) are not allowed. Use your official company domain email.'
      );
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch('/api/submit/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.contact_email.trim(),
          startupName: form.name.trim() || 'your startup',
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to send verification code');
      }
      setOtpSent(true);
      setDevOtpHint(data.dev_code || null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send verification code');
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    if (otpCode.trim().length !== 6) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await fetch('/api/submit/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: form.contact_email.trim(),
          code: otpCode.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.token) {
        throw new Error(data.error || 'Invalid verification code');
      }
      setEmailVerificationToken(data.token);
      setEmailVerified(true);
      setDevOtpHint(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleNextFromStep1 = () => {
    setError(null);
    if (!form.founder_name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!form.contact_email.includes('@') || isFreeEmailDomain(form.contact_email)) {
      setError(
        'Please use an official company email (free providers like Gmail, Yahoo, Outlook, Proton, and iCloud are blocked).'
      );
      return;
    }
    if (!emailVerified || !emailVerificationToken) {
      setError('Please verify your company email with the 6-digit OTP code before continuing.');
      return;
    }
    setStep(2);
  };

  const handleNextFromStep2 = () => {
    setError(null);
    if (!form.name.trim() || form.one_liner.trim().length < 10 || !form.website.trim() || !form.address.trim()) {
      setError('Please complete Company Name, One-line Description (10–140 chars), Website, and Address.');
      return;
    }
    const emailDom = extractEmailDomain(form.contact_email);
    const webDom = extractDomain(form.website);
    if (emailDom && webDom && emailDom !== webDom && !emailDom.endsWith(`.${webDom}`)) {
      setError(
        `Your sign-in email (@${emailDom}) must match your company website domain (${webDom}). If your team uses a different domain, please contact the site administrator.`
      );
      return;
    }
    setStep(3);
  };

  const handleNextFromStep3 = () => {
    setError(null);
    if (form.path === 'registered') {
      if (!form.reg_number.trim()) {
        setError('Please enter your CIN or LLPIN.');
        return;
      }
    } else {
      if (!form.activity_proof_url.trim()) {
        setError('Please provide one public proof of real activity.');
        return;
      }
    }
    setStep(4);
  };

  const handleSuggestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(suggestForm),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to submit suggestion');
      }
      setSuggestSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);

    try {
      const upgradeId =
        typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('upgrade') || undefined
          : undefined;
      const res = await fetch('/api/add-startup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          email_verification_token: emailVerificationToken,
          path: upgradeId ? 'registered' : form.path,
          upgrade_listing_id: upgradeId,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Submission failed');
      }
      setSubmittedResult({
        expectedReviewDate: data.expectedReviewDate,
        message: data.message,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#DDE3E8] text-[#3A0F34] flex flex-col font-sans relative selection:bg-[#3A0F34] selection:text-[#EAAA00]">
      <Header />

      <main className="flex-1 relative py-10 lg:py-14 px-4 md:px-8 max-w-3xl mx-auto w-full">
        <Strips animate={false} />

        <div className="relative z-10 space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[#3A0F34]/25 bg-[#DDE3E8]/90 text-[10px] font-bold uppercase tracking-[0.2em]">
              <Building2 className="w-3.5 h-3.5" />
              <span>VISAKHAPATNAM VERIFIED DIRECTORY</span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-[-0.03em]">
              {isSuggestMode ? 'Suggest a startup' : 'Add your startup'}
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => { setIsSuggestMode(false); setError(null); }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  !isSuggestMode
                    ? 'bg-[#3A0F34] text-[#EAAA00]'
                    : 'bg-white/70 text-[#3A0F34] border border-[#3A0F34]/20'
                }`}
              >
                I&apos;m a Founder / Team Member
              </button>
              <button
                type="button"
                onClick={() => { setIsSuggestMode(true); setError(null); }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  isSuggestMode
                    ? 'bg-[#3A0F34] text-[#EAAA00]'
                    : 'bg-white/70 text-[#3A0F34] border border-[#3A0F34]/20'
                }`}
              >
                Suggest Another Company (Public)
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[#3A0F34]/80">
              Every submission is verified by an administrator and reviewed{' '}
              <strong>within {REVIEW_SLA_DAYS} working days</strong> (Monday–Friday).{' '}
              <Link href="/data-and-trust" className="underline font-bold">
                How we verify
              </Link>{' '}
              ·{' '}
              <Link href="/for-founders" className="underline font-bold">
                Founder FAQ
              </Link>
            </p>
          </div>

          <div className="flex flex-col gap-6">
          {!submittedResult && (
            <div className="order-2 sm:order-1 bg-white/75 border border-[#3A0F34]/15 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-[#3A0F34]">
                  {COPY.forFounders.howItWorksTitle}
                </h2>
                <Link href="/for-founders" className="text-xs font-bold text-[#3A0F34] underline">
                  Full guide &amp; FAQ
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {COPY.forFounders.steps.map((s) => (
                  <div key={s.title} className="rounded-xl bg-[#DDE3E8]/55 border border-[#3A0F34]/10 p-3">
                    <p className="text-xs font-bold text-[#3A0F34]">{s.title}</p>
                    <p className="text-[11px] text-[#3A0F34]/75 mt-1 leading-relaxed">{s.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {isSuggestMode ? (
            suggestSent ? (
              <div className="bg-white/85 border border-[#3A0F34]/20 rounded-2xl p-8 text-center space-y-4 shadow-sm">
                <VizagSubmitCelebration />
                <h2 className="font-display font-extrabold text-2xl">Thanks for suggesting {suggestForm.name}!</h2>
                <p className="text-sm text-[#3A0F34]/80 max-w-md mx-auto">
                  Our team will verify the company details and add it to the Visakhapatnam map.
                </p>
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider"
                >
                  Back to Map
                </Link>
              </div>
            ) : (
              <div className="bg-white/85 border border-[#3A0F34]/20 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
                <div>
                  <h2 className="font-display font-bold text-lg">Suggest a Visakhapatnam Company</h2>
                  <p className="text-xs text-[#3A0F34]/75 mt-1">
                    Know a startup or tech company in Vizag that&apos;s missing? No company email needed — share their name and website.
                  </p>
                </div>
                {error && (
                  <div role="alert" className="p-3.5 rounded-xl bg-white border border-red-400 text-red-700 text-xs font-medium flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}
                <form onSubmit={handleSuggestSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1">Company Name *</label>
                      <input
                        type="text"
                        required
                        value={suggestForm.name}
                        onChange={(e) => setSuggestForm({ ...suggestForm, name: e.target.value })}
                        placeholder="e.g. Acme Robotics"
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Website *</label>
                      <input
                        type="text"
                        required
                        value={suggestForm.website}
                        onChange={(e) => setSuggestForm({ ...suggestForm, website: e.target.value })}
                        placeholder="acmerobotics.in"
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold mb-1">Area in Vizag</label>
                      <select
                        value={suggestForm.area}
                        onChange={(e) => setSuggestForm({ ...suggestForm, area: e.target.value })}
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3 py-2.5 text-sm"
                      >
                        {AREAS.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1">Your Email (Optional)</label>
                      <input
                        type="email"
                        value={suggestForm.suggester_email}
                        onChange={(e) => setSuggestForm({ ...suggestForm, suggester_email: e.target.value })}
                        placeholder="you@example.com"
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold mb-1">Notes / Building (Optional)</label>
                    <input
                      type="text"
                      value={suggestForm.notes}
                      onChange={(e) => setSuggestForm({ ...suggestForm, notes: e.target.value })}
                      placeholder="e.g. Located in Hill No 3, IT SEZ"
                      className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={submitting || !suggestForm.name.trim() || !suggestForm.website.trim()}
                      className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider disabled:opacity-45 cursor-pointer"
                    >
                      {submitting ? 'Sending...' : 'Submit Suggestion'}
                    </button>
                  </div>
                </form>
              </div>
            )
          ) : submittedResult ? (
            <div className="bg-white/85 border border-[#3A0F34]/20 rounded-2xl p-8 text-center space-y-4 shadow-sm">
              <VizagSubmitCelebration />
              <h2 className="font-display font-extrabold text-2xl">
                We will review within {REVIEW_SLA_DAYS} working days.
              </h2>
              <p className="text-sm text-[#3A0F34]/80 max-w-md mx-auto">
                Submitted for <strong>{form.name}</strong> ({form.path === 'registered' ? 'Path A: Registered company' : 'Path B: Early-stage startup'}).
                {submittedResult.expectedReviewDate && (
                  <>
                    {' '}
                    Expected review by <strong>{submittedResult.expectedReviewDate}</strong>.
                  </>
                )}
              </p>
              <p className="text-xs text-[#3A0F34]/70">
                A confirmation email with your expected review date has been sent to{' '}
                <strong>{form.contact_email}</strong>.
              </p>
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider"
                >
                  Back to Map
                </Link>
                <Link
                  href="/for-founders"
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-full border border-[#3A0F34]/25 bg-white text-[#3A0F34] hover:bg-[#DDE3E8] text-xs font-bold uppercase tracking-wider"
                >
                  Founder Guide &amp; FAQ
                </Link>
              </div>
            </div>
          ) : (
            <div className="order-1 sm:order-2 bg-white/85 border border-[#3A0F34]/20 rounded-2xl p-5 sm:p-8 shadow-sm space-y-6">
              {/* Progress Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#3A0F34]/75">
                  <span>Step {step} of 4</span>
                  <span className="text-[11px] font-semibold">
                    {step === 1 ? 'Verify OTP' : step === 2 ? 'Company Details' : step === 3 ? 'Verification Proof' : 'Review & Submit'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { n: 1, label: '1. Verify OTP' },
                    { n: 2, label: '2. Company' },
                    { n: 3, label: '3. Proof' },
                    { n: 4, label: '4. Review' },
                  ].map((s) => (
                    <div
                      key={s.n}
                      className={`rounded-xl px-1.5 sm:px-2.5 py-2 text-center text-[10px] sm:text-[11px] font-bold border ${
                        step === s.n
                          ? 'bg-[#3A0F34] text-[#EAAA00] border-[#3A0F34]'
                          : step > s.n
                          ? 'bg-[#EAAA00] text-[#3A0F34] border-[#3A0F34]/20'
                          : 'bg-[#DDE3E8]/60 text-[#3A0F34]/60 border-[#3A0F34]/10'
                      }`}
                    >
                      {s.label}
                    </div>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-white border border-red-400 text-red-700 text-xs font-medium flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <input
                  type="text"
                  value={form.website_hp}
                  onChange={(e) => setForm({ ...form, website_hp: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />

                {/* STEP 1: Company Email Sign-in */}
                {step === 1 && (
                  <div className="space-y-4">
                    <h2 className="font-display font-bold text-lg">
                      Step 1: Verify Your Company Email
                    </h2>
                    <p className="text-xs text-[#3A0F34]/75">
                      Use an email address on your company&apos;s own domain (for example{' '}
                      <code>founder@yourcompany.com</code>). Free providers (Gmail, Yahoo, Outlook, Proton, iCloud) are not accepted.
                    </p>

                    <div>
                      <label className="block text-xs font-bold mb-1">Your Name *</label>
                      <input
                        type="text"
                        required
                        value={form.founder_name}
                        onChange={(e) => setForm({ ...form, founder_name: e.target.value })}
                        placeholder="Founder / Co-founder name"
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">Company Email *</label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="email"
                          required
                          value={form.contact_email}
                          onChange={(e) => {
                            setForm({ ...form, contact_email: e.target.value });
                            setEmailVerified(false);
                            setEmailVerificationToken('');
                            setOtpSent(false);
                            setOtpCode('');
                          }}
                          placeholder="you@yourcompany.com"
                          className="flex-1 bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                        />
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={sendingOtp || emailVerified || !form.contact_email.includes('@')}
                          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EAAA00] text-[#3A0F34] text-xs font-bold uppercase tracking-wider cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                        >
                          <Mail className="w-3.5 h-3.5" />
                          <span>{sendingOtp ? 'Sending...' : emailVerified ? 'Verified' : otpSent ? 'Resend OTP' : 'Send OTP'}</span>
                        </button>
                      </div>

                      {otpSent && !emailVerified && (
                        <div className="mt-3 p-3.5 rounded-xl bg-[#DDE3E8]/50 border border-[#3A0F34]/15 space-y-2">
                          <label className="block text-xs font-bold text-[#3A0F34]">
                            Enter 6-Digit Verification Code *
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={otpCode}
                              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              placeholder="123456"
                              className="flex-1 bg-white border border-[#3A0F34]/20 rounded-xl px-3.5 py-2 text-sm font-mono tracking-[0.25em]"
                            />
                            <button
                              type="button"
                              onClick={handleVerifyOtp}
                              disabled={verifyingOtp || otpCode.length !== 6}
                              className="min-h-[40px] px-5 py-2 rounded-xl bg-[#3A0F34] text-[#EAAA00] text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                            >
                              {verifyingOtp ? 'Verifying...' : 'Verify Code'}
                            </button>
                          </div>
                          {devOtpHint && (
                            <p className="text-[11px] font-mono text-[#3A0F34]/75">
                              Local dev OTP: <strong>{devOtpHint}</strong>
                            </p>
                          )}
                        </div>
                      )}

                      {emailVerified && (
                        <p className="text-[11px] font-semibold text-emerald-700 mt-1.5 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Email verified for {form.contact_email}. You may continue.</span>
                        </p>
                      )}
                    </div>

                    <div className="flex justify-end pt-2">
                      <button
                        type="button"
                        onClick={handleNextFromStep1}
                        disabled={!form.founder_name.trim() || !emailVerified}
                        className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2: Company Details */}
                {step === 2 && (
                  <div className="space-y-4">
                    <h2 className="font-display font-bold text-lg">Step 2: Company Details</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold mb-1">Company Name *</label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Official Website *</label>
                        <input
                          type="text"
                          required
                          value={form.website}
                          onChange={(e) => setForm({ ...form, website: e.target.value })}
                          placeholder="yourcompany.com"
                          className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold mb-1">
                        One-Line Description (max 140 chars) * ({form.one_liner.length}/140)
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={140}
                        value={form.one_liner}
                        onChange={(e) => setForm({ ...form, one_liner: e.target.value })}
                        placeholder="What does your startup build?"
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-xs font-bold mb-1">Sector</label>
                        <select
                          value={form.sector}
                          onChange={(e) => setForm({ ...form, sector: e.target.value })}
                          className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3 py-2.5 text-sm"
                        >
                          {SECTORS.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Stage</label>
                        <select
                          value={form.stage}
                          onChange={(e) => setForm({ ...form, stage: e.target.value })}
                          className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3 py-2.5 text-sm"
                        >
                          {STAGES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold mb-1">Area</label>
                        <select
                          value={form.area}
                          onChange={(e) => setForm({ ...form, area: e.target.value })}
                          className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3 py-2.5 text-sm"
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
                      <label className="block text-xs font-bold mb-1">Visakhapatnam Address *</label>
                      <input
                        type="text"
                        required
                        value={form.address}
                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                        placeholder="Office street, IT Park / Area, Visakhapatnam"
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <LocationPicker
                      lat={form.lat}
                      lng={form.lng}
                      onChange={(lat, lng) => setForm((p) => ({ ...p, lat, lng }))}
                    />

                    <div>
                      <label className="block text-xs font-bold mb-1">LinkedIn URL (Optional)</label>
                      <input
                        type="url"
                        value={form.linkedin_url}
                        onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v && !/^https?:\/\//i.test(v)) {
                            setForm((p) => ({ ...p, linkedin_url: `https://${v}` }));
                          }
                        }}
                        placeholder="https://linkedin.com/company/..."
                        className="w-full bg-[#DDE3E8]/50 border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                      />
                    </div>

                    <div className="flex justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="min-h-[44px] px-5 py-2 rounded-full border border-[#3A0F34]/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNextFromStep2}
                        className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span>Continue</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3: Path A (Registered) or Path B (Early-Stage) */}
                {step === 3 && (
                  <div className="space-y-5">
                    <h2 className="font-display font-bold text-lg">
                      Step 3: Verification Path
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, path: 'registered' })}
                        className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                          form.path === 'registered'
                            ? 'bg-[#3A0F34] text-[#DDE3E8] border-[#3A0F34]'
                            : 'bg-[#DDE3E8]/50 text-[#3A0F34] border-[#3A0F34]/20'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-display font-bold text-sm">
                          <ShieldCheck className="w-4 h-4 text-[#EAAA00]" />
                          <span>Path A: Registered Company</span>
                        </div>
                        <p className="text-xs opacity-80 mt-1">
                          Private CIN / LLPIN and GSTIN verification (stored privately, never shown publicly unless you opt in to CIN).
                        </p>
                      </button>

                      {ALLOW_EARLY_STAGE && (
                        <button
                          type="button"
                          onClick={() => setForm({ ...form, path: 'early_stage' })}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                            form.path === 'early_stage'
                              ? 'bg-[#3A0F34] text-[#DDE3E8] border-[#3A0F34]'
                              : 'bg-[#DDE3E8]/50 text-[#3A0F34] border-[#3A0F34]/20'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 font-display font-bold text-sm">
                            <Sparkles className="w-4 h-4 text-[#EAAA00]" />
                            <span>Path B: Early-Stage Startup</span>
                          </div>
                          <p className="text-xs opacity-80 mt-1">
                            Not yet registered. Requires live company website, domain email, activity proof, and Vizag proof (30-day probation).
                          </p>
                        </button>
                      )}
                    </div>

                    {form.path === 'registered' ? (
                      <div className="space-y-4 bg-[#DDE3E8]/40 rounded-2xl p-4 border border-[#3A0F34]/15">
                        <p className="text-xs text-[#3A0F34]/80">
                          Do <strong>not</strong> upload PAN, Aadhaar, bank details, or certificates. CIN, LLPIN, and GSTIN are stored in a private server-only collection.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-bold mb-1">Entity ID Type *</label>
                            <select
                              value={form.reg_type}
                              onChange={(e) =>
                                setForm({ ...form, reg_type: e.target.value as 'cin' | 'llpin' })
                              }
                              className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2.5 text-sm"
                            >
                              <option value="cin">CIN (21 chars)</option>
                              <option value="llpin">LLPIN (AAA-1234)</option>
                            </select>
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold mb-1">
                              {form.reg_type === 'cin' ? 'CIN Number *' : 'LLPIN Number *'}
                            </label>
                            <input
                              type="text"
                              required
                              value={form.reg_number}
                              onChange={(e) =>
                                setForm({ ...form, reg_number: e.target.value.toUpperCase() })
                              }
                              placeholder={
                                form.reg_type === 'cin'
                                  ? 'U72900AP2021PTC118420'
                                  : 'AAB-1234'
                              }
                              className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold mb-1">
                            GSTIN (15 chars — never shown publicly)
                          </label>
                          <input
                            type="text"
                            value={form.gstin}
                            onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                            placeholder="37AACCF4148Q1Z4"
                            className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm font-mono uppercase"
                          />
                        </div>

                        <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.show_cin_publicly}
                            onChange={(e) =>
                              setForm({ ...form, show_cin_publicly: e.target.checked })
                            }
                            className="w-4 h-4 accent-[#3A0F34]"
                          />
                          <span>Optionally display our CIN alongside the &ldquo;Registered company&rdquo; badge</span>
                        </label>
                      </div>
                    ) : (
                      <div className="space-y-4 bg-[#DDE3E8]/40 rounded-2xl p-4 border border-[#3A0F34]/15">
                        <p className="text-xs text-[#3A0F34]/80">
                          Early-stage startups are labeled{' '}
                          <strong>&ldquo;Early-stage startup · Not yet registered. Verified by website and company email.&rdquo;</strong>{' '}
                          and enter a 30-day probation period. You can upgrade to Registered anytime.
                        </p>

                        <div>
                          <label className="block text-xs font-bold mb-1">
                            1. Public Proof of Real Activity *
                          </label>
                          <select
                            value={form.activity_proof_type}
                            onChange={(e) =>
                              setForm({ ...form, activity_proof_type: e.target.value as any })
                            }
                            className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3 py-2.5 text-sm mb-2"
                          >
                            <option value="linkedin">LinkedIn company page / founder profile with recent posts</option>
                            <option value="github">GitHub organization with recent commits</option>
                            <option value="app_store">Apple App Store link</option>
                            <option value="play_store">Google Play Store link</option>
                            <option value="live_demo">Live product demo URL</option>
                            <option value="social_90d">Social account with posts in last 90 days</option>
                          </select>
                          <input
                            type="url"
                            required
                            value={form.activity_proof_url}
                            onChange={(e) => setForm({ ...form, activity_proof_url: e.target.value })}
                            onBlur={(e) => {
                              const v = e.target.value.trim();
                              if (v && !/^https?:\/\//i.test(v)) {
                                setForm((p) => ({ ...p, activity_proof_url: `https://${v}` }));
                              }
                            }}
                            placeholder="https://..."
                            className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold mb-1">
                            2. Visakhapatnam Proof URL (Optional if shown on main website)
                          </label>
                          <input
                            type="url"
                            value={form.vizag_proof_url}
                            onChange={(e) => setForm({ ...form, vizag_proof_url: e.target.value })}
                            onBlur={(e) => {
                              const v = e.target.value.trim();
                              if (v && !/^https?:\/\//i.test(v)) {
                                setForm((p) => ({ ...p, vizag_proof_url: `https://${v}` }));
                              }
                            }}
                            placeholder="https://yourcompany.com/contact"
                            className="w-full bg-white border border-[#3A0F34]/20 rounded-xl px-3.5 py-2.5 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="min-h-[44px] px-5 py-2 rounded-full border border-[#3A0F34]/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNextFromStep3}
                        className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
                      >
                        <span>Review</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 4: Review & Consent */}
                {step === 4 && (
                  <div className="space-y-4">
                    <h2 className="font-display font-bold text-lg">Step 4: Review &amp; Submit</h2>

                    <div className="bg-[#DDE3E8]/50 border border-[#3A0F34]/15 rounded-2xl p-4 text-xs space-y-1.5">
                      <div>
                        <strong>Company:</strong> {form.name} ({form.sector} · {form.stage})
                      </div>
                      <div>
                        <strong>Website:</strong> {form.website}
                      </div>
                      <div>
                        <strong>Email:</strong> {form.contact_email}
                      </div>
                      <div>
                        <strong>Address:</strong> {form.address} ({form.area})
                      </div>
                      <div>
                        <strong>Verification Path:</strong>{' '}
                        {form.path === 'registered'
                          ? `Registered company (${form.reg_type.toUpperCase()})`
                          : 'Early-stage startup (30-day probation)'}
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={form.consent}
                        onChange={(e) => setForm({ ...form, consent: e.target.checked })}
                        className="w-4 h-4 mt-0.5 accent-[#3A0F34]"
                      />
                      <span>
                        I confirm all details are accurate, belong to our Visakhapatnam team, and agree to the{' '}
                        <Link href="/privacy" className="underline font-bold">
                          Privacy Policy
                        </Link>
                        . Review takes <strong>within {REVIEW_SLA_DAYS} working days</strong>.
                      </span>
                    </label>

                    <div className="flex justify-between pt-2">
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="min-h-[44px] px-5 py-2 rounded-full border border-[#3A0F34]/25 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>Back</span>
                      </button>
                      <button
                        type="submit"
                        disabled={submitting || !form.consent}
                        className="min-h-[44px] px-7 py-2.5 rounded-full bg-[#3A0F34] text-[#DDE3E8] hover:bg-[#EAAA00] hover:text-[#3A0F34] text-xs font-bold uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                      >
                        {submitting ? 'Submitting...' : 'Submit Startup for Review'}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>
          )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
