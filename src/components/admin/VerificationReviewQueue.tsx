'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  Copy,
  Check,
  Mail,
  XCircle,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';

interface SlaInfo {
  state: 'on_time' | 'due_today' | 'overdue';
  workingDaysElapsed: number;
  expectedReviewDate: string;
}

interface ReviewItem {
  id: string;
  company_name: string;
  description: string;
  sector: string;
  stage: string;
  area: string;
  address: string;
  website: string;
  founder_email?: string;
  contact_email?: string;
  path?: 'registered' | 'early_stage';
  status: string;
  submitted_at: string;
  sla: SlaInfo;
  fraud_flags?: string[];
  activity_proof_type?: string;
  activity_proof_url?: string;
  vizag_proof_url?: string;
  private_registration?: {
    cin?: string | null;
    llpin?: string | null;
    gstin?: string | null;
    founded_year?: number | null;
    state_code?: string | null;
    gst_state_code?: string | null;
  } | null;
}

interface SyncLog {
  id: string;
  type?: string;
  ran_at?: string;
  jobs_added?: number;
  jobs_expired?: number;
  failures?: number;
  status?: string;
  summary?: string;
}

interface AuditLog {
  id: string;
  who: string;
  what: string;
  when: string;
  reason?: string;
  company_name?: string;
  path?: string;
}

const SLA_BADGE: Record<SlaInfo['state'], { label: string; className: string }> = {
  on_time: {
    label: 'On time',
    className: 'bg-[#DDE3E8] text-[#3A0F34] border border-[#3A0F34]/20',
  },
  due_today: {
    label: 'Due today',
    className: 'bg-[#EAAA00] text-[#3A0F34] border border-[#3A0F34]/30',
  },
  overdue: {
    label: 'Overdue',
    className: 'bg-[#3A0F34] text-[#DDE3E8] border border-[#3A0F34]',
  },
};

