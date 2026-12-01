import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { buildPageMetadata } from '@/utils';
import { CompanyLanding, companySlug, findCompanyBySlug } from '@/features/posts';

interface PageProps {
  params: Promise<{ slug: string; page: string }>;
}

// 페이지 번호 URL은 회사 수 × 페이지 수로 많고 크롤러가 주로 방문한다.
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
  const company = await findCompanyBySlug(slug);

  if (!company || !page || page < 2) {
    return { title: '기업을 찾을 수 없습니다' };
  }

  return buildPageMetadata({
    title: `${company.name} 기술블로그 최신 글 모음 (${page}페이지)`,
    description: `${company.name} 기술블로그 글 모음 ${page}페이지입니다.`,
    path: `/companies/${companySlug(company)}/page/${page}`,
  });
}

export default async function CompanyPagedPage({ params }: PageProps) {
  const { slug, page: rawPage } = await params;
  const page = parsePage(rawPage);

  if (!page || page < 1) {
    notFound();
  }

  // 1페이지는 canonical URL로 통일
  if (page === 1) {
    permanentRedirect(`/companies/${slug}`);
  }

  return <CompanyLanding slug={slug} page={page} />;
}
