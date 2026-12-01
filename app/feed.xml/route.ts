import { NextResponse } from 'next/server';
import { fetchFeedPosts } from '@/features/posts/services/fetch-feed';
import { buildRssFeed, RSS_HEADERS } from '@/utils/rss';

/**
 * GET /feed.xml — 전체 RSS 2.0 피드 (최근 100개)
 * 태그별·회사별 피드는 /tags/[slug]/feed.xml, /companies/[slug]/feed.xml
 */
export async function GET() {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://devblog.kr';
    const posts = await fetchFeedPosts({ limit: 100 });

    const rss = buildRssFeed({
      title: 'devBlog.kr - 개발 블로그',
      description: '개발 블로그 게시글을 한 곳에서 모아볼 수 있는 플랫폼',
      link: baseUrl,
      selfUrl: `${baseUrl}/feed.xml`,
      baseUrl,
      posts,
    });

    return new NextResponse(rss, { headers: RSS_HEADERS });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);

    return NextResponse.json({ error: 'Failed to generate RSS feed', details: errorMsg }, { status: 500 });
  }
}
