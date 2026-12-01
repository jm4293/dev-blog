import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { buildPageMetadata, slugify } from '@/utils';
import { findTagBySlug, TagLanding } from '@/features/posts';

interface PageProps {
  params: Promise<{ slug: string; page: string }>;
}

// 페이지 번호 URL은 태그 수 × 페이지 수로 많고 크롤러가 주로 방문한다.
// Cloudflare Workers 무료 플랜은 요청당 CPU가 10ms라 매번 서버 렌더링하면 한도를 넘기 쉬우므로,
// 처음 요청될 때 한 번 렌더링해 ISR 캐시(R2)에 두고 이후에는 캐시에서 내준다.
export const revalidate = 21600; // 6시간 (새 글이 저장되면 /api/revalidate가 라우트 단위로 즉시 갱신)

// 빌드 시에는 만들지 않고, 요청된 경로만 그때 생성해 캐시한다
export function generateStaticParams() {
  return [];
}

function parsePage(raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    return null;
  }
  return parseInt(raw, 10);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, page: rawPage } = await params;
  const page = parsePage(rawPage);
  const tag = await findTagBySlug(slug);

  if (!tag || !page || page < 2) {
    return { title: '태그를 찾을 수 없습니다' };
  }

  return buildPageMetadata({
    title: `${tag.name} 기술 블로그 글 모음 (${page}페이지)`,
    description: `기업 기술블로그의 ${tag.name} 관련 글 모음 ${page}페이지입니다.`,
    path: `/tags/${slugify(tag.name)}/page/${page}`,
  });
}

export default async function TagPagedPage({ params }: PageProps) {
  const { slug, page: rawPage } = await params;
  const page = parsePage(rawPage);

  if (!page || page < 1) {
    notFound();
  }

  // 1페이지는 canonical URL로 통일
  if (page === 1) {
    permanentRedirect(`/tags/${slug}`);
  }

  return <TagLanding slug={slug} page={page} />;
}
