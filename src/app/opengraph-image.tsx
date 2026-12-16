import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Vizag Startup Map — Visakhapatnam Startup Ecosystem';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#DDE3E8',
          color: '#3A0F34',
          padding: '64px 72px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              backgroundColor: '#EAAA00',
              color: '#3A0F34',
              padding: '10px 22px',
              borderRadius: '999px',
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
            }}
          >
            Visakhapatnam · Verified Directory
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              fontSize: 72,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: '-0.03em',
            }}
          >
            Vizag Startup Map
          </div>
          <div style={{ fontSize: 30, opacity: 0.82, maxWidth: 920 }}>
            Discover verified startups, investors, incubators, campuses, and coworking spaces across Visakhapatnam.
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderTop: '2px solid rgba(58, 15, 52, 0.15)',
            paddingTop: '28px',
            fontSize: 24,
            fontWeight: 700,
          }}
        >
          <span>vizag-startup-map.vercel.app</span>
          <span style={{ color: '#3A0F34' }}>100% Free Community Map</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
