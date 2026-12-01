# 환경 변수 설정 가이드

> 개발 환경과 프로덕션 환경의 환경 변수를 올바르게 설정하는 방법입니다.

---

## 📋 환경 변수 개요

### 로컬 개발 환경

- **파일**: `.env.local`
- **Git**: 제외 (.gitignore)
- **용도**: 로컬 개발 서버 실행 시 사용

### 프로덕션 환경

- **Vercel**: Vercel 대시보드에서 설정
- **GitHub Actions**: GitHub Secrets에서 설정

---

## 🔧 1. 로컬 환경 설정 (.env.local)

### 필수 환경 변수

```bash
# Supabase 설정
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Vercel Cron Secret
CRON_SECRET=your-random-secret-string-minimum-32-characters

# 사이트 URL (로컬)
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### 선택적 환경 변수

```bash
# OpenAI API (태그 자동 생성 - 현재 비활성화)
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

**2. CRON_SECRET**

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

| 변수명                      | 쓰는 곳                                                   |
| --------------------------- | --------------------------------------------------------- |
| `SUPABASE_SERVICE_ROLE_KEY` | 알림 발송 등 RLS를 우회하는 서버 API                      |
| `REVALIDATE_SECRET`         | `/api/revalidate` 인증 (GitHub Secrets와 같은 값)         |
| `CRON_SECRET`               | `/api/notifications/send` 인증 (GitHub Secrets와 같은 값) |
| `VAPID_PRIVATE_KEY`         | Web Push 서명                                             |
| `VAPID_SUBJECT`             | Web Push 발신자 (`mailto:...`)                            |

`OPENAI_API_KEY`는 수집 스크립트(GitHub Actions)에서만 쓰므로 Worker에는 필요 없다.

### ⚠️ 주의사항

- **NEXT*PUBLIC*\* 변수**: 클라이언트에 노출됨 (브라우저에서 접근 가능) — 그래서 커밋해도 된다
- **그 외 변수**: 서버에서만 접근 가능. `.env.production`에 절대 넣지 않는다
- 로컬에서 `npm run cf:deploy`로 배포하면 OpenNext가 로컬 `.env`의 값도 Worker에 포함한다. 자동 배포에서는 `.env`가 없으므로 Worker 시크릿이 필수다

---

## 🔐 3. GitHub Secrets 설정

### GitHub Actions Cron Job용

1. **GitHub 리포지토리 접속**
   - https://github.com/jm4293/dev-blog
   - Settings → Secrets and variables → Actions

2. **Repository Secrets 추가**

| Secret 이름            | 값                   | 용도             |
| ---------------------- | -------------------- | ---------------- |
| `CRON_SECRET`          | `your-secret`        | Cron Job 인증    |
| `NEXT_PUBLIC_SITE_URL` | `https://devblog.kr` | API 호출 시 사용 |

### GitHub Actions 워크플로우 예시

```yaml
# .github/workflows/fetch-posts.yml
name: Fetch Blog Posts

on:
  schedule:
    - cron: '0 */6 * * *' # 6시간마다 (하루 4회)
  workflow_dispatch: # 수동 실행

jobs:
  fetch:
    runs-on: ubuntu-latest
    steps:
      - name: Trigger Vercel Cron
        run: |
          curl -X GET "${{ secrets.NEXT_PUBLIC_SITE_URL }}/api/cron/fetch-posts" \
            -H "Authorization: Bearer ${{ secrets.CRON_SECRET }}"
```

---

## 🔄 4. 환경 변수 동기화

### 로컬 → Vercel

```bash
# Vercel CLI 설치
npm i -g vercel

# 환경 변수 추가
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add SUPABASE_SERVICE_ROLE_KEY production

# 또는 Vercel 대시보드에서 수동 입력
```

### Vercel → 로컬

```bash
# Vercel 환경 변수 다운로드
vercel env pull .env.local
```

---

## 📝 5. 환경 변수 체크리스트

### 로컬 개발 환경 (.env.local)

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `CRON_SECRET`
- [ ] `NEXT_PUBLIC_SITE_URL` (http://localhost:3000)
- [ ] `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (선택)
- [ ] `VAPID_PRIVATE_KEY` (선택)
- [ ] `VAPID_SUBJECT` (선택)

### Vercel Production

- [ ] `NEXT_PUBLIC_SUPABASE_URL`
- [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `CRON_SECRET`
- [ ] `NEXT_PUBLIC_SITE_URL` (https://devblog.kr)
- [ ] `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
- [ ] `VAPID_PRIVATE_KEY`
- [ ] `VAPID_SUBJECT`
- [ ] `NEXT_PUBLIC_GA_MEASUREMENT_ID` (선택)

### GitHub Secrets

- [ ] `CRON_SECRET`
- [ ] `NEXT_PUBLIC_SITE_URL`

---

## 🐛 문제 해결

### 1. Supabase 연결 오류

**증상**: "Invalid API key" 에러

**해결**:

```bash
# .env.local 확인
echo $NEXT_PUBLIC_SUPABASE_URL
echo $NEXT_PUBLIC_SUPABASE_ANON_KEY

# Vercel 환경 변수 재설정
vercel env rm NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
```

### 2. Cron Job 인증 실패

**증상**: "Unauthorized" (401 에러)

**해결**:

- Vercel 환경 변수에 `CRON_SECRET` 올바르게 설정되었는지 확인
- GitHub Secrets의 `CRON_SECRET`과 동일한지 확인

### 3. Web Push 알림 오류

**증상**: "Invalid VAPID keys"

**해결**:

- VAPID Keys를 다시 생성하지 말 것 (기존 구독 무효화)
- 로컬과 Vercel의 키가 동일한지 확인

---

## 📚 관련 문서

- [프로젝트 개요](./project-overview.md)
- [Agent 가이드라인](./agent-guidelines.md)
- [데이터베이스 스키마](./database-schema.md)

---

**마지막 업데이트**: 2026년 2월 15일
