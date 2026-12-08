# 폴더 구조

> **📁 FSD (Feature-Sliced Design) 패턴 기반 프로젝트 구조**
> 이 문서는 devBlog.kr 프로젝트의 폴더 구조와 각 디렉토리의 역할을 설명합니다.

---

## 🎯 FSD 패턴 개요

**Feature-Sliced Design**은 프론트엔드 아키텍처 패턴으로, 기능(Feature) 단위로 코드를 구조화합니다.

### 핵심 원칙

1. **기능별 격리**: 각 기능은 독립적인 폴더로 분리
2. **계층 구조**: features/{기능}/actions|services|hooks|ui
3. **단방향 의존성**: 상위 계층은 하위 계층만 참조
4. **공유 코드**: components/, hooks/, utils/는 모든 곳에서 사용 가능

---

## 📂 프로젝트 루트 구조

```
dev-blog/
├── app/                   # Next.js App Router (페이지, API)
├── features/              # 기능별 로직 (FSD 패턴)
├── components/            # 순수 UI 컴포넌트
├── atoms/                 # Jotai 전역 상태
├── hooks/                 # 공유 React 훅
├── utils/                 # 공유 유틸리티
├── lib/                   # 라이브러리 설정
├── supabase/              # Supabase 클라이언트 & 타입
├── public/                # 정적 자산
├── scripts/               # 수집·데이터 정리 스크립트 (GitHub Actions에서 실행)
├── workers/fetch-cron/    # 수집 크론·피드 우회 Cloudflare Worker (사이트와 별도 배포)
├── docs/                  # 프로젝트 문서
├── .claude/               # Claude Code 설정 (rules/, skills/)
├── .agents/               # 에이전트 공용 설정 (AGENTS.md, skills/)
├── .github/               # GitHub Actions
├── proxy.ts               # Next.js proxy(미들웨어) — 로그인 전용 라우트(/bookmarks, /profile) 보호
├── next.config.js         # 리다이렉트(/ → /posts, www → 대표 주소), 보안 헤더, 이미지 설정
├── wrangler.jsonc         # Cloudflare Workers 설정 (R2·D1·DO 바인딩)
├── open-next.config.ts    # OpenNext Cloudflare 설정 (ISR 캐시)
├── CLAUDE.md              # AI Agent 가이드
└── README.md              # 프로젝트 소개
```

---

## 📁 주요 폴더 상세

### 1. `app/` - Next.js App Router

Next.js 16의 App Router 방식을 따릅니다. 서버 컴포넌트 기본, 클라이언트 컴포넌트는 `'use client'` 명시.

```
app/
├── layout.tsx              # Root 레이아웃
├── loading.tsx             # 전역 로딩 UI
├── not-found.tsx           # 404 페이지
├── error.tsx               # 에러 페이지
├── global-error.tsx        # 루트 에러 페이지
├── robots.ts               # robots.txt 생성
├── sitemap.ts              # sitemap.xml 생성
├── schema.ts               # JSON-LD 스키마
├── GoogleAnalytics.tsx     # GA4 통합
├── opengraph-image.png     # OG 이미지 (정적)
├── feed.xml/route.ts       # 전체 RSS 피드
│
├── (auth)/                 # 인증 관련 라우트
│   └── auth/
│       └── callback/       # OAuth 콜백 (로그인 화면은 페이지가 아니라 모달 — features/auth/ui/login-modal.tsx)
│
├── (pages)/                # 메인 페이지 그룹
│   ├── layout.tsx          # 공통 레이아웃 (LayoutContainer + 로그인 모달)
│   ├── loading.tsx
│   ├── posts/              # 게시글 목록 (메인, / 는 /posts로 301)
│   ├── digest/             # 주간 인기글 (+ [week]/ 지난 주차)
│   ├── tags/               # 태그 목록, [slug]/ 태그 랜딩, [slug]/page/[page]/, [slug]/feed.xml/
│   ├── companies/          # 회사 목록, [slug]/ 회사 랜딩, [slug]/page/[page]/, [slug]/feed.xml/
│   ├── announcements/      # 새로운 소식
│   ├── bookmarks/          # 즐겨찾기 (로그인 필요)
│   ├── recent-views/       # 최근 본 글
│   ├── profile/            # 프로필 (로그인 필요)
│   ├── request/            # 블로그 추가 요청
│   ├── terms/              # 이용약관
│   └── privacy-policy/     # 개인정보처리방침
│
└── api/                    # API Routes
    ├── posts/              # 게시글 목록
    ├── bookmarks/          # 즐겨찾기 목록
    ├── companies/          # 기업 목록
    ├── tags/               # 태그 목록
    ├── recent-views/       # 최근 본 글 목록
    ├── notifications/      # preferences/ (설정 조회), send/ (발송, 내부용)
    ├── revalidate/         # ISR 캐시 갱신 (내부용)
    ├── feed-proxy/         # 해외 IP 차단 피드 우회 (내부용)
    └── health/             # 상태·마지막 수집 시각
```

