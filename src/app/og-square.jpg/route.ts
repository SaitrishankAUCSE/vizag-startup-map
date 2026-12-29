import { OG_SQUARE_JPG_BASE64 } from '@/lib/og-square-image-data';

// Serves the square WhatsApp/social share image at /og-square.jpg (1200x1200 JPEG).
export const runtime = 'nodejs';

export function GET() {
  const bytes = Buffer.from(OG_SQUARE_JPG_BASE64, 'base64');
  return new Response(bytes, {
    headers: {
      'Content-Type': 'image/jpeg',
      'Content-Length': String(bytes.length),
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
