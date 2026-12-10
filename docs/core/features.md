# 핵심 기능

> **🎯 devBlog.kr의 주요 기능 명세**
> 이 문서는 프로젝트의 모든 기능과 구현 상세를 설명합니다.

---

## 📋 기능 목록

1. [블로그 자동 수집 스케줄러](#1-블로그-자동-수집-스케줄러)
2. [태그 자동 선택](#2-태그-자동-선택-사전정의-태그-중-선택)
3. [인증 및 즐겨찾기](#3-인증-및-즐겨찾기)
4. [검색 및 필터링](#4-검색-및-필터링)
5. [페이지네이션](#5-페이지네이션)
6. [공지사항 시스템](#6-공지사항-시스템)
7. [최근 본 글](#7-최근-본-글)
8. [프로필 페이지](#8-프로필-페이지)
9. [블로그 추가 요청](#9-블로그-추가-요청)
10. [Push 알림](#10-push-알림-기능)
11. [ISR 캐시 갱신](#11-isr-incremental-static-regeneration)
12. [UI/UX](#12-uiux)
13. [태그/회사 랜딩 페이지 (SEO)](#13-태그회사-랜딩-페이지-seo)
14. [트렌딩 (이번 주 인기 글)](#14-트렌딩-이번-주-인기-글)
15. [주간 인기글](#15-주간-인기글)

---

## 1. 블로그 자동 수집 스케줄러

### 개요

Cloudflare 크론 Worker가 GitHub Actions 수집 워크플로를 깨우고, 워크플로가 120여 개 기업 블로그의 RSS 피드를 수집해 데이터베이스에 저장합니다.

### 실행 주기

- **스케줄**: 6시간마다, 하루 4회 (KST 03:17, 09:17, 15:17, 21:17 / UTC 18:17, 00:17, 06:17, 12:17)
- **주 실행**: Cloudflare 크론 Worker `dev-blog-fetch-cron` (`workers/fetch-cron/wrangler.jsonc`, crons `17 0,6,12,18 * * *`) → `fetch-posts.yml`을 `workflow_dispatch`로 실행
- **예비 실행**: 워크플로 자체 `schedule` (`17 */6 * * *`). 최근 3시간 안에 수집이 있었으면(`/api/health`의 `lastScrapedAt`) 건너뜀
- **수동 실행**: GitHub Actions 탭 → 「블로그 게시글 자동 수집」 → Run workflow
- 실패하면 `collection-failure` 라벨의 GitHub 이슈를 자동으로 만들거나 기존 이슈에 댓글을 남김

### 블로그 관리

- **데이터베이스 기반**: `companies` 테이블에서 관리
- **활성화/비활성화**: `is_active` 필드로 수집 대상 제어
- **메타데이터**: RSS URL, 블로그 URL, 로고, 설명 등

### 수집 프로세스

```
1. DB에서 활성화된 기업 블로그 목록 조회 (is_active = true)
   ↓
2. 각 기업 블로그의 RSS 피드 확인 (rss-parser 사용, 같은 호스트는 순차·호스트 간 동시 8개)
   - 해외 IP를 막는 피드(403)는 /api/feed-proxy → 한국 근처 Worker(FEED_PROXY)로 다시 받음
   ↓
3. 신규 게시글 감지 (정규화 URL `canonical_url` 기준 중복 체크)
   ↓
4. OpenAI(gpt-4o-mini)가 tags 테이블 목록 안에서 태그 3-5개 선택
   ↓
5. Supabase에 게시글 저장 (posts 테이블)
   ↓
6. ISR 캐시 갱신 (/api/revalidate 호출)
   ↓
7. Push 알림 발송 (새 글 알림)
```

### 구현 위치

- **GitHub Actions**: `.github/workflows/fetch-posts.yml`
- **스크립트**: `scripts/fetch-posts.ts`
- **서비스**: `features/posts/services/rss-parser.ts`, `features/ai/services/openai.ts`
- **크론 Worker**: `workers/fetch-cron/src/index.js`
- **피드 우회**: `app/api/feed-proxy/route.ts`, `features/posts/services/feed-proxy-hosts.ts`

### 환경 변수

```bash
NEXT_PUBLIC_SUPABASE_URL=...      # 필수
SUPABASE_SERVICE_ROLE_KEY=...     # 필수
OPENAI_API_KEY=...                # 없으면 태깅만 건너뜀
CRON_SECRET=...                   # 알림 발송
REVALIDATE_SECRET=...             # ISR 갱신·피드 우회
NEXT_PUBLIC_SITE_URL=...
```

---

## 2. 태그 자동 선택 (사전정의 태그 중 선택)

### 개요

게시글 제목과 요약을 보고 사전정의된 태그 목록에서 적합한 태그를 자동으로 선택합니다.

### 방식

- **선택**: OpenAI `gpt-4o-mini`(`temperature: 0`)에게 tags 테이블의 태그 목록을 주고 그 안에서만 고르게 함
- **검증**: 응답 중 목록에 없는 이름은 버림 (새 태그가 생기지 않음)
- **사전정의 태그**: `tags` 테이블에 미리 등록된 태그만 사용
- **출력**: 3-5개의 기술 태그 (최대 5개)
- `OPENAI_API_KEY`가 없으면 태깅을 건너뜀

### 태그 카테고리

아래는 예시입니다. 실제 목록은 `tags` 테이블이 원본입니다 (`supabase/migrations/020_seed_tech_tags.sql` 등).

| 카테고리     | 태그                                                                            |
| ------------ | ------------------------------------------------------------------------------- |
| **Frontend** | React, Vue, Next.js, TypeScript, CSS, HTML, Angular                             |
| **Backend**  | Node.js, Java, Spring, Python, Django, Go, PHP, Kotlin                          |
| **Database** | PostgreSQL, MongoDB, MySQL, Redis, Elasticsearch, Firebase                      |
| **DevOps**   | Docker, Kubernetes, AWS, GCP, Azure, CI/CD, GitHub Actions                      |
| **Mobile**   | React Native, Flutter, iOS, Android, Swift                                      |
| **AI/ML**    | Machine Learning, Deep Learning, NLP, Computer Vision, LLM, PyTorch, TensorFlow |
| **기타**     | Architecture, Performance, Security, Testing, API, GraphQL                      |

### 주의사항

- ❌ 새 태그를 AI로 생성 금지
- ✅ 새 태그 추가는 관리자가 수동으로 등록
- ✅ 인기 태그는 `is_featured=true`로 표시

### 구현 위치

- **서비스**: `features/ai/services/openai.ts` (`generateTags`), `features/ai/services/tag-selector.ts` (태그 목록 조회)
- **DB 테이블**: `tags`

---

## 3. 인증 및 즐겨찾기

### 인증

#### 방식

- **Provider**: GitHub OAuth (Supabase Auth)
- **라이브러리**: `@supabase/ssr` 0.8.0
- **토큰 관리**: 쿠키 기반 (HttpOnly, Secure)

#### 흐름

```
0. 로그인 모달 열림 (별도 로그인 페이지 없음)
   - 사이드바/모바일 메뉴의 즐겨찾기·프로필, 하트 툴팁의 로그인 버튼 → useLoginModal().openLoginModal(복귀 경로)
   - 비로그인으로 /bookmarks·/profile 진입, OAuth 콜백 실패, 옛 /auth/login 주소
     → /posts?login=1[&redirect=경로][&error=코드] 로 리다이렉트되어 모달이 열림 (읽은 뒤 쿼리는 주소에서 제거)
   ↓
1. 모달에서 "GitHub 로그인" 버튼 클릭
   ↓
2. Supabase Auth → GitHub OAuth 페이지
   ↓
3. 사용자 인증 후 /auth/callback으로 리다이렉트
   ↓
4. 세션 토큰을 쿠키에 저장
   ↓
5. 원래 페이지로 리다이렉트
```

#### 상태 관리

- **TanStack Query**: 서버 상태 관리 (주요)
- **Jotai**: UI 상태만 (모바일 메뉴, 토스트, 로그인 모달)

### 즐겨찾기

#### 기능

- **대상**: 로그인한 사용자만
- **저장**: `bookmarks` 테이블 (user_id + post_id)
- **캐싱**: TanStack Query로 클라이언트 캐싱
- **UI**: 날짜별 그리드뷰

#### 구현 위치

- **Hooks**: `features/bookmarks/hooks/use-bookmark-toggle.ts`
- **Actions**: `features/bookmarks/actions/create-bookmark.action.ts`, `delete-bookmark.action.ts`
- **API**: `app/api/bookmarks/route.ts` (목록 조회 GET만)
- **UI**: `features/bookmarks/ui/bookmark-container.tsx`

---

## 4. 검색 및 필터링

### 텍스트 검색

- **대상**: 게시글 제목 + 요약
- **방식**: `ilike` 부분 일치 (최대 100자, 와일드카드 이스케이프)
- **실행**: 검색창에서 Enter

### 태그 필터링

- **다중 선택**: 가능 (OR 조건 — 하나라도 포함)
- **UI**: 태그 필터 모달

### 회사 필터링

- **다중 선택**: 가능 (OR 조건)
- **UI**: 인기 회사 로고 버튼 + 회사 필터 모달
- **UI**: 회사 필터 모달 (인기 회사 = `is_featured=true`)

### 정렬 옵션

- **최신순** (기본값): `published_at DESC`
- **오래된 순**: `published_at ASC`
- **인기순** (`popular`): 북마크 수 → 조회수 → 최신순

### URL 쿼리 파라미터

필터 상태는 URL에 저장되어 공유 가능합니다.

```
/posts?page=2&search=react&tags=Frontend,Backend&blogs=토스,카카오&sort=oldest
```

| 파라미터 | 설명                         | 예시                          |
| -------- | ---------------------------- | ----------------------------- |
| `page`   | 현재 페이지 번호             | `1`, `2`, `3`                 |
| `search` | 검색 쿼리                    | `react`, `typescript`         |
| `tags`   | 선택된 태그 (쉼표 구분)      | `Frontend,Backend`            |
| `blogs`  | 선택된 회사 이름 (쉼표 구분) | `토스,카카오`                 |
| `sort`   | 정렬 방식                    | `newest`, `oldest`, `popular` |

### 구현 위치

- **Container**: `features/posts/ui/posts-container.tsx`
- **Hooks**: `features/posts/hooks/use-search-filters.ts`, `use-posts.ts`
- **API**: `app/api/posts/route.ts`

---

## 5. 페이지네이션

### 방식

- **타입**: 데스크탑은 페이지 번호, 모바일은 「더 보기」 버튼 (`use-load-more-posts.ts`) — 무한 스크롤 ❌
- **페이지당 게시글 수**: 18개 (3열 그리드 기준 6줄)
- **네비게이션**: 처음 | 이전 | [1] [2] [3] [4] [5] | 다음 | 마지막

### 동적 페이지 번호

- 현재 페이지 기준 ±2 페이지 표시
- 총 페이지 5개 표시

### 예시

```
현재 페이지 3일 때: [1] [2] [3] [4] [5]
현재 페이지 10일 때: [8] [9] [10] [11] [12]
```

### 구현 위치

- **컴포넌트**: `components/pagination/pagination-container.tsx`
- **URL 연동**: `features/posts/ui/posts-container.tsx`

---

## 6. 공지사항 시스템

### 공지사항 타입 (`announcement_type`)

| 타입          | 표시 이름   |
| ------------- | ----------- |
| `bug_fix`     | 버그 수정   |
| `new_feature` | 새로운 기능 |
| `new_company` | 신규 블로그 |
| `new_tag`     | 신규 태그   |
| `update`      | 업데이트    |
| `maintenance` | 유지보수    |

### 기능

- 관리자가 DB에 직접 등록 (화면에서 작성하는 기능 없음)
- `is_pinned`로 상단 고정, 공지마다 `emoji`
- 한 페이지 20개 (`ANNOUNCEMENTS.ITEMS_PER_PAGE`)

### 구현 위치

- **DB 테이블**: `announcements`
- **Services**: `features/announcements/services/fetch-announcements.ts`
- **UI**: `features/announcements/ui/announcements-container.tsx`, `announcement-list.tsx`
- **페이지**: `app/(pages)/announcements/page.tsx`

---

## 7. 최근 본 글

### 특징

- **비로그인**: 로컬 스토리지 (`recent-posts` 키, 최대 20개)
- **로그인**: `recent_views` 테이블에 저장 (조회 시 최근 50개), 로그인하면 로컬 기록을 최대 20개까지 DB로 동기화

### 데이터 구조 (로컬 스토리지)

```typescript
interface RecentView {
  postId: string;
  viewedAt: string;
  post: PostWithCompany;
}
```

### 기능

- 날짜별 그룹화 표시
- 개별 삭제
- 전체 삭제

### 구현 위치

- **Hooks**: `features/recent-views/hooks/use-recent-views.ts`
- **Actions**: `features/recent-views/actions/` (create, delete, sync)
- **로컬 스토리지**: `utils/local-storage.ts`, `features/recent-views/services/local-storage.types.ts`
- **UI**: `features/recent-views/ui/recent-views-list.tsx`
- **페이지**: `app/(pages)/recent-views/page.tsx`

---

## 8. 프로필 페이지

### 사용자 정보

- GitHub 프로필 정보
- 가입일, 이메일

### 계정 관리

- 로그아웃
- 계정 삭제 (확인 모달)
- 알림 설정 (전체 on/off, 기기별 on/off, 관심 태그·회사)

### 구현 위치

- **UI**: `features/profile/ui/profile-container.tsx`, `profile-client.tsx`
- **Actions**: `features/auth/actions/withdraw.action.ts`
- **페이지**: `app/(pages)/profile/page.tsx`

---

## 9. 블로그 추가 요청

### 요청 폼

요청 유형을 고른 뒤 입력합니다 (`requests` 테이블에 저장).

| 유형                    | 입력 항목                                           |
| ----------------------- | --------------------------------------------------- |
| 블로그 추가 (`company`) | 블로그 이름(필수), 블로그 URL(필수), 메시지, 이메일 |
| 태그 추가 (`tag`)       | 태그 이름, 메시지, 이메일                           |
| 기타 문의 (`other`)     | 메시지, 이메일                                      |

### 검증

- 메시지 필수 (10~1,000자)
- 입력값 `sanitize-html`로 정리, 간단한 스팸 패턴 검사

### 처리

- 관리자가 검토 후 `companies`·`tags` 테이블에 직접 등록 (`status`: pending → approved/rejected/completed)

### 구현 위치

- **Hooks**: `features/request/hooks/use-submit-request.ts`
- **Actions**: `features/request/actions/request-submit.action.ts`
- **UI**: `features/request/ui/request-form.tsx`
- **페이지**: `app/(pages)/request/page.tsx`

---

## 10. Push 알림 기능

> **✅ 현재 상태**: 구현 완료

### 개요

- **대상**: 로그인 회원만
- **트리거**: 수집 스크립트(GitHub Actions)가 새 글을 저장한 후 `/api/notifications/send` 호출
- **알림 내용**: 맞는 새 글이 1개면 「새 글: {제목}」(누르면 원문으로 이동), 여러 개면 「N개의 새 포스트를 확인해보세요!」 또는 「관심 분야의 새 글 N개가 등록되었습니다!」
- **기술**: Web Push API + `web-push` 패키지

### 알림 설정 구조

```
전체 알림 on/off (유저 단위) → notification_preferences.new_post_enabled
  ↓ ON일 때만
기기별 알림 on/off (OS 단위 그룹화) → push_subscriptions.enabled
```

### 기기 OS 분류

| device_os | 표시명  | 아이콘 |
| --------- | ------- | ------ |
| `windows` | Windows | 🖥️     |
| `mac`     | Mac     | 🍎     |
| `linux`   | Linux   | 🖥️     |
| `android` | Android | 📱     |
| `ios`     | iPhone  | 🍎     |

### 관심사 필터 (개인화)

- `notification_preferences.subscribed_tags` / `subscribed_company_ids`에 관심 태그/회사 저장
- **빈 배열(기본값) = 전체 새 글 알림**, 값이 있으면 매칭되는 글이 있을 때만 발송
- 수집 스크립트가 새 글의 태그/회사 정보를 `/api/notifications/send`에 전달 → 유저별 매칭 수 계산 후 개인화 메시지 발송
- 설정 UI: 프로필 > 알림 설정 > 관심사 설정 (`features/notifications/ui/notification-interests.tsx`)

### DB 테이블

- `push_subscriptions`: 장치별 구독 정보
- `notification_preferences`: 유저별 전체 알림 설정 + 관심 태그/회사

### API 엔드포인트 / Server Actions

| 종류          | 이름                              | 역할                     |
| ------------- | --------------------------------- | ------------------------ |
| GET API       | `/api/notifications/preferences`  | 알림 설정·기기 목록 조회 |
| POST API      | `/api/notifications/send`         | Push 발송 (내부용)       |
| Server Action | `saveSubscriptionAction`          | 구독 저장                |
| Server Action | `updateSubscriptionEnabledAction` | 기기별 enabled 변경      |
| Server Action | `removeSubscriptionByOSAction`    | OS 단위 구독 해제        |
| Server Action | `updatePreferencesAction`         | 전체 on/off·관심사 변경  |

### 발송 흐름

```
GitHub Actions (fetch-posts.ts)
  → 새 글 N개 저장 완료
  → POST /api/notifications/send { postsCreated: N, posts: [...] }
  → notification_preferences에서 new_post_enabled = true인 유저 조회
  → 관심 태그·회사와 맞는 새 글이 있는 유저만 남김
  → 해당 유저의 push_subscriptions에서 enabled = true인 기기 조회
  → web-push로 각 기기에 알림 발송 (동시 50개)
  → 만료된 구독(410/404)은 자동 삭제
```

### 구현 위치

- **Hooks**: `features/notifications/hooks/`
- **Services**: `features/notifications/services/`
- **Actions**: `features/notifications/actions/`
- **UI**: `features/notifications/ui/notification-settings.tsx`
- **Service Worker**: `public/sw.js`

---

## 11. ISR (Incremental Static Regeneration)

### 개요

Next.js의 ISR을 활용하여 성능과 최신성을 모두 확보합니다.

### 작동 방식

```
사용자 요청 → 캐시된 정적 페이지 제공 (Cloudflare R2 캐시)
     ↓
수집 직후 /api/revalidate 호출 (주 경로) 또는 revalidate 시간 경과 (안전망)
     ↓
다음 요청 때 새 페이지 생성
```

### 설정

**1. 페이지 레벨 ISR (안전망)**

```typescript
// app/(pages)/posts/page.tsx
export const revalidate = 21600; // 6시간
```

태그·회사 랜딩과 목록은 1일(86400), 주간 인기글은 6시간입니다.

**2. On-Demand Revalidation**

```http
POST /api/revalidate?paths=/posts,/tags,/companies/toss
Authorization: Bearer {REVALIDATE_SECRET}
```

### 장점

- ✅ 정적 페이지 수준의 성능 (Worker CPU 한도 안에서 동작)
- ✅ 새 글 수집 시 즉시 반영
- ✅ SEO 최적화

### 구현 위치

- **API**: `app/api/revalidate/route.ts`
- **페이지 설정**: `app/(pages)/posts/page.tsx`
- **트리거**: `scripts/fetch-posts.ts`

자세한 내용: [ISR 설정 가이드](../technical/isr-setup-guide.md)

---

## 12. UI/UX

### 테마

- **라이트 모드** / **다크 모드** (기본값 다크)
- 사용자 선택을 localStorage에 저장 (`hooks/use-theme.ts`)

### 반응형 브레이크포인트

- **모바일**: < 768px (md 미만)
- **데스크탑**: ≥ 768px (md 이상)

### 로딩 상태

- 스켈레톤 UI (북마크, 카드, 그리드)
- 페이지 로딩 스피너

### 토스트 알림

- 성공/에러/정보 메시지 (`success`, `error`, `info`)
- 자동 닫힘 (기본 3초), 같은 문구는 쌓지 않고 교체

### 빈 상태 UI

- 검색 결과 없음
- 북마크 없음
- 최근 본 글 없음

### 레이아웃

#### 모바일 (< 768px)

- **헤더**: 로고 + 햄버거 메뉴
- **메뉴**: 왼쪽에서 슬라이드
- **카드**: 1열 그리드

#### 데스크탑 (≥ 768px)

- **사이드바**: 고정 사이드바 (GSAP hover expand)
- **카드**: 3열 그리드
- **필터**: 인라인 표시

### 애니메이션

- **GSAP**: 사이드바 hover expand/collapse
- **Tailwind**: hover, focus, transition

### 구현 위치

- **레이아웃**: `components/layout/`
- **스켈레톤**: `components/skeleton/`
- **토스트**: `components/toast/toast-container.tsx`
- **테마**: `components/theme/theme-toggle.tsx`

---

## 13. 태그/회사 랜딩 페이지 (SEO)

### 개요

검색 엔진 색인 확대를 위한 목록형 랜딩 페이지. 게시글 상세 페이지 금지(저작권) 제약을 지키면서 색인 가능한 URL을 늘린다.

### 라우트

- `/tags` — 태그 허브 (카테고리별 그룹)
- `/tags/[slug]` — 태그별 글 목록 (예: `/tags/react`)
- `/companies` — 기업 허브
- `/companies/[slug]` — 기업별 글 목록 (예: `/companies/toss`)

### 구현 방식

- **슬러그**: DB 컬럼 없이 `slugify(name)` (utils/slugify.ts)로 변환, 조회 시 전체 목록에서 역매칭 (`findBySlug`)
- **ISR**: `/tags/[slug]`·`/companies/[slug]`는 `revalidate = 86400`(1일) + `generateStaticParams`로 빌드 시 사전 생성. 새 글이 저장된 태그·회사는 수집 직후 즉시 갱신
- **페이지 번호 라우트**: `revalidate = 21600`, 빌드 때는 만들지 않고 요청된 경로만 생성
- **RSS**: `/tags/[slug]/feed.xml`, `/companies/[slug]/feed.xml` (1시간 캐시)
- **페이지네이션**: 쿼리스트링 대신 경로 세그먼트 (`/tags/react/page/2`) — searchParams/cookies를 읽지 않아 정적 생성 유지, 데이터 조회는 정적 클라이언트(`useStaticClient`) 사용
- **SEO**: 페이지별 고유 metadata/canonical + BreadcrumbList/ItemList JSON-LD, sitemap.xml에 동적 포함
- **데이터**: `fetchAllTags`/`fetchActiveCompanies` (정적 클라이언트, `supabase/static.supabase.ts`)

---

## 14. 트렌딩 (이번 주 인기 글)

### 개요

`/posts` 첫 페이지(필터 없음) 상단에 최근 7일 인기 글 3개 노출 (`fetchTrendingPosts({ limit: 3 })`).

### 집계 방식

- `posts.bookmark_count`: bookmarks 테이블 트리거로 동기화 (RLS 때문에 집계 컬럼 필요)
- `posts.view_count`: "전체 읽기" 클릭 시 `increment_post_view` RPC로 증가 (SECURITY DEFINER)
- 정렬: 북마크 수 → 조회수 → 최신순 (최근 7일에 글이 없으면 30일로 확장)
- 마이그레이션: `018_add_post_engagement.sql`

---

## 15. 주간 인기글

### 개요

주차별 인기 글 TOP 10 + 회사/태그 통계 페이지. SEO 콘텐츠 누적 + 뉴스레터 본문 재활용 목적.

### 라우트

- `/digest` — 최근 12주 목록
- `/digest/[week]` — 주차별 인기글 (ISO 주차, 예: `/digest/2026-W27`)

### 구현 방식

- ISO 주차 유틸: `utils/week.ts` (`parseISOWeekString`, `getRecentWeeks` 등)
- 집계: 해당 주 발행 글 전체 조회 후 인기 점수(북마크×3 + 조회수) 정렬 (`features/digest/services/fetch-digest.ts`)
- ISR `revalidate = 21600`(6시간), 최근 8주 `generateStaticParams`, sitemap 포함

---

## 📚 관련 문서

- [데이터베이스 스키마](../technical/database-schema.md) - 테이블 구조 및 RLS 정책
- [API 명세](../technical/api-specification.md) - REST API 엔드포인트
- [코딩 컨벤션](./coding-conventions.md) - 코드 작성 규칙
- [폴더 구조](./folder-structure.md) - FSD 패턴 및 디렉토리
- [Push 알림 가이드](../technical/push-notifications.md) - Push 알림 상세 구현

---

**마지막 업데이트**: 2026년 12월 8일
