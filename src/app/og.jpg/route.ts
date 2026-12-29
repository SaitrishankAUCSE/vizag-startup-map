import { OG_JPG_BASE64 } from '@/lib/og-image-data';

// Serves the WhatsApp/social share image at /og.jpg (1200x630 JPEG).
export const runtime = 'nodejs';

export function GET() {
  const bytes = Buffer.from(OG_JPG_BASE64, 'base64');
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(bytes.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
