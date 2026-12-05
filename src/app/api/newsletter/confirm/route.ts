import { NextRequest, NextResponse } from 'next/server';
import {
  verifyNewsletterToken,
  addConfirmedSubscriberToProvider,
} from '@/lib/newsletter/provider';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') || '';
  const verified = verifyNewsletterToken(token, 'confirm');

  if (!verified.valid || !verified.email) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:sans-serif;background:#DDE3E8;color:#3A0F34;padding:40px;text-align:center;">
        <h1>Invalid or Expired Confirmation Link</h1>
        <p>Please re-enter your email on Vizag Startup Map to receive a fresh link.</p>
        <a href="/" style="color:#3A0F34;font-weight:bold;">Return to Vizag Startup Map</a>
      </body></html>`,
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  await addConfirmedSubscriberToProvider(verified.email);

  return new NextResponse(
    `<!doctype html><html><body style="font-family:sans-serif;background:#DDE3E8;color:#3A0F34;padding:40px;text-align:center;">
      <h1>You are subscribed to Vizag Startup Weekly</h1>
      <p>Confirmed for <strong>${verified.email}</strong>. You can unsubscribe anytime from any email.</p>
      <a href="/" style="display:inline-block;margin-top:16px;padding:10px 22px;border-radius:999px;background:#3A0F34;color:#EAAA00;text-decoration:none;font-weight:bold;">Explore Vizag Startup Map</a>
    </body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}
