import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * 로그인 전용 라우트 보호
 *
 * matcher를 보호 라우트로만 좁혀 그 외 요청은 proxy 자체가 실행되지 않는다.
 * (Cloudflare Workers 무료 플랜의 요청당 CPU 한도 때문에 공개 페이지에서 미들웨어 비용을 없앰)
 * 루트(/) → /posts 리다이렉트는 next.config.js redirects로 옮겼다.
 */
export default async function proxy(request: NextRequest) {
  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  // Supabase 클라이언트 생성 (세션 검증 + 만료된 토큰 갱신 쿠키 기록)
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            request.cookies.set(name, value);
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // 사용자 확인 — getSession()은 쿠키의 JWT를 검증 없이 신뢰하므로
  // 라우트 보호 판단에는 서버 검증을 거치는 getUser()를 사용한다 (Supabase 공식 권장)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 비로그인 → /posts에서 로그인 모달을 띄운다 (로그인 후 원래 페이지로 복귀)
  if (!user) {
    const redirectUrl = new URL('/posts', request.url);
    redirectUrl.searchParams.set('login', '1');
    redirectUrl.searchParams.set('redirect', request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  matcher: ['/bookmarks/:path*', '/profile/:path*'],
};