export function VerificationReviewQueue({ adminToken }: { adminToken: string }) {
  const [pending, setPending] = useState<ReviewItem[]>([]);
  const [waitingForFounder, setWaitingForFounder] = useState<ReviewItem[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [stats, setStats] = useState({
    pendingCount: 0,
    oldestPendingWorkingDays: 0,
    requireGstin: true,
    slaDays: 3,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Per-item Path A checkboxes
  const [mcaChecks, setMcaChecks] = useState<Record<string, boolean>>({});
  const [gstChecks, setGstChecks] = useState<Record<string, boolean>>({});

  // Per-item Path B 5-item checklist
  const [earlyChecks, setEarlyChecks] = useState<
    Record<
      string,
      {
        websiteReal: boolean;
        sameDomainEmail: boolean;
        activityProofVerified: boolean;
        vizagProofVerified: boolean;
        descriptionMatches: boolean;
      }
    >
  >({});

  // Modal state for "Ask for more proof" or "Reject"
  const [modal, setModal] = useState<{
    mode: 'request_changes' | 'reject';
    item: ReviewItem;
    subject: string;
    body: string;
  } | null>(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (adminToken) headers['x-admin-token'] = adminToken;
      const res = await fetch('/api/admin/review', { headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load review queue');
      setPending(data.pending || []);
      setWaitingForFounder(data.waitingForFounder || []);
      setSyncLogs(data.syncLogs || []);
      setAuditLogs(data.auditLogs || []);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load review queue');
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const getEarlyChecklist = (id: string) =>
    earlyChecks[id] || {
      websiteReal: false,
      sameDomainEmail: false,
      activityProofVerified: false,
      vizagProofVerified: false,
      descriptionMatches: false,
    };

  const toggleEarlyCheck = (
    id: string,
    field: 'websiteReal' | 'sameDomainEmail' | 'activityProofVerified' | 'vizagProofVerified' | 'descriptionMatches'
  ) => {
    const cur = getEarlyChecklist(id);
    setEarlyChecks((prev) => ({
      ...prev,
      [id]: { ...cur, [field]: !cur[field] },
    }));
  };

  const submitDecision = async (
    item: ReviewItem,
    action: 'approve' | 'approve_without_gst' | 'request_changes' | 'reject',
    extra?: { reason?: string; emailSubject?: string; emailBody?: string }
  ) => {
    setSubmittingId(item.id);
    setError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (adminToken) headers['x-admin-token'] = adminToken;

      const res = await fetch('/api/admin/review', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          submissionId: item.id,
          action,
          mcaChecked: Boolean(mcaChecks[item.id]),
          gstChecked: Boolean(gstChecks[item.id]),
          evidenceChecklist: getEarlyChecklist(item.id),
          ...extra,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      setModal(null);
      await loadQueue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setSubmittingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* SLA Summary Header */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-[#3A0F34]/15 bg-[#DDE3E8]/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3A0F34]/70">
            Pending Reviews
          </p>
          <p className="mt-1 text-2xl font-black text-[#3A0F34]">{stats.pendingCount}</p>
        </div>
        <div className="rounded-xl border border-[#3A0F34]/15 bg-[#DDE3E8]/50 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#3A0F34]/70">
            Oldest Pending Age
          </p>
          <p className="mt-1 text-2xl font-black text-[#3A0F34]">
            {stats.oldestPendingWorkingDays} working {stats.oldestPendingWorkingDays === 1 ? 'day' : 'days'}
          </p>
        </div>
        <div className="rounded-xl border border-[#3A0F34]/15 bg-[#DDE3E8]/50 p-4 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#3A0F34]/70">
              Review SLA Target
            </p>
            <p className="mt-1 text-2xl font-black text-[#3A0F34]">{stats.slaDays} working days</p>
          </div>
          <button
            type="button"
            onClick={loadQueue}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A0F34]/20 bg-white px-3 py-2 text-xs font-bold text-[#3A0F34] hover:bg-[#DDE3E8]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#3A0F34] bg-[#3A0F34] px-4 py-3 text-xs font-medium text-[#DDE3E8]">
          {error}
        </div>
      )}

      {/* Pending Submissions (Oldest First) */}
      <div className="space-y-4">
        <h3 className="text-sm font-black uppercase tracking-wider text-[#3A0F34]">
          Pending Queue (Oldest First)
        </h3>

        {!loading && pending.length === 0 ? (
          <div className="rounded-xl border border-[#3A0F34]/15 bg-white p-8 text-center text-sm text-[#3A0F34]/70">
            No pending submissions in the review queue.
          </div>
        ) : (
          pending.map((item) => {
            const isEarly = item.path === 'early_stage';
            const slaBadge = SLA_BADGE[item.sla?.state || 'on_time'];
            const earlyList = getEarlyChecklist(item.id);
            const allEarlyChecked =
              earlyList.websiteReal &&
              earlyList.sameDomainEmail &&
              earlyList.activityProofVerified &&
              earlyList.vizagProofVerified &&
              earlyList.descriptionMatches;

            const mcaOk = Boolean(mcaChecks[item.id]);
            const gstOk = Boolean(gstChecks[item.id]);
            const regNumber = item.private_registration?.cin || item.private_registration?.llpin || '';
            const gstNumber = item.private_registration?.gstin || '';

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[#3A0F34]/20 bg-white p-5 shadow-sm space-y-4"
              >
                {/* Fraud Flags Banner */}
                {item.fraud_flags && item.fraud_flags.length > 0 && (
                  <div className="rounded-xl border border-[#3A0F34] bg-[#EAAA00]/25 p-3 space-y-1">
                    <div className="flex items-center gap-2 text-xs font-black uppercase text-[#3A0F34]">
                      <ShieldAlert className="h-4 w-4" />
                      Automatic Flags — Please Verify Carefully
                    </div>
                    <ul className="list-disc pl-5 text-xs text-[#3A0F34] space-y-0.5">
                      {item.fraud_flags.map((flag, i) => (
                        <li key={i}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-base font-black text-[#3A0F34]">{item.company_name}</h4>
                      <span className="rounded-full bg-[#DDE3E8] px-2.5 py-0.5 text-[11px] font-bold text-[#3A0F34]">
                        {isEarly ? 'Path B: Early-stage' : 'Path A: Registered company'}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${slaBadge.className}`}>
                        {slaBadge.label} ({item.sla?.workingDaysElapsed ?? 0}d)
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#3A0F34]/80">{item.description}</p>
                    <p className="mt-1 text-xs text-[#3A0F34]/70">
                      {item.sector} · {item.stage} · {item.area} · Email: {item.founder_email || item.contact_email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <a
                      href={item.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#3A0F34]/20 px-3 py-1.5 text-xs font-bold text-[#3A0F34] hover:bg-[#DDE3E8]"
                    >
                      Website <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {/* Path A Verification Tools */}
                {!isEarly ? (
                  <div className="rounded-xl border border-[#3A0F34]/15 bg-[#DDE3E8]/35 p-4 space-y-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-bold text-[#3A0F34]">
                        CIN/LLPIN: <code className="bg-white px-2 py-0.5 rounded">{regNumber || 'Not provided'}</code>
                      </span>
                      {regNumber && (
                        <button
                          type="button"
                          onClick={() => copyValue(`${item.id}-cin`, regNumber)}
                          className="inline-flex items-center gap-1 rounded border border-[#3A0F34]/20 bg-white px-2 py-1 text-[11px] font-bold text-[#3A0F34]"
                        >
                          {copiedKey === `${item.id}-cin` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          Copy number
                        </button>
                      )}
                      <a
                        href="https://www.mca.gov.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#3A0F34] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Open MCA master data <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <span className="text-xs font-bold text-[#3A0F34]">
                        GSTIN: <code className="bg-white px-2 py-0.5 rounded">{gstNumber || 'Not provided'}</code>
                      </span>
                      {gstNumber && (
                        <button
                          type="button"
                          onClick={() => copyValue(`${item.id}-gst`, gstNumber)}
                          className="inline-flex items-center gap-1 rounded border border-[#3A0F34]/20 bg-white px-2 py-1 text-[11px] font-bold text-[#3A0F34]"
                        >
                          {copiedKey === `${item.id}-gst` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          Copy number
                        </button>
                      )}
                      <a
                        href="https://services.gst.gov.in/services/searchtp"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded bg-[#3A0F34] px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Open GST taxpayer search <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1">
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3A0F34] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={mcaOk}
                          onChange={(e) => setMcaChecks((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                          className="h-4 w-4 accent-[#3A0F34]"
                        />
                        MCA checked
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3A0F34] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={gstOk}
                          onChange={(e) => setGstChecks((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                          className="h-4 w-4 accent-[#3A0F34]"
                        />
                        GST checked
                      </label>
                    </div>
                  </div>
                ) : (
                  /* Path B 5-item Required Evidence Checklist */
                  <div className="rounded-xl border border-[#3A0F34]/15 bg-[#DDE3E8]/35 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#3A0F34]">
                      <span>
                        <strong>Activity proof ({item.activity_proof_type || 'link'}):</strong>{' '}
                        {item.activity_proof_url ? (
                          <a
                            href={item.activity_proof_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline font-semibold"
                          >
                            Open proof link
                          </a>
                        ) : (
                          'None'
                        )}
                      </span>
                      {item.vizag_proof_url && (
                        <span>
                          <strong>Vizag proof:</strong>{' '}
                          <a
                            href={item.vizag_proof_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="underline font-semibold"
                          >
                            Open Vizag proof
                          </a>
                        </span>
                      )}
                    </div>

                    <p className="text-xs font-bold text-[#3A0F34] pt-1">
                      Required Evidence (tick all 5 before Approve):
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 text-xs text-[#3A0F34]">
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={earlyList.websiteReal}
                          onChange={() => toggleEarlyCheck(item.id, 'websiteReal')}
                          className="mt-0.5 h-4 w-4 accent-[#3A0F34]"
                        />
                        Website on own domain loads with real product content (not parked/placeholder/social).
                      </label>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={earlyList.sameDomainEmail}
                          onChange={() => toggleEarlyCheck(item.id, 'sameDomainEmail')}
                          className="mt-0.5 h-4 w-4 accent-[#3A0F34]"
                        />
                        Sign-in email matches the company website domain.
                      </label>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={earlyList.activityProofVerified}
                          onChange={() => toggleEarlyCheck(item.id, 'activityProofVerified')}
                          className="mt-0.5 h-4 w-4 accent-[#3A0F34]"
                        />
                        Public proof of real activity opened and matches the startup (posts/commits in last 90 days).
                      </label>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={earlyList.vizagProofVerified}
                          onChange={() => toggleEarlyCheck(item.id, 'vizagProofVerified')}
                          className="mt-0.5 h-4 w-4 accent-[#3A0F34]"
                        />
                        Visakhapatnam address or location shown on website or public profile.
                      </label>
                      <label className="flex items-start gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={earlyList.descriptionMatches}
                          onChange={() => toggleEarlyCheck(item.id, 'descriptionMatches')}
                          className="mt-0.5 h-4 w-4 accent-[#3A0F34]"
                        />
                        One-line description matches what the website says.
                      </label>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={
                      submittingId === item.id ||
                      (isEarly ? !allEarlyChecked : !mcaOk || (stats.requireGstin && !gstOk))
                    }
                    onClick={() => submitDecision(item, 'approve')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAAA00] px-4 py-2 text-xs font-black text-[#3A0F34] disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Approve
                  </button>

                  {!isEarly && !stats.requireGstin && (
                    <button
                      type="button"
                      disabled={submittingId === item.id || !mcaOk}
                      onClick={() => submitDecision(item, 'approve_without_gst')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A0F34] bg-[#DDE3E8] px-3 py-2 text-xs font-bold text-[#3A0F34] disabled:opacity-40 cursor-pointer"
                    >
                      Approve without GST
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={submittingId === item.id}
                    onClick={() =>
                      setModal({
                        mode: 'request_changes',
                        item,
                        subject: `More proof needed for ${item.company_name} — Vizag Startup Map`,
                        body: `Hello,\n\nWe reviewed your submission for ${item.company_name}. Before we can approve your listing, please reply with:\n- Confirmation of your Visakhapatnam office/address on your website\n- A recent public link showing active product development\n\nThank you,\nVizag Startup Map`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#3A0F34]/30 bg-white px-3 py-2 text-xs font-bold text-[#3A0F34] hover:bg-[#DDE3E8] cursor-pointer"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Ask for more proof
                  </button>

                  <button
                    type="button"
                    disabled={submittingId === item.id}
                    onClick={() =>
                      setModal({
                        mode: 'reject',
                        item,
                        subject: '',
                        body: '',
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#3A0F34] px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Reject
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Waiting for Founder */}
      {waitingForFounder.length > 0 && (
        <div className="rounded-xl border border-[#3A0F34]/15 bg-white p-4 space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#3A0F34]">
            Waiting for Founder ({waitingForFounder.length})
          </h3>
          {waitingForFounder.map((item) => (
            <div key={item.id} className="flex items-center justify-between text-xs border-t border-[#DDE3E8] pt-2">
              <span className="font-bold text-[#3A0F34]">{item.company_name}</span>
              <span className="text-[#3A0F34]/70">{item.founder_email || item.contact_email}</span>
            </div>
          ))}
        </div>
      )}

      {/* Sync Logs & Private Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-[#3A0F34]/15 bg-white p-4 space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#3A0F34] flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Recent Sync Logs
          </h3>
          {syncLogs.length === 0 ? (
            <p className="text-xs text-[#3A0F34]/60">No sync logs recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#DDE3E8] text-xs">
              {syncLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-[#3A0F34]">{log.type || 'sync'}</span>
                    <span className="ml-2 text-[#3A0F34]/70">{log.summary || log.status || 'completed'}</span>
                  </div>
                  <span className="text-[11px] text-[#3A0F34]/60">
                    {log.ran_at ? new Date(log.ran_at).toLocaleString() : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#3A0F34]/15 bg-white p-4 space-y-2">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#3A0F34] flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Private Admin Audit Log
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-[#3A0F34]/60">No admin decisions recorded yet.</p>
          ) : (
            <div className="divide-y divide-[#DDE3E8] text-xs">
              {auditLogs.slice(0, 8).map((log) => (
                <div key={log.id} className="py-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#3A0F34]">
                      {log.what} — {log.company_name || 'Submission'}
                    </span>
                    <span className="text-[11px] text-[#3A0F34]/60">
                      {log.when ? new Date(log.when).toLocaleDateString() : ''}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#3A0F34]/70">
                    By {log.who} {log.reason ? `· ${log.reason}` : ''}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal for Ask for More Proof or Reject */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#3A0F34]/20 bg-white p-6 space-y-4 shadow-xl">
            <h4 className="text-base font-black text-[#3A0F34]">
              {modal.mode === 'request_changes'
                ? `Ask for more proof — ${modal.item.company_name}`
                : `Reject submission — ${modal.item.company_name}`}
            </h4>

            {modal.mode === 'request_changes' && (
              <div>
                <label className="block text-xs font-bold text-[#3A0F34] mb-1">Email Subject</label>
                <input
                  type="text"
                  value={modal.subject}
                  onChange={(e) => setModal((prev) => (prev ? { ...prev, subject: e.target.value } : null))}
                  className="w-full rounded-lg border border-[#3A0F34]/25 px-3 py-2 text-xs text-[#3A0F34]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#3A0F34] mb-1">
                {modal.mode === 'request_changes' ? 'Email Message (editable)' : 'Rejection Reason (emailed to founder)'}
              </label>
              <textarea
                rows={5}
                value={modal.body}
                onChange={(e) => setModal((prev) => (prev ? { ...prev, body: e.target.value } : null))}
                placeholder={modal.mode === 'reject' ? 'Explain why this submission cannot be approved...' : ''}
                className="w-full rounded-lg border border-[#3A0F34]/25 px-3 py-2 text-xs text-[#3A0F34]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModal(null)}
                className="rounded-lg border border-[#3A0F34]/20 px-4 py-2 text-xs font-bold text-[#3A0F34]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!modal.body.trim() || submittingId === modal.item.id}
                onClick={() =>
                  modal.mode === 'request_changes'
                    ? submitDecision(modal.item, 'request_changes', {
                        emailSubject: modal.subject,
                        emailBody: modal.body,
                        reason: modal.body,
                      })
                    : submitDecision(modal.item, 'reject', { reason: modal.body })
                }
                className="rounded-lg bg-[#3A0F34] px-4 py-2 text-xs font-bold text-white disabled:opacity-40"
              >
                {modal.mode === 'request_changes' ? 'Send & Set Waiting' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
