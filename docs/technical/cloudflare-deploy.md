# Cloudflare Workers 배포 가이드

Vercel Hobby 한도(Fluid Active CPU) 초과로 Cloudflare Workers 무료 플랜으로 옮기기 위한 설정이다.
Next.js를 [OpenNext Cloudflare 어댑터](https://opennext.js.org/cloudflare)로 빌드해 Worker 하나로 배포한다.

## 무료 플랜 한도와 대응

| 한도               | 값           | 대응                                                                                     |
| ------------------ | ------------ | ---------------------------------------------------------------------------------------- |
| Worker 크기 (gzip) | 3MB          | 현재 약 2.3MB. 수집 전용 패키지(cheerio·rss-parser)를 앱 번들에서 분리, OG 이미지 정적화 |
| 요청당 CPU         | 10ms         | ISR 캐시(R2) + 캐시 인터셉션, 페이지 번호 라우트 ISR 전환, proxy matcher 축소            |
| 요청 수            | 하루 10만 건 | 정적 파일(`/_next/static`, `public/`)은 요청 수에 포함되지 않음                          |
| 이미지 변환        | 월 5,000건   | `next/image` → IMAGES 바인딩                                                             |

CPU 한도를 넘은 요청은 Error 1102로 실패한다. 배포 후 Cloudflare 대시보드 → Workers → dev-blog → Observability에서
`Exceeded CPU` 오류를 확인한다.

## 번들 크기를 지키는 규칙

- `features/posts/services/index.ts`(배럴)에서 `rss-parser.ts`를 다시 export하지 않는다.
  수집 스크립트(`scripts/`)는 `@/features/posts/services/rss-parser`를 직접 import한다.
- `next/og`(`ImageResponse`)를 쓰지 않는다. wasm 0.5MB가 Worker에 포함된다.
- 크기 확인: `npm run cf:build && npx wrangler deploy --dry-run` 출력의 `gzip` 값.

## 구성 파일

| 파일                  | 역할                                                          |
| --------------------- | ------------------------------------------------------------- |
| `wrangler.jsonc`      | Worker 이름, R2·D1·Durable Object·Images 바인딩               |
| `open-next.config.ts` | ISR 캐시(R2), 태그 캐시(D1), 재검증 대기열(DO), 캐시 인터셉션 |
| `public/_headers`     | `/_next/static/*` 장기 캐시 헤더                              |

## 최초 1회 설정

1. `npx wrangler login`
2. R2 버킷 생성: `npx wrangler r2 bucket create dev-blog-opennext-cache`
   - R2는 무료 한도 안에서도 계정에 결제 수단 등록이 필요하다.
3. D1 생성: `npx wrangler d1 create dev-blog-tag-cache`
   - 배포 시 `database_id`를 요구하면 출력된 ID를 `wrangler.jsonc`의 `d1_databases`에 추가한다.
4. 환경 변수
   - 로컬에서 배포하면 OpenNext가 `.env`의 값을 전부 Worker에 포함한다(시크릿 포함). 따로 등록할 필요는 없지만,
     `.env`의 `REVALIDATE_SECRET`·`CRON_SECRET`이 GitHub Actions Secrets와 같은 값이어야 수집 후 캐시 갱신이 동작한다.
   - `NEXT_PUBLIC_SITE_URL`은 `.env.production`(커밋됨)이 `https://devblog.kr`로 덮어쓴다.
5. Workers Builds(Git 연동)로 배포할 때는 `.env`가 없으므로 빌드 환경 변수와 `npx wrangler secret put <이름>`으로 등록한다:
   `SUPABASE_SERVICE_ROLE_KEY`, `REVALIDATE_SECRET`, `CRON_SECRET`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`
6. 도메인(devblog.kr)을 Worker에 연결하고, Supabase Auth의 Redirect URL(`/auth/callback`)이 그대로인지 확인한다.

## 명령

```bash
npm run cf:build     # OpenNext 빌드 (.open-next/)
npm run cf:preview   # 로컬 Workers 런타임으로 미리보기 (.dev.vars 필요 — .env와 같은 형식)
npm run cf:deploy    # 빌드 + 배포
```

## 알려진 제약

- `proxy.ts`(Node 미들웨어)는 OpenNext Cloudflare에서 실험적 지원이다. 보호 라우트(`/bookmarks`, `/profile`)에서만 실행된다.
- Push 알림 발송(`/api/notifications/send`, `web-push`)은 Workers 런타임에서 검증하지 않았다.
