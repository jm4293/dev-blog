import type { Metadata } from 'next';
import { buildPageMetadata } from '@/utils';
import { RecentViewsList } from '@/features/recent-views/ui';

export const metadata: Metadata = {
  ...buildPageMetadata({
    title: '최근 본 글',
    description: '최근에 본 기술블로그 글을 다시 빠르게 찾아보세요.',
    path: '/recent-views',
  }),
  // 방문자마다 내용이 다른 개인 기록 페이지 — 검색 결과에 노출할 내용이 없다 (sitemap에서도 제외)
  robots: { index: false, follow: true },
};

export default function RecentViewsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-foreground md:text-4xl">최근 본 글</h1>
      </header>

      <section aria-label="최근 본 게시글 목록">
        <RecentViewsList />
      </section>
    </div>
  );
}
