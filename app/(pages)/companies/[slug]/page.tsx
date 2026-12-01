import type { Metadata } from 'next';
import { buildPageMetadata } from '@/utils';
import {
  CompanyLanding,
  companySlug,
  fetchActiveCompanies,
  fetchCompanyPosts,
  findCompanyBySlug,
} from '@/features/posts';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export const revalidate = 86400; // 1일 (새 글이 저장된 회사는 수집 스크립트가 즉시 갱신 — ISR Write 절감)

export async function generateStaticParams() {
  const companies = await fetchActiveCompanies();
  return companies.map((company) => ({ slug: companySlug(company) }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const company = await findCompanyBySlug(slug);

  if (!company) {
    return { title: '기업을 찾을 수 없습니다' };
  }

  // 검색 결과에서 원본 블로그와 구분되도록 글 수·최근 업데이트·최근 글 제목을 제목과 설명에 담는다
  // (Search Console 기준 회사 페이지가 노출의 대부분인데 클릭률이 낮았다)
  const postsData = await fetchCompanyPosts(company.id, 1).catch(() => null);
  const total = postsData?.total ?? 0;
  const latest = postsData?.posts[0];
  const latestDate = latest?.published_at ? latest.published_at.slice(0, 10).replace(/-/g, '.') : null;
  const recentTitles = (postsData?.posts ?? [])
    .slice(0, 2)
    .map((post) => `「${post.title}」`)
    .join(' ');

  const description = [
    total > 0
      ? `${company.name} 기술블로그 글 ${total}개를 최신순으로 한곳에 모았습니다.`
      : `${company.name} 기술블로그의 최신 글을 모았습니다.`,
    latestDate ? `${latestDate} 업데이트.` : '',
    recentTitles ? `최근 글: ${recentTitles}` : (company.description ?? ''),
  ]
    .filter(Boolean)
    .join(' ');

  return buildPageMetadata({
    title:
      total > 0 ? `${company.name} 기술블로그 최신 글 모음 (${total}개)` : `${company.name} 기술블로그 최신 글 모음`,
    // 검색 스니펫은 대략 150자 안팎에서 잘리므로 미리 정리
    description: description.length > 155 ? `${description.slice(0, 154)}…` : description,
    path: `/companies/${companySlug(company)}`,
    feed: { path: `/companies/${companySlug(company)}/feed.xml`, title: `${company.name} 기술블로그 새 글` },
  });
}

export default async function CompanyPage({ params }: PageProps) {
  const { slug } = await params;

  return <CompanyLanding slug={slug} page={1} />;
}
