import type { Metadata } from 'next';
import { alternatesFor } from '@/lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: 'Add Your Startup – Free Listing | Vizag Startup Map',
    description:
      'Add your Visakhapatnam startup to Vizag Startup Map for free. Get discovered by founders, talent, investors and incubators in Vizag.',
    alternates: alternatesFor('/add-startup', locale),
  };
}

export default function AddStartupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
