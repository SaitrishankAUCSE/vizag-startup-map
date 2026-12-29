import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Vizag Startup Map',
    short_name: 'Vizag Startup Map',
    description:
      'Explore 106 startups, incubators, coworking spaces, campuses and investors in Visakhapatnam on one interactive map.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#3A0F34',
    icons: [
      { src: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
  };
}
