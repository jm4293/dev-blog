'use client';

import { useEffect } from 'react';
import { initAnalytics, track } from '@/lib/gtag';

/**
 * GA4 측정 시작 + 링크 클릭 이벤트 수집
 *
 * 서버 컴포넌트의 링크는 onClick을 달 수 없으므로 data 속성으로 표시해 두고 여기서 한 번에 듣는다.
 *   <a data-ga-event="rss_click" data-ga-feed_type="tag" data-ga-tag_name="React">
 * → track('rss_click', { feed_type: 'tag', tag_name: 'React' })
 */
export function AnalyticsEvents() {
  useEffect(() => {
    initAnalytics();

    const handleClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-ga-event]') : null;
      const name = target?.dataset.gaEvent;
      if (!target || !name) {
        return;
      }

      const params: Record<string, string> = {};
      for (const [key, value] of Object.entries(target.dataset)) {
        // dataset 키: data-ga-feed_type → gaFeed_type
        if (key === 'gaEvent' || !key.startsWith('ga') || value === undefined) {
          continue;
        }
        const paramName = key.slice(2);
        params[paramName.charAt(0).toLowerCase() + paramName.slice(1)] = value;
      }
      track(name, params);
    };

    // capture: 링크가 새 탭을 열거나 이동을 시작하기 전에 기록
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, []);

  return null;
}
