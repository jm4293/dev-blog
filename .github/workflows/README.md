# GitHub Actions Workflows

## fetch-posts.yml — 블로그 게시글 자동 수집

### 실행 시간

- **주 실행**: Cloudflare 크론 Worker(`workers/fetch-cron`)가 하루 4회 `workflow_dispatch`로 깨웁니다.
  - KST 03:17, 09:17, 15:17, 21:17 (UTC 18:17, 00:17, 06:17, 12:17)
  - GitHub의 `schedule`은 며칠씩 건너뛰는 일이 있어 이렇게 바꿨습니다.
- **예비 실행**: 같은 시각의 GitHub `schedule`(`17 */6 * * *`). 최근 3시간 안에 수집이 있었으면(`/api/health`의 `lastScrapedAt`) 건너뜁니다.
- **수동 실행**: GitHub Actions 탭에서 「Run workflow」.
- 동시에 두 번 돌지 않도록 `concurrency: fetch-posts`로 묶여 있습니다.

### 동작 방식

1. 활성화된 기업 블로그 목록 조회 (Supabase)
2. 각 기업의 RSS 피드 파싱 — 해외 IP를 막는 피드는 403이 나면 사이트의 `/api/feed-proxy`를 거쳐 한국에서 받습니다.
3. 새 게시글 감지 (canonical URL 기준 중복 체크)
4. 태그 선택 — OpenAI가 사전정의 태그 목록 안에서만 고릅니다.
5. Supabase에 게시글 저장 → 바뀐 페이지 갱신(`/api/revalidate`) → Push 알림(`/api/notifications/send`)

### 환경 변수 (GitHub Secrets)

필요한 Secrets 목록은 `fetch-posts.yml`의 `env:`와 [환경 변수 가이드](../../docs/technical/environment-setup.md)를 기준으로 합니다.

### 로컬에서 테스트

```bash
npm run fetch-posts
```

`.env`에 Supabase·OpenAI 등 필요한 값이 있어야 합니다.

### 문제 해결

- **워크플로가 안 돌아요**: Cloudflare 대시보드에서 `dev-blog-fetch-cron` Worker의 크론 실행 기록과 `GITHUB_TOKEN` 시크릿(Actions 쓰기 권한)을 확인합니다. 자세한 내용은 [Cloudflare 배포 가이드](../../docs/technical/cloudflare-deploy.md)의 「수집 크론 Worker」.
- **스크립트가 실패해요**: Actions 탭의 실행 로그를 확인합니다.
