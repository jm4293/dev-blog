import type { Metadata } from 'next';
import { APP, buildPageMetadata, serializeJsonLd } from '@/utils';
import { CompanyDirectory, fetchActiveCompanies } from '@/features/posts';

export const revalidate = 86400; // 1일 (새 글 수집 시 /api/revalidate로 즉시 갱신 — ISR Write 절감)

export const metadata: Metadata = buildPageMetadata({
  title: '기업별 기술 블로그 모음',
  description: '기업 기술블로그를 회사별로 모아보세요.',
  path: '/companies',
});

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: APP.URL },
    { '@type': 'ListItem', position: 2, name: '기업', item: `${APP.URL}/companies` },
  ],
};

export default async function CompaniesPage() {
  const companies = await fetchActiveCompanies();

  return (
    <div className="container mx-auto px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }} />

      <header className="mb-6">
        <h1 className="text-2xl font-bold text-foreground md:text-4xl">기업별 모아보기</h1>
        <p className="mt-2 text-muted-foreground">{companies.length}개 기업의 기술 블로그를 회사별로 모아보세요.</p>
      </header>

      {/* data-nosnippet: 검색 스니펫에 목록이 발췌되지 않도록 제외 → meta description이 노출됨 */}
      <section aria-label="기업 목록" data-nosnippet="">
        <CompanyDirectory companies={companies} />
      </section>
    </div>
  );
}
