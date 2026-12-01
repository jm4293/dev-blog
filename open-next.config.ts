import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache';
import { withRegionalCache } from '@opennextjs/cloudflare/overrides/incremental-cache/regional-cache';
import doQueue from '@opennextjs/cloudflare/overrides/queue/do-queue';
import d1NextTagCache from '@opennextjs/cloudflare/overrides/tag-cache/d1-next-tag-cache';

// Cloudflare Workers 배포 설정 (docs/technical/cloudflare-deploy.md 참조)
export default defineCloudflareConfig({
  // ISR 페이지는 R2에 저장하고, 같은 리전의 Cache API를 앞에 둬 R2 읽기를 줄인다
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: 'long-lived' }),
  queue: doQueue,
  tagCache: d1NextTagCache,
  // 캐시된 ISR/SSG 페이지는 Next 서버를 띄우지 않고 바로 응답 — 무료 플랜 CPU 10ms 한도 대응의 핵심
  enableCacheInterception: true,
});
