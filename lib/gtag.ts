// Google Analytics 4 — 초기화와 이벤트 전송
//
// 매개변수 이름은 GA4 관리 화면의 "맞춤 측정기준"에 등록한 이름과 같아야 보고서에서 나눠 볼 수 있다.
// (등록 목록: docs/technical/analytics-events.md)

type GaParams = Record<string, string | number | boolean | undefined>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    __gaReady?: boolean;
  }
}

const GA_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

/** GA4 매개변수 값은 100자까지만 저장된다 */
const MAX_PARAM_LENGTH = 100;

// gtag.js는 배열이 아니라 arguments 객체가 쌓인 dataLayer를 읽는다
function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(arguments);
}

/** 측정 시작 — 여러 번 불려도 한 번만 설정한다 (페이지 조회는 GA4 향상된 측정이 자동 수집) */
export function initAnalytics() {
  if (!GA_ID || typeof window === 'undefined' || window.__gaReady) {
    return;
  }
  window.__gaReady = true;
  gtag('js', new Date());
  gtag('config', GA_ID);
}

/** 이벤트 전송 — 빈 값은 빼고, 긴 문자열은 잘라 보낸다 */
export function track(name: string, params: GaParams = {}) {
  if (!GA_ID || typeof window === 'undefined') {
    return;
  }
  initAnalytics();

  const cleaned: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') {
      continue;
    }
    cleaned[key] = typeof value === 'string' ? value.slice(0, MAX_PARAM_LENGTH) : value;
  }
  gtag('event', name, cleaned);
}

/** 글을 누른 목록의 종류 — 주소로 판단 */
export function currentListSource(): string {
  if (typeof window === 'undefined') {
    return 'unknown';
  }
  const { pathname, search } = window.location;
  if (pathname.startsWith('/tags/')) return 'tag';
  if (pathname.startsWith('/companies/')) return 'company';
  if (pathname.startsWith('/bookmarks')) return 'bookmarks';
  if (pathname.startsWith('/recent-views')) return 'recent_views';
  if (pathname.startsWith('/digest')) return 'digest';
  if (pathname.startsWith('/posts')) {
    const query = new URLSearchParams(search);
    if (query.get('search')) return 'search';
    if (query.get('tags') || query.get('blogs')) return 'filtered';
    return 'posts';
  }
  return 'other';
}

interface ClickPostParams {
  company: string;
  title: string;
  tags?: string[];
  /** 생략하면 주소로 판단 (인기 글 섹션처럼 주소로 알 수 없는 곳만 지정) */
  source?: string;
}

export const events = {
  /** 원본 글로 이동 — 이 사이트의 핵심 전환 */
  clickPost: ({ company, title, tags = [], source }: ClickPostParams) =>
    track('click_post', {
      company_name: company,
      post_title: title,
      post_tag: tags.slice(0, 3).join(','),
      list_source: source ?? currentListSource(),
    }),

  /** 검색 결과가 나온 시점 (search_term은 GA4 기본 측정기준) */
  search: (term: string, resultCount: number) => track('search', { search_term: term, result_count: resultCount }),

  filterTag: (tag: string) => track('filter_tag', { tag_name: tag }),
  filterCompany: (company: string) => track('filter_company', { company_name: company }),
  sort: (option: string) => track('sort_posts', { sort_option: option }),

  addBookmark: () => track('add_bookmark', { list_source: currentListSource() }),
  removeBookmark: () => track('remove_bookmark', { list_source: currentListSource() }),

  /** 로그인 모달이 열림 — source: bookmark | menu | login_button | redirect */
  loginOpen: (source: string) => track('login_open', { login_source: source }),
  /** GitHub 로그인 버튼을 누름 */
  loginStart: () => track('login_start'),
  /** 로그인 완료 (GA4 권장 이벤트) */
  login: () => track('login', { method: 'github' }),

  notificationOn: () => track('notification_on'),
  notificationOff: () => track('notification_off'),
};

/** 로그인 버튼을 누른 뒤 GitHub을 다녀와도 "로그인 완료"를 한 번만 기록하기 위한 표시 */
const LOGIN_PENDING_KEY = 'ga_login_pending';

export function markLoginPending() {
  try {
    sessionStorage.setItem(LOGIN_PENDING_KEY, '1');
  } catch {
    // 저장소를 쓸 수 없으면 login 이벤트만 빠진다
  }
}

/** 표시가 있으면 지우고 true */
export function consumeLoginPending(): boolean {
  try {
    if (sessionStorage.getItem(LOGIN_PENDING_KEY) !== '1') {
      return false;
    }
    sessionStorage.removeItem(LOGIN_PENDING_KEY);
    return true;
  } catch {
    return false;
  }
}
