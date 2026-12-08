# 코딩 컨벤션 (Coding Conventions)

devBlog.kr 프로젝트의 코딩 스타일 및 규칙을 설명합니다.

---

## 📝 TypeScript 규칙

### Strict Mode

- **활성화 필수**: `tsconfig.json`의 `strict: true`
- **엄격한 타입 체크**: `any` 사용 최소화

### 네이밍 컨벤션

| 대상               | 규칙             | 예시                                              |
| ------------------ | ---------------- | ------------------------------------------------- |
| 컴포넌트 (이름)    | PascalCase       | `PostCard`                                        |
| 함수/변수          | camelCase        | `fetchPosts`, `userId`                            |
| 상수               | UPPER_SNAKE_CASE | `API_BASE_URL`, `MAX_PAGE_SIZE`                   |
| 타입/인터페이스    | PascalCase       | `Post`, `UserProfile`                             |
| 파일명 (전부)      | kebab-case       | `post-card.tsx`, `use-posts.ts`, `format-date.ts` |
| Server Action 파일 | `*.action.ts`    | `create-bookmark.action.ts`                       |
| Atom 파일          | `*.atom.ts`      | `toast.atom.ts`                                   |

**인터페이스 접두사:**

- ❌ `IPost`, `IUser` (불필요한 'I' 접두사)
- ✅ `Post`, `User`

---

## 📂 파일 구조 및 Export 방식

### 위치별 Export 규칙

#### 1. `app/` 경로 (페이지, 레이아웃, API 라우트)

- **export default function** 사용
- Next.js 규칙을 따름

```typescript
// app/(pages)/posts/page.tsx
export default function PostsPage() {
  return <div>...</div>;
}

// app/api/posts/route.ts
export async function GET(request: Request) {
  // ...
}
```

#### 2. `components/`, `features/`, `utils/` 등 (공유 코드)

- **function 키워드** 사용
- **Named export** 사용

```typescript
// features/posts/ui/post-card.tsx
interface PostCardProps {
  post: Post;
}

export function PostCard({ post }: PostCardProps) {
  return <div>...</div>;
}
```

#### 3. 각 폴더의 `index.ts` (배럴 export)

- **`export * from "./파일명"`** 형식
- 필요한 경우만 export (선택적)

```typescript
// features/posts/ui/index.ts
export * from './post-card';
export * from './post-list';
export * from './posts-container';
```

**효과:**

```typescript
// ❌ 복잡한 경로
import { PostCard } from '@/features/posts/ui/post-card';
import { Pagination } from '@/components/pagination/pagination-container';

// ✅ 간결한 경로
import { PostCard } from '@/features/posts';
import { Pagination } from '@/components/pagination';
```

예외: 서버 전용이거나 번들 크기 때문에 배럴에서 뺀 파일은 직접 경로로 가져옵니다 (`@/utils/secure-compare`, `@/features/posts/services/rss-parser`, `@/supabase/server.supabase` 등).

---

## ⚛️ React 컴포넌트

### 기본 규칙

- **Functional Components만 사용** (Class Component 금지)
- **Props는 interface로 정의**
- **Default Props는 구조 분해 할당에서 처리**

### 컴포넌트 구조

```typescript
// ✅ 좋은 예
interface PostCardProps {
  post: Post;
  onBookmark?: (postId: string) => void;
}

export function PostCard({ post, onBookmark }: PostCardProps) {
  // 1. Hooks (상단)
  const [isHovered, setIsHovered] = useState(false);

  // 2. 콜백 함수 (중간)
  const handleClick = () => {
    onBookmark?.(post.id);
  };

  // 3. JSX 반환 (하단)
  return (
    <div onMouseEnter={() => setIsHovered(true)}>
      {post.title}
    </div>
  );
}
```

### page.tsx 규칙

**중요:** page.tsx는 **항상 서버 컴포넌트**

- ❌ **`'use client'` 디렉티브 금지**
- ✅ **클라이언트 로직은 `features/{기능}/ui/`로 분리**

```typescript
// ✅ app/(pages)/posts/page.tsx (서버 컴포넌트)
import { PostsContainer } from '@/features/posts';

export const metadata = {
  title: '포스트',
  description: '모든 개발 블로그 포스트',
};

export default function PostsPage() {
  return <PostsContainer />;
}
```

```typescript
// ❌ 잘못된 예 (page.tsx에 'use client')
'use client';  // 금지!
import { useState } from 'react';

export default function RequestPage() {
  const [formData, setFormData] = useState(...);
  return ...;
}
```

---

## 🎣 Hooks 사용 규칙

### 콜백 함수: 화살표 함수 사용

