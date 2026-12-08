# 기술 스택 (Tech Stack)

devBlog.kr 프로젝트에서 사용된 기술 스택을 상세히 설명합니다.

---

## 🎨 Frontend

### Core Framework

- **Next.js 16.1** (App Router) + **React 18.2**
  - 서버 컴포넌트 기반 렌더링
  - 파일 기반 라우팅 (`app/` 디렉토리)
  - API Routes (`app/api/`)
  - Proxy(미들웨어) 지원 (`proxy.ts` — 로그인 전용 라우트에서만 실행)

### 언어

- **TypeScript 5**
  - Strict Mode 활성화
  - 완전한 타입 안전성
  - DB 타입은 `supabase/types.supabase.ts`에 손으로 관리

### 스타일링

- **Tailwind CSS 3.4.0**
  - 유틸리티 우선 CSS 프레임워크
  - 다크 모드 지원 (`class` 방식, 기본값 다크 + 사용자 선택을 localStorage에 저장)
  - 반응형 디자인 (모바일: <768px, 데스크탑: ≥768px)
  - CSS 변수 기반 팔레트 (`--background`, `--foreground`, `--muted`, 포인트색 `--sapphire` 등, `app/globals.css`)
  - 글래스모피즘 유틸리티 클래스 (`glass`, `glass-card`, `glass-modal`, `glass-sidebar`)

- **shadcn/ui**
  - shadcn 기반 컴포넌트: `button`, `badge`, `separator`, `tooltip` (같은 폴더에 `select`, `filter-modal`, `empty-state` 등 직접 만든 컴포넌트도 있음)
  - Radix UI 기반 접근성 완비 컴포넌트
  - `components/ui/` 에 위치

### 상태 관리

- **TanStack Query 5.90.16 (React Query)** - 주요 상태 관리
  - 서버 상태 관리 (게시글, 북마크, 사용자 정보)
  - 자동 캐싱, 리페칭, 낙관적 업데이트
  - Query Key 중앙 관리 (`lib/query-keys.ts`)
- **Jotai 2.16.1** - 최소 사용
  - UI 상태만 (모바일 메뉴, 토스트 알림, 로그인 모달)
  - 가벼운 Atom 기반 상태 관리

---

## 🖥️ Backend & Infrastructure

### 데이터베이스

- **Supabase (PostgreSQL)**
  - 관계형 데이터베이스
  - Row Level Security (RLS)

### 인증

- **Supabase Auth** (GitHub OAuth)
  - `@supabase/ssr 0.8.0` 패키지 사용
  - 쿠키 기반 인증
  - 서버/클라이언트 분리 클라이언트

### 자동화

- **Cloudflare 크론 Worker** (`workers/fetch-cron`, 이름 `dev-blog-fetch-cron`)
  - 하루 4회(KST 03:17/09:17/15:17/21:17) GitHub Actions 수집 워크플로를 `workflow_dispatch`로 실행
  - 한국 근처(`placement.region: aws:ap-northeast-2`)에서 실행되며, 해외 IP를 막는 피드를 대신 받아 주는 역할도 함 (사이트의 `/api/feed-proxy` → 서비스 바인딩 `FEED_PROXY`)
- **GitHub Actions** (`.github/workflows/fetch-posts.yml`)
  - `scripts/fetch-posts.ts` 실행: RSS 수집 → 태그 선택 → 저장 → ISR 갱신 → Push 알림
  - 워크플로 자체 `schedule`은 예비 (최근 3시간 안에 수집이 있으면 건너뜀)

### AI/ML

- **OpenAI 6.15.0**
  - 모델: `gpt-4o-mini` (`temperature: 0`)
  - 용도: 수집할 때 `tags` 테이블의 사전정의 태그 중에서 3~5개 선택 (`features/ai/services/openai.ts`)
  - 목록에 없는 태그 이름은 버림 — 새 태그는 만들지 않음
  - `OPENAI_API_KEY`가 없으면 태깅만 건너뜀

### 호스팅

- **Cloudflare Workers** (OpenNext Cloudflare 어댑터, 무료 플랜)
  - `main`에 푸시하면 Cloudflare Workers Builds가 자동 배포
  - ISR 캐시: R2(본문) + D1(재검증 기록) + Durable Object(재검증 대기열)
  - 무료 한도: Worker 3MB(gzip), 요청당 CPU 10ms, 하루 10만 요청
  - 상세: [Cloudflare 배포 가이드](./cloudflare-deploy.md)
- Vercel에서 옮겨 왔으며, `vercel.json`·`.vercelignore`는 남은 파일일 뿐 배포에는 쓰지 않음

### 모니터링

- **Google Analytics (GA4)**: 페이지 뷰, 이벤트 추적
- **Cloudflare Workers Observability**: Worker 로그·오류 (`observability.enabled`)

---

## 📦 주요 라이브러리

### 데이터 처리

- **rss-parser 3.13.0**: RSS 피드 파싱 (수집 스크립트 전용)
- **cheerio**: 수집 시 HTML에서 요약 텍스트 추출 (처음 250자)
- **sanitize-html**: 블로그 요청 폼 입력 정리 (`features/request/actions`)
- **date-fns**: 날짜 처리 및 포맷팅

### UI 컴포넌트

