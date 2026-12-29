import { APPLE_TOUCH_ICON_BASE64 } from '@/lib/icon-data';

export function GET() {
  return new Response(Buffer.from(APPLE_TOUCH_ICON_BASE64, 'base64'), {
    headers: {
      'Content-Type': 'image/png',
      'Cache-Control': 'public, max-age=86400, immutable',
    },
  });
}
