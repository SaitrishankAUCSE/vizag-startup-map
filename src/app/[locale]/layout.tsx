import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import '../globals.css';
import { OG_IMAGE } from '@/lib/seo';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['700', '800'],
  variable: '--font-bricolage',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dmsans',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://vizag-startup-map.vercel.app';

  return {
    metadataBase: new URL(appUrl),
    title: 'Vizag Startup Map | Startups in Visakhapatnam on One Map',
    description:
      'Explore 106 startups, incubators, coworking spaces, campuses and investors in Visakhapatnam on one interactive map. Search by company, sector and area.',
    icons: {
      icon: [
        { url: '/icon-pin.svg?v=2', type: 'image/svg+xml' },
        { url: '/favicon.ico?v=2', type: 'image/x-icon', sizes: '16x16 32x32 48x48 64x64' },
        { url: '/icon-192.png?v=2', type: 'image/png', sizes: '192x192' },
        { url: '/icon-512.png?v=2', type: 'image/png', sizes: '512x512' },
      ],
      shortcut: '/favicon.ico?v=2',
      apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
    },
    authors: [{ name: 'Vizag Startup Map' }],
    robots: { index: true, follow: true },
    // NOTE: no canonical/hreflang here — layout metadata is inherited by
    // every page, so a canonical here would point all pages at the home
    // page. Each page sets its own via alternatesFor() in @/lib/seo.
    openGraph: {
      title: 'Vizag Startup Map | Startups in Visakhapatnam on One Map',
      description:
        'Explore 106 startups, incubators, coworking spaces, campuses and investors in Visakhapatnam on one interactive map. Search by company, sector and area.',
      url: locale === 'te' ? `${appUrl}/te` : appUrl,
      siteName: 'Vizag Startup Map',
      locale: locale === 'te' ? 'te_IN' : 'en_IN',
      type: 'website',
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: 'Vizag Startup Map | Startups in Visakhapatnam on One Map',
      description:
        'Explore 106 startups, incubators, coworking spaces, campuses and investors in Visakhapatnam on one interactive map. Search by company, sector and area.',
      images: [OG_IMAGE.url],
    },
  };
}

export const viewport: Viewport = {
  themeColor: '#3A0F34',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as 'en' | 'te')) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const isTelugu = locale === 'te';

  return (
    <html
      lang={locale}
      className={`${bricolage.variable} ${dmSans.variable} min-h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://tiles.openfreemap.org" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://tiles.openfreemap.org" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Alex+Brush&family=Caveat:wght@600;700&family=Dancing+Script:wght@600;700&family=Great+Vibes&display=swap"
        />
        {isTelugu && (
          <link
            rel="stylesheet"
            href="https://fonts.googleapis.com/css2?family=Noto+Sans+Telugu:wght@400;500;600;700&display=swap"
          />
        )}
      </head>
      <body
        className={`min-h-screen flex flex-col font-sans bg-[#DDE3E8] text-[#3A0F34] ${
          isTelugu ? 'leading-[1.75]' : ''
        }`}
        style={
          isTelugu
            ? { fontFamily: '"Noto Sans Telugu", var(--font-dmsans), sans-serif' }
            : undefined
        }
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [
                {
                  '@type': 'Organization',
                  '@id': 'https://vizag-startup-map.vercel.app/#organization',
                  name: 'Vizag Startup Map',
                  url: 'https://vizag-startup-map.vercel.app',
                  logo: 'https://vizag-startup-map.vercel.app/icon-512.png',
                  description:
                    'A living map and directory of startups, investors, incubators, campuses, and coworking spaces in Visakhapatnam (Vizag), India.',
                  areaServed: { '@type': 'City', name: 'Visakhapatnam' },
                },
                {
                  '@type': 'WebSite',
                  '@id': 'https://vizag-startup-map.vercel.app/#website',
                  name: 'Vizag Startup Map',
                  alternateName: 'Visakhapatnam Startup Map',
                  url: 'https://vizag-startup-map.vercel.app',
                  inLanguage: ['en-IN', 'te-IN'],
                  publisher: {
                    '@id': 'https://vizag-startup-map.vercel.app/#organization',
                  },
                  potentialAction: {
                    '@type': 'SearchAction',
                    target: {
                      '@type': 'EntryPoint',
                      urlTemplate:
                        'https://vizag-startup-map.vercel.app/grid?q={search_term_string}',
                    },
                    'query-input': 'required name=search_term_string',
                  },
                },
              ],
            }),
          }}
        />
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
