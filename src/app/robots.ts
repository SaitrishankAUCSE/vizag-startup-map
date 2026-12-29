import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/api/',
          '/account',
          '/dashboard',
          '/login',
          '/submit',
          '/te/admin',
          '/te/api/',
          '/te/account',
          '/te/dashboard',
          '/te/login',
          '/te/submit',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
