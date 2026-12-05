import { NextRequest, NextResponse } from 'next/server';
import { fetchWorldTechNews, fetchVizagStartupNews } from '@/lib/news/techNews';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const fresh = req.nextUrl.searchParams.get('fresh') === '1';
    const [vizagNews, worldNews] = await Promise.all([
      fetchVizagStartupNews(),
      fetchWorldTechNews(),
    ]);

    const mergedNews = [...vizagNews, ...worldNews].sort((a, b) => {
      const timeA = new Date(a.published_at || 0).getTime();
      const timeB = new Date(b.published_at || 0).getTime();
      return timeB - timeA;
    });

    return NextResponse.json(
      {
        news: mergedNews,
        vizagNews,
        worldNews,
        count: mergedNews.length,
        updated_at: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': fresh
            ? 'no-store'
            : 'public, s-maxage=900, stale-while-revalidate=1800',
        },
      }
    );
  } catch (error) {
    console.error('API /news error:', error);
    return NextResponse.json(
      { news: [], vizagNews: [], worldNews: [], error: 'Failed to fetch live news' },
      { status: 500 }
    );
  }
}