```typescript
// ✅ 좋은 예
const mutation = useMutation({
  mutationFn: async (postId: string) => {
    // 쓰기 작업은 Server Action 호출
    return await createBookmarkAction(postId);
  },
  onSuccess: (result) => {
    queryClient.invalidateQueries({ queryKey: queryKeys.bookmarks.all });
  },
  onError: (error) => {
    console.error(error);
  },
});

// ❌ 나쁜 예: function 키워드
const mutation = useMutation({
  mutationFn: function (data) { ... },
});
```

### Custom Hooks

- **use 접두사 필수**
- **하나의 책임만** (단일 책임 원칙)

```typescript
// ✅ hooks/use-is-mobile.ts (예시를 줄인 형태)
export function useIsMobile() {
  // ... 화면 너비가 md(768px) 미만인지 반환
}
```

---

## 🗂️ 상태 관리

### TanStack Query vs Jotai

| 용도        | 도구           | 예시                                            |
| ----------- | -------------- | ----------------------------------------------- |
| 서버 데이터 | TanStack Query | 게시글, 북마크, 사용자 정보                     |
| UI 상태     | Jotai          | 모바일 메뉴 열림/닫힘, 토스트 알림, 로그인 모달 |

### TanStack Query 패턴

```typescript
// lib/query-keys.ts (중앙 관리, 일부)
export const queryKeys = {
  posts: {
    all: ['posts'] as const,
    list: (params: {
      page: number;
      search?: string;
      tags?: string[];
      blogs?: string[];
      companyId?: string;
      sort?: string;
    }) => ['posts', params.page, params.search || '' /* tags, blogs, companyId, sort */] as const,
  },
  bookmarks: {
    all: ['bookmarks'] as const,
    list: () => ['bookmarks'] as const,
  },
  // blogs, tags, recentViews, announcements, notifications, auth ...
} as const;

// features/posts/hooks/use-posts.ts (줄인 형태)
export function usePosts(filters: PostsFilters) {
  return useQuery({
    queryKey: queryKeys.posts.list(filters),
    queryFn: () => fetchPostsFromApi(filters),
  });
}
```

### Jotai 패턴

```typescript
// atoms/mobile-menu.atom.ts
import { atom } from 'jotai';

export const mobileMenuOpenAtom = atom(false);

// 사용
import { useAtom } from 'jotai';
import { mobileMenuOpenAtom } from '@/atoms';

export function MobileHamburger() {
  const [isOpen, setIsOpen] = useAtom(mobileMenuOpenAtom);

  return (
    <button onClick={() => setIsOpen(!isOpen)}>
      {isOpen ? '닫기' : '메뉴'}
    </button>
  );
}
```

---

## 🎨 스타일링

### Tailwind CSS 규칙

#### 기본 원칙

- **유틸리티 클래스 우선**: 인라인 className 사용
- **커스텀 CSS는 최소화**: globals.css만 사용
- **cn 유틸 사용**: 조건부 클래스와 className 병합
- **하드코딩 색상 금지**: `text-blue-600`, `bg-gray-900` 등 대신 CSS 변수 클래스 사용

#### 색상 규칙 (CSS 변수 팔레트)

```typescript
// ❌ 하드코딩 색상 (blue tint, 다크모드 불일치)
<div className="bg-blue-600 text-white dark:bg-gray-900" />

// ✅ CSS 변수 기반 (다크/라이트 자동 전환)
<div className="bg-foreground text-background" />
<div className="bg-muted text-muted-foreground" />
<div className="border-border bg-card" />
```

| 의미          | 클래스                                   |
| ------------- | ---------------------------------------- |
| 강조 버튼     | `bg-foreground text-background`          |
| 보조 버튼     | `bg-muted text-foreground`               |
| 카드 배경     | `bg-card` / `glass-card`                 |
| 비활성 텍스트 | `text-muted-foreground`                  |
| 구분선        | `border-border`                          |
| 파괴적 액션   | `text-destructive` / `bg-destructive/10` |

#### 포커스 인디케이터

```typescript
// ❌ focus: (마우스 클릭에도 링 표시)
<button className="focus:outline-none focus:ring-2 focus:ring-blue-500" />

// ✅ focus-visible: (키보드 탐색에만 링 표시)
<button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/30" />
```

#### 애니메이션

```typescript
// ❌ transition-all (성능 저하)
<div className="transition-all duration-200" />

// ✅ 특정 속성만 (GPU composite 속성)
<div className="transition-[transform,opacity] duration-200" />
<div className="transition-colors duration-200" />
```

#### cn 유틸리티 (tailwind-merge + clsx)

