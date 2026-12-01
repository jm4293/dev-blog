import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { secureCompare } from '@/utils/secure-compare';

// 갱신 허용 경로 화이트리스트 — 시크릿이 유출되더라도 임의 경로 대량 무효화(캐시 스탬피드)를 막는다
const ALLOWED_EXACT = new Set(['/posts', '/tags', '/companies', '/digest', '/sitemap.xml']);
const ALLOWED_PATTERN = /^\/(tags|companies|digest)\/[^/]{1,100}$/;
// 수집 1회당 회사 + 태그 경로가 함께 오므로 여유 있게 (140개 회사 중 1회 수집에 새 글이 있는 곳은 보통 수십 개 이내)
const MAX_PATHS = 100;

// 페이지 번호 라우트(/tags/x/page/2 등)는 URL을 일일이 받을 수 없으므로, 해당 종류의 경로가 하나라도 오면 라우트 단위로 한 번에 무효화한다
const PAGED_ROUTES: Record<string, string> = {
  tags: '/(pages)/tags/[slug]/page/[page]',
  companies: '/(pages)/companies/[slug]/page/[page]',
};

function isAllowedPath(path: string): boolean {
  return ALLOWED_EXACT.has(path) || ALLOWED_PATTERN.test(path);
}

export async function POST(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  // paths(쉼표 구분 다중 경로) 우선, 기존 path(단일)도 하위 호환 지원
  const pathsParam = searchParams.get('paths') ?? searchParams.get('path');

  // 시크릿은 URL 쿼리(로그에 평문으로 남음) 대신 Authorization 헤더로 받는다
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!secureCompare(token, process.env.REVALIDATE_SECRET)) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  if (!pathsParam) {
    return NextResponse.json({ message: 'Missing paths parameter' }, { status: 400 });
  }

  const paths = pathsParam
    .split(',')
    .map((path) => path.trim())
    .filter(Boolean)
    .slice(0, MAX_PATHS);

  if (paths.length === 0) {
    return NextResponse.json({ message: 'Missing paths parameter' }, { status: 400 });
  }

  const invalidPaths = paths.filter((path) => !isAllowedPath(path));
  if (invalidPaths.length > 0) {
    return NextResponse.json({ message: 'Invalid paths', invalid: invalidPaths }, { status: 400 });
  }

  try {
    paths.forEach((path) => revalidatePath(path));

    const pagedRoutes = Object.entries(PAGED_ROUTES)
      .filter(([kind]) => paths.some((path) => path.startsWith(`/${kind}/`)))
      .map(([, route]) => route);
    pagedRoutes.forEach((route) => revalidatePath(route, 'page'));

    return NextResponse.json({
      revalidated: true,
      paths,
      pagedRoutes,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        message: 'Error revalidating',
        error: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}