**규칙:**

- ✅ page.tsx는 항상 서버 컴포넌트 (export default function)
- ✅ 클라이언트 로직은 features/{기능}/ui로 분리
- ❌ page.tsx에 'use client' 디렉티브 금지

---

### 2. `features/` - 기능별 로직 (FSD 패턴)

각 기능은 독립적인 폴더로 구성되며, 다음 하위 폴더를 가집니다:

```
features/{기능명}/
├── actions/          # Server Actions (쓰기 작업 — 북마크, 구독, 폼 제출 등)
├── services/         # 데이터 조회, 비즈니스 로직
├── hooks/            # React 훅 (TanStack Query)
├── ui/               # 클라이언트 컴포넌트
├── types/            # 타입 정의 (선택, 예: notifications)
└── index.ts          # 배럴 export
```

필요한 폴더만 만듭니다. 파일 이름은 모두 kebab-case입니다 (`use-posts.ts`, `create-bookmark.action.ts`, `post-card.tsx`).

#### 현재 구현된 기능

```
features/                 # 총 10개
├── posts/              # 게시글 목록·검색·필터·랜딩
│   ├── hooks/          # use-posts, use-load-more-posts, use-search-filters, use-tags, use-blogs, use-new-post-threshold
│   ├── services/       # fetch-posts, fetch-trending, fetch-taxonomy, fetch-feed, rss-parser(수집 전용, 배럴 제외), feed-proxy-hosts
│   └── ui/             # posts-container, post-list, post-card, search-container, tag-filter-modal, blog-filter-modal,
│                       # sort-button, trending-section, tag-landing, company-landing, company-directory 등
│
├── auth/               # 인증
│   ├── actions/        # logout, withdraw
│   ├── hooks/          # use-github-login, use-login-modal, use-logout, use-user, use-delete-account, use-login-status-handler
│   ├── services/       # get-user
│   └── ui/             # login-modal(전역 로그인 모달), login-card, login-toast-listener
│
├── bookmarks/          # 즐겨찾기
│   ├── actions/        # create-bookmark, delete-bookmark
│   ├── hooks/          # use-bookmark-toggle, use-bookmarks-list, use-add-bookmark, use-remove-bookmark, use-is-bookmarked
│   ├── services/       # fetch-bookmarks, group-bookmarks
│   └── ui/             # bookmark-container, bookmark-count
│
├── notifications/      # Push 알림
│   ├── actions/        # save-subscription, update-subscription-enabled, remove-subscription-by-os, update-preferences
│   ├── hooks/          # use-notification-subscribe, use-notification-preferences, use-notifications, use-interest-options
│   ├── services/       # device-detect, group-subscriptions
│   ├── types/
│   └── ui/             # notification-settings, notification-interests, notification-promo-banner
│
├── digest/             # 주간 인기글
│   ├── services/       # fetch-digest
│   └── ui/             # digest-content
│
├── announcements/      # 새로운 소식
│   ├── services/       # fetch-announcements
│   └── ui/             # announcements-container, announcement-list, announcement-card, type-badge
│
├── recent-views/       # 최근 본 글
│   ├── actions/        # create-recent-view, delete-recent-view, sync-recent-views
│   ├── hooks/          # use-recent-views, use-add-recent-view, use-delete-recent-view, use-viewed-post-ids
│   ├── services/       # local-storage.types (localStorage 키·최대 20개)
│   └── ui/             # recent-views-list, recent-views-post-card 등
│
├── profile/            # 프로필
│   └── ui/             # profile-container, profile-client, profile-info-card
│
├── request/            # 블로그 추가 요청
│   ├── actions/        # request-submit.action.ts
│   ├── hooks/          # use-submit-request
│   └── ui/             # request-form
│
└── ai/                 # 태그 선택 (수집 스크립트 전용)
    └── services/       # openai.ts, tag-selector.ts
```

