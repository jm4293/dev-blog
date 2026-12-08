# API 명세

> **📡 devBlog.kr REST API 엔드포인트**
> 이 문서는 `app/api/*/route.ts`에 있는 API 엔드포인트의 요청/응답 명세를 설명합니다.
> 북마크 추가·삭제, 알림 구독 저장 같은 쓰기 작업은 API Route가 아니라 Server Action으로 처리합니다 ([아래 목록](#server-actions-api-route-대신-쓰는-쓰기-작업)).

---

## 📋 목차

1. [엔드포인트 한눈에 보기](#엔드포인트-한눈에-보기)
2. [인증](#인증)
3. [Rate Limiting](#rate-limiting)
4. [게시글 API](#게시글-api)
5. [기업/블로그 API](#기업블로그-api)
6. [태그 API](#태그-api)
7. [북마크 API](#북마크-api)
8. [최근 본 글 API](#최근-본-글-api)
9. [알림 API](#알림-api)
10. [ISR 캐시 갱신 API](#isr-캐시-갱신-api)
11. [피드 우회 API](#피드-우회-api)
12. [상태 확인 API](#상태-확인-api)
13. [Server Actions](#server-actions-api-route-대신-쓰는-쓰기-작업)
14. [RSS 피드 라우트](#rss-피드-라우트)
15. [에러 응답](#에러-응답)

---

## 엔드포인트 한눈에 보기

| 메서드 | 경로                             | 인증                            | Rate Limit    |
| ------ | -------------------------------- | ------------------------------- | ------------- |
| GET    | `/api/posts`                     | ❌                              | PUBLIC        |
| GET    | `/api/companies`                 | ❌                              | PUBLIC        |
| GET    | `/api/tags`                      | ❌                              | PUBLIC        |
| GET    | `/api/health`                    | ❌                              | PUBLIC        |
| GET    | `/api/bookmarks`                 | ✅ 로그인                       | AUTHENTICATED |
| GET    | `/api/recent-views`              | 선택 (비로그인은 빈 배열)       | AUTHENTICATED |
| GET    | `/api/notifications/preferences` | ✅ 로그인                       | AUTHENTICATED |
| POST   | `/api/notifications/send`        | ✅ `CRON_SECRET` (Bearer)       | -             |
| POST   | `/api/revalidate`                | ✅ `REVALIDATE_SECRET` (Bearer) | -             |
| GET    | `/api/feed-proxy`                | ✅ `REVALIDATE_SECRET` (Bearer) | -             |

---

## 인증

### 방식

- **Provider**: Supabase Auth (GitHub OAuth)
- **토큰**: 쿠키 기반 (`@supabase/ssr`)
- **헤더**: 자동으로 쿠키에서 읽음
- **내부 API**: `Authorization: Bearer <시크릿>` 헤더. 시크릿은 상수 시간 비교(`utils/secure-compare.ts`)로 확인합니다. URL 쿼리로는 받지 않습니다.

---

## Rate Limiting

### 제한 정책 (`utils/rate-limit.ts`)

| 설정            | 제한       | 기간  | 쓰는 곳                         |
| --------------- | ---------- | ----- | ------------------------------- |
| `PUBLIC`        | 100 요청   | 1시간 | 공개 API                        |
| `AUTHENTICATED` | 1,000 요청 | 1시간 | 로그인 API                      |
| `LOGIN`         | 5 요청     | 15분  | 정의만 있음 (지금 쓰는 곳 없음) |
| `REQUEST_FORM`  | 5 요청     | 1시간 | 정의만 있음 (지금 쓰는 곳 없음) |

- IP별·설정별로 메모리에서 셉니다. Worker 인스턴스마다 따로 세므로 정확한 전역 한도는 아닙니다.
- `X-RateLimit-*` 헤더는 보내지 않습니다.

### 초과 시 응답 (429)

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 3600
```

```json
{
  "error": "Too many requests. Rate limit: 100 requests per hour"
}
```

---

## 게시글 API

### GET `/api/posts`

게시글 목록 조회 (페이지네이션, 검색, 필터링). `/posts` 페이지의 기본 목록은 정적 생성되고, 필터를 바꾸면 클라이언트(TanStack Query)가 이 API를 부릅니다.

#### 쿼리 파라미터 (`utils/parse-search-params.ts`)

| 파라미터 | 타입   | 필수 | 설명                                          | 기본값   |
| -------- | ------ | ---- | --------------------------------------------- | -------- |
| `page`   | number | ❌   | 페이지 번호 (1~10,000, 잘못된 값은 1)         | `1`      |
| `search` | string | ❌   | 검색어 (제목·요약 `ilike`, 최대 100자)        | -        |
| `tags`   | string | ❌   | 태그 필터 (쉼표 구분, 하나라도 포함하면 표시) | -        |
| `blogs`  | string | ❌   | 회사 필터 (쉼표 구분, `companies.name` 기준)  | -        |
| `sort`   | string | ❌   | 정렬 (`newest`, `oldest`, `popular`)          | `newest` |

- 한 페이지 18개 (`PAGINATION.ITEMS_PER_PAGE`)
- `popular`: 북마크 수 → 조회수 → 최신 순

#### 요청 예시

```http
GET /api/posts?page=2&search=react&tags=Frontend,Backend&blogs=토스,카카오&sort=newest
```

#### 응답 (200 OK)

`Cache-Control: public, s-maxage=300, stale-while-revalidate=1800`

```json
{
  "posts": [
    {
      "id": "uuid",
      "company_id": "uuid",
      "title": "게시글 제목",
      "url": "https://example.com/post",
      "summary": "게시글 요약...",
      "author": "작성자",
      "tags": ["Frontend", "React"],
      "published_at": "2026-01-01T00:00:00Z",
      "scraped_at": "2026-01-01T00:00:00Z",
      "view_count": 12,
      "bookmark_count": 3,
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z",
      "company": {
        "id": "uuid",
        "name": "토스",
        "name_en": "Toss",
        "logo_url": "/company_logos/toss.webp"
      }
    }
  ],
  "total": 150,
  "page": 2,
  "totalPages": 9,
  "hasNextPage": true,
  "hasPrevPage": true
}
```

#### 에러 응답 (500)

```json
{
  "error": "Internal server error",
  "details": "Failed to fetch posts"
}
```

---

## 기업/블로그 API

### GET `/api/companies`

기업 블로그 목록 조회 (이름순)

#### 쿼리 파라미터

| 파라미터   | 타입    | 필수 | 설명                          |
| ---------- | ------- | ---- | ----------------------------- |
| `featured` | boolean | ❌   | `true`면 인기 블로그(활성)만  |
| `all`      | boolean | ❌   | `true`면 비활성 블로그도 포함 |

둘 다 없으면 활성(`is_active = true`) 블로그만 돌려줍니다.

#### 응답 (200 OK)

`Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`

```json
{
  "companies": [
    {
      "id": "uuid",
      "name": "토스",
      "name_en": "Toss",
      "logo_url": "/company_logos/toss.webp"
    }
  ],
  "total": 142
}
```

---

## 태그 API

### GET `/api/tags`

태그 목록 조회

#### 쿼리 파라미터

| 파라미터   | 타입    | 필수 | 설명                                                                     | 기본값  |
| ---------- | ------- | ---- | ------------------------------------------------------------------------ | ------- |
| `featured` | boolean | ❌   | `true`면 인기 태그만                                                     | -       |
| `category` | string  | ❌   | 특정 카테고리의 태그만                                                   | -       |
| `sort`     | string  | ❌   | `name`(이름순), `featured`(인기 우선 → 사용 수), 그 외는 사용 수 많은 순 | `usage` |

#### 응답 (200 OK)

`Cache-Control: public, s-maxage=3600, stale-while-revalidate=86400`

```json
{
  "tags": [
    {
      "id": "uuid",
      "name": "Frontend",
      "category": "Frontend",
      "usage_count": 250,
      "is_featured": true,
      "created_at": "2026-01-01T00:00:00Z",
      "updated_at": "2026-01-01T00:00:00Z"
    }
  ],
  "total": 20
}
```

---

## 북마크 API

### GET `/api/bookmarks`

현재 사용자의 북마크 목록 조회 (최신순)

#### 인증

✅ 필수 (비로그인은 401)

#### 응답 (200 OK)

```json
{
  "bookmarks": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "post_id": "uuid",
      "created_at": "2026-01-01T00:00:00Z",
      "post": {
        "id": "uuid",
        "company_id": "uuid",
        "title": "게시글 제목",
        "url": "https://example.com/post",
        "summary": "게시글 요약...",
        "author": "작성자",
        "tags": ["Frontend"],
        "published_at": "2026-01-01T00:00:00Z",
        "scraped_at": "2026-01-01T00:00:00Z",
        "created_at": "2026-01-01T00:00:00Z",
        "updated_at": "2026-01-01T00:00:00Z",
        "company": { "id": "uuid", "name": "토스", "name_en": "Toss", "logo_url": "/company_logos/toss.webp" }
      }
    }
  ]
}
```

> 북마크 추가·삭제는 API가 아니라 Server Action입니다: `createBookmarkAction(postId)`, `deleteBookmarkAction(postId)` (`features/bookmarks/actions/`).

---

## 최근 본 글 API

### GET `/api/recent-views`

로그인 사용자의 최근 본 글 목록 조회 (`recent_views` 테이블, 최신순 최대 50개)

#### 인증

선택 — 비로그인이면 200으로 빈 배열을 돌려줍니다. 비로그인 사용자의 기록은 브라우저 localStorage(최대 20개)에 있습니다.

#### 응답 (200 OK)

```json
{
  "recentViews": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "post_id": "uuid",
      "viewed_at": "2026-01-01T00:00:00Z",
      "post": {
        "id": "uuid",
        "title": "게시글 제목",
        "url": "https://example.com/post",
        "company": { "id": "uuid", "name": "토스", "name_en": "Toss", "logo_url": "/company_logos/toss.webp" }
      }
    }
  ]
}
```

> 기록 추가·삭제·동기화는 Server Action입니다 (`features/recent-views/actions/`).

---

## 알림 API

### GET `/api/notifications/preferences`

알림 설정과 등록된 기기 목록 조회

#### 인증

✅ 필수 (비로그인은 401)

#### 응답 (200 OK)

```json
{
  "preferences": {
    "new_post_enabled": true,
    "subscribed_tags": ["React"],
    "subscribed_company_ids": []
  },
  "subscriptions": [
    {
      "id": "uuid",
      "endpoint": "https://fcm.googleapis.com/fcm/send/...",
      "device_os": "windows",
      "browser": "chrome",
      "enabled": true,
      "created_at": "2026-01-01T00:00:00Z"
    }
  ]
}
```

- 설정이 없으면 `new_post_enabled`는 `false`, 관심 태그·회사는 빈 배열(= 전체)입니다.
- 구독 저장·해제·기기별 on/off·설정 변경은 Server Action입니다 (`features/notifications/actions/`).

---

### POST `/api/notifications/send`

Push 알림 발송 (내부용 — 수집 스크립트 `scripts/fetch-posts.ts`가 호출)

#### 인증

```
Authorization: Bearer {CRON_SECRET}
```

#### 요청 바디

```json
{
  "postsCreated": 15,
  "posts": [{ "tags": ["React"], "company_id": "uuid", "url": "https://...", "title": "..." }]
}
```

- `posts`: 새로 저장된 글의 태그·회사 (관심사 필터링용). 없으면 알림을 켠 모든 사용자에게 보냅니다.
- 사용자의 관심 태그·회사와 하나라도 맞는 글이 있을 때만 보냅니다 (관심사 미설정 = 전체).

#### 응답 (200 OK)

```json
{
  "success": true,
  "sent": 45,
  "total": 47,
  "expired": 2,
  "failed": { "rateLimited": 0, "serverError": 0, "other": 0 }
}
```

- 보낼 대상이 없으면 `{ "success": true, "message": "No posts to notify", "sent": 0 }` 같은 형태로 응답합니다.
- 만료된 구독은 자동으로 지웁니다.
- 만료 외 사유로 한 건도 못 보내면 같은 형식으로 500을 돌려줍니다.

#### 에러 응답 (401)

```json
{
  "error": "Unauthorized"
}
```

---

## ISR 캐시 갱신 API

### POST `/api/revalidate`

ISR 캐시 즉시 갱신 (내부용 — 수집 직후 수집 스크립트가 호출)

#### 인증

```
Authorization: Bearer {REVALIDATE_SECRET}
```

#### 쿼리 파라미터

| 파라미터 | 타입   | 필수 | 설명                                                           |
| -------- | ------ | ---- | -------------------------------------------------------------- |
| `paths`  | string | ✅   | 갱신할 경로 (쉼표 구분, 최대 100개). 예전 `path`(한 개)도 받음 |

허용 경로만 받습니다: `/posts`, `/tags`, `/companies`, `/digest`, `/sitemap.xml`, `/tags/{slug}`, `/companies/{slug}`, `/digest/{week}`.
`/tags/...`나 `/companies/...`가 하나라도 있으면 페이지 번호 라우트(`/tags/[slug]/page/[page]` 등)도 함께 갱신합니다.

#### 요청 예시

```http
POST /api/revalidate?paths=/posts,/tags,/companies/toss
Authorization: Bearer xxx
```

#### 응답 (200 OK)

```json
{
  "revalidated": true,
  "paths": ["/posts", "/tags", "/companies/toss"],
  "pagedRoutes": ["/(pages)/companies/[slug]/page/[page]"],
  "timestamp": "2026-01-01T00:00:00Z"
}
```

#### 에러 응답

- 401 `{ "message": "Invalid secret" }`
- 400 `{ "message": "Missing paths parameter" }` 또는 `{ "message": "Invalid paths", "invalid": [...] }`

---

## 피드 우회 API

### GET `/api/feed-proxy`

해외 IP를 막는 블로그의 RSS를 한국에서 대신 받아 그대로 돌려줍니다 (내부용 — 수집 스크립트가 403을 받으면 호출).

#### 인증

```
Authorization: Bearer {REVALIDATE_SECRET}
```

#### 쿼리 파라미터

| 파라미터 | 타입   | 필수 | 설명                                                                     |
| -------- | ------ | ---- | ------------------------------------------------------------------------ |
| `url`    | string | ✅   | 피드 주소. `features/posts/services/feed-proxy-hosts.ts`의 허용 호스트만 |

- 운영에서는 서비스 바인딩 `FEED_PROXY`(Worker `dev-blog-fetch-cron`, 한국 근처에서 실행)가 실제 요청을 보냅니다. 바인딩이 없는 로컬에서는 직접 요청합니다.
- 응답: 원본 피드 본문과 원본 상태 코드 (`Cache-Control: no-store`)
- 에러: 401(시크릿 틀림), 400(허용되지 않은 URL), 502(원본 요청 실패·5MB 초과·허용 밖 리다이렉트)

---

## 상태 확인 API

### GET `/api/health`

DB 연결과 마지막 수집 시각 확인 (업타임 모니터용. 수집 워크플로의 「최근 수집 여부 확인」 단계도 이 값을 봅니다)

#### 응답

```json
{
  "status": "ok",
  "lastScrapedAt": "2026-12-08T00:17:30Z",
  "timestamp": "2026-12-08T01:00:00Z"
}
```

- 마지막 수집이 24시간보다 오래되면 `status: "degraded"`, 503
- DB 오류면 `status: "error"`, 503

---

## Server Actions (API Route 대신 쓰는 쓰기 작업)

| 기능               | 함수                                                                                                                   | 위치                              |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| 북마크 추가/삭제   | `createBookmarkAction`, `deleteBookmarkAction`                                                                         | `features/bookmarks/actions/`     |
| 최근 본 글         | `createRecentViewAction`, `deleteRecentViewAction`, `clearAllRecentViews`, `syncRecentViewsAction`                     | `features/recent-views/actions/`  |
| 알림 구독·설정     | `saveSubscriptionAction`, `updateSubscriptionEnabledAction`, `removeSubscriptionByOSAction`, `updatePreferencesAction` | `features/notifications/actions/` |
| 로그아웃·회원 탈퇴 | `logoutAction`, `withdrawAction`                                                                                       | `features/auth/actions/`          |
| 블로그 요청        | `submitRequestAction`                                                                                                  | `features/request/actions/`       |

조회수 증가는 브라우저에서 Supabase RPC `increment_post_view`를 직접 부릅니다 (`hooks/use-post-card-interactions.ts`).

---

## RSS 피드 라우트

| 경로                         | 설명                 |
| ---------------------------- | -------------------- |
| `/feed.xml`                  | 전체 최신 글 (100개) |
| `/tags/{slug}/feed.xml`      | 태그별 피드          |
| `/companies/{slug}/feed.xml` | 회사별 피드          |

---

## 에러 응답

### 공통 형식

대부분의 API는 아래 형식을 씁니다. 내부 API(`/api/revalidate`, `/api/feed-proxy`)는 `{ "message": "..." }` 형식입니다.

```json
{
  "error": "Error type",
  "details": "Detailed error message"
}
```

### HTTP 상태 코드

| 코드    | 의미            | 예시                        |
| ------- | --------------- | --------------------------- |
| **200** | 성공            | GET 요청 성공               |
| **400** | 잘못된 요청     | 필수 파라미터 누락          |
| **401** | 인증 실패       | 로그인 필요, 시크릿 틀림    |
| **429** | Rate Limit 초과 | 요청 횟수 초과              |
| **500** | 서버 오류       | 내부 서버 오류              |
| **502** | 원본 실패       | 피드 우회 시 원본 요청 실패 |
| **503** | 서비스 이상     | `/api/health` 수집 정체     |

---

## 📚 관련 문서

- [데이터베이스 스키마](./database-schema.md) - 테이블 구조 및 RLS 정책
- [핵심 기능](../core/features.md) - 각 API를 사용하는 기능 설명
- [환경 변수 가이드](./environment-setup.md) - API 키 및 설정
- [ISR 설정 가이드](./isr-setup-guide.md) - ISR 캐시 갱신 상세
- [Cloudflare 배포 가이드](./cloudflare-deploy.md) - 피드 우회·수집 크론 Worker

---

**마지막 업데이트**: 2026년 12월 8일
