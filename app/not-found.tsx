import type { Metadata } from 'next';
import Link from 'next/link';
import { Home } from 'lucide-react';
import { CosmicBackgroundLazy } from '@/components/background';
import { BackButton } from '@/components/ui';

// 탭 제목이 사이트 기본 제목으로 나오지 않게 하고, 검색 색인에서도 제외
export const metadata: Metadata = {
  title: '페이지를 찾을 수 없습니다',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="dark relative flex min-h-screen items-center justify-center px-4 py-8 text-foreground">
      {/* 우주 배경은 테마와 상관없이 늘 검정이라, 이 영역만 다크 테마 색 변수(dark)로 고정 */}
      <CosmicBackgroundLazy />

      <div className="relative z-50 w-full max-w-md duration-1000 animate-in fade-in">
        <div className="space-y-8 text-center">
          <div className="space-y-2">
            <p className="font-mono text-6xl font-bold text-foreground">404</p>
            <h1 className="text-foreground/60">페이지를 찾을 수 없습니다</h1>
          </div>

          <div className="rounded-lg border border-foreground/15 bg-foreground/5 p-8 backdrop-blur-sm">
            <h2 className="mb-2 text-lg font-semibold text-foreground">페이지가 없어요</h2>
            <p className="mb-6 text-sm text-foreground/70">요청하신 페이지가 존재하지 않거나 이동되었습니다.</p>

            {/* /는 /posts로 301되므로 직행 (리다이렉트 1회 절약) */}
            <Link
              href="/posts"
              className="mx-auto mb-4 flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-4 py-3 font-semibold text-background transition-colors hover:bg-foreground/90"
            >
              <Home className="h-4 w-4" />
              포스트로 돌아가기
            </Link>

            {/* 이 페이지는 사이드바/헤더가 없는 전체 화면이라 주요 메뉴로 가는 탈출구를 함께 제공 */}
            <nav aria-label="주요 메뉴" className="flex justify-center gap-4 text-sm text-foreground/60">
              <Link href="/digest" className="transition-colors hover:text-foreground">
                주간 인기글
              </Link>
              <Link href="/tags" className="transition-colors hover:text-foreground">
                태그
              </Link>
              <Link href="/companies" className="transition-colors hover:text-foreground">
                기업
              </Link>
            </nav>
          </div>

          <BackButton className="block w-full rounded-lg border border-foreground/15 bg-foreground/5 px-4 py-3 text-center font-semibold text-foreground/80 backdrop-blur-sm transition-colors hover:border-foreground/30 hover:bg-foreground/10 hover:text-foreground" />
        </div>
      </div>
    </div>
  );
}
