# Cloudflare Workers 배포 가이드

Vercel Hobby 한도(Fluid Active CPU) 초과로 Cloudflare Workers 무료 플랜으로 옮겼고, 지금 운영 사이트는 이 설정으로 배포된다.
(`vercel.json`·`.vercelignore`는 예전 파일이 남아 있는 것이며 배포에는 쓰이지 않는다.)
Next.js를 [OpenNext Cloudflare 어댑터](https://opennext.js.org/cloudflare)로 빌드해 Worker 하나로 배포한다.

## 무료 플랜 한도와 대응

| 한도               | 값           | 대응                                                                                                                                 |
| ------------------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Worker 크기 (gzip) | 3MB          | 현재 약 2.3MB. 수집 전용 패키지(cheerio·rss-parser)를 앱 번들에서 분리, OG 이미지 정적화                                             |
| 요청당 CPU         | 10ms         | ISR 캐시(R2) + 캐시 인터셉션, 페이지 번호 라우트 ISR 전환, proxy matcher 축소                                                        |
| 요청 수            | 하루 10만 건 | 정적 파일(`/_next/static`, `public/`)은 요청 수에 포함되지 않음                                                                      |
| 이미지 변환        | 월 5,000건   | `next/image` → IMAGES 바인딩. 회사 로고(`public/company_logos/`)는 `unoptimized`로 정적 파일을 바로 내보내 변환·Worker 요청에서 뺀다 |

CPU 한도를 넘은 요청은 Error 1102로 실패한다. 배포 후 Cloudflare 대시보드 → Workers → dev-blog → Observability에서
`Exceeded CPU` 오류를 확인한다.

## 번들 크기를 지키는 규칙

- `features/posts/services/index.ts`(배럴)에서 `rss-parser.ts`를 다시 export하지 않는다.
  수집 스크립트(`scripts/`)는 `@/features/posts/services/rss-parser`를 직접 import한다.
- `next/og`(`ImageResponse`)를 쓰지 않는다. wasm 0.5MB가 Worker에 포함된다.
- 크기 확인: `npm run cf:build && npx wrangler deploy --dry-run` 출력의 `gzip` 값.

## 구성 파일

| 파일                                | 역할                                                           |
| ----------------------------------- | -------------------------------------------------------------- |
| `wrangler.jsonc`                    | Worker 이름, R2·D1·Durable Object·Images 바인딩                |
| `open-next.config.ts`               | ISR 캐시(R2), 태그 캐시(D1), 재검증 대기열(DO), 캐시 인터셉션  |
| `public/_headers`                   | `/_next/static/*` 장기 캐시, `/company_logos/*` 하루 캐시 헤더 |
| `workers/fetch-cron/wrangler.jsonc` | 수집 크론·피드 우회 Worker (아래 「수집 크론 Worker」)         |

## 최초 1회 설정

1. `npx wrangler login`
2. R2 버킷 생성: `npx wrangler r2 bucket create dev-blog-opennext-cache`
   - R2는 무료 한도 안에서도 계정에 결제 수단 등록이 필요하다.
3. D1 생성: `npx wrangler d1 create dev-blog-tag-cache`
   - 배포 시 `database_id`를 요구하면 출력된 ID를 `wrangler.jsonc`의 `d1_databases`에 추가한다.
4. 공개 값(`NEXT_PUBLIC_*`)은 커밋된 `.env.production`에서 읽는다. 따로 등록할 것이 없다.
5. 런타임 시크릿을 Worker에 등록한다 — 로컬 `.env`에서 필요한 5개만 골라 올린다:

   ```bash
   grep -E '^(SUPABASE_SERVICE_ROLE_KEY|REVALIDATE_SECRET|CRON_SECRET|VAPID_PRIVATE_KEY|VAPID_SUBJECT)=' .env > .secrets.tmp && npx wrangler secret bulk .secrets.tmp; rm -f .secrets.tmp
   ```

   `REVALIDATE_SECRET`·`CRON_SECRET`은 GitHub Actions Secrets와 같은 값이어야 수집 후 캐시 갱신·알림 발송이 동작한다.

6. 도메인(devblog.kr)의 네임서버를 Cloudflare로 옮긴다. Worker의 자체 도메인은 `wrangler.jsonc`의 `routes`가 배포 때 연결한다.
7. Cloudflare → SSL/TLS → Edge Certificates → **Always Use HTTPS**를 켠다.

## 자동 배포 (Workers Builds)

Cloudflare 대시보드 → Workers & Pages → dev-blog → Settings → Builds에서 GitHub 저장소를 연결하면 `main`에 푸시할 때마다 배포된다.

| 설정           | 값                                 |
| -------------- | ---------------------------------- |
| Build command  | `npm run cf:build`                 |
| Deploy command | `npx opennextjs-cloudflare deploy` |
| Branch         | `main`                             |

빌드 환경에는 `.env`가 없으므로 5번의 Worker 시크릿이 등록돼 있어야 한다.

## 명령

```bash
npm run cf:build     # OpenNext 빌드 (.open-next/)
npm run cf:preview   # 로컬 Workers 런타임으로 미리보기 (.dev.vars 필요 — .env와 같은 형식)
npm run cf:deploy    # 빌드 + 배포
```

## 알려진 제약

- `proxy.ts`(Node 미들웨어)는 OpenNext Cloudflare에서 실험적 지원이다. 보호 라우트(`/bookmarks`, `/profile`)에서만 실행된다.
- Push 알림 발송(`web-push`)은 로컬 Workers 런타임에서 가짜 구독으로 VAPID 서명·암호화·발송 경로만 확인했다 (푸시 서버가 410으로 응답). 실제 구독자 발송은 수집 워크플로 로그로 확인한다.
- `proxy.ts`는 Supabase 세션 쿠키 갱신도 맡고 있어 제거하지 않는다 (서버 컴포넌트는 갱신된 쿠키를 저장할 수 없다).

## 레이트 리밋

`utils/rate-limit.ts`의 제한은 메모리 방식이라 Worker 인스턴스(isolate)마다 따로 센다. 한 IP가 같은 지점·같은 인스턴스로 몰릴 때만 막히는 보조 수단이다.
IP는 Cloudflare가 넣는 `cf-connecting-ip`를 먼저 쓴다(클라이언트가 위조할 수 없음). `x-real-ip`·`x-forwarded-for`는 로컬 개발처럼 그 헤더가 없을 때만 쓴다.

실제 차단은 Cloudflare 대시보드의 레이트 리밋 규칙으로 한다(무료 플랜 1개).

- 위치: Cloudflare 대시보드 → devblog.kr → 보안(Security) → WAF → 레이트 리밋 규칙(Rate limiting rules)
- 조건 예: `URI 경로가 /api/ 로 시작` (`starts_with(http.request.uri.path, "/api/")`), 같은 IP 기준
- 한도 예: 10초에 30건 넘으면 10초 차단 (무료 플랜은 기간·차단 시간이 10초로 정해져 있음)
- 차단된 요청은 Worker까지 오지 않아 무료 요청 한도도 아낀다.
- `/api/revalidate`·`/api/notifications/send`·`/api/feed-proxy`는 수집 작업이 짧은 시간에 여러 번 부를 수 있으니, 규칙을 넣은 뒤 다음 수집 실행이 429 없이 끝나는지 확인한다.

## 수집 크론 Worker (`workers/fetch-cron`)

GitHub Actions의 `schedule`이 며칠씩 건너뛰는 일이 있어(2026-12-01~02에 5회 연속 누락), 수집 워크플로는 별도의 작은 Worker가 깨운다.

- Worker 이름: `dev-blog-fetch-cron` (사이트 Worker `dev-blog`와 별개, 주소 없음)
- 크론: UTC 00:17 · 06:17 · 12:17 · 18:17 → `fetch-posts.yml`을 `workflow_dispatch`로 실행
- 시크릿 `GITHUB_TOKEN`: `jm4293/dev-blog`에 Actions 읽기·쓰기 권한만 준 fine-grained 토큰. 만료되면 크론이 실패로 기록되므로 재발급 후 다시 넣는다.
- 자동 배포 대상이 아니다. 바꾸면 직접 배포한다.

```bash
cd workers/fetch-cron
npx wrangler deploy
npx wrangler secret put GITHUB_TOKEN
```

GitHub의 `schedule`은 예비로 남아 있고, 최근 3시간 안에 수집이 있었으면 스스로 건너뛴다.

## 피드 우회 (`/api/feed-proxy`)

GitHub Actions의 IP를 막는 블로그(우아한형제들)는 수집 스크립트가 403을 받으면 사이트의 `/api/feed-proxy`를 거쳐 피드를 받는다.

- 인증: `Authorization: Bearer <REVALIDATE_SECRET>`
- 허용 호스트: `features/posts/services/feed-proxy-hosts.ts`에 적힌 것만. 같은 문제가 있는 블로그가 생기면 여기와 `workers/fetch-cron/src/index.js`의 목록에 호스트를 추가하고 크론 Worker를 다시 배포한다.
- 실제 요청은 사이트 Worker가 아니라 `dev-blog-fetch-cron`이 보낸다(서비스 바인딩 `FEED_PROXY`). 우아한형제들은 해외 IP를 막는데, 사이트 Worker는 요청이 들어온 지점(GitHub Actions면 미국)에서 실행되기 때문이다. 크론 Worker는 `placement.region`으로 한국 근처에서 실행된다.