- **lucide-react**: 아이콘
- **shadcn/ui**: 접근성 완비 UI 컴포넌트 (`components/ui/`)
- **GSAP**: 고성능 애니메이션 (데스크탑 사이드바 hover expand/collapse)
- **react-hook-form**: 폼 유효성 검사

### 네트워크

- **fetch (native)**: HTTP 요청 (Axios 대신)

### Push 알림

- **web-push**: 서버에서 Push 알림 발송 (백엔드)
- **Web Push API**: 브라우저 Push 알림 수신 (프론트엔드)

### 분석

- **Google Analytics (GA4)**: 페이지 뷰, 이벤트 추적 ([이벤트 목록](./analytics-events.md))

---

## 🗂️ 데이터베이스 기술

### Supabase 특징

- **PostgreSQL 15**: 강력한 관계형 DB
- **Row Level Security (RLS)**: 사용자별 권한 관리
- 로고 이미지는 Supabase Storage가 아니라 `public/company_logos/`의 WebP 정적 파일
- Realtime·Storage·Edge Functions는 사용하지 않음

### 인덱싱 전략

- `companies`: `is_active`, `is_featured`, `name_en` 인덱스
- `posts`: `company_id`, `published_at` (내림차순), `created_at` (내림차순), `tags` (GIN), `url`, `canonical_url` (UNIQUE), 인기도(`idx_posts_engagement`)
- `bookmarks`: `user_id`, `post_id`, `created_at` 각각 인덱스
- 전체 정의는 `supabase/migrations/` 참고

---

## 🛠️ 개발 도구

### 린팅 & 포맷팅

- **Prettier**: 코드 포맷팅 (`.prettierrc`)
  - `singleQuote: true`
  - `tabWidth: 2`
  - `printWidth: 120`
- **ESLint 9**: `eslint-config-next/core-web-vitals` (flat config, `eslint.config.mjs`)
- **husky + lint-staged**: 커밋 전 eslint·prettier 자동 실행

### 테스트 (계획)

- **Vitest**: 단위 테스트
- **Playwright**: E2E 테스트

### 타입

- `supabase/types.supabase.ts`: 손으로 관리하는 DB 타입 (Supabase CLI 자동 생성 아님)

---

## 🌐 배포 환경

### Production

- **Domain**: https://devblog.kr
- **Hosting**: Cloudflare Workers (OpenNext)
- **Environment**: Production
- **Branch**: `main`

### Development

- **Local**: `http://localhost:3000` (`npm run dev`)
- **로컬 Workers 미리보기**: `npm run cf:preview`

---

## 📊 의존성 버전 관리

### 주요 패키지 고정

```json
{
  "next": "^16.1.6",
  "react": "^18.2.0",
  "@tanstack/react-query": "^5.90.16",
  "jotai": "^2.16.1",
  "@supabase/ssr": "^0.8.0",
  "openai": "^6.15.0",
  "tailwindcss": "^3.4.0",
  "@opennextjs/cloudflare": "^1.20.19"
}
```

정확한 버전은 `package.json`을 보세요.

### 업데이트 정책

- **Major 버전**: 신중하게 검토 후 업데이트
- **Minor/Patch**: 정기적으로 업데이트 (보안 패치 포함)
- **의존성 충돌**: `package-lock.json` 사용

---

## 🔐 보안 기술

### 인증

- **OAuth 2.0**: GitHub 로그인
- **JWT**: Supabase 세션 토큰
- **Cookie**: HTTP-only 쿠키 (XSS 방지)

### 데이터 보호

- **RLS**: 사용자별 데이터 격리
- **HTTPS**: 모든 통신 암호화
- **CRON_SECRET / REVALIDATE_SECRET**: 내부 API(알림 발송, ISR 갱신, 피드 우회) 인증

### 환경 변수

- **`.env`**: 개발 환경 (Git 제외)
- **`.env.production`**: 공개 값(`NEXT_PUBLIC_*`, 커밋됨)
- **Cloudflare Worker 시크릿**: 운영 서버 전용 값
- 상세: [환경 변수 가이드](./environment-setup.md)

---

## 🚀 성능 최적화

### 이미지 최적화

- **WebP 포맷**: 모든 회사 로고 (`public/company_logos/`)
- 회사 로고는 `next/image`의 `unoptimized`로 정적 파일을 바로 내보냄 (`/_next/image`를 거치지 않아 Worker 요청·이미지 변환 한도를 아낌, `public/_headers`로 하루 캐시)
- 그 밖의 이미지(GitHub 아바타 등)는 `next/image` → Cloudflare IMAGES 바인딩

### 코드 분할

- **Dynamic Import**: 필요시 로드
- **React.lazy**: 컴포넌트 lazy loading

### 캐싱 전략

- **TanStack Query**: 서버 상태 캐싱
- **ISR (OpenNext)**: 페이지 캐시는 R2에 저장, 수집 직후 `/api/revalidate`로 갱신
- **API 응답 캐시**: `Cache-Control: s-maxage` 헤더 (예: `/api/posts`는 5분 + stale-while-revalidate 30분)

---

## 📖 관련 문서

- [프로젝트 개요](../core/project-overview.md)
- [환경 변수 가이드](./environment-setup.md)
- [폴더 구조](../core/folder-structure.md)
- [Cloudflare 배포 가이드](./cloudflare-deploy.md)
