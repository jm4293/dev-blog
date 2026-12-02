/**
 * 피드 우회 API
 *
 * GET /api/feed-proxy?url=<피드 주소>
 * 수집 스크립트(GitHub Actions)의 IP를 막는 블로그의 RSS를 사이트가 대신 받아 그대로 돌려준다.
 * - 수집 스크립트만 쓸 수 있게 REVALIDATE_SECRET으로 인증
 * - 허용 호스트(FEED_PROXY_HOSTS)의 https 주소만 요청
 */
import { NextRequest, NextResponse } from 'next/server';
import { getCloudflareContext } from '@opennextjs/cloudflare';
import { isFeedProxyHost } from '@/features/posts/services/feed-proxy-hosts';
import { secureCompare } from '@/utils/secure-compare';

const FETCH_TIMEOUT_MS = 10_000;
/** 피드 한 건의 상한 — 이보다 크면 정상 피드가 아니다 */
const MAX_BYTES = 5 * 1024 * 1024;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
};

export const dynamic = 'force-dynamic';

interface FeedProxyBinding {
  fetch: (input: string) => Promise<Response>;
}

/**
 * 한국에서 실행되는 Worker(dev-blog-fetch-cron)에 맡겨 피드를 받는다.
 * 사이트 Worker는 요청이 들어온 지점(예: 미국)에서 실행되는데, 우아한형제들은 해외 IP를 403으로 막는다.
 * 바인딩이 없는 환경(로컬 개발)에서는 직접 요청한다.
 */
async function fetchFeed(url: string): Promise<Response> {
  let binding: FeedProxyBinding | undefined;
  try {
    binding = (getCloudflareContext().env as { FEED_PROXY?: FeedProxyBinding }).FEED_PROXY;
  } catch {
    binding = undefined;
  }

  if (binding) {
    return binding.fetch(`https://feed-proxy.internal/?url=${encodeURIComponent(url)}`);
  }

  const upstream = await fetch(url, {
    headers: BROWSER_HEADERS,
    redirect: 'follow',
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  // 리다이렉트로 허용 호스트를 벗어났으면 내용을 넘기지 않는다
  if (!isFeedProxyHost(upstream.url)) {
    return new Response('Redirected to a host that is not allowed', { status: 502 });
  }
  return upstream;
}

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.substring(7) : null;

  if (!secureCompare(token, process.env.REVALIDATE_SECRET)) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  const url = request.nextUrl.searchParams.get('url');
  if (!url || !isFeedProxyHost(url)) {
    return NextResponse.json({ message: 'URL not allowed' }, { status: 400 });
  }

  try {
    const upstream = await fetchFeed(url);

    const body = await upstream.arrayBuffer();
    if (body.byteLength > MAX_BYTES) {
      return NextResponse.json({ message: 'Feed too large' }, { status: 502 });
    }

    // 상태 코드는 그대로 전달 — 수집 스크립트가 429·5xx를 구분해 재시도한다
    return new NextResponse(body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') ?? 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json({ message: 'Upstream fetch failed' }, { status: 502 });
  }
}
