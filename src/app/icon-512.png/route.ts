import { ICON_512_BASE64 } from '@/lib/icon-data';

export function GET() {
  return new Response(Buffer.from(ICON_512_BASE64, 'base64'), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
