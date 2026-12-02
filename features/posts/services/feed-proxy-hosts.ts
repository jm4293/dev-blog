/**
 * 수집 서버(GitHub Actions) IP를 막는 블로그 — 이 호스트의 피드만 사이트(/api/feed-proxy)를 거쳐 받아 온다.
 * 프록시가 임의 주소를 대신 요청하는 통로가 되지 않도록 여기 적힌 호스트만 허용한다.
 */
export const FEED_PROXY_HOSTS: ReadonlySet<string> = new Set(['techblog.woowahan.com']);

export function isFeedProxyHost(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && FEED_PROXY_HOSTS.has(parsed.hostname);
  } catch {
    return false;
  }
}
