# ISR (Incremental Static Regeneration) 설정 가이드

## 개요

이 문서는 GitHub Actions에서 새 블로그 게시글을 수집한 후 자동으로 ISR 캐시를 갱신하는 설정 방법을 설명합니다.

## 작동 방식

```
Cloudflare 크론 Worker (workers/fetch-cron, 하루 4회 KST 03:17/09:17/15:17/21:17)
  ↓ workflow_dispatch
GitHub Actions 「블로그 게시글 자동 수집」
  ↓
scripts/fetch-posts.ts 실행
  ↓
Supabase에 새 게시글 저장
  ↓
stats.postsCreated > 0 확인
  ↓
POST /api/revalidate?paths=/posts,... (Authorization: Bearer 헤더로 시크릿 전달)
  ↓
revalidatePath('/posts') 등 실행 (Cloudflare에서는 D1 태그 캐시에 기록)
  ↓
다음 사용자 방문 시 최신 데이터로 페이지 재생성 (R2 캐시 갱신)
```

## 1. 환경 변수 생성

### REVALIDATE_SECRET 생성

터미널에서 안전한 랜덤 문자열을 생성합니다:

```bash
# Linux/macOS
openssl rand -hex 32

# Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Minimum 0 -Maximum 256 }))
```

생성된 값을 복사해둡니다 (예: `a1b2c3d4e5f6...`)

## 2. 로컬 환경 설정

`.env` 파일에 추가:

```bash
# ISR Revalidation Secret
REVALIDATE_SECRET=a1b2c3d4e5f6...  # 방금 생성한 값
```

## 3. Cloudflare Worker 시크릿 설정

```bash
npx wrangler secret put REVALIDATE_SECRET
```

GitHub Actions Secrets의 `REVALIDATE_SECRET`과 같은 값이어야 한다. 다르면 수집 후 갱신 호출이 401로 실패한다.
ISR 캐시 저장소(R2·D1·Durable Object) 구성은 [Cloudflare 배포 가이드](./cloudflare-deploy.md) 참조.

---

## 4. GitHub Actions Secrets 설정

1. GitHub 저장소 접속
2. **Settings** → **Secrets and variables** → **Actions**
3. **New repository secret** 클릭
4. 다음 Secret 추가:

| Name                | Secret      |
| ------------------- | ----------- |
| `REVALIDATE_SECRET` | (생성한 값) |

**기존 Secrets 확인:**

- ✅ `NEXT_PUBLIC_SUPABASE_URL`
- ✅ `SUPABASE_SERVICE_ROLE_KEY`
- ✅ `OPENAI_API_KEY`
- ✅ `CRON_SECRET`
- ✅ `NEXT_PUBLIC_SITE_URL`
- 🆕 `REVALIDATE_SECRET` (추가됨)

## 5. 테스트

### 로컬 테스트

```bash
# 1. 개발 서버 실행
npm run dev

# 2. 다른 터미널에서 fetch-posts 스크립트 실행
npx tsx scripts/fetch-posts.ts

# 3. 로그 확인
# "✅ ISR 캐시 갱신 완료" 메시지가 나오면 성공
```

### 프로덕션 테스트

```bash
# GitHub Actions 수동 실행
# GitHub 저장소 → Actions → "블로그 게시글 자동 수집" → Run workflow

# 실행 로그에서 다음 메시지 확인:
# 🔄 ISR 캐시 갱신 중...
# ✅ ISR 캐시 갱신 완료
```

### API 직접 테스트

시크릿은 URL 쿼리가 아니라 **Authorization 헤더**로 전달합니다 (쿼리는 액세스 로그에 평문으로 남음).

```bash
# 로컬 환경
curl -X POST "http://localhost:3000/api/revalidate?paths=/posts" \
  -H "Authorization: Bearer YOUR_SECRET"

# 프로덕션 환경 (여러 경로는 쉼표로 구분)
curl -X POST "https://devblog.kr/api/revalidate?paths=/posts,/tags,/companies" \
  -H "Authorization: Bearer YOUR_SECRET"
```

**예상 응답:**

```json
{
  "revalidated": true,
  "paths": ["/posts"],
  "timestamp": "2024-02-26T12:34:56.789Z"
}
```

허용 경로는 화이트리스트로 제한됩니다: `/posts`, `/tags`, `/companies`, `/digest`, `/sitemap.xml` 및 `/tags/*`, `/companies/*`, `/digest/*` 하위 경로.

## 6. ISR 설정 확인

### app/(pages)/posts/page.tsx

```typescript
// 데이터는 6시간 주기 수집으로만 바뀌고, 수집 직후 /api/revalidate로 즉시 갱신된다
export const revalidate = 21600; // 6시간
```

다른 페이지의 시간 기반 갱신 주기 (모두 수집 직후 `/api/revalidate`로 즉시 갱신되는 것이 기본이고, 아래 값은 안전망):

