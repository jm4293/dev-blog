# GA4 이벤트

사용자 행동은 GA4(`NEXT_PUBLIC_GA_MEASUREMENT_ID`)로 보낸다. Google Search Console은 검색 노출·클릭만 보여 주므로 이벤트를 받지 않는다.

- 태그 로드: `app/GoogleAnalytics.tsx`
- 초기화·이벤트 함수: `lib/gtag.ts` (`events.*`, `track`)
- 서버 컴포넌트 링크 클릭 수집: `components/analytics/analytics-events.tsx` (`data-ga-event`, `data-ga-<매개변수>`)
- 페이지 조회(`page_view`)는 GA4 "향상된 측정"이 주소 변경을 감지해 자동 수집한다.

## 이벤트 목록

| 이벤트                                 | 매개변수                                                | 보내는 시점                               |
| -------------------------------------- | ------------------------------------------------------- | ----------------------------------------- |
| `click_post`                           | `company_name`, `post_title`, `post_tag`, `list_source` | 글 카드·주간 인기글을 눌러 원본 글로 이동 |
| `search`                               | `search_term`, `result_count`                           | 검색 결과가 표시됨 (쪽 이동은 제외)       |
| `filter_tag`                           | `tag_name`                                              | 태그 필터 추가                            |
| `filter_company`                       | `company_name`                                          | 기업 필터 추가                            |
| `sort_posts`                           | `sort_option`                                           | 정렬 변경                                 |
| `add_bookmark` / `remove_bookmark`     | `list_source`                                           | 즐겨찾기 저장·해제 성공                   |
| `login_open`                           | `login_source`                                          | 로그인 모달 열림                          |
| `login_start`                          | —                                                       | GitHub 로그인 버튼 클릭                   |
| `login`                                | `method`                                                | GitHub에서 돌아와 로그인 완료             |
| `notification_on` / `notification_off` | —                                                       | 알림 구독 완료 / 전체 알림 끔             |
| `rss_click`                            | `feed_type`, `tag_name` 또는 `company_name`             | 태그·회사 페이지의 RSS 링크 클릭          |

값:

- `list_source`: `posts` · `search` · `filtered` · `trending` · `tag` · `company` · `bookmarks` · `recent_views` · `digest` · `other`
- `login_source`: `bookmark` · `menu` · `login_button` · `redirect` · `callback_error`
- `post_tag`: 글의 태그 앞 3개를 쉼표로 이은 값

## GA4 맞춤 측정기준

매개변수는 GA4 관리 → 데이터 표시 → 맞춤 정의에 **이벤트 범위 맞춤 측정기준**으로 등록해야 보고서에서 나눠 볼 수 있다. 등록한 시점 이후의 데이터부터 보인다.

등록 대상: `company_name`, `post_title`, `post_tag`, `list_source`, `tag_name`, `sort_option`, `login_source`, `feed_type`, `result_count`

`search_term`, `method`는 GA4 기본 측정기준이라 등록하지 않는다.

새 매개변수를 추가하면 이 문서와 GA4 맞춤 정의를 함께 갱신한다.
