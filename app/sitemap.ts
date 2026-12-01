import type { MetadataRoute } from 'next';
import { getRecentWeeks, getWeekArticleDates, slugify } from '@/utils';
import { fetchActiveCompanies, fetchAllTags, fetchSitemapLastModified } from '@/features/posts';

export const revalidate = 86400; // 1일 (새 글 수집 시 /api/revalidate로 즉시 갱신)

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://devblog.kr';

  // 태그/회사/최신 글 조회 실패가 sitemap 전체를 막지 않도록 방어
  const [tags, companies, lastModified] = await Promise.all([
    fetchAllTags().catch(() => []),
    fetchActiveCompanies().catch(() => []),
    fetchSitemapLastModified().catch(() => ({ latest: undefined, byCompanyId: new Map(), byTag: new Map() })),
  ]);

  // lastModified는 "페이지 내용이 실제로 바뀐 시각"만 넣는다 (sitemap 생성 시각을 넣으면 검색엔진이 값을 무시한다).
  // 글 목록 페이지 = 가장 최근에 글이 수집된 시각, 내용이 고정된 페이지 = 생략
  const latest = lastModified.latest;

  const staticEntries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/posts`, lastModified: latest, changeFrequency: 'hourly', priority: 1 },
    { url: `${baseUrl}/tags`, lastModified: latest, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/companies`, lastModified: latest, changeFrequency: 'daily', priority: 0.9 },
    { url: `${baseUrl}/digest`, lastModified: latest, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/announcements`, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${baseUrl}/request`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/terms`, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${baseUrl}/privacy-policy`, changeFrequency: 'yearly', priority: 0.3 },
  ];

  const tagEntries: MetadataRoute.Sitemap = tags.map((tag) => ({
    url: `${baseUrl}/tags/${slugify(tag.name)}`,
    lastModified: lastModified.byTag.get(tag.name),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const companyEntries: MetadataRoute.Sitemap = companies.map((company) => ({
    url: `${baseUrl}/companies/${slugify(company.name_en || company.name)}`,
    lastModified: lastModified.byCompanyId.get(company.id),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  // 최근 8주 인기글 페이지 (현재 주 포함) — 지난 주차는 주 종료 시각, 진행 중인 주는 현재 시각
  const digestEntries: MetadataRoute.Sitemap = getRecentWeeks(8).map((week) => ({
    url: `${baseUrl}/digest/${week.week}`,
    lastModified: getWeekArticleDates(week).modified,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  return [...staticEntries, ...tagEntries, ...companyEntries, ...digestEntries];
}