`utils/cn.ts`는 **tailwind-merge**와 **clsx**를 결합하여 Tailwind 클래스 충돌을 방지합니다.

```typescript
// utils/cn.ts
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**tailwind-merge의 역할:**

- Tailwind 클래스 충돌 해결 (예: `px-4 px-6` → `px-6`만 적용)
- 중복 클래스 제거

**사용 예시:**

```typescript
// ✅ 좋은 예: cn으로 조건부 클래스 적용
<div className={cn(
  'flex items-center gap-2',           // 기본 클래스
  isActive && 'bg-foreground text-background', // 조건부 클래스
  className                             // props로 받은 className 병합
)} />

// ❌ 나쁜 예: 문자열 연결 (충돌 해결 안 됨)
<div className={`flex items-center ${isActive ? 'bg-foreground' : ''} ${className}`} />
```

**tailwind-merge가 해결하는 문제:**

```typescript
// tailwind-merge 없이
cn('px-4', 'px-6'); // 결과: "px-4 px-6" (둘 다 적용되어 충돌)

// tailwind-merge 사용
cn('px-4', 'px-6'); // 결과: "px-6" (나중 값이 우선)
```

#### Prettier의 Tailwind 클래스 자동 정렬

**prettier-plugin-tailwindcss**가 설치되어 있어 저장 시 자동으로 Tailwind 클래스를 정렬합니다.

**정렬 순서 (Tailwind 공식 권장):**

1. Layout (`container`, `flex`, `block`)
2. Position & Size (`mx-auto`, `h-16`, `w-full`)
3. Flexbox/Grid (`items-center`, `justify-between`)
4. Spacing (`px-4`, `py-2`, `gap-2`)
5. Typography (`text-xl`, `font-bold`)
6. Colors (`bg-white`, `text-gray-900`)
7. Effects (`backdrop-blur`, `shadow-md`)
8. Variants (`hover:*`, `dark:*`)

**예시:**

```typescript
// 자동 정렬 전
<div className="text-xl px-4 flex bg-white items-center dark:bg-gray-900" />

// 자동 정렬 후
<div className="flex items-center bg-white px-4 text-xl dark:bg-gray-900" />
```

**설정 파일:**

```json
// .prettierrc (일부)
{
  "plugins": ["@trivago/prettier-plugin-sort-imports", "prettier-plugin-tailwindcss"]
}
```

`@trivago/prettier-plugin-sort-imports`가 import 순서도 자동으로 맞춥니다 (아래 「Import 순서」).

### 반응형 디자인

```typescript
// 모바일 우선
<div className="flex flex-col md:flex-row md:gap-4">
  {/* 모바일: 세로, 데스크탑: 가로 */}
</div>
```

---

## 🔗 Import 경로

### @ Alias 사용 필수

```typescript
// ❌ 상대 경로 (복잡함)
import { PostCard } from '../../../features/posts/ui/post-card';
import { formatDate } from '../../../../utils/format-date';

// ✅ @ Alias (간결함)
import { PostCard } from '@/features/posts';
import { formatDate } from '@/utils';
```

### Import 순서

`.prettierrc`의 `importOrder`로 저장·커밋 시 자동 정렬됩니다 (그룹 사이 빈 줄 없음).

1. `react`, `react-dom`
2. `next`
3. 외부 라이브러리
4. `@/app` → `@/features` → `@/components` → `@/atoms` → `@/hooks` → `@/lib` → `@/supabase` → `@/utils`
5. 상대 경로 (`./`, `../`)

```typescript
// ✅ 좋은 예
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { cn } from '@/utils';
import { useQuery } from '@tanstack/react-query';
import { PostCard } from '@/features/posts';
import { Pagination } from '@/components/pagination';
import { queryKeys } from '@/lib/query-keys';
```

---

## 📁 폴더 구조 규칙 (FSD)

### features/ 폴더 구조

```
features/{기능명}/
├── actions/          # Server Action (쓰기 작업, 폼 제출 등)
│   ├── submit-feature.action.ts
│   └── index.ts
├── services/         # 데이터 조회, 비즈니스 로직
│   ├── fetch-feature.ts
│   └── index.ts
├── hooks/            # React 훅 (TanStack Query)
│   ├── use-feature.ts
│   └── index.ts
├── ui/               # 클라이언트 컴포넌트
│   ├── feature-container.tsx
│   └── index.ts
├── types/            # 타입 정의 (선택)
└── index.ts          # 배럴 export
```

### components/ vs features/

| 폴더          | 역할             | 로직 포함                 | 예시                          |
| ------------- | ---------------- | ------------------------- | ----------------------------- |
| `components/` | 순수 UI (재사용) | ❌ 없음 (props만)         | layout, pagination, ui/button |
| `features/`   | 기능별 로직      | ✅ 있음 (hooks, services) | posts, bookmarks, auth        |

---

## 🛡️ 타입 안전성

### Props 타입 정의

```typescript
// ✅ 좋은 예: interface 사용
interface PostCardProps {
  post: Post;
  onBookmark?: (postId: string) => void;
  className?: string;
}

