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