**규칙:**

- ✅ function 키워드 + named export
- ✅ 각 기능은 index.ts로 배럴 export
- ✅ TanStack Query를 hooks/에서 사용
- ❌ 다른 feature에 직접 의존하지 않음

---

### 3. `components/` - 순수 UI 컴포넌트

기능에 종속되지 않는 재사용 가능한 UI 컴포넌트.

```
components/
├── layout/             # layout-container, desktop-sidebar(GSAP), mobile-header, mobile-hamburger, mobile-menu, footer-container
├── image/              # blog-logo-Image (회사 로고, unoptimized 정적 파일)
├── pagination/         # pagination-container, pagination-button, pagination-page-number
├── skeleton/           # card-skeleton, grid-skeleton, bookmark-skeleton, simple-skeleton, page-loading-spinner
├── modal/              # confirm-modal, delete-account-confirm-modal
├── toast/              # toast-container
├── theme/              # theme-toggle
├── background/         # cosmic-background, particle-background (지연 로드)
├── analytics/          # analytics-events (data-ga-event 클릭 수집)
├── branding/           # console-branding
├── date/               # post-date
├── pwa/                # register-service-worker
└── ui/                 # button, badge, separator, tooltip, select, filter-modal, empty-state, back-button, offline-banner
```

**규칙:**

- ✅ Props를 통한 데이터 수신만
- ✅ function 키워드 + named export
- ❌ 비즈니스 로직 포함 금지
- ❌ API 호출 금지

---

### 4. `atoms/` - Jotai 전역 상태

최소한의 UI 상태만 관리. 서버 데이터는 TanStack Query 사용.

```
atoms/
├── mobile-menu.atom.ts # 모바일 메뉴 열림/닫힘
├── login-modal.atom.ts # 로그인 모달 열림/복귀 경로
├── toast.atom.ts       # 토스트 알림 상태
└── index.ts            # 배럴 export
```

**규칙:**

- ✅ UI 상태만 (모달, 메뉴, 토스트)
- ❌ 서버 데이터는 TanStack Query 사용
- ❌ 과도한 전역 상태 금지

---

### 5. `hooks/` - 공유 React 훅

모든 기능에서 사용 가능한 공통 훅.

```
hooks/
├── use-back-close.ts           # 뒤로 가기로 모달 닫기
├── use-click-outside.ts        # 바깥 클릭 감지
├── use-focus-trap.ts           # 모달 포커스 가두기
├── use-is-mobile.ts            # 모바일 감지
├── use-post-card-interactions.ts # 글 카드 클릭(조회수·최근 본 글·GA)
├── use-post-date.ts            # 글 날짜 표시
├── use-pwa-install.ts          # PWA 설치 안내
├── use-reset-key.ts
├── use-theme.ts                # 테마 토글 (localStorage)
├── use-toast.ts                # 토스트
└── index.ts                    # 배럴 export
```

**규칙:**

- ✅ 기능에 종속되지 않은 훅만
- ✅ named export
- ❌ 특정 기능 전용 훅은 features/{기능}/hooks/

---

### 6. `utils/` - 공유 유틸리티

순수 함수로 구성된 유틸리티 모듈.

