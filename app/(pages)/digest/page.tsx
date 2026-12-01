import type { Metadata } from 'next';
import Link from 'next/link';
import {
  APP,
  buildPageMetadata,
  formatWeekLabel,
  formatWeekRange,
  getRecentWeeks,
  serializeJsonLd,
  toISOWeekString,
} from '@/utils';
import { CalendarDays } from 'lucide-react';
import { fetchWeeklyTopTitles } from '@/features/digest';

export const revalidate = 21600; // 6시간 (수집 직후 /api/revalidate로 갱신 — ISR Write 절감)

export const metadata: Metadata = buildPageMetadata({
  title: '주간 인기글',
  description: '한 주 동안 기업 기술블로그에서 가장 인기 있었던 글을 주차별로 모았습니다.',
  path: '/digest',
});

const breadcrumbSchema = {
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: APP.URL },
    { '@type': 'ListItem', position: 2, name: '주간 인기글', item: `${APP.URL}/digest` },
  ],
};

export default async function DigestIndexPage() {
  const weeks = getRecentWeeks(12);
  const currentWeek = toISOWeekString(new Date());

  // 주차 카드에 그 주의 인기 글 1~3위를 미리 보여 준다 (조회 실패한 주는 제목 없이 표시)
  const topTitlesByWeek = await Promise.all(weeks.map((week) => fetchWeeklyTopTitles(week).catch(() => [])));

  return (
    <div className="container mx-auto px-4 py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }} />

      <header className="mb-8">
        <h1 className="text-2xl font-bold text-foreground md:text-4xl">주간 인기글</h1>
        <p className="mt-2 text-muted-foreground">한 주 동안 가장 인기 있었던 기술 블로그 글을 모아봤어요.</p>
      </header>

      {/* data-nosnippet: 검색 스니펫에 주차 목록이 발췌되지 않도록 제외 → meta description이 노출됨 */}
      <section aria-label="주차 목록" data-nosnippet="">
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {weeks.map((week, index) => {
            const isCurrent = week.week === currentWeek;
            const topTitles = topTitlesByWeek[index];
            return (
              <li key={week.week}>
                <Link
                  href={`/digest/${week.week}`}
                  prefetch={false}
                  className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <CalendarDays className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
                    <div>
                      <p className="font-semibold text-foreground">
                        {formatWeekLabel(week.week)}
                        {isCurrent && <span className="ml-2 text-xs font-normal text-muted-foreground">(진행 중)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatWeekRange(week)}</p>
                    </div>
                  </div>

                  {topTitles.length > 0 && (
                    <ol className="space-y-1.5 border-t border-border pt-3">
                      {topTitles.map((title, rank) => (
                        <li key={`${rank}-${title}`} className="flex gap-2 text-sm text-muted-foreground">
                          <span className="w-4 shrink-0 font-semibold text-foreground">{rank + 1}</span>
                          <span className="line-clamp-1">{title}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
