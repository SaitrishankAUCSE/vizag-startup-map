import { MetadataRoute } from 'next';
import { getListings } from '@/lib/firebase/service';
import { AREAS, SECTORS } from '@/config/constants';

function normalizeSlug(str: string): string {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';
  const listings = await getListings();
  // Honest lastmod: newest listing update, not "now" on every crawl.
  // Floor at last site-wide content update (29 Dec 2026: SEO/UI launch fixes),
  // so old listing timestamps do not make fresh pages look stale to Google.
  const LAST_CONTENT_UPDATE = new Date('2026-12-29T00:00:00.000Z');
  const floorDate = (d: Date) => (d > LAST_CONTENT_UPDATE ? d : LAST_CONTENT_UPDATE);
  const latestListing = listings.reduce<Date>((acc, l) => {
    const d = new Date(l.updated_at || l.created_at);
    return d > acc ? d : acc;
  }, new Date(0));
  const dataDate = floorDate(latestListing.getTime() > 0 ? latestListing : new Date());
  const withAlternates = (path: string) => ({
    alternates: {
      languages: {
        en: `${baseUrl}${path}`,
        te: `${baseUrl}/te${path}`,
        'x-default': `${baseUrl}${path}`,
      },
    },
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}`,
      lastModified: dataDate,
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/grid`,
      lastModified: dataDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/add-startup`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/for-founders`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/data-and-trust`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/jobs`,
      lastModified: dataDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/events`,
      lastModified: dataDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/news`,
      lastModified: dataDate,
      changeFrequency: 'daily',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/pricing`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: dataDate,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];

  // Startup detail pages
  const startupRoutes: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${baseUrl}/startup/${l.slug}`,
    lastModified: floorDate(new Date(l.updated_at || l.created_at)),
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  // Area pages
  const areaRoutes: MetadataRoute.Sitemap = AREAS.map((area) => ({
    url: `${baseUrl}/area/${normalizeSlug(area)}`,
    lastModified: dataDate,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // Sector pages
  const sectorRoutes: MetadataRoute.Sitemap = SECTORS.map((sector) => ({
    url: `${baseUrl}/sector/${normalizeSlug(sector)}`,
    lastModified: dataDate,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  const all = [...staticRoutes, ...startupRoutes, ...areaRoutes, ...sectorRoutes];
  return all.map((entry) => ({
    ...entry,
    ...withAlternates(entry.url.replace(baseUrl, '')),
  }));
}
