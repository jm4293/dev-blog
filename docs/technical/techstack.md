# 기술 스택 (Tech Stack)

devBlog.kr 프로젝트에서 사용된 기술 스택을 상세히 설명합니다.

---

## 🎨 Frontend

### Core Framework

- **Next.js 16.1** (App Router)
  - 서버 컴포넌트 기반 렌더링
  - 파일 기반 라우팅 (`app/` 디렉토리)
  - API Routes (`app/api/`)
  - Proxy(미들웨어) 지원 (`proxy.ts` — 로그인 전용 라우트에서만 실행)

### 언어

- **TypeScript 5**
  - Strict Mode 활성화
  - 완전한 타입 안전성
  - Supabase 타입 자동 생성

### 스타일링

- **Tailwind CSS 3.4.0**
  - 유틸리티 우선 CSS 프레임워크
  - 다크 모드 지원 (시스템 감지 + 사용자 선택)
  - 반응형 디자인 (모바일: <768px, 데스크탑: ≥768px)
  - CSS 변수 기반 모노크롬 팔레트 (`--background`, `--foreground`, `--muted` 등)
  - Tailwind `gray` 팔레트를 pure neutral(`hsl(0, 0%, X%)`)로 재정의 (blue tint 제거)
  - 글래스모피즘 유틸리티 클래스 (`glass`, `glass-card`, `glass-modal`, `glass-sidebar`)

- **shadcn/ui**
  - 설치된 컴포넌트: `button`, `badge`, `separator`, `tooltip`
  - Radix UI 기반 접근성 완비 컴포넌트
  - `components/ui/` 에 위치

### 상태 관리

- **TanStack Query 5.90.16 (React Query)** - 주요 상태 관리
  - 서버 상태 관리 (게시글, 북마크, 사용자 정보)
  - 자동 캐싱, 리페칭, 낙관적 업데이트
  - Query Key 중앙 관리 (`lib/query-keys.ts`)
- **Jotai 2.16.1** - 최소 사용
  - UI 상태만 (모바일 메뉴, 토스트 알림, 사이드바)
  - 가벼운 Atom 기반 상태 관리

---

## 🖥️ Backend & Infrastructure

### 데이터베이스

- **Supabase (PostgreSQL)**
  - 관계형 데이터베이스
  - Row Level Security (RLS)
  - 실시간 구독 (Real-time)
  - 자동 백업

### 인증

- **Supabase Auth** (GitHub OAuth)
  - `@supabase/ssr 0.8.0` 패키지 사용
  - 쿠키 기반 인증
  - 서버/클라이언트 분리 클라이언트

### 자동화

- **Vercel Cron Jobs**
  - 매일 00:00 KST 실행
  - 새 블로그 게시글 자동 수집
  - `CRON_SECRET` 인증

### AI/ML (선택적 사용)

- **OpenAI 6.15.0**
  - 모델: `gpt-4o-mini`
  - 용도: 키워드 기반 태그 선택 (현재 비활성화)
  - 비용 절감을 위해 태그 테이블 직접 매칭 방식 사용

### 호스팅

- **Cloudflare Workers** (OpenNext Cloudflare 어댑터, 무료 플랜) — Vercel Hobby 한도 초과로 이전 중
  - ISR 캐시: R2(본문) + D1(재검증 기록) + Durable Object(재검증 대기열)
  - 무료 한도: Worker 3MB(gzip), 요청당 CPU 10ms, 하루 10만 요청
  - 상세: [Cloudflare 배포 가이드](./cloudflare-deploy.md)
- **Vercel** (기존 호스팅, 이전 완료 전까지 유지)

### 모니터링

- **Google Analytics (GA4)**: 페이지 뷰, 이벤트 추적
- **Vercel Analytics**: 트래픽 분석, Core Web Vitals

---

## 📦 주요 라이브러리

### 데이터 처리

- **rss-parser 3.13.0**: RSS 피드 파싱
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

- **Google Analytics (GA4)**: 페이지 뷰, 이벤트 추적
- **Vercel Analytics**: 트래픽 분석, Core Web Vitals

---

## 🗂️ 데이터베이스 기술

### Supabase 특징

- **PostgreSQL 15**: 강력한 관계형 DB
- **Row Level Security (RLS)**: 사용자별 권한 관리
- **Realtime Subscriptions**: 실시간 변경 감지
- **Storage**: 로고 이미지 저장 (WebP 포맷)
- **Edge Functions**: Serverless 함수 (미사용)

### 인덱싱 전략

- `companies`: `is_active`, `is_featured` 인덱스
- `posts`: `company_id`, `published_at` (내림차순), `tags` (GIN), `title` (Full-text)
- `bookmarks`: `user_id`, `post_id` 복합 인덱스

---

## 🛠️ 개발 도구

### 린팅 & 포맷팅

- **Prettier**: 코드 포맷팅 (`.prettierrc`)
  - `singleQuote: true`
  - `tabWidth: 2`
  - `printWidth: 120`
- **ESLint**: Next.js 기본 설정

### 테스트 (계획)

- **Vitest**: 단위 테스트
- **Playwright**: E2E 테스트

### 타입 생성

- **Supabase CLI**: 자동 타입 생성 (`supabase/types.supabase.ts`)

---

## 🌐 배포 환경

### Production

- **Domain**: https://devblog.kr
- **Hosting**: Cloudflare Workers (OpenNext) — Vercel에서 이전 중
- **Environment**: Production
- **Branch**: `main`

### Development

- **Local**: `http://localhost:3000`
- **Branch**: `refactor/fsd-structure`

---

## 📊 의존성 버전 관리

### 주요 패키지 고정

```json
{
  "next": "16.1.6",
  "react": "^18",
  "@tanstack/react-query": "5.90.16",
  "jotai": "2.16.1",
  "@supabase/ssr": "0.8.0",
  "tailwindcss": "3.4.0"
}
```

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
- **CRON_SECRET**: Cron Job 인증

### 환경 변수

- **`.env.local`**: 개발 환경 (Git 제외)
- **Vercel Secrets**: 프로덕션 환경 변수

---

## 🚀 성능 최적화

### 이미지 최적화

- **WebP 포맷**: 모든 로고 이미지 (32개)
- **Next.js Image**: 자동 최적화

### 코드 분할

- **Dynamic Import**: 필요시 로드
- **React.lazy**: 컴포넌트 lazy loading

### 캐싱 전략

- **TanStack Query**: 서버 상태 캐싱
- **Vercel Edge Cache**: CDN 캐싱

---

## 📖 관련 문서

- [프로젝트 개요](./project-overview.md)
- [환경 변수 가이드](./environment-setup.md)
- [폴더 구조](./folder-structure.md)