// ❌ 나쁜 예: any 사용
function PostCard(props: any) { ... }
```

### API 응답 타입

DB 테이블 타입은 `supabase/types.supabase.ts`에 모여 있습니다 (손으로 관리). 응답 타입은 서비스 파일에서 정의합니다.

```typescript
// supabase/types.supabase.ts (일부)
export interface Post {
  id: string;
  company_id: string;
  title: string;
  url: string;
  summary?: string;
  tags: string[];
  published_at: string;
  view_count: number;
  bookmark_count: number;
  // ...
}

export interface PostWithCompany extends Post {
  company: Company;
}

// features/posts/services/fetch-posts.ts (일부)
export interface GetPostsResponse {
  posts: PostWithCompany[];
  total: number;
  page: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
```

---

## 🧪 주석 및 문서화

### 주석 규칙

- **복잡한 로직에만 주석** (간단한 코드는 불필요)
- **"무엇을"이 아닌 "왜"를 설명**

```typescript
// ❌ 불필요한 주석
// 사용자 ID를 가져옴
const userId = user.id;

// ✅ 필요한 주석
// 트래킹 파라미터·끝 슬래시만 다른 같은 글이 두 번 저장되지 않도록 정규화 URL로 중복 체크
const canonicalUrls = uniquePosts.map((post) => normalizeUrl(post.url));
```

### JSDoc (선택)

```typescript
/**
 * 게시글 목록을 조회합니다.
 * @param filters - 필터 조건 (태그, 회사, 검색어)
 * @returns 게시글 목록, 총 개수, 총 페이지 수
 */
export async function fetchPosts(filters: PostFilters): Promise<PostsResponse> {
  // ...
}
```

---

## 🔄 Commit Message

### 형식

```
<type>: <subject>

<body> (선택)
```

### Type 목록

| Type       | 설명        | 예시                                            |
| ---------- | ----------- | ----------------------------------------------- |
| `feat`     | 새 기능     | `feat: Push 알림 기능 추가`                     |
| `fix`      | 버그 수정   | `fix: 북마크 중복 저장 버그 수정`               |
| `refactor` | 리팩토링    | `refactor: features 폴더를 FSD 패턴으로 재구성` |
| `style`    | 스타일 변경 | `style: Prettier 적용`                          |
| `docs`     | 문서 수정   | `docs: README.md 업데이트`                      |
| `test`     | 테스트 추가 | `test: usePosts 훅 단위 테스트 추가`            |
| `chore`    | 기타 변경   | `chore: 의존성 업데이트`                        |

### 예시

```bash
feat: Push 알림 기능 추가

- push_subscriptions 테이블 마이그레이션
- saveSubscriptionAction 추가
- notification-settings 컴포넌트 추가
```

---

## 🔒 보안 규칙

### 환경 변수

```typescript
// ✅ 클라이언트 노출 가능
NEXT_PUBLIC_SUPABASE_URL;
NEXT_PUBLIC_SITE_URL;

// ❌ 서버에서만 사용 (절대 클라이언트 노출 금지)
SUPABASE_SERVICE_ROLE_KEY;
CRON_SECRET;
REVALIDATE_SECRET;
OPENAI_API_KEY;
VAPID_PRIVATE_KEY;
```

### XSS 방지

```typescript
// ❌ 위험: dangerouslySetInnerHTML
<div dangerouslySetInnerHTML={{ __html: userInput }} />

// ✅ 안전: React 자동 이스케이프
<div>{userInput}</div>
```

---

## 📊 성능 최적화

### 동적 Import

```typescript
// ✅ 큰 컴포넌트는 동적 import
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('@/features/some/ui/heavy-component'), {
  ssr: false,
  loading: () => <div>로딩 중...</div>
});
```

### Memo 사용 (필요시만)

```typescript
import { memo } from 'react';

export const PostCard = memo(function PostCard({ post }: PostCardProps) {
  return <div>...</div>;
});
```

---

## 📚 관련 문서

- [Agent 가이드라인](./agent-guidelines.md) - AI Agent를 위한 규칙
- [폴더 구조](./folder-structure.md) - FSD 패턴 상세 설명
- [프로젝트 개요](./project-overview.md) - 프로젝트 맥락
