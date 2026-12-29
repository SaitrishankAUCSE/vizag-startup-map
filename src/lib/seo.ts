export const BASE_URL =
  process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';

/** Canonical + hreflang alternates for a path ('' for home, '/grid', ...). */
export function alternatesFor(path: string, locale?: string) {
  const en = `${BASE_URL}${path}`;
  const te = `${BASE_URL}/te${path}`;
  return {
    canonical: locale === 'te' ? te : en,
    languages: { en, te, 'x-default': en },
  };
}

/** WhatsApp/social share image (1200x630 JPG, ~140KB for WhatsApp preview). */
export const OG_IMAGE = {
  url: `${BASE_URL}/og.jpg`,
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: 'Vizag Startup Map — startups in Visakhapatnam on one map',
};
