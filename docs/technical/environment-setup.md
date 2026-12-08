# 환경 변수 설정 가이드

> 개발 환경과 프로덕션 환경의 환경 변수를 올바르게 설정하는 방법입니다.

---

## 📋 환경 변수 개요

### 로컬 개발 환경

- **파일**: `.env` (또는 `.env.local`) — Next.js가 자동으로 읽음
- **Git**: 제외 (.gitignore)
- **용도**: 로컬 개발 서버 실행 시 사용
- `npm run cf:preview`(로컬 Workers 런타임)는 `.dev.vars`를 읽음 (`.env`와 같은 형식)

### 프로덕션 환경

- **공개 값(`NEXT_PUBLIC_*`)**: 커밋된 `.env.production`
- **Cloudflare Worker**: Worker 시크릿 (`wrangler secret`)
- **수집 크론 Worker**: `GITHUB_TOKEN` 시크릿 (`workers/fetch-cron`)
- **GitHub Actions**: GitHub Secrets에서 설정

---

## 🔧 1. 로컬 환경 설정 (.env)

### 필수 환경 변수

```bash
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# 내부 API 인증 (/api/notifications/send)
CRON_SECRET=your-random-secret-string-minimum-32-characters

# ISR 갱신·피드 우회 인증 (/api/revalidate, /api/feed-proxy)
REVALIDATE_SECRET=your-random-secret-string

# 사이트 URL (로컬)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 선택적 환경 변수

```bash
# OpenAI API (수집 스크립트의 태그 선택 — 없으면 태깅만 건너뜀)
OPENAI_API_KEY=sk-proj-...

# Web Push 알림 (VAPID Keys)
NEXT_PUBLIC_VAPID_PUBLIC_KEY=your-vapid-public-key
VAPID_PRIVATE_KEY=your-vapid-private-key
VAPID_SUBJECT=mailto:your-email@example.com

# Google Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
```

### 환경 변수 생성 방법

**1. Supabase**

```bash
# 1. https://supabase.com 접속
# 2. 프로젝트 생성 후 Settings > API 메뉴
# 3. URL, anon key, service_role key 복사
```

**2. CRON_SECRET / REVALIDATE_SECRET**

```bash
# 터미널에서 랜덤 문자열 생성
openssl rand -hex 32
```

**3. VAPID Keys (Web Push)**

```bash
# 한 번만 생성 (변경하면 기존 구독 무효화)
npx tsx -e "const webpush = require('web-push'); console.log(JSON.stringify(webpush.generateVAPIDKeys()))"
```

---

## 🚀 2. Cloudflare 배포 환경 설정

배포는 Cloudflare Workers(OpenNext)로 한다. 상세 절차는 [Cloudflare 배포 가이드](./cloudflare-deploy.md) 참조.

### 공개 값 — `.env.production` (커밋됨)

`NEXT_PUBLIC_*` 값은 빌드할 때 브라우저 번들에 그대로 들어가는 공개 값이라 `.env.production`에 커밋해 둔다.
CI와 Cloudflare 자동 배포(Workers Builds)가 별도 설정 없이 이 파일에서 읽는다.

| 변수명                          | 설명                          |
| ------------------------------- | ----------------------------- |
| `NEXT_PUBLIC_SITE_URL`          | `https://devblog.kr`          |
| `NEXT_PUBLIC_SUPABASE_URL`      | Supabase 프로젝트 URL         |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase 공개(publishable) 키 |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`  | Web Push 공개 키              |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | Google Analytics 측정 ID      |

### 시크릿 — Worker 시크릿 (커밋 금지)

런타임에만 필요한 민감 값은 Cloudflare Worker 시크릿으로 등록한다 (`npx wrangler secret put <이름>` 또는 `wrangler secret bulk`).

| 변수명                      | 쓰는 곳                                                             |
| --------------------------- | ------------------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY` | 알림 발송 등 RLS를 우회하는 서버 API                                |
| `REVALIDATE_SECRET`         | `/api/revalidate`·`/api/feed-proxy` 인증 (GitHub Secrets와 같은 값) |
| `CRON_SECRET`               | `/api/notifications/send` 인증 (GitHub Secrets와 같은 값)           |
| `VAPID_PRIVATE_KEY`         | Web Push 서명                                                       |
| `VAPID_SUBJECT`             | Web Push 발신자 (`mailto:...`)                                      |

`OPENAI_API_KEY`는 수집 스크립트(GitHub Actions)에서만 쓰므로 Worker에는 필요 없다.

### ⚠️ 주의사항

- **`NEXT_PUBLIC_*` 변수**: 클라이언트에 노출됨 (브라우저에서 접근 가능) — 그래서 커밋해도 된다
- **그 외 변수**: 서버에서만 접근 가능. `.env.production`에 절대 넣지 않는다
- 로컬에서 `npm run cf:deploy`로 배포하면 OpenNext가 로컬 `.env`의 값도 Worker에 포함한다. 자동 배포에서는 `.env`가 없으므로 Worker 시크릿이 필수다

