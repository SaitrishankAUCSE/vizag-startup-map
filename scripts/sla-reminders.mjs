import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.FIREBASE_PROJECT_ID?.trim().replace(/^["']|["']$/g, '');
const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim().replace(/^["']|["']$/g, '');
const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim()
  .replace(/^["']|["']$/g, '')
  .replace(/\\n/g, '\n');

if (!projectId || !clientEmail || !privateKey) {
  console.log('Firebase credentials missing; exiting.');
  process.exit(0);
}

if (getApps().length === 0) {
  initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
}

const db = getFirestore();
const HOLIDAYS = new Set(['2026-01-26', '2026-08-15', '2026-10-02']);

function toIstDateStr(date) {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  return ist.toISOString().slice(0, 10);
}

function isWorkingDay(date) {
  const ist = new Date(date.getTime() + 330 * 60 * 1000);
  const day = ist.getUTCDay();
  if (day === 0 || day === 6) return false;
  return !HOLIDAYS.has(ist.toISOString().slice(0, 10));
}

function addWorkingDays(start, days) {
  const d = new Date(start.getTime());
  let remaining = days;
  while (remaining > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWorkingDay(d)) remaining -= 1;
  }
  return d;
}

function countWorkingDaysBetween(start, end) {
  const startStr = toIstDateStr(start);
  const endStr = toIstDateStr(end);
  if (endStr <= startStr) return 0;
  const cursor = new Date(start.getTime());
  let count = 0;
  while (toIstDateStr(cursor) < endStr) {
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    if (isWorkingDay(cursor)) count += 1;
  }
  return count;
}

async function sendEmail(to, subject, text, requireFrom = false) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NOTIFICATION_FROM_EMAIL || process.env.RESEND_FROM_EMAIL;
  if (!apiKey || !to) return false;
  if (requireFrom && !from) return false;
  const sender = from || 'Vizag Startup Map <onboarding@resend.dev>';
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: sender, to, subject, text }),
  });
  return res.ok;
}

async function main() {
  const now = new Date();
  const snap = await db.collection('submissions').where('status', '==', 'pending').get();
  if (snap.empty) {
    console.log('No pending submissions.');
    return;
  }

  const lines = [];
  let overdueNotified = 0;

  for (const doc of snap.docs) {
    const data = doc.data();
    const submittedAt = new Date(data.submitted_at || now.toISOString());
    const elapsed = countWorkingDaysBetween(submittedAt, now);
    const flag = elapsed >= 2 ? '[ACTION NEEDED >=2d] ' : '';
    const company = data.company_name || data.listing_data?.name || doc.id;
    lines.push(`- ${flag}${company} (${data.path || 'registered'}) — ${elapsed} working days pending`);

    if (elapsed > 3 && !data.overdue_notified_at) {
      const founderEmail = data.founder_email || data.contact_email;
      const newExpected = toIstDateStr(addWorkingDays(now, 2));
      if (founderEmail) {
        const msg = `Your review is taking longer than usual. We have not forgotten you. New expected date: ${newExpected}.`;
        await db.collection('founder_notifications').add({
          founder_email: String(founderEmail).toLowerCase(),
          submission_id: doc.id,
          company_name: company,
          type: 'sla_overdue',
          title: `Review update for ${company}`,
          message: msg,
          read: false,
          created_at: now.toISOString(),
        });
        await sendEmail(
          founderEmail,
          `Update on your ${company} review — Vizag Startup Map`,
          `Hello,\n\n${msg}\n\nThank you for your patience,\nVizag Startup Map`,
          true
        );
        await doc.ref.update({ overdue_notified_at: now.toISOString() });
        overdueNotified += 1;
      }
    }
  }

  const adminEmail = process.env.ADMIN_REPORT_EMAIL || process.env.ADMIN_EMAIL;
  if (adminEmail) {
    await sendEmail(
      adminEmail,
      `[Vizag Startup Map] ${snap.size} pending review(s) — Daily 9 AM SLA Check`,
      `Pending startup submissions (${snap.size}):\n\n${lines.join('\n')}\n\nReview queue: ${
        process.env.NEXT_PUBLIC_APP_URL || process.env.NEXT_PUBLIC_SITE_URL || 'https://vizag-startup-map.vercel.app'
      }/admin`
    );
  }

  await db.collection('sync_logs').add({
    type: 'sla_reminders',
    ran_at: now.toISOString(),
    pending_count: snap.size,
    overdue_notified: overdueNotified,
    status: 'ok',
    summary: `Checked ${snap.size} pending submissions; notified ${overdueNotified} overdue founders.`,
  });

  console.log(`SLA check complete: ${snap.size} pending, ${overdueNotified} overdue notified.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