```
utils/
├── cn.ts                 # className 유틸
├── constants.ts          # 상수 (APP, MENU_ITEMS, PAGINATION 등)
├── format-date.ts        # 날짜 형식 변환
├── week.ts               # 주간 인기글 주차 계산
├── local-storage.ts      # 로컬 스토리지 헬퍼
├── normalize-url.ts      # URL 정규화 (canonical_url)
├── parse-search-params.ts # /posts 검색 파라미터 파싱
├── rate-limit.ts         # Rate Limiting
├── redirect.ts           # 내부 경로 검증 (오픈 리다이렉트 방지)
├── rss.ts                # RSS XML 생성
├── secure-compare.ts     # 시크릿 상수 시간 비교 (서버 전용, 배럴 제외)
├── seo.ts                # 메타데이터 생성
├── slugify.ts            # 태그·회사 슬러그
├── url.ts                # URL 처리
└── index.ts              # 배럴 export
```

**규칙:**

- ✅ 순수 함수만
- ✅ named export
- ❌ React 훅이나 컴포넌트 포함 금지

---

### 7. `supabase/` - Supabase 클라이언트 & 타입

데이터베이스 접근 및 인증 관련 코드.

```
supabase/
├── client.supabase.ts      # 브라우저용 (createSupabaseClient)
├── server.supabase.ts      # 서버용 쿠키 인증 (createSupabaseServerClient), 관리자 (createSupabaseAdminClient)
├── static.supabase.ts      # 쿠키 없는 공개 조회용 (createSupabaseStaticClient)
├── types.supabase.ts       # DB 타입 (손으로 관리)
└── migrations/             # DB 마이그레이션
    ├── 001_create_companies.sql
    ├── 002_create_posts.sql
    └── ... (023_canonical_url_unique.sql까지)
```

배럴(`index.ts`)이 없으므로 `@/supabase/server.supabase`처럼 파일 경로로 import합니다.

**규칙:**

- ✅ 클라이언트/서버 구분
- ✅ 테이블을 바꾸면 마이그레이션 SQL과 types.supabase.ts를 함께 수정
- ❌ 비즈니스 로직 포함 금지

---

### 8. `lib/` - 라이브러리 설정

외부 라이브러리 초기화 및 설정.

```
lib/
├── query-keys.ts       # TanStack Query 키 정의
├── query-provider.tsx  # QueryClientProvider
├── gtag.ts             # Google Analytics 이벤트
└── index.ts
```

**규칙:**

- ✅ 라이브러리 래퍼 또는 설정만
- ✅ named export
- ❌ 비즈니스 로직 금지

---

### 9. `public/` - 정적 자산

빌드 시 그대로 배포되는 정적 파일.

```
public/
├── company_logos/          # 기업 로고 (WebP, 136개 파일 — 정적 파일로 바로 내보냄)
├── fonts/
├── sw.js                   # Service Worker (Push 알림, PWA)
├── manifest.json
├── _headers                # Cloudflare 캐시 헤더 (/_next/static/*, /company_logos/*)
├── logo*.png, logo.svg     # 로고·아이콘
├── og-image.png
└── splash-*.png            # iOS 스플래시
```

**규칙:**

- ✅ 이미지는 WebP 포맷 우선
- ✅ /public 경로는 빌드 시 루트로 매핑
- ❌ 코드 파일 포함 금지

---

### 10. `scripts/` - 수집·데이터 정리 스크립트

Node.js 스크립트 파일.

```
scripts/
├── fetch-posts.ts              # 블로그 게시글 수집 (npm run fetch-posts, GitHub Actions에서 실행)
├── retag-posts.ts              # 기존 글 태그 다시 매기기
└── backfill-canonical-urls.ts  # canonical_url 백필·중복 병합 (1회성)
```

### `workers/fetch-cron/` - 수집 크론 Worker

```
workers/fetch-cron/
├── src/index.js        # 크론(하루 4회) → fetch-posts.yml workflow_dispatch, 피드 우회 요청 처리
└── wrangler.jsonc      # 이름 dev-blog-fetch-cron, 서울 근처 배치, crons "17 0,6,12,18 * * *"
```

사이트 자동 배포 대상이 아니므로 바꾸면 `cd workers/fetch-cron && npx wrangler deploy`로 직접 배포합니다.

---

### 11. `docs/` - 프로젝트 문서

프로젝트 관련 모든 문서.

