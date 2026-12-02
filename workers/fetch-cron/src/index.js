/**
 * 수집 크론 Worker
 *
 * GitHub Actions의 schedule이 며칠씩 건너뛰는 일이 있어, Cloudflare 크론이 정해진 시각에
 * 수집 워크플로(fetch-posts.yml)를 workflow_dispatch로 깨운다.
 * 주소가 없는 Worker다(workers_dev: false) — 밖에서 호출할 수 없다.
 */
// 대신 받아 줄 수 있는 호스트 — features/posts/services/feed-proxy-hosts.ts와 같게 유지한다
const FEED_PROXY_HOSTS = new Set(['techblog.woowahan.com']);

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
};

function isAllowed(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && FEED_PROXY_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}

const worker = {
  /**
   * 피드 대신 받기 — 사이트 Worker(/api/feed-proxy)가 서비스 바인딩으로만 호출한다.
   * 인증은 사이트 쪽에서 끝났고, 여기서는 허용 호스트만 다시 확인한다.
   * placement 설정으로 한국 근처에서 실행되므로 요청이 한국에서 나간다.
   */
  async fetch(request) {
    const target = new URL(request.url).searchParams.get('url');
    if (!target || !isAllowed(target)) {
      return new Response('URL not allowed', { status: 400 });
    }

    const upstream = await fetch(target, {
      headers: BROWSER_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(10_000),
    });

    if (!isAllowed(upstream.url)) {
      return new Response('Redirected to a host that is not allowed', { status: 502 });
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        'Content-Type': upstream.headers.get('content-type') ?? 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    });
  },

  async scheduled(_controller, env) {
    if (!env.GITHUB_TOKEN) {
      throw new Error('GITHUB_TOKEN 시크릿이 없습니다 — npx wrangler secret put GITHUB_TOKEN');
    }

    const url = `https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/${env.WORKFLOW_FILE}/dispatches`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        // GitHub API는 User-Agent가 없는 요청을 거부한다
        'User-Agent': 'dev-blog-fetch-cron',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ ref: env.WORKFLOW_REF }),
    });

    if (!response.ok) {
      // 던져야 Cloudflare 대시보드에 크론 실패로 남는다 (토큰 만료 등)
      const detail = (await response.text()).slice(0, 300);
      throw new Error(`워크플로 실행 요청 실패: ${response.status} ${detail}`);
    }
  },
};

export default worker;
