import crypto from 'node:crypto';

const TOKEN_SECRET =
  process.env.NEWSLETTER_SECRET ||
  process.env.ADMIN_SECRET ||
  'vizag-startup-map-newsletter-secret-2026';

export type NewsletterProviderName = 'resend' | 'buttondown';

export function getNewsletterProvider(): NewsletterProviderName {
  const raw = (process.env.NEWSLETTER_PROVIDER || 'resend').toLowerCase().trim();
  return raw === 'buttondown' ? 'buttondown' : 'resend';
}

export function isNewsletterConfigured(): boolean {
  const provider = getNewsletterProvider();
  if (provider === 'buttondown') {
    return Boolean(process.env.BUTTONDOWN_API_KEY);
  }
  return Boolean(
    process.env.RESEND_API_KEY &&
      (process.env.NEWSLETTER_FROM_EMAIL || process.env.NOTIFICATION_FROM_EMAIL)
  );
}

/**
 * Generate an HMAC-signed token for double opt-in confirmation or unsubscribe.
 */
export function createNewsletterToken(email: string, purpose: 'confirm' | 'unsubscribe'): string {
  const normalized = email.toLowerCase().trim();
  const timestamp = Date.now();
  const payload = `${purpose}:${normalized}:${timestamp}`;
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
  return Buffer.from(`${payload}:${sig}`).toString('base64url');
}

export function verifyNewsletterToken(
  token: string,
  expectedPurpose: 'confirm' | 'unsubscribe'
): { valid: boolean; email?: string } {
  try {
    const decoded = Buffer.from(token, 'base64url').toString('utf8');
    const parts = decoded.split(':');
    if (parts.length !== 4) return { valid: false };
    const [purpose, email, tsStr, sig] = parts;
    if (purpose !== expectedPurpose || !email) return { valid: false };

    const ts = parseInt(tsStr, 10);
    if (isNaN(ts)) return { valid: false };
    // Confirm tokens valid 7 days; unsubscribe tokens valid 1 year
    const maxAgeMs =
      expectedPurpose === 'confirm' ? 7 * 24 * 60 * 60 * 1000 : 365 * 24 * 60 * 60 * 1000;
    if (Date.now() - ts > maxAgeMs) return { valid: false };

    const payload = `${purpose}:${email}:${tsStr}`;
    const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { valid: false };
    }
    return { valid: true, email };
  } catch {
    return { valid: false };
  }
}

export async function sendDoubleOptInEmail(email: string, appUrl: string): Promise<{ ok: boolean; error?: string }> {
  const provider = getNewsletterProvider();
  const token = createNewsletterToken(email, 'confirm');
  const confirmUrl = `${appUrl}/api/newsletter/confirm?token=${encodeURIComponent(token)}`;
  const unsubscribeUrl = `${appUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(
    createNewsletterToken(email, 'unsubscribe')
  )}`;

  if (provider === 'buttondown') {
    const apiKey = process.env.BUTTONDOWN_API_KEY;
    if (!apiKey) return { ok: false, error: 'Buttondown API key not configured' };

    const res = await fetch('https://api.buttondown.email/v1/subscribers', {
      method: 'POST',
      headers: {
        Authorization: `Token ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email,
        tags: ['vizag-startup-weekly'],
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Buttondown error: ${res.status} ${text.slice(0, 120)}` };
    }
    return { ok: true };
  }

  // Resend double opt-in email
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.NEWSLETTER_FROM_EMAIL || process.env.NOTIFICATION_FROM_EMAIL;
  if (!resendKey || !fromEmail) {
    return { ok: false, error: 'Resend newsletter credentials not configured' };
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `Vizag Startup Weekly <${fromEmail}>`,
      to: [email],
      subject: 'Confirm your subscription to Vizag Startup Weekly',
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:0 auto;color:#3A0F34;background:#DDE3E8;padding:24px;border-radius:12px;">
          <h2 style="margin-top:0;">Confirm your Vizag Startup Weekly subscription</h2>
          <p>Click the button below to confirm you want to receive our weekly digest of new Vizag startups, verified jobs, and upcoming events.</p>
          <p style="margin:24px 0;">
            <a href="${confirmUrl}" style="background:#3A0F34;color:#EAAA00;padding:12px 24px;border-radius:999px;text-decoration:none;font-weight:bold;display:inline-block;">
              Confirm Subscription
            </a>
          </p>
          <p style="font-size:12px;color:#3A0F34;">Weekly email. Unsubscribe anytime: <a href="${unsubscribeUrl}">Unsubscribe</a></p>
          <p style="font-size:11px;color:#3A0F34;">Sent by Vizag Startup Map · Visakhapatnam, India</p>
        </div>
      `,
    }),
  });

  if (!res.ok) {
    return { ok: false, error: `Email delivery failed (${res.status})` };
  }
  return { ok: true };
}

export async function addConfirmedSubscriberToProvider(email: string): Promise<{ ok: boolean; error?: string }> {
  const provider = getNewsletterProvider();
  if (provider === 'buttondown') {
    // Buttondown handles confirmation natively
    return { ok: true };
  }

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { ok: false, error: 'Resend API key missing' };

  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!audienceId) {
    // If no Resend audience ID is configured, we cannot persist contacts to Resend Audience
    return { ok: true };
  }

  const res = await fetch(`https://api.resend.com/audiences/${audienceId}/contacts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email,
      unsubscribed: false,
    }),
  });

  if (!res.ok) {
    return { ok: false, error: `Resend contact creation failed (${res.status})` };
  }
  return { ok: true };
}

export async function removeSubscriberFromProvider(email: string): Promise<{ ok: boolean }> {
  const provider = getNewsletterProvider();
  if (provider === 'buttondown') {
    const apiKey = process.env.BUTTONDOWN_API_KEY;
    if (!apiKey) return { ok: false };
    await fetch(`https://api.buttondown.email/v1/subscribers/${encodeURIComponent(email)}`, {
      method: 'DELETE',
      headers: { Authorization: `Token ${apiKey}` },
    }).catch(() => {});
    return { ok: true };
  }

  const resendKey = process.env.RESEND_API_KEY;
  const audienceId = process.env.RESEND_AUDIENCE_ID;
  if (!resendKey || !audienceId) return { ok: true };

  await fetch(`https://api.resend.com/audiences/${audienceId}/contacts/${encodeURIComponent(email)}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${resendKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ unsubscribed: true }),
  }).catch(() => {});
  return { ok: true };
}
