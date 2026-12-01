import { NextResponse } from 'next/server';
import { slugify } from '@/utils';
import { fetchFeedPosts } from '@/features/posts/services/fetch-feed';
import { findTagBySlug } from '@/features/posts/services/fetch-taxonomy';
import { buildRssFeed, RSS_HEADERS } from '@/utils/rss';

// 요청된 태그만 그때 생성해 1시간 캐시한다 (매 요청마다 DB를 읽지 않도록)
export const dynamic = 'force-static';
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

/** GET /tags/[slug]/feed.xml — 태그별 RSS 피드 (최근 50개) */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tag = await findTagBySlug(slug);

  if (!tag) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://devblog.kr';
  const pageUrl = `${baseUrl}/tags/${slugify(tag.name)}`;
  const posts = await fetchFeedPosts({ tag: tag.name });

  const rss = buildRssFeed({
    title: `devBlog.kr - ${tag.name}`,
    description: `기업 기술블로그의 ${tag.name} 관련 최신 글`,
    link: pageUrl,
    selfUrl: `${pageUrl}/feed.xml`,
    baseUrl,
    posts,
  });

  return new NextResponse(rss, { headers: RSS_HEADERS });
}