```
docs/
├── core/                       # 핵심 문서
│   ├── README.md               # 문서 인덱스
│   ├── project-overview.md
│   ├── agent-guidelines.md
│   ├── folder-structure.md     # 이 문서
│   ├── features.md
│   └── coding-conventions.md
├── technical/                  # 기술 문서
│   ├── techstack.md
│   ├── database-schema.md
│   ├── api-specification.md
│   ├── environment-setup.md
│   ├── cloudflare-deploy.md
│   ├── isr-setup-guide.md
│   ├── push-notifications.md
│   └── analytics-events.md
├── marketing/                  # seo-strategy, community-intro, promotion-templates
└── troubleshooting/            # google-search-console-redirect-error
```

---

### 12. `.claude/`, `.agents/` - AI Agent 설정

AI Agent를 위한 설정 및 규칙.

```
.claude/
├── rules/                      # 규칙 파일 (core/, data/, frameworks/, specific/, styling/)
└── skills/                     # agent-browser, next-cache-components-adoption

.agents/
├── AGENTS.md                   # 에이전트 공통 지침 (커밋 메시지 등)
└── skills/                     # vercel-react-best-practices, vercel-composition-patterns, web-design-guidelines 등
```

프로젝트 가이드 `CLAUDE.md`는 저장소 루트에 있습니다.

---

## 🔄 파일 간 의존성 흐름

```
[읽기 — 정적 생성/ISR]
page.tsx (서버 컴포넌트)
  → features/{기능}/services/fetch-*.ts (createSupabaseStaticClient로 직접 조회)
  → features/{기능}/ui/*.tsx (initialData로 전달)

[읽기 — 필터 변경 등 클라이언트 조회]
features/{기능}/ui/*.tsx (클라이언트 컴포넌트)
  → features/{기능}/hooks/use-*.ts (TanStack Query, lib/query-keys.ts)
  → app/api/{feature}/route.ts (API Route)
  → supabase (static/server 클라이언트)

[쓰기]
features/{기능}/hooks/use-*.ts (useMutation)
  → features/{기능}/actions/*.action.ts (Server Action)
  → supabase/server.supabase.ts
```

---

## 📝 새 기능 추가 시 폴더 생성 가이드

### 예: "댓글" 기능 추가

1. **features/comments/ 폴더 생성**

```
features/comments/
├── actions/
│   ├── create-comment.action.ts
│   └── delete-comment.action.ts
├── hooks/
│   ├── use-comments.ts
│   ├── use-add-comment.ts
│   └── index.ts
├── services/
│   ├── fetch-comments.ts
│   └── index.ts
├── ui/
│   ├── comment-list.tsx
│   ├── comment-form.tsx
│   └── index.ts
└── index.ts
```

2. **app/api/comments/ API 생성 (클라이언트 조회가 필요할 때만)**

```
app/api/comments/
└── route.ts              # GET (쓰기는 Server Action으로)
```

3. **components/ 재사용 컴포넌트 (필요시)**

```
components/comment/
├── comment-card.tsx
└── index.ts
```

---

## 🚀 빠른 참조

### Import 경로 규칙

```typescript
// ✅ 올바른 예
import { PostCard } from '@/features/posts';
import { useToast } from '@/hooks';
import { cn } from '@/utils';
import { createSupabaseClient } from '@/supabase/client.supabase';

// ❌ 잘못된 예
import { PostCard } from '../../features/posts/ui/post-card';
import { useToast } from '../../../hooks/use-toast';
```

### Export 방식

```typescript
// ✅ features/, components/, hooks/, utils/
export function PostCard() { ... }
export function useToast() { ... }

// ✅ app/ 경로 (page.tsx, layout.tsx, route.ts)
export default function PostsPage() { ... }
export async function GET(request: Request) { ... }
```

---

## 📚 관련 문서

- [코딩 컨벤션](./coding-conventions.md) - 네이밍, 타입, export 규칙
- [핵심 기능](./features.md) - 각 기능의 상세 명세
- [Agent 가이드라인](./agent-guidelines.md) - AI Agent 작업 규칙
- [데이터베이스 스키마](../technical/database-schema.md) - DB 구조

---

**마지막 업데이트**: 2026년 12월 8일