| 경로                                                                      | `revalidate`  |
| ------------------------------------------------------------------------- | ------------- |
| `/posts`, `/digest`, `/digest/[week]`                                     | 21600 (6시간) |
| `/tags`, `/companies`, `/tags/[slug]`, `/companies/[slug]`, `sitemap.xml` | 86400 (1일)   |
| `/tags/[slug]/page/[page]`, `/companies/[slug]/page/[page]`               | 21600 (6시간) |
| `/tags/[slug]/feed.xml`, `/companies/[slug]/feed.xml`                     | 3600 (1시간)  |

이 설정으로:

- ✅ 6시간마다 자동 재생성 (안전망)
- ✅ GitHub Actions 호출 시 즉시 재생성
- ✅ 사용자는 항상 최신 데이터 확인

### 페이지 번호 라우트 (`/tags/[slug]/page/[page]`, `/companies/[slug]/page/[page]`)

```typescript
export const revalidate = 21600; // 6시간

// 빌드 시에는 만들지 않고, 요청된 경로만 그때 생성해 캐시한다
export function generateStaticParams() {
  return [];
}
```

Cloudflare Workers 무료 플랜의 요청당 CPU 10ms 한도 때문에 `force-dynamic`(매 요청 렌더링) 대신 ISR로 둔다.
`/api/revalidate`에 `/tags/...` 또는 `/companies/...` 경로가 하나라도 오면 해당 종류의 페이지 번호 라우트 전체를 `revalidatePath(route, 'page')`로 함께 무효화한다.

## 7. 문제 해결

### "Invalid secret" 오류

**원인:** `REVALIDATE_SECRET` 값이 일치하지 않음

**해결:**

1. 로컬 `.env`, Cloudflare Worker 시크릿, GitHub Actions Secrets의 값이 모두 같은지 확인
2. 값 앞뒤 공백 제거
3. 요청이 `Authorization: Bearer <시크릿>` 헤더를 사용하는지 확인 (`?secret=` 쿼리 방식은 지원하지 않음)

### "Error revalidating" 오류

**원인:** Next.js revalidatePath() 함수 오류

**해결:**

1. `npm run cf:build` 로컬 빌드 테스트
2. `wrangler.jsonc`의 R2(`NEXT_INC_CACHE_R2_BUCKET`)·D1(`NEXT_TAG_CACHE_D1`)·DO(`NEXT_CACHE_DO_QUEUE`) 바인딩 확인
3. `main`에 다시 푸시해 재배포 (또는 `npm run cf:deploy`)

### ISR 캐시가 갱신되지 않음

**원인:** 환경 변수 미설정 또는 API 호출 실패

**해결:**

1. GitHub Actions 로그에서 ISR 갱신 로그 확인
2. Cloudflare 대시보드 → Workers → dev-blog → Observability에서 `/api/revalidate` 호출 확인
3. `NEXT_PUBLIC_SITE_URL`이 올바른 도메인인지 확인

## 8. 모니터링

### GitHub Actions 로그

```
✅ 수집 완료!
📊 실행 결과:
  처리한 블로그 수: 140
  발견한 게시글 수: 45
  새로 저장한 게시글 수: 5
  에러 수: 0
  소요 시간: 12.34초

🔄 ISR 캐시 갱신 중...
✅ ISR 캐시 갱신 완료 {
  "revalidated": true,
  "paths": ["/posts", "/tags", "/companies", ...],
  "pagedRoutes": [...],
  "timestamp": "2026-12-08T00:20:00.000Z"
}

🔔 Push 알림 발송 중...
✅ Push 알림 발송 완료
```

### Cloudflare Worker 로그 (Observability)

```
POST /api/revalidate?paths=/posts,/tags,...
Status: 200
Response: { "revalidated": true, ... }
```

## 9. 추가 경로 갱신

다른 페이지도 ISR 갱신이 필요한 경우:

`paths` 파라미터에 쉼표로 구분해 한 번에 여러 경로를 갱신할 수 있습니다.
`scripts/fetch-posts.ts`는 이미 `/posts`, `/tags`, `/companies`, `/digest`, `/sitemap.xml`과
새 글이 저장된 회사·태그의 랜딩 페이지(`/companies/{slug}`, `/tags/{slug}`)를 함께 갱신합니다.

```typescript
const paths = ['/posts', '/tags', '/companies'];

await fetch(`${siteUrl}/api/revalidate?paths=${encodeURIComponent(paths.join(','))}`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${revalidateSecret}` },
});
```

새 경로를 추가할 때는 `app/api/revalidate/route.ts`의 화이트리스트에도 등록해야 합니다.

## 10. 참고 자료

- [Next.js ISR 공식 문서](https://nextjs.org/docs/app/building-your-application/data-fetching/incremental-static-regeneration)
- [Next.js revalidatePath API](https://nextjs.org/docs/app/api-reference/functions/revalidatePath)
- [OpenNext Cloudflare 캐시 설정](https://opennext.js.org/cloudflare/caching)

---

**작성일:** 2024-02-26
**작성자:** devBlog.kr 팀
