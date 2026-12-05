import { NextRequest, NextResponse } from 'next/server';
import { getAdminFirestore } from '@/lib/firebase/admin';
import { verifyAdminRequestAsync } from '@/lib/verification/adminAuth';
import { getSlaStatus } from '@/lib/verification/sla';
import { REVIEW_SLA_DAYS } from '@/config/features';
import { HOLIDAYS } from '@/config/holidays';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function sendFounderEmail(to: string, subject: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFICATION_FROM_EMAIL || process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !from || !to) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to, subject, text }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  const auth = await verifyAdminRequestAsync(req);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getAdminFirestore();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const [subSnap, privSnap, syncSnap, auditSnap] = await Promise.all([
      db.collection('submissions').orderBy('submitted_at', 'asc').limit(200).get(),
      db.collection('company_private').limit(200).get(),
      db.collection('sync_logs').orderBy('ran_at', 'desc').limit(15).get(),
      db.collection('admin_audit_logs').orderBy('when', 'desc').limit(30).get(),
    ]);

    const privateBySubmission = new Map<string, Record<string, unknown>>();
    for (const doc of privSnap.docs) {
      const data = doc.data();
      if (data.submission_id) {
        privateBySubmission.set(String(data.submission_id), data);
      }
      privateBySubmission.set(doc.id, data);
    }

    const now = new Date();
    const pending: Array<Record<string, unknown>> = [];
    const waitingForFounder: Array<Record<string, unknown>> = [];
    const reviewed: Array<Record<string, unknown>> = [];

    for (const doc of subSnap.docs) {
      const data = doc.data();
      const submittedAt = String(data.submitted_at || now.toISOString());
      const sla = getSlaStatus(submittedAt, now, REVIEW_SLA_DAYS, HOLIDAYS);
      const priv = privateBySubmission.get(doc.id) || null;
      const item = {
        id: doc.id,
        ...data,
        sla,
        private_registration: priv
          ? {
              cin: priv.cin || (priv.reg_type === 'cin' ? priv.reg_number : null) || null,
              llpin: priv.llpin || (priv.reg_type === 'llpin' ? priv.reg_number : null) || null,
              gstin: priv.gstin || null,
              founded_year: priv.founded_year || null,
              state_code: priv.state_code || null,
              gst_state_code: priv.gst_state_code || null,
            }
          : null,
      };

      if (data.status === 'pending') {
        pending.push(item);
      } else if (data.status === 'waiting_for_founder') {
        waitingForFounder.push(item);
      } else {
        reviewed.push(item);
      }
    }

    // Oldest-first sorting for pending
    pending.sort((a, b) => String(a.submitted_at || '').localeCompare(String(b.submitted_at || '')));
    const oldestPendingWorkingDays =
      pending.length > 0 ? ((pending[0].sla as { workingDaysElapsed?: number })?.workingDaysElapsed ?? 0) : 0;

    return NextResponse.json({
      pending,
      waitingForFounder,
      reviewed: reviewed.reverse().slice(0, 50),
      stats: {
        pendingCount: pending.length,
        oldestPendingWorkingDays,
        requireGstin: process.env.REQUIRE_GSTIN === 'true',
        slaDays: REVIEW_SLA_DAYS,
      },
      syncLogs: syncSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      auditLogs: auditSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    });
  } catch (err) {
    console.error('[api/admin/review GET]', err);
    return NextResponse.json({ error: 'Failed to load review queue' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await verifyAdminRequestAsync(req);
  if (!auth.ok) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const db = getAdminFirestore();
  if (!db) {
    return NextResponse.json({ error: 'Database unavailable' }, { status: 503 });
  }

  try {
    const body = await req.json();
    const {
      submissionId,
      action,
      reason,
      emailSubject,
      emailBody,
      mcaChecked,
      gstChecked,
      evidenceChecklist,
    } = body as {
      submissionId?: string;
      action?: 'approve' | 'approve_without_gst' | 'request_changes' | 'reject';
      reason?: string;
      emailSubject?: string;
      emailBody?: string;
      mcaChecked?: boolean;
      gstChecked?: boolean;
      evidenceChecklist?: {
        websiteReal?: boolean;
        sameDomainEmail?: boolean;
        activityProofVerified?: boolean;
        vizagProofVerified?: boolean;
        descriptionMatches?: boolean;
      };
    };

    if (!submissionId || !action) {
      return NextResponse.json({ error: 'submissionId and action are required' }, { status: 400 });
    }

    const subRef = db.collection('submissions').doc(submissionId);
    const subSnap = await subRef.get();
    if (!subSnap.exists) {
      return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
    }

    const sub = subSnap.data() as Record<string, unknown>;
    const path = (sub.path as 'registered' | 'early_stage') || 'registered';
    const now = new Date().toISOString();
    const requireGstin = process.env.REQUIRE_GSTIN === 'true';
    const founderEmail = String(sub.founder_email || sub.contact_email || '');
    const companyName = String(sub.company_name || 'Your startup');

    if (action === 'approve' || action === 'approve_without_gst') {
      if (path === 'registered') {
        if (!mcaChecked) {
          return NextResponse.json({ error: 'MCA master data check must be confirmed before approval.' }, { status: 400 });
        }
        if (action === 'approve' && requireGstin && !gstChecked) {
          return NextResponse.json({ error: 'GST taxpayer check must be confirmed before approval.' }, { status: 400 });
        }
      } else {
        const c = evidenceChecklist;
        if (
          !c ||
          !c.websiteReal ||
          !c.sameDomainEmail ||
          !c.activityProofVerified ||
          !c.vizagProofVerified ||
          !c.descriptionMatches
        ) {
          return NextResponse.json(
            { error: 'All 5 early-stage evidence checks must be ticked before approval.' },
            { status: 400 }
          );
        }
      }

      const privSnap = await db.collection('company_private').doc(submissionId).get();
      const priv = privSnap.exists ? (privSnap.data() as Record<string, unknown>) : null;

      const upgradeListingId = sub.upgrade_listing_id ? String(sub.upgrade_listing_id) : null;
      let listingId = upgradeListingId || slugify(companyName) || `startup-${Date.now()}`;
      if (!upgradeListingId) {
        const existingListing = await db.collection('listings').doc(listingId).get();
        if (existingListing.exists) {
          listingId = `${listingId}-${Date.now().toString(36)}`;
        }
      }

      const baseListing: Record<string, unknown> = {
        id: listingId,
        slug: listingId,
        name: companyName,
        type: 'startup',
        description: String(sub.description || ''),
        sector: String(sub.sector || 'Technology'),
        stage: String(sub.stage || 'Seed'),
        area: String(sub.area || 'Visakhapatnam'),
        address: String(sub.address || ''),
        lat: Number(sub.lat || 17.7231),
        lng: Number(sub.lng || 83.3012),
        website: String(sub.website || ''),
        careers_url: sub.careers_url ? String(sub.careers_url) : null,
        linkedin: sub.linkedin ? String(sub.linkedin) : null,
        logo_url: sub.logo_url ? String(sub.logo_url) : null,
        founder_uid: sub.founder_uid ? String(sub.founder_uid) : null,
        founder_email: founderEmail || null,
        is_verified: true,
        is_published: true,
        verified_at: now,
        last_verified_at: now,
        updated_at: now,
        status: 'approved',
      };

      if (path === 'registered') {
        baseListing.listing_tier = 'registered';
        baseListing.probation_until = null;
        baseListing.probation_ended = true;
        baseListing.show_cin_publicly = Boolean(sub.show_cin_publicly);
        baseListing.public_cin = sub.show_cin_publicly ? (priv?.cin || priv?.llpin || null) : null;
        if (priv?.founded_year) {
          baseListing.founded_year = Number(priv.founded_year);
          baseListing.founded_year_source = 'CIN';
        }
      } else {
        const probationUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
        baseListing.listing_tier = 'early_stage';
        baseListing.probation_until = probationUntil;
        baseListing.probation_ended = false;
        baseListing.last_recheck_at = now;
        baseListing.consecutive_website_failures = 0;
        baseListing.activity_proof_type = sub.activity_proof_type || null;
        baseListing.activity_proof_url = sub.activity_proof_url || null;
        baseListing.vizag_proof_url = sub.vizag_proof_url || null;
      }

      if (upgradeListingId) {
        await db.collection('listings').doc(upgradeListingId).set(baseListing, { merge: true });
      } else {
        baseListing.created_at = now;
        baseListing.is_hiring = false;
        baseListing.open_jobs_count = 0;
        await db.collection('listings').doc(listingId).set(baseListing);
      }

      if (privSnap.exists) {
        await db.collection('company_private').doc(submissionId).set(
          { listing_id: listingId, updated_at: now },
          { merge: true }
        );
      }

      await subRef.update({
        status: 'approved',
        listing_id: listingId,
        reviewed_at: now,
        reviewed_by: auth.actor,
        mca_checked_at: mcaChecked ? now : null,
        gst_checked_at: gstChecked ? now : null,
        approved_without_gst: action === 'approve_without_gst',
        evidence_checklist: evidenceChecklist || null,
      });

      await sendFounderEmail(
        founderEmail,
        `${companyName} is now live on Vizag Startup Map`,
        `Hello,\n\nYour listing for ${companyName} has been reviewed and approved (${
          path === 'registered' ? 'Registered company' : 'Early-stage startup'
        }).\n\nView the map: ${process.env.NEXT_PUBLIC_SITE_URL || 'https://vizag-startup-map.vercel.app'}/startup/${listingId}\n\nThank you,\nVizag Startup Map`
      );
    } else if (action === 'request_changes') {
      const msg = (emailBody || reason || '').trim();
      if (!msg) {
        return NextResponse.json({ error: 'Message to founder is required.' }, { status: 400 });
      }

      await subRef.update({
        status: 'waiting_for_founder',
        admin_notes: msg,
        reviewed_at: now,
        reviewed_by: auth.actor,
      });

      await sendFounderEmail(
        founderEmail,
        emailSubject || `More proof needed for ${companyName} — Vizag Startup Map`,
        msg
      );
    } else if (action === 'reject') {
      const rejectReason = (reason || '').trim();
      if (!rejectReason) {
        return NextResponse.json({ error: 'Rejection reason is required.' }, { status: 400 });
      }

      await subRef.update({
        status: 'rejected',
        admin_notes: rejectReason,
        reviewed_at: now,
        reviewed_by: auth.actor,
      });

      await sendFounderEmail(
        founderEmail,
        `Update on your ${companyName} submission — Vizag Startup Map`,
        `Hello,\n\nThank you for submitting ${companyName} to Vizag Startup Map. Unfortunately we could not approve the listing at this time for the following reason:\n\n${rejectReason}\n\nIf you have updated evidence, you can reply to ${process.env.CONTACT_EMAIL || process.env.ADMIN_EMAIL || 'our team'} or submit again.\n\nVizag Startup Map`
      );
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    // Founder dashboard notification (always stored, works with or without Resend domain)
    if (founderEmail) {
      const notifTitle =
        action === 'approve' || action === 'approve_without_gst'
          ? `${companyName} is now live on Vizag Startup Map`
          : action === 'request_changes'
          ? `More proof requested for ${companyName}`
          : `${companyName} submission was not approved`;
      const notifMsg =
        action === 'approve' || action === 'approve_without_gst'
          ? `Your listing was approved (${path === 'registered' ? 'Registered company' : 'Early-stage startup'}).`
          : (emailBody || reason || '');

      await db.collection('founder_notifications').add({
        founder_email: founderEmail.toLowerCase(),
        submission_id: submissionId,
        company_name: companyName,
        type: action,
        title: notifTitle,
        message: notifMsg,
        read: false,
        created_at: now,
      });
    }

    // Private audit log for every decision
    await db.collection('admin_audit_logs').add({
      who: auth.actor,
      what: action,
      when: now,
      reason: reason || emailBody || '',
      submission_id: submissionId,
      company_name: companyName,
      path,
    });

    return NextResponse.json({ ok: true, submissionId, action });
  } catch (err) {
    console.error('[api/admin/review POST]', err);
    return NextResponse.json({ error: 'Failed to process review decision' }, { status: 500 });
  }
}
