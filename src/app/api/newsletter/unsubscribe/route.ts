import { NextRequest, NextResponse } from 'next/server';
import {
  verifyNewsletterToken,
  removeSubscriberFromProvider,
} from '@/lib/newsletter/provider';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') || '';
  const verified = verifyNewsletterToken(token, 'unsubscribe');

  if (!verified.valid || !verified.email) {
    return new NextResponse(
      `<!doctype html><html><body style="font-family:sans-serif;background:#DDE3E8;color:#3A0F34;padding:40px;text-align:center;">
        <h1>Invalid Unsubscribe Link</h1>
        <a href="/" style="color:#3A0F34;font-weight:bold;">Return to Vizag Startup Map</a>
      </body></html>`,
      { status: 400, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }

  await removeSubscriberFromProvider(verified.email);

  return new NextResponse(
    `<!doctype html><html><body style="font-family:sans-serif;background:#DDE3E8;color:#3A0F34;padding:40px;text-align:center;">
      <h1>Unsubscribed</h1>
      <p><strong>${verified.email}</strong> has been removed from Vizag Startup Weekly.</p>
      <a href="/" style="color:#3A0F34;font-weight:bold;">Return to Vizag Startup Map</a>
    </body></html>`,
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}