---

## 🔐 3. GitHub Secrets 설정

### 수집 워크플로(`.github/workflows/fetch-posts.yml`)용

1. **GitHub 리포지토리 접속**
   - https://github.com/jm4293/dev-blog
   - Settings → Secrets and variables → Actions

2. **Repository Secrets 추가** (워크플로가 수집 스크립트에 넘기는 값)

| Secret 이름                 | 용도                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`  | Supabase 접속 (필수)                                        |
| `SUPABASE_SERVICE_ROLE_KEY` | 게시글 저장 (필수)                                          |
| `OPENAI_API_KEY`            | 태그 선택 (없으면 태깅만 건너뜀)                            |
| `NEXT_PUBLIC_SITE_URL`      | 사이트 API 호출 주소 (`https://devblog.kr`)                 |
| `REVALIDATE_SECRET`         | `/api/revalidate`·`/api/feed-proxy` 호출 (Worker와 같은 값) |
| `CRON_SECRET`               | `/api/notifications/send` 호출 (Worker와 같은 값)           |

### 수집이 실행되는 방식

- Cloudflare 크론 Worker `dev-blog-fetch-cron`(`workers/fetch-cron`)이 UTC 00:17·06:17·12:17·18:17(KST 09:17·15:17·21:17·03:17)에 `fetch-posts.yml`을 `workflow_dispatch`로 실행한다.
- 이 Worker에는 시크릿 `GITHUB_TOKEN`(Actions 읽기·쓰기 권한 토큰)을 넣는다: `cd workers/fetch-cron && npx wrangler secret put GITHUB_TOKEN`
- 워크플로 안의 GitHub `schedule`(`17 */6 * * *`)은 예비다. 최근 3시간 안에 수집이 있었으면(`/api/health`의 `lastScrapedAt`) 건너뛴다.
- 워크플로는 `npm run fetch-posts`(`scripts/fetch-posts.ts`)를 직접 실행한다. 별도의 `/api/cron/...` 엔드포인트는 없다.

---

## 📝 4. 환경 변수 체크리스트

### 로컬 개발 환경 (.env)

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `CRON_SECRET`
- [ ] `REVALIDATE_SECRET`
- [ ] `NEXT_PUBLIC_SITE_URL` (http://localhost:3000)
- [ ] `OPENAI_API_KEY` (선택 — 수집 스크립트를 로컬에서 돌릴 때)
- [ ] `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (선택)
- [ ] `VAPID_PRIVATE_KEY` (선택)
- [ ] `VAPID_SUBJECT` (선택)
- [ ] `NEXT_PUBLIC_GA_MEASUREMENT_ID` (선택)

### Cloudflare 운영 (사이트 Worker `dev-blog`)

- [ ] `.env.production`에 `NEXT_PUBLIC_*` 5개 (커밋됨)
- [ ] Worker 시크릿: `SUPABASE_SERVICE_ROLE_KEY`, `REVALIDATE_SECRET`, `CRON_SECRET`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`

### 수집 크론 Worker (`dev-blog-fetch-cron`)

- [ ] Worker 시크릿: `GITHUB_TOKEN`
- [ ] `GITHUB_REPO`·`WORKFLOW_FILE`·`WORKFLOW_REF`는 `workers/fetch-cron/wrangler.jsonc`의 `vars`에 있음

### GitHub Secrets

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `OPENAI_API_KEY`
- [ ] `NEXT_PUBLIC_SITE_URL`
- [ ] `REVALIDATE_SECRET`
- [ ] `CRON_SECRET`

---

## 🐛 문제 해결

### 1. Supabase 연결 오류

**증상**: "Invalid API key" 에러

**해결**:

```bash
# 로컬: .env의 NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY 확인
# 운영: .env.production의 값 확인 후 다시 배포 (공개 값은 빌드 때 번들에 들어감)
# 서버 전용 키는 Worker 시크릿 재등록
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
```

### 2. 내부 API 인증 실패

**증상**: "Unauthorized" (401 에러)

**해결**:

- Cloudflare Worker 시크릿의 `CRON_SECRET`·`REVALIDATE_SECRET`이 GitHub Secrets 값과 같은지 확인
- 수집 워크플로 자체가 안 돌면: 크론 Worker의 `GITHUB_TOKEN`이 만료되지 않았는지 확인

### 3. Web Push 알림 오류

**증상**: "Invalid VAPID keys"

**해결**:

- VAPID Keys를 다시 생성하지 말 것 (기존 구독 무효화)
- 로컬과 운영(`.env.production`의 공개 키, Worker 시크릿의 비공개 키)의 키 쌍이 같은지 확인

---

## 📚 관련 문서

- [프로젝트 개요](../core/project-overview.md)
- [Agent 가이드라인](../core/agent-guidelines.md)
- [Cloudflare 배포 가이드](./cloudflare-deploy.md)
- [데이터베이스 스키마](./database-schema.md)

---

**마지막 업데이트**: 2026년 12월 8일
