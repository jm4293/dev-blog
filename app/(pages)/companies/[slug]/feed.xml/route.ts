import { NextResponse } from 'next/server';
import { fetchFeedPosts } from '@/features/posts/services/fetch-feed';
import { companySlug, findCompanyBySlug } from '@/features/posts/services/fetch-taxonomy';
import { buildRssFeed, RSS_HEADERS } from '@/utils/rss';

// 요청된 회사만 그때 생성해 1시간 캐시한다 (매 요청마다 DB를 읽지 않도록)
export const dynamic = 'force-static';
export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

/** GET /companies/[slug]/feed.xml — 회사별 RSS 피드 (최근 50개) */
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const company = await findCompanyBySlug(slug);

  if (!company) {
    return new NextResponse('Not Found', { status: 404 });
  }

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://devblog.kr';
  const pageUrl = `${baseUrl}/companies/${companySlug(company)}`;
  const posts = await fetchFeedPosts({ companyId: company.id });

  const rss = buildRssFeed({
    title: `devBlog.kr - ${company.name} 기술블로그`,
    description: `${company.name} 기술블로그의 최신 글`,
    link: pageUrl,
    selfUrl: `${pageUrl}/feed.xml`,
    baseUrl,
    posts,
  });

  return new NextResponse(rss, { headers: RSS_HEADERS });
}
